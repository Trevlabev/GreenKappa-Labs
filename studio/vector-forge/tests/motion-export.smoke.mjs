// Actual packaged browser download, using only a synthetic artwork.
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {chromium} from "playwright";
import {crc32,createMotionZip} from "../motion-export.mjs";
import {securityHeaders} from "../worker/auth.mjs";
function unzip(bytes){
 const entries=new Map();let at=0;
 while(bytes.readUInt32LE(at)===0x04034b50){
  const size=bytes.readUInt32LE(at+18),n=bytes.readUInt16LE(at+26),extra=bytes.readUInt16LE(at+28),name=bytes.subarray(at+30,at+30+n).toString(),start=at+30+n+extra,data=bytes.subarray(start,start+size);
  assert.equal(bytes.readUInt16LE(at+8),0);assert.equal(crc32(data),bytes.readUInt32LE(at+14));assert.equal(data.length,size);assert.ok(!entries.has(name));entries.set(name,data);at=start+size;
 }
 assert.equal(bytes.readUInt32LE(at),0x02014b50);return entries;
}
const openProjectFiles=async tab=>{
 const summary=tab.locator("#motion-file-menu > summary");
 if(!await summary.evaluate(e=>e.parentElement.open)) await summary.click();
};
const browser=await chromium.launch({headless:true});
try{
 const context=await browser.newContext({viewport:{width:1366,height:900},acceptDownloads:true});
 const page=await context.newPage(),errors=[];
 page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
 await page.route("**/api/**",r=>r.fulfill({status:503,contentType:"application/json",body:'{"error":"Offline fixture"}'}));
 await page.goto("http://127.0.0.1:8765/?experience=0");
 await page.locator("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 await page.locator('.workspaces button[data-workspace="library"]').click();
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect id="vf-motion-a" data-vf-label="Freehand contour" x="10" y="20" width="30" height="40" fill="#ff0000"/><rect id="vf-motion-b" data-vf-label="Freehand contour" x="30" y="40" width="40" height="40" fill="#0000ff"/></svg>';
 await page.locator("#import-svg").setInputFiles({name:"motion-fixture.svg",mimeType:"image/svg+xml",buffer:Buffer.from(svg)});
 await page.locator("#status").filter({hasText:"SVG imported locally."}).waitFor({state:"attached"});
 await page.locator('.workspaces button[data-workspace="production"]').click();
 await page.locator('.tabs button[data-tab="export"]').click();
 await page.locator("#motion-edge").selectOption("1000");await page.locator("#motion-svg").check();
 const d=page.waitForEvent("download",{timeout:45000});await page.locator("#export-motion").click();const download=await d,entries=unzip(await readFile(await download.path()));
 const m=JSON.parse(entries.get("manifest.json").toString());assert.equal(m.format,"inklith.motion-package");assert.deepEqual([m.artboard.width,m.artboard.height],[1000,1000]);assert.equal(m.layers.length,2);assert.equal(m.comparison.acceptable,true);assert.deepEqual(m.layers.map(x=>[x.x,x.y,x.width,x.height]),[[100,200,300,400],[300,400,400,400]]);
 for(const x of m.layers){const png=entries.get(x.png);assert.equal(png.readUInt32BE(16),x.width);assert.equal(png.readUInt32BE(20),x.height);assert.ok(entries.has(x.svg));}
 for(const n of ["master.png","master.svg","artwork.json","selected-reference.png","reassembled.png","README.txt"])assert.ok(entries.has(n),n);
 const originalBytes=await readFile(await download.path());
 const verification=await page.evaluate(async bytes=>{
  const {openMotionPackage,readMotionSidecar,writeMotionSidecar}=await import("./motion-preview.mjs");
  const {editMotion}=await import("./motion-scene.mjs");
  const session=await openMotionPackage(Uint8Array.from(bytes));
  try{
   const source=session.initial(),canvas=document.createElement("canvas");canvas.width=canvas.height=1000;
   session.renderer(source).render(canvas,0);
   const before=[...canvas.getContext("2d").getImageData(150,250,1,1).data];
   const edited=editMotion(source,{type:"set-key",objectId:source.objects[0].id,channel:"x",key:{ms:1000,value:200,ease:"linear"}});
   const roundtrip=readMotionSidecar(new Uint8Array(await writeMotionSidecar(edited,session).arrayBuffer()),session);
   session.renderer(roundtrip).render(canvas,1000);
   const after=[...canvas.getContext("2d").getImageData(150,250,1,1).data];
   const moved=[...canvas.getContext("2d").getImageData(350,250,1,1).data];
   let rejected=false;try{session.validate({...edited,source:{...edited.source,manifestSHA256:"0".repeat(64)}});}catch{rejected=true;}
   return {before,after,moved,rejected,comparison:session.comparison,sourceTracks:source.tracks.length};
  }finally{session.dispose();}
 },[...originalBytes]);
 assert.deepEqual(verification.before,[255,0,0,255]);assert.deepEqual(verification.after,[0,0,0,0]);assert.deepEqual(verification.moved,[255,0,0,255]);assert.equal(verification.sourceTracks,0);assert.equal(verification.rejected,true);assert.ok(verification.comparison.badFraction<=.005);
 console.log("Motion Assist preview PASS: actual exported ZIP, independent master recomposition, animated pixels, sidecar roundtrip and source mismatch refusal.");
 await page.locator("#motion-start").fill("2");await page.locator("#motion-end").fill("1");await page.locator("#export-motion").click();await page.locator("#motion-status").filter({hasText:"Motion package failed"}).waitFor();assert.equal(await page.locator("#export-motion").isEnabled(),true);
 // Export a real batch, then verify the subset against its own SVG raster, never the full master.
 await page.locator("#motion-end").fill("2");
 const batchDownload=page.waitForEvent("download",{timeout:45000});await page.locator("#export-motion").click();
 const batch=await readFile(await (await batchDownload).path()),batchEntries=unzip(batch);
 const batchManifest=JSON.parse(batchEntries.get("manifest.json"));
 assert.deepEqual(batchManifest.range,{start:2,end:2});
 assert.equal(batchManifest.layers[0].index,1);
 assert.deepEqual(batchEntries.get("artwork.json"),entries.get("artwork.json"));
 const invalidZip=createMotionZip();
 for(const [name,bytes] of batchEntries)invalidZip.add(name,name==="selected-reference.png"?batchEntries.get("master.png"):bytes);
 const invalidBatch=Buffer.from(await invalidZip.finish().arrayBuffer());
 const batchResult=await page.evaluate(async([b,invalid,full])=>{
  const {openMotionPackage,readMotionSidecar,writeMotionSidecar}=await import("./motion-preview.mjs");
  const session=await openMotionPackage(Uint8Array.from(b));
  const whole=await openMotionPackage(Uint8Array.from(full));
  try{
   const scene=session.initial(),canvas=document.createElement("canvas");canvas.width=canvas.height=1000;
   session.renderer(scene).render(canvas,0);
   const pixels=canvas.getContext("2d");
   const sidecar=new Uint8Array(await writeMotionSidecar(scene,session).arrayBuffer());
   const reopened=readMotionSidecar(sidecar,session);
   let rejectsFull=false,refusal="";
   try{readMotionSidecar(sidecar,whole);}catch{rejectsFull=true;}
   try{const unexpected=await openMotionPackage(Uint8Array.from(invalid));unexpected.dispose();}catch(e){refusal=e.message;}
   return {partial:session.partial,count:reopened.objects.length,origin:reopened.objects[0].origin,
    omitted:[...pixels.getImageData(150,250,1,1).data],kept:[...pixels.getImageData(350,450,1,1).data],rejectsFull,refusal};
  }finally{session.dispose();whole.dispose();}
 },[[...batch],[...invalidBatch],[...originalBytes]]);
 assert.equal(batchResult.partial,true);assert.equal(batchResult.count,1);assert.deepEqual(batchResult.origin,[300,400]);
 assert.deepEqual(batchResult.omitted,[0,0,0,0]);assert.deepEqual(batchResult.kept,[0,0,255,255]);
 assert.equal(batchResult.rejectsFull,true);assert.match(batchResult.refusal,/do not reproduce the selected artwork/);
 console.log("Selected Motion batch PASS: rendered scoped pixels, unchanged editable source, exact sidecar and bad reference refusal.");
 const editor=await context.newPage();const editorErrors=[],exportDiagnostics=[];editor.on("pageerror",e=>editorErrors.push(e.message));editor.on("console",m=>{if(m.type()==="error")exportDiagnostics.push(m.text());});editor.on("dialog",d=>d.accept());
 // Apply the production response header as well as the page's own meta CSP.
 await editor.route("**/motion-assist.html",async route=>{const upstream=await route.fetch();const policy=securityHeaders(new Response(null),{motionMedia:true}).headers;await route.fulfill({response:upstream,headers:{...upstream.headers(),"content-security-policy":policy.get("content-security-policy")}});});
 const motionResponse=await editor.goto("http://127.0.0.1:8765/motion-assist.html");
 assert.match(motionResponse.headers()["content-security-policy"],/media-src 'self' blob:/);
 const csp=await editor.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute("content");
 assert.match(csp,/media-src 'self' blob:/,"Encoded local video previews must be permitted by CSP");
 assert.match(csp,/connect-src 'self' blob:/,"Local blob reads must be permitted, without remote network permissions");
 // Await an explicit terminal state for THIS render attempt, not a visibility
 // guess or a status left over from the preceding export. Poll in Node so browser
 // animation scheduling cannot prematurely resolve the readiness check.
 async function renderAndWait(format,timeout=90000){
  const status=editor.locator("#export-status");
  const previous=Number(await status.getAttribute("data-attempt"));
  await editor.locator("#export-format").selectOption(format);
  await editor.locator("#export-video").click();
  const deadline=Date.now()+timeout;
  let state="idle",attempt=previous;
  while(Date.now()<deadline){
   attempt=Number(await status.getAttribute("data-attempt"));
   state=await status.getAttribute("data-state");
   if(attempt>previous&&(state==="ready"||state==="failed")&&await editor.locator("#export-video").isEnabled())break;
   await new Promise(resolve=>setTimeout(resolve,100));
  }
  const detail=await status.textContent();
  if(attempt!==previous+1||state!=="ready")throw Error(format+" attempt "+attempt+" state "+state+": "+detail+" | notice: "+await editor.locator("#motion-notice").textContent()+" | console: "+exportDiagnostics.slice(-6).join(" | "));
  await editor.locator("#export-result").waitFor({state:"visible",timeout:5000});
  assert.ok((await editor.locator("#export-download").getAttribute("href"))?.startsWith("blob:"),"Completed export must provide a local file");
 }
 const exportFailures=[];
 async function qualifyExport(name,fn){
  try{const result=await fn();console.log(name+(result==="skipped"?" qualification SKIPPED":" qualification PASS"));}
  catch(e){const message=name+": "+e.message;exportFailures.push(message);console.error(message);
   // Do not begin another test while a prior render is active.
   if(await editor.locator("#cancel-video").isVisible()){await editor.locator("#cancel-video").click();await editor.locator("#cancel-video").waitFor({state:"hidden",timeout:20000});}
  }
 }
 await editor.locator("#package-file").setInputFiles({name:"selected-layers.zip",mimeType:"application/zip",buffer:batch});
 await editor.locator("#motion-notice").filter({hasText:"Selected layers verified against the batch preview. 1 layers loaded locally."}).waitFor({timeout:30000});
 await editor.locator("#package-file").setInputFiles({name:"fixture.zip",mimeType:"application/zip",buffer:originalBytes});
 await editor.locator("#motion-notice").filter({hasText:"Artwork verified against master"}).waitFor({timeout:30000});
 await editor.locator('#motion-workspaces button[data-workspace="export"]').click();
 for(const title of ["File settings","Render & check"])await editor.getByRole("group",{name:title,exact:true}).waitFor({state:"visible"});
 await editor.locator('#motion-workspaces button[data-workspace="relationships"]').click();
 if(!await editor.locator("#link-panel").evaluate(e=>e.open))await editor.locator("#link-panel > summary").click();
 for(const title of ["Choose layers and movement","Apply or remove links"])await editor.getByRole("group",{name:title,exact:true}).waitFor({state:"visible"});
 await editor.locator('#motion-workspaces button[data-workspace="direct"]').click();
 assert.equal(await editor.locator("#object option").count(),2);
 const identityLabels=await editor.locator("#object option").evaluateAll(os=>os.map(o=>[o.value,o.textContent]));
 assert.deepEqual(identityLabels.map(o=>o[0]),["layer-00001","layer-00002"]);assert.equal(new Set(identityLabels.map(o=>o[1])).size,2);assert.ok(identityLabels.every(o=>o[1].startsWith("Freehand contour")));
 for(const id of ["preset-target","block-target","perform-target","art-target","camera-focus","camera-depth-target","link-follower"]){
  const actual=await editor.locator("#"+id+" option").evaluateAll(os=>os.filter(o=>o.value.startsWith("layer-")).map(o=>[o.value,o.textContent]));
  assert.deepEqual(actual,identityLabels,"consistent display labels for "+id);
 }
 const previewPixels=await editor.locator("#motion-canvas").evaluate(c=>c.toDataURL()),previewDirty=await editor.locator("#dirty-state").textContent(),previewExport=await editor.locator("#video-background").inputValue();
 for(const [value,rgb] of [["light","rgb(243, 239, 232)"],["neutral","rgb(119, 119, 125)"],["dark","rgb(20, 20, 23)"]]){
  await editor.locator("#motion-preview-background").selectOption(value);
  assert.equal(await editor.locator("#motion-preview-stage").evaluate(el=>getComputedStyle(el).backgroundColor),rgb);
  assert.equal(await editor.locator("#motion-preview-stage").evaluate(el=>getComputedStyle(el).backgroundImage),"none");
  assert.equal(await editor.locator("#motion-canvas").evaluate(c=>c.toDataURL()),previewPixels,"preview backing does not alter artwork pixels");
  assert.equal(await editor.locator("#dirty-state").textContent(),previewDirty);assert.equal(await editor.locator("#video-background").inputValue(),previewExport);
 }
 await editor.locator("#motion-preview-background").selectOption("checker");assert.notEqual(await editor.locator("#motion-preview-stage").evaluate(el=>getComputedStyle(el).backgroundImage),"none");
 assert.equal(await editor.locator("#advanced-motion").getAttribute("open"),null);
 const localStart=await editor.locator("#dirty-state").textContent();
 await editor.locator("#motion-test-local").click();await editor.locator("#motion-ai-review").waitFor({state:"visible"});assert.match(await editor.locator("#proposal-stage-label").textContent(),/LOCAL PLAYBACK TEST/);
 assert.match(await editor.locator("#motion-ai-status").textContent(),/detected visible movement/);assert.equal(await editor.locator("#proposal-apply-main").isVisible(),false);
 assert.equal(await editor.locator("#save-scene").isEnabled(),false);await editor.locator("#proposal-discard-main").click();assert.equal(await editor.locator("#dirty-state").textContent(),localStart);assert.equal(await editor.locator("#save-scene").isEnabled(),true);
 await editor.locator("[data-preset=float]").click();await editor.locator("#play").click();
 assert.equal(await editor.locator("#object").inputValue(),"artwork-motion-root");
 await editor.locator("#undo-motion").click();assert.equal(await editor.locator("#object option").count(),2);
 await editor.locator('[data-workspace="advanced"]').click();await editor.locator("#advanced-motion summary").click();
 await editor.locator("#key-time").fill("0");await editor.locator("#key-value").fill("0");await editor.locator("#set-key").click();
 await editor.locator("#key-time").fill("1000");await editor.locator("#key-value").fill("200");await editor.locator("#set-key").click();
 assert.equal(await editor.locator("#key-list button").count(),2);
 assert.equal(await editor.locator("#scrub").inputValue(),"1000");
 const pixel=async(x,y)=>editor.locator("#motion-canvas").evaluate((c,[x,y])=>[...c.getContext("2d").getImageData(x,y,1,1).data],[x,y]);
 assert.deepEqual(await pixel(280,200),[255,0,0,255]);
 await editor.locator("#undo-motion").click();assert.equal(await editor.locator("#key-list button").count(),1);
 await editor.locator("#redo-motion").click();assert.equal(await editor.locator("#key-list button").count(),2);
 await editor.locator("#start").click();assert.equal(await editor.locator("#scrub").inputValue(),"0");
 // Require actual changing canvas pixels during uninterrupted playback, not merely a moving playhead.
 const assertLivePlayback=async(label)=>{
  await editor.locator("#start").click();
  const canvasPixels=()=>editor.locator("#motion-canvas").evaluate(source=>{const c=document.createElement("canvas");c.width=c.height=128;const g=c.getContext("2d");g.drawImage(source,0,0,128,128);return Array.from(g.getImageData(0,0,128,128).data);});
  const first=await canvasPixels();let advanced=false,changed=0;
  await editor.locator("#play").click();
  try{
   for(let attempt=0;attempt<100;attempt++){
    const time=Number(await editor.locator("#scrub").inputValue());advanced ||= time>40;
    const current=await canvasPixels();let count=0;
    for(let i=0;i<first.length;i+=4)if(Math.max(Math.abs(first[i]-current[i]),Math.abs(first[i+1]-current[i+1]),Math.abs(first[i+2]-current[i+2]),Math.abs(first[i+3]-current[i+3]))>20)count++;
    changed=Math.max(changed,count);
    if(advanced&&changed>20)break;
    await new Promise(resolve=>setTimeout(resolve,25));
   }
   assert.ok(advanced,label+": live playhead must advance");assert.ok(changed>20,label+": live canvas must visibly animate, changed pixels="+changed);
  }finally{if(await editor.locator("#play").textContent()==="Pause")await editor.locator("#play").click();}
 };
 await assertLivePlayback("Committed keyframes");
 const saved=editor.waitForEvent("download");await openProjectFiles(editor);await editor.locator("#save-scene").click();const sidecar=await readFile(await (await saved).path());
 assert.equal(JSON.parse(sidecar.toString()).tracks[0].keys.length,2);
 await editor.locator("#scene-file").setInputFiles({name:"fixture.motion.json",mimeType:"application/json",buffer:sidecar});
 await editor.locator("#motion-notice").filter({hasText:"Motion scene restored"}).waitFor();
 assert.equal(await editor.locator("#key-list button").count(),2);
 await assertLivePlayback("Reopened motion scene");
 const dirtyBeforeDiagnostic=await editor.locator("#dirty-state").textContent();
 await editor.locator("#motion-diagnose-playback").click();
 await editor.locator('#motion-playback-status[data-state="moving"]').waitFor({timeout:8000});
 assert.match(await editor.locator("#motion-playback-status").textContent(),/displayed canvas pixels changed/);
 if(await editor.locator("#play").textContent()==="Pause")await editor.locator("#play").click();
 assert.equal(await editor.locator("#dirty-state").textContent(),dirtyBeforeDiagnostic,"Playback diagnostic must not modify saved animation");
 assert.equal(await editor.locator("#key-list button").count(),2);
 await editor.setViewportSize({width:390,height:844});
 assert.ok(await editor.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"Phone editor must not overflow horizontally");
 await editor.locator("#clip-duration").selectOption("2000");assert.equal(await editor.locator("#scrub").getAttribute("max"),"2000");
 await editor.locator("#undo-motion").click();assert.equal(await editor.locator("#scrub").getAttribute("max"),"4000");
 await editor.locator("#clip-duration").selectOption("2000");
 await editor.locator('[data-workspace="export"]').click();
 await qualifyExport("Animated GIF",async()=>{
 // Frame-by-frame GIF must contain independently decoded time-varying frames.
 await renderAndWait("gif",90000);
 const gifDownload=editor.waitForEvent("download");await editor.locator("#export-download").click();const gifFile=await gifDownload,gifBytes=await readFile(await gifFile.path());assert.equal(gifBytes.subarray(0,6).toString(),"GIF89a");assert.equal(gifBytes.readUInt16LE(6),480);assert.ok(gifFile.suggestedFilename().endsWith(".gif"));
 const gifCheck=await editor.evaluate(async()=>{const blob=await (await fetch(document.querySelector("#export-gif-preview").src)).blob();if(typeof ImageDecoder==="undefined"||!await ImageDecoder.isTypeSupported("image/gif"))return {supported:false};const d=new ImageDecoder({data:await blob.arrayBuffer(),type:"image/gif"});try{await d.tracks.ready;const n=d.tracks.selectedTrack.frameCount,c=document.createElement("canvas");c.width=c.height=128;const ctx=c.getContext("2d");const pixels=[];for(const i of [0,Math.floor(n*.55)]){const r=await d.decode({frameIndex:i});ctx.drawImage(r.image,0,0,128,128);r.image.close();pixels.push(ctx.getImageData(0,0,128,128).data);}return {supported:true,n,changed:pixels[0].some((v,i)=>Math.abs(v-pixels[1][i])>16)};}finally{d.close();}});
 assert.equal(gifCheck.supported,true,"Qualification browser must expose independent animated GIF decoding");assert.equal(gifCheck.n,24,"Two seconds at 12 fps must contain exactly 24 frames");assert.ok(gifCheck.changed,"GIF must visibly animate, not merely contain multiple identical frames");

 });
 await qualifyExport("Compatibility video",async()=>{
 await renderAndWait("native",90000);const videoDownload=editor.waitForEvent("download",{timeout:20000});await editor.locator("#export-download").click();const videoFile=await videoDownload;const videoBytes=await readFile(await videoFile.path());assert.ok(videoBytes.length>1000);assert.ok(videoFile.suggestedFilename().endsWith(".webm")||videoFile.suggestedFilename().endsWith(".mp4"));
 if(videoFile.suggestedFilename().endsWith(".webm"))assert.equal(videoBytes.subarray(0,4).toString("hex"),"1a45dfa3");else assert.equal(videoBytes.subarray(4,8).toString(),"ftyp");
 const testVideoMime=videoFile.suggestedFilename().endsWith(".webm")?"video/webm":"video/mp4";
 const testVideoUrl="http://127.0.0.1:8765/qualification-video."+testVideoMime.split("/")[1];
 await editor.route(testVideoUrl,route=>route.fulfill({status:200,contentType:testVideoMime,body:videoBytes}));
 const decoded=await editor.evaluate(async url=>{
 const v=document.createElement("video"),c=document.createElement("canvas");c.width=c.height=128;const g=c.getContext("2d",{willReadFrequently:true});v.muted=true;v.playsInline=true;
 try{
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error("Video did not decode")),8000);v.onloadeddata=()=>{clearTimeout(timer);resolve();};v.onerror=()=>{clearTimeout(timer);reject(Error("Video decode failed"));};v.src=url;});
  const frame=()=>{g.drawImage(v,0,0,128,128);return g.getImageData(0,0,128,128).data;};
  const first=frame();await v.play();
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error("Video playback did not advance")),6000);const check=()=>{if(v.currentTime>=1.1){clearTimeout(timer);resolve();}else requestAnimationFrame(check);};check();});
  const last=frame();let changed=0;for(let i=0;i<first.length;i+=4)if(Math.max(Math.abs(first[i]-last[i]),Math.abs(first[i+1]-last[i+1]),Math.abs(first[i+2]-last[i+2]))>20)changed++;
  return {changed,width:v.videoWidth,height:v.videoHeight};
 }finally{v.pause();v.removeAttribute("src");v.load();}
 },testVideoUrl);await editor.unroute(testVideoUrl);
 assert.ok(decoded.changed>50,"Exported video must decode and contain visible frame differences");assert.equal(decoded.width,1000);assert.equal(decoded.height,1000);

 });
 await qualifyExport("Conditional AVC MP4",async()=>{
 // Browser support is checked independently; if available exercise the actual MP4 path.
 const avc=await editor.evaluate(async()=>{const {avcConfig}=await import("./motion-frame-export.mjs");return !!await avcConfig(480,480,30);});
 if(avc){await editor.locator("#export-size").selectOption("480");await renderAndWait("mp4",150000);assert.match(await editor.locator("#export-verification").textContent(),/visible frame differences/);const mp4Download=editor.waitForEvent("download");await editor.locator("#export-download").click();const mp4Bytes=await readFile(await (await mp4Download).path());assert.equal(mp4Bytes.subarray(4,8).toString(),"ftyp");console.log("Frame-by-frame AVC MP4 qualified.");}else {console.log("AVC VideoEncoder unavailable in this test browser.");return "skipped";}

 });
 assert.deepEqual(exportFailures,[],"Each available export format must qualify");
 assert.deepEqual(editorErrors,[]);await editor.close();
 // Real cross-tab handoff from current illustration, ignores stale partial ZIP range.
 // Route through the new Illustration shortcut, retaining the original registered transfer.
 await page.locator('.workspaces button[data-workspace="studio"]').click();
 await page.locator(".account-menu > summary").click();await page.locator("#experience-toggle").click();await page.locator("#experience-tools > summary").click();
 assert.equal(await page.locator("body").getAttribute("data-active-workspace"),"studio");
 const opened=context.waitForEvent("page");await page.locator("#experience-animate-artwork").click();const direct=await opened;direct.on("dialog",d=>d.accept());
 await direct.locator("#motion-notice").filter({hasText:"Artwork verified against master"}).waitFor({timeout:45000});
 assert.equal(await direct.locator("#object option").count(),2);assert.equal(await direct.locator("#save-package").isEnabled(),true);
 // Motion Intelligence: whole-artwork review, explicit identity grouping, editable preview, undo, mocked AI.
 const orgBaselineSave=direct.waitForEvent("download");await openProjectFiles(direct);await direct.locator("#save-scene").click();const orgBaseline=JSON.parse(await readFile(await (await orgBaselineSave).path(),"utf8"));
 await direct.locator("#org-local").click();assert.equal(await direct.locator("#org-rows fieldset").count(),2);assert.equal(await direct.locator("#org-review").isVisible(),true);
 const orgFields=direct.locator("#org-rows fieldset");await orgFields.nth(0).locator('input[type="text"]').nth(0).fill("Emblem");await orgFields.nth(1).locator('input[type="text"]').nth(0).fill("Accent");await orgFields.nth(0).locator("select").selectOption("focal");await orgFields.nth(1).locator("select").selectOption("accent");for(let i=0;i<2;i++)await orgFields.nth(i).locator('input[type="text"]').nth(1).fill("Insignia");
 await direct.locator("#org-groups").check();await direct.locator("#org-apply").click();assert.equal(await direct.locator("#object option").count(),3);
 const orgSave=direct.waitForEvent("download");await openProjectFiles(direct);await direct.locator("#save-scene").click();const organized=JSON.parse(await readFile(await (await orgSave).path(),"utf8"));assert.deepEqual(organized.source,orgBaseline.source);assert.deepEqual(organized.objects.filter(o=>o.kind==="layer").map(o=>[o.id,o.asset,o.origin,o.pivot]),orgBaseline.objects.map(o=>[o.id,o.asset,o.origin,o.pivot]));assert.equal(organized.objects.filter(o=>o.kind==="group").length,1);assert.deepEqual(organized.artwork.layers.map(a=>a.family),["Insignia","Insignia"]);
 await direct.locator("#org-suggestion-list button").first().click();await direct.locator("#motion-ai-review").waitFor({state:"visible"});assert.match(await direct.locator("#motion-ai-usage").textContent(),/no additional API request/);await direct.locator("#motion-ai-accept").click();await direct.locator("#motion-ai-review").waitFor({state:"hidden"});assert.ok(await direct.locator("[data-block-id]").count()>0);await direct.locator("#undo-motion").click();await direct.locator("#undo-motion").click();assert.equal(await direct.locator("#object option").count(),2);
 let orgRequests=0;await direct.route("**/api/ai/motion-organize",r=>{const b=r.request().postDataJSON();orgRequests++;assert.equal(b.metadataConsent,true);assert.equal(b.includePreview,false);assert.equal(b.image,null);assert.equal(b.objects.length,2);return r.fulfill({status:200,contentType:"application/json",body:JSON.stringify({model:"mock",proposal:{summary:"Synthetic organization",rows:b.objects.map((o,i)=>({id:o.id,name:"Reviewed "+i,role:o.role,family:o.family,note:"Fixture evidence"})),suggestions:[]}})});});
 await direct.locator(".motion-intelligence details summary").click();assert.equal(await direct.locator("#org-ai").isDisabled(),true);await direct.locator("#org-ai-consent").check();await direct.locator("#org-ai").click();await direct.locator("#org-review").waitFor({state:"visible"});assert.equal(orgRequests,1);assert.equal(await direct.locator("#org-rows fieldset").count(),2);assert.equal(await direct.locator("#org-ai-consent").isChecked(),false);await direct.locator("#org-discard").click();assert.equal(await direct.locator("#object option").count(),2);
 console.log("Motion Intelligence whole-artwork review, identity grouping, local editable preview, undo and mocked AI organization passed.");
 await direct.locator('[data-workspace="choreo"]').click();assert.equal(await direct.locator("#workspace-direct").isVisible(),false);assert.equal(await direct.locator("#motion-canvas").isVisible(),true);
 await direct.locator("#composer-target").selectOption("layers");await direct.locator("#compose-stagger").check();await direct.locator("#compose-mid").selectOption("sway");await direct.locator("#compose-repeat").selectOption("2");await direct.locator("#compose-apply").click();await direct.locator("#motion-notice").filter({hasText:"Sequence applied to 2 target(s)"}).waitFor();assert.equal(await direct.locator("#play").textContent(),"Pause");await direct.locator("#play").click();
 const compositionSave=direct.waitForEvent("download");await openProjectFiles(direct);await direct.locator("#save-scene").click();const composition=JSON.parse(await readFile(await (await compositionSave).path(),"utf8"));const opacity=composition.tracks.filter(t=>t.channel==="opacity");assert.equal(opacity.length,2);assert.notDeepEqual(opacity[0].keys,opacity[1].keys);assert.equal(composition.tracks.filter(t=>t.channel==="rotation").length,2);await direct.locator("#undo-motion").click();assert.equal(await direct.locator("#object option").count(),2);
 await direct.locator("#block-effect").selectOption("fade-in");await direct.locator("#block-length").fill("1");await direct.locator("#block-add").click();assert.equal(await direct.locator("[data-block-id]").count(),1);
 await direct.locator("#block-effect").selectOption("pulse");await direct.locator("#block-start").fill("1");await direct.locator("#block-length").fill("2");await direct.locator("#block-add").click();assert.equal(await direct.locator("[data-block-id]").count(),2);
 const blockSave=direct.waitForEvent("download");await openProjectFiles(direct);await direct.locator("#save-scene").click();const blockBytes=await readFile(await (await blockSave).path());const program=JSON.parse(blockBytes.toString());assert.equal(program.version,2);assert.equal(program.program.blocks.length,2);
 await direct.locator("#scene-file").setInputFiles({name:"blocks.motion.json",mimeType:"application/json",buffer:blockBytes});await direct.locator("#motion-notice").filter({hasText:"Motion scene restored"}).waitFor();assert.equal(await direct.locator("[data-block-id]").count(),2);
 await direct.locator("[data-block-id]").first().click();await direct.locator("#block-delete").click();assert.equal(await direct.locator("[data-block-id]").count(),1);await direct.locator("#undo-motion").click();assert.equal(await direct.locator("[data-block-id]").count(),2);
 await direct.locator("#motion-recipe").selectOption("living-illustration");await direct.locator("#apply-recipe").click();await direct.locator("#motion-notice").filter({hasText:"applied as editable blocks"}).waitFor();await direct.locator("#play").click();assert.equal(await direct.locator("[data-block-id]").count(),2);
 const recipeDownload=direct.waitForEvent("download");await direct.locator("#save-recipe").click();const recipeBytes=await readFile(await (await recipeDownload).path());const recipe=JSON.parse(recipeBytes.toString());assert.equal(recipe.format,"inklith.motion-recipe");assert.equal(recipe.blocks.length,2);assert.ok(recipe.blocks.every(b=>!Object.hasOwn(b,"target")));
 await direct.locator("#load-recipe").setInputFiles({name:"recipe.json",mimeType:"application/json",buffer:recipeBytes});await direct.locator("#recipe-status").filter({hasText:"loaded, not applied"}).waitFor();
 await direct.locator("#block-target").selectOption("layer-00001");await direct.locator("#apply-recipe").click();await direct.locator("#motion-notice").filter({hasText:"applied as editable blocks"}).waitFor();await direct.locator("#play").click();assert.equal(await direct.locator("[data-block-id]").count(),4);
 // Explicit, mocked AI request: no real provider calls. Review is separate from apply.
 const aiRequests=[];await direct.route("**/api/ai/motion",async route=>{const input=route.request().postDataJSON();aiRequests.push(input);const target=input.objects[0].id;await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({model:"mock-motion",usage:{input_tokens:100,output_tokens:80},proposal:{summary:"A gentle accent movement.",roles:[{target,role:"accent",note:"Tentative component role"}],blocks:[{target,effect:"sway",startMs:0,durationMs:1000,strength:40,direction:"right",repeats:1,personality:"organic"}]}})});});
 await direct.locator('[data-workspace="direct"]').click();await direct.locator("#motion-ai-scope").selectOption("layers");await direct.locator("#motion-ai-brief").fill("Make one accent sway");
 const beforeAI=await direct.locator("[data-block-id]").count();await direct.locator("#motion-ai-generate").click();await direct.locator("#motion-ai-review").waitFor({state:"visible"});
 assert.equal(aiRequests.length,1);assert.equal(aiRequests[0].image,null);assert.equal(aiRequests[0].includePreview,false);assert.equal(aiRequests[0].objects.length,2);assert.equal(await direct.locator("[data-block-id]").count(),beforeAI);
 // Verify rendered animation, not just the number of returned motion instructions.
 let previewAdvanced=false;for(let i=0;i<100;i++){if(Number(await direct.locator("#motion-ai-scrub").inputValue())>40){previewAdvanced=true;break;}await new Promise(resolve=>setTimeout(resolve,25));}assert.ok(previewAdvanced,"Unapplied proposal must autoplay");assert.match(await direct.locator("#proposal-stage-label").textContent(),/PROPOSAL PREVIEW/);
 const scrubDraft=async ms=>direct.locator("#motion-ai-scrub").evaluate((el,t)=>{el.value=t;el.dispatchEvent(new Event("input",{bubbles:true}));},String(ms));
 const mainPixels=()=>direct.locator("#motion-canvas").evaluate(c=>c.toDataURL());
 await scrubDraft(0);const draft0=await mainPixels();await scrubDraft(250);assert.notEqual(await mainPixels(),draft0,"AI proposal must change rendered main-canvas pixels over time");
 assert.match(await direct.locator("#motion-ai-diagnostic").textContent(),/Visible motion detected/);
 await direct.locator("#motion-ai-view").selectOption("original");assert.match(await direct.locator("#proposal-stage-label").textContent(),/CURRENT ANIMATION/);await direct.locator("#motion-ai-discard").click();assert.equal(await direct.locator("#proposal-stage-label").isVisible(),false);assert.equal(await direct.locator("[data-block-id]").count(),beforeAI);
 await direct.locator("#motion-ai-image").check();await direct.locator("#motion-ai-generate").click();await direct.locator("#motion-ai-review").waitFor({state:"visible"});assert.equal(aiRequests.length,2);assert.match(aiRequests[1].image,/^data:image\/jpeg;base64,/);
 await scrubDraft(250);const acceptedDraft=await mainPixels();
 await direct.setViewportSize({width:390,height:844});assert.equal(await direct.locator("#proposal-apply-main").isVisible(),true);assert.ok(await direct.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await direct.locator('[data-workspace="export"]').click();
 assert.equal(await direct.locator("#proposal-stage-label").isVisible(),true,"Switching to Export must not discard the pending animation");
 assert.equal(await direct.locator("#export-video").isEnabled(),false);
 assert.equal(await direct.locator("#export-apply-proposal").isVisible(),true);
 await direct.locator("#export-apply-proposal").click();await direct.locator("#motion-notice").filter({hasText:"AI choreography applied"}).waitFor();
 assert.equal(await direct.locator("#export-video").isEnabled(),true);
 await direct.locator('[data-workspace="direct"]').click();
 await direct.locator("#scrub").evaluate((el)=>{el.value="250";el.dispatchEvent(new Event("input",{bubbles:true}));});assert.equal(await mainPixels(),acceptedDraft,"Accepted scene must render exactly the reviewed frame");
 const aiFrame=direct.waitForEvent("download");await openProjectFiles(direct);await direct.locator("#save-frame").click();const aiPng=await readFile(await (await aiFrame).path());
 const pngComparison=await direct.evaluate(async bytes=>{const image=await createImageBitmap(new Blob([Uint8Array.from(bytes)],{type:"image/png"})),c=document.createElement("canvas");c.width=c.height=128;const g=c.getContext("2d",{willReadFrequently:true});g.drawImage(image,0,0,128,128);const a=g.getImageData(0,0,128,128).data;g.clearRect(0,0,128,128);g.drawImage(document.getElementById("motion-canvas"),0,0,128,128);const b=g.getImageData(0,0,128,128).data;let bad=0;for(let i=0;i<a.length;i+=4){const x=a[i+3],y=b[i+3];if(Math.abs(x-y)>32||[0,1,2].some(ch=>Math.abs(a[i+ch]*x-b[i+ch]*y)>32*255))bad++;}image.close();return bad/(128*128);},[...aiPng]);
 assert.ok(pngComparison<.02,"PNG and accepted preview should match within raster resampling tolerance");assert.equal(await direct.locator("[data-block-id]").count(),3);await direct.locator("#undo-motion").click();assert.equal(await direct.locator("[data-block-id]").count(),beforeAI);
 await direct.setViewportSize({width:390,height:844});assert.ok(await direct.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 // Local guidance is persistent and excludes protected targets from subsequent AI requests.
 await direct.locator('[data-workspace="relationships"]').click();await direct.locator("#art-intelligence summary").click();await direct.locator("#art-target").selectOption("layer-00001");await direct.locator("#art-role").selectOption("typography");await direct.locator("#art-family").fill("Brand");await direct.locator("#art-policy").selectOption("static");await direct.locator("#art-save").click();
 await direct.locator('[data-workspace="direct"]').click();await direct.locator("#motion-ai-image").uncheck();await direct.locator("#motion-ai-generate").click();await direct.locator("#motion-ai-review").waitFor({state:"visible"});assert.equal(aiRequests.length,3);assert.equal(aiRequests[2].objects.length,1);assert.equal(aiRequests[2].objects[0].id,"layer-00002");await direct.locator("#motion-ai-discard").click();
 const analysisSave=direct.waitForEvent("download");await openProjectFiles(direct);await direct.locator("#save-scene").click();const analysisBytes=await readFile(await (await analysisSave).path());const analysisDoc=JSON.parse(analysisBytes.toString());assert.equal(analysisDoc.version,3);assert.equal(analysisDoc.artwork.layers[0].role,"typography");assert.equal(analysisDoc.artwork.layers[0].policy,"static");assert.equal(analysisDoc.artwork.layers[0].family,"Brand");
 await direct.locator("#scene-file").setInputFiles({name:"artwork.motion.json",mimeType:"application/json",buffer:analysisBytes});await direct.locator("#motion-notice").filter({hasText:"Motion scene restored"}).waitFor();await direct.locator('[data-workspace="relationships"]').click();await direct.locator("#art-target").selectOption("layer-00001");assert.equal(await direct.locator("#art-policy").inputValue(),"static");
 // Independent camera framing and depth persist and export the requested aspect ratio.
 await direct.locator('[data-workspace="camera"]').click();await direct.locator("#camera-panel summary").click();await direct.locator("#camera-frame").selectOption("wide");await direct.locator("#camera-move").selectOption("push");await direct.locator("#camera-apply").click();await direct.locator("#motion-notice").filter({hasText:"Camera applied"}).waitFor();await direct.locator("#play").click();
 await direct.locator("#camera-depth-target").selectOption("layer-00002");await direct.locator("#camera-depth").selectOption("1");await direct.locator("#camera-depth-apply").click();
 const cameraSave=direct.waitForEvent("download");await openProjectFiles(direct);await direct.locator("#save-scene").click();const cameraBytes=await readFile(await (await cameraSave).path());const cameraDoc=JSON.parse(cameraBytes.toString());assert.equal(cameraDoc.version,4);assert.equal(cameraDoc.camera.frame,"wide");assert.deepEqual(cameraDoc.camera.depth,[{id:"layer-00002",value:1}]);assert.deepEqual(cameraDoc.tracks,analysisDoc.tracks);assert.deepEqual(cameraDoc.artwork,analysisDoc.artwork);
 const frameSave=direct.waitForEvent("download");await openProjectFiles(direct);await direct.locator("#save-frame").click();const frameBytes=await readFile(await (await frameSave).path());assert.equal(frameBytes.readUInt32BE(16),cameraDoc.source.width);assert.equal(frameBytes.readUInt32BE(20),Math.round(cameraDoc.source.width*9/16));
 await direct.locator("#camera-reset").click();assert.equal(await direct.locator("#camera-frame").inputValue(),"source");await direct.locator("#undo-motion").click();assert.equal(await direct.locator("#camera-frame").inputValue(),"wide");
 await direct.locator("#scene-file").setInputFiles({name:"camera.motion.json",mimeType:"application/json",buffer:cameraBytes});await direct.locator("#motion-notice").filter({hasText:"Motion scene restored"}).waitFor();assert.equal(await direct.locator("#camera-frame").inputValue(),"wide");
 // Linked motion roundtrip, cycle rejection, and undo with existing camera/program.
 await direct.locator('[data-workspace="relationships"]').click();await direct.locator("#link-panel > summary").click();await direct.locator("#link-follower").selectOption("layer-00002");await direct.locator("#link-leader").selectOption("layer-00001");await direct.locator("#link-mode").selectOption("lag");await direct.locator("#link-apply").click();await direct.locator("#motion-notice").filter({hasText:"Linked motion applied"}).waitFor();await direct.locator("#play").click();
 const linkSave=direct.waitForEvent("download");await openProjectFiles(direct);await direct.locator("#save-scene").click();const linkBytes=await readFile(await (await linkSave).path());const linkDoc=JSON.parse(linkBytes.toString());assert.equal(linkDoc.version,5);assert.deepEqual(linkDoc.links.items,[{leader:"layer-00001",follower:"layer-00002",mode:"lag",delayMs:250,direction:"right"}]);assert.deepEqual(linkDoc.tracks,cameraDoc.tracks);assert.deepEqual(linkDoc.camera,cameraDoc.camera);
 await direct.locator("#link-follower").selectOption("layer-00001");await direct.locator("#link-leader").selectOption("layer-00002");await direct.locator("#link-apply").click();await direct.locator("#motion-notice").filter({hasText:"cycle"}).waitFor();
 await direct.locator("#link-follower").selectOption("layer-00002");await direct.locator("#link-remove").click();assert.match(await direct.locator("#link-count").textContent(),/No relationships/);await direct.locator("#undo-motion").click();assert.match(await direct.locator("#link-count").textContent(),/1 relationship/);
 await direct.locator("#scene-file").setInputFiles({name:"linked.motion.json",mimeType:"application/json",buffer:linkBytes});await direct.locator("#motion-notice").filter({hasText:"Motion scene restored"}).waitFor();assert.match(await direct.locator("#link-count").textContent(),/1 relationship/);
 // Spring settings persist, then record a direct mouse performance on a visible leader.
 await direct.locator("#link-follower").selectOption("layer-00002");await direct.locator("#link-mode").selectOption("spring");await direct.locator("#link-apply").click();await direct.locator("#motion-notice").filter({hasText:"Linked motion applied"}).waitFor();await direct.locator("#play").click();
 await direct.locator('[data-workspace="perform"]').click();await direct.locator("#perform-target").selectOption("layer-00001");await direct.locator("#perform-arm").click();await direct.locator("#perform-status").filter({hasText:"Ready."}).waitFor();
 await direct.locator("#motion-canvas").scrollIntoViewIfNeeded();const performBox=await direct.locator("#motion-canvas").boundingBox();const px=performBox.x+performBox.width*.45,py=performBox.y+performBox.height*.45;
 await direct.mouse.move(px,py);await direct.mouse.down();await direct.mouse.move(px+20,py+10,{steps:8});await direct.waitForTimeout(200);await direct.mouse.move(px+35,py+20,{steps:5});await direct.mouse.up();
 await direct.locator("#perform-status").filter({hasText:"Movement recorded"}).waitFor();await direct.locator("#play").click();
 const perfSave=direct.waitForEvent("download");await openProjectFiles(direct);await direct.locator("#save-scene").click();const perfBytes=await readFile(await (await perfSave).path());const perfDoc=JSON.parse(perfBytes.toString());assert.equal(perfDoc.links.items[0].mode,"spring");assert.equal(perfDoc.links.items[0].weight,50);assert.ok(perfDoc.tracks.some(t=>t.objectId==="layer-00001"&&t.channel==="x"&&t.keys.length>=2&&t.keys[0].value!==t.keys.at(-1).value));assert.deepEqual(perfDoc.camera,linkDoc.camera);
 await direct.locator("#undo-motion").click();assert.equal(await direct.locator("#link-mode").inputValue(),"spring");
 // Draw an artist-controlled route and edit a waypoint without changing the source.
 await direct.locator("#route-draw").click();await direct.locator("#perform-status").filter({hasText:"Ready."}).waitFor();await direct.locator("#motion-canvas").scrollIntoViewIfNeeded();const rb=await direct.locator("#motion-canvas").boundingBox(),rx=rb.x+rb.width*.4,ry=rb.y+rb.height*.4;
 await direct.mouse.move(rx,ry);await direct.mouse.down();await direct.mouse.move(rx+25,ry+10,{steps:6});await direct.waitForTimeout(120);await direct.mouse.move(rx+40,ry+25,{steps:6});await direct.mouse.up();await direct.locator("#route-draft").waitFor({state:"visible"});
 await direct.locator("#route-closed").check();await direct.locator("#route-apply").click();await direct.locator("#motion-notice").filter({hasText:"Motion route applied"}).waitFor();await direct.locator("#play").click();
 const routeSave=direct.waitForEvent("download");await openProjectFiles(direct);await direct.locator("#save-scene").click();const routeBytes=await readFile(await (await routeSave).path());const routeDoc=JSON.parse(routeBytes.toString());for(const ch of ["x","y"]){const t=routeDoc.tracks.find(t=>t.objectId==="layer-00001"&&t.channel===ch);assert.equal(t.keys[0].value,t.keys.at(-1).value);assert.equal(t.keys.at(-1).ms,routeDoc.durationMs);}
 await direct.locator("#route-load").click();await direct.locator("#route-draft").waitFor({state:"visible"});assert.equal(await direct.locator("#route-closed").isChecked(),true);await direct.locator("#route-discard").click();
 await direct.setViewportSize({width:390,height:844});assert.ok(await direct.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 // Behavioral proposal with explicit permissions, existing links preserved; camera and route are atomic.
 await direct.locator('[data-workspace="direct"]').click();
 await direct.locator(".behavior-options summary").click();await direct.locator("#motion-ai-camera").check();await direct.locator("#motion-ai-paths").check();
 await direct.unroute("**/api/ai/motion");await direct.route("**/api/ai/motion",async route=>{const input=route.request().postDataJSON();assert.equal(input.behavior.camera,true);assert.equal(input.behavior.paths,true);assert.equal(input.behavior.links,false);await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({model:"mock-behavior",proposal:{summary:"Cinematic camera adjustment",roles:[],blocks:[],links:[],paths:[],camera:{frame:"square",move:"drift",strength:35,direction:"right",focus:"center",depth:[]}}})});});
 // The protected leader and dependent scope can be restricted; use the whole artwork
 // only after explicitly restoring the artist's policy in the relationship workspace.
 await direct.locator('[data-workspace="relationships"]').click();await direct.locator("#art-target").selectOption("layer-00001");await direct.locator("#art-policy").selectOption("free");await direct.locator("#art-save").click();
 await direct.locator('[data-workspace="direct"]').click();await direct.locator("#motion-ai-scope").selectOption("layers");await direct.locator("#motion-ai-brief").fill("Make the camera drift");await direct.locator("#motion-ai-generate").click();await direct.locator("#motion-ai-review").waitFor({state:"visible"});assert.match(await direct.locator("#motion-ai-behaviors").textContent(),/Looping cinematic drift/);
 await direct.locator("#motion-ai-accept").click();await direct.locator("#motion-notice").filter({hasText:"AI choreography applied"}).waitFor();await direct.locator("#play").click();await direct.locator('[data-workspace="camera"]').click();assert.equal(await direct.locator("#camera-frame").inputValue(),"square");
 await direct.locator("#undo-motion").click();assert.equal(await direct.locator("#camera-frame").inputValue(),"wide");
 const directSource=direct.waitForEvent("download");await openProjectFiles(direct);await direct.locator("#save-package").click();const directZip=unzip(await readFile(await (await directSource).path()));assert.equal(JSON.parse(directZip.get("manifest.json").toString()).layers.length,2);
 await direct.close();
 const stationary=await context.newPage();stationary.on("dialog",d=>d.dismiss());const stationErrors=[];stationary.on("pageerror",e=>stationErrors.push(e.message));await stationary.goto("http://127.0.0.1:8765/motion-assist.html");
 await stationary.locator("#package-file").setInputFiles({name:"fixture.zip",mimeType:"application/zip",buffer:originalBytes});await stationary.locator("#motion-notice").filter({hasText:"Artwork verified against master"}).waitFor();
 await stationary.locator("#motion-diagnose-playback").click();
 await stationary.locator('#motion-playback-status[data-state="static"]').waitFor({timeout:10000});
 assert.match(await stationary.locator("#motion-playback-status").textContent(),/No visible motion detected/);
 if(await stationary.locator("#play").textContent()==="Pause")await stationary.locator("#play").click();
 assert.equal(await stationary.locator("#dirty-state").textContent(),"Local motion scene");
 await stationary.route("**/api/ai/motion",route=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({model:"mock-still",proposal:{summary:"Still camera",roles:[],blocks:[],links:[],paths:[],camera:{frame:"source",move:"still",strength:0,direction:"right",focus:"center",depth:[]}}})}));
 await stationary.locator(".behavior-options summary").click();await stationary.locator("#motion-ai-camera").check();await stationary.locator("#motion-ai-brief").fill("Animate this");await stationary.locator("#motion-ai-generate").click();await stationary.locator("#motion-ai-review").waitFor({state:"visible"});assert.match(await stationary.locator("#motion-ai-diagnostic").textContent(),/No visible motion detected/);await stationary.locator("#proposal-apply-main").click();assert.equal(await stationary.locator("#motion-ai-review").isVisible(),true);await stationary.locator("#proposal-discard-main").click();assert.equal(await stationary.locator("#dirty-state").textContent(),"Local motion scene");assert.deepEqual(stationErrors,[]);await stationary.close();
 // Dual-artwork Transform: use the existing verified fixture twice, exchange its two components.
 const transform=await context.newPage();transform.on("dialog",d=>d.accept());const transformErrors=[];transform.on("pageerror",e=>transformErrors.push(e.message));await transform.goto("http://127.0.0.1:8765/motion-assist.html");
 await transform.locator('[data-workspace="transform"]').click();
 await transform.locator("#transform-source-file").setInputFiles({name:"source.zip",mimeType:"application/zip",buffer:originalBytes});
 await transform.locator("#transform-source-layers input").first().waitFor();
 await transform.locator("#transform-target-file").setInputFiles({name:"target.zip",mimeType:"application/zip",buffer:originalBytes});
 await transform.locator("#transform-target-layers input").first().waitFor();
 await transform.locator("#transform-source-layers input").first().check();await transform.locator("#transform-target-layers input").nth(1).check();
 await transform.locator("#transform-add").click();await transform.locator("#transform-status").filter({hasText:"1 mapping(s) ready"}).waitFor();
 const startTransform=await transform.locator("#transform-canvas").evaluate(c=>c.toDataURL());
 await transform.locator("#transform-preview-background").selectOption("light");assert.equal(await transform.locator("#transform-preview-stage").evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(243, 239, 232)");assert.equal(await transform.locator("#transform-canvas").evaluate(c=>c.toDataURL()),startTransform);assert.equal(await transform.locator("#motion-preview-background").inputValue(),"checker");
 await transform.locator("#transform-scrub").fill("1500");
 const midTransform=await transform.locator("#transform-canvas").evaluate(c=>c.toDataURL());assert.notEqual(midTransform,startTransform);
 await transform.locator("#transform-scrub").fill("4000");assert.equal(await transform.locator("#transform-canvas").evaluate(c=>c.toDataURL()),startTransform);
 await transform.locator("#transform-undo").click();assert.equal(await transform.locator("#transform-mappings button").count(),0);
 await transform.locator("#transform-undo").click();await transform.locator("#transform-status").filter({hasText:"1 mapping(s) ready"}).waitFor();
 assert.equal(await transform.locator("#transform-source-layers canvas").count(),2);
 // Schedule an unmapped target reveal AFTER morph completion. Exact final artwork must remain unchanged.
 await transform.locator("#transform-event-layers input").first().check();
 await transform.locator("#transform-event-effect").selectOption("wipe-right");
 await transform.locator("#transform-event-start").fill("3.1");await transform.locator("#transform-event-length").fill(".6");
 await transform.locator("#transform-event-add").click();await transform.locator("#transform-status").filter({hasText:"1 reveal/exit event(s)"}).waitFor();
 await transform.locator("#transform-scrub").fill("3000");const preReveal=await transform.locator("#transform-canvas").evaluate(c=>c.toDataURL());assert.notEqual(preReveal,startTransform);
 await transform.locator("#transform-scrub").fill("3400");const duringReveal=await transform.locator("#transform-canvas").evaluate(c=>c.toDataURL());assert.notEqual(duringReveal,preReveal);
 await transform.locator("#transform-scrub").fill("4000");assert.equal(await transform.locator("#transform-canvas").evaluate(c=>c.toDataURL()),startTransform);
 assert.equal(await transform.locator("#transform-timeline button").count(),2);
 await transform.locator("#transform-duration").fill("5");await transform.locator("#transform-duration-apply").click();assert.equal(await transform.locator("#transform-scrub").getAttribute("max"),"5000");
 const savedTransform=transform.waitForEvent("download");await transform.locator("#transform-save").click();const transformBytes=await readFile(await (await savedTransform).path());
 assert.equal(JSON.parse(transformBytes.toString()).format,"inklith.motion-transform");assert.equal(JSON.parse(transformBytes.toString()).version,2);assert.equal(JSON.parse(transformBytes.toString()).events.length,1);
 await transform.locator("#transform-open-plan").setInputFiles({name:"transform.json",mimeType:"application/json",buffer:transformBytes});
 await transform.locator("#transform-status").filter({hasText:"1 mapping(s) ready"}).waitFor();
 await transform.locator('[data-workspace="direct"]').click();assert.equal(await transform.locator("#transform-preview").isVisible(),false);
 assert.deepEqual(transformErrors,[]);await transform.close();
 console.log("Motion Assist editor PASS: local ZIP, keyframe editing, rendered pixels, undo/redo, playback, sidecar reopen and phone width.");
 assert.deepEqual(errors,[]);console.log("Motion export browser PASS: actual ZIP download, CRCs, cropped PNG bounds, registered offsets, SVGs, exact reassembly and invalid range refusal.");
}finally{await browser.close();}

await import("./motion-correspondence.smoke.mjs");
