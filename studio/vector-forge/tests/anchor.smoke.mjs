import {chromium} from "playwright";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const browser=await chromium.launch({headless:true});
try{
 const context=await browser.newContext({viewport:{width:1366,height:900},acceptDownloads:true});
 const page=await context.newPage(),errors=[];
 page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
 await page.route("**/api/**",r=>r.fulfill({status:503,contentType:"application/json",body:'{"error":"Offline fixture"}'}));
 await page.goto("http://127.0.0.1:8765/?experience=0");
 await page.locator("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 await page.locator('.workspaces button[data-workspace="library"]').click();
 const svg=await readFile(new URL("../worker/public/brand/01-brand/folded-nib-transparent.svg",import.meta.url),"utf8");
 const reg={version:2,groups:[{id:"soi-nib",parentId:null,kind:"other",name:"Nib",members:["vf-part1","vf-part2"]}]};
 let n=0;
 const art=svg.replace("<svg ",`<svg data-vf-logical-groups='${JSON.stringify(reg)}' `).replaceAll("<path ",()=>`<path id="vf-part${++n}" `);
 const project={version:1,id:"vf-nib",name:"Nib",svg:art,effects:{}};
 await page.locator("#import-project").setInputFiles({name:"nib.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(project))});
 await page.locator("#stage #vf-part1").waitFor({state:"attached",timeout:5000});
 await page.locator('.workspaces button[data-workspace="production"]').click();
 await page.locator('.tabs button[data-tab="export"]').click();
 await page.locator("#motion-edge").selectOption("1000");await page.locator("#motion-svg").check();
 const take=async (tab,id)=>{
  const menu=tab.locator("#motion-file-menu > summary");
  if(id==="#save-scene"&&!await menu.evaluate(e=>e.parentElement.open)) await menu.click();
  const done=tab.waitForEvent("download");await tab.locator(id).click();
  if(id==="#save-scene")assert.equal(await menu.evaluate(e=>!e.parentElement.open&&e===document.activeElement),true);
  return readFile(await (await done).path());
 };
 const originalBytes=await take(page,"#export-motion");
 const editor=await context.newPage();editor.on("dialog",d=>d.accept());editor.on("pageerror",e=>console.log(e.message));editor.setDefaultTimeout(8000);
 await editor.goto("http://127.0.0.1:8765/motion-assist.html");
 await editor.locator("#package-file").setInputFiles({name:"fixture.zip",mimeType:"application/zip",buffer:originalBytes});
 await editor.locator("#motion-notice").filter({hasText:"Artwork verified against master"}).waitFor({timeout:30000});
 assert.equal(await editor.locator("#object option").count(),2);
 const el=id=>editor.locator("#"+id),workspace=name=>editor.locator('[data-workspace="'+name+'"]').click();
 const save=async()=>JSON.parse(await take(editor,"#save-scene"));
 await workspace("relationships");await el("art-intelligence summary").click();
 const id="layer-00001";
 await el("art-target").selectOption(id);
 const initial=await save();
 assert.ok(await el("source-family-review").isVisible());
 assert.match(await el("source-family-detail").textContent(),/soi-nib.*vf-part1.*vf-part2/);
 await el("source-family-apply").click();
 const tagged=await save();
 assert.deepEqual(tagged.artwork.layers.map(a=>a.family),["Nib","Nib"]);
 assert.deepEqual(tagged.objects,initial.objects);
 await el("undo-motion").click();assert.deepEqual(await save(),initial);
 await el("redo-motion").click();assert.deepEqual(await save(),tagged);
 console.log("SOI membership approval, one undo, no parenting PASS");
 const box=await el("anchor-preview").boundingBox();
 await el("anchor-preview").click({position:{x:box.width*.25,y:box.height*.7}});
 assert.ok(Math.abs(Number(await el("anchor-x").inputValue())-25)<2);
 await el("anchor-x").fill("25");await el("anchor-y").fill("70");
 await el("art-set-pivot").click();
 const edited=await save(),obj=edited.objects.find(o=>o.id===id);
 assert.deepEqual(obj.pivot,[obj.asset.width*.25,obj.asset.height*.7]);
 await el("undo-motion").click();assert.deepEqual(await save(),tagged);
 await el("redo-motion").click();assert.deepEqual(await save(),edited);
 console.log("registered pivot and undo/redo PASS");
 await workspace("advanced");await el("advanced-motion summary").click();
 await el("object").selectOption(id);await el("channel").selectOption("rotation");
 for(const [time,value] of [[0,0],[1000,34],[2000,0]]){
  await el("key-time").fill(String(time));await el("key-value").fill(String(value));await el("set-key").click();
 }
 await workspace("relationships");
 await el("link-panel > summary").click();
 await el("link-follower").selectOption("layer-00002");
 await el("link-leader").selectOption(id);
 await el("link-mode").selectOption("attach");
 await el("link-family").click();
 await el("motion-notice").filter({hasText:"Semantic family linked"}).waitFor();
 await el("play").click();
 const sidecar=await take(editor,"#save-scene");
 const [link]=JSON.parse(sidecar).links.items;
 assert.deepEqual([link.leader,link.follower,link.mode],[id,"layer-00002","attach"]);
 console.log("explicit family articulation PASS");
 assert.equal(JSON.parse(sidecar).tracks[0].keys.length,3);
 await editor.reload();
 await el("package-file").setInputFiles({name:"nib.zip",mimeType:"application/zip",buffer:originalBytes});
 await el("motion-notice").filter({hasText:"Artwork verified against master"}).waitFor();
 await el("scene-file").setInputFiles({name:"nib.motion.json",mimeType:"application/json",buffer:sidecar});
 await el("motion-notice").filter({hasText:"Motion scene restored"}).waitFor();
 assert.deepEqual(await save(),JSON.parse(sidecar));
 console.log("source package and editable tracks after fresh reopen PASS");
 await workspace("export");await el("export-format").selectOption("gif");await el("video-background").selectOption("transparent");await el("export-video").click();
 await el("export-result").waitFor({state:"visible",timeout:60000});
 const gif=await take(editor,"#export-download");
 assert.equal(gif.subarray(0,3).toString(),"GIF");
 const {writeFile}=await import("node:fs/promises");
 const masks=await editor.evaluate(async({pkg,scene})=>{
  const {openMotionPackage}=await import("/motion-preview.mjs");
  const {frameSchedule}=await import("/motion-frame-export.mjs");
  const session=await openMotionPackage(Uint8Array.from(atob(pkg),c=>c.charCodeAt(0)));
  try{
   const renderer=session.renderer(scene),c=document.createElement("canvas"),hashes=[];
   c.width=456;c.height=480;
   const ctx=c.getContext("2d",{willReadFrequently:true});
   for(const f of frameSchedule(scene.durationMs,12)){
    renderer.render(c,f.ms);
    const rgba=ctx.getImageData(0,0,c.width,c.height).data,mask=new Uint8Array(c.width*c.height);
    for(let i=0;i<mask.length;i++)mask[i]=rgba[4*i+3]<128?0:255;
    hashes.push([...new Uint8Array(await crypto.subtle.digest("SHA-256",mask))].map(v=>v.toString(16).padStart(2,"0")).join(""));
   }
   return hashes;
  }finally{session.dispose()}
 },{pkg:originalBytes.toString("base64"),scene:JSON.parse(sidecar)});
 await writeFile("/tmp/masks.json",JSON.stringify(masks));
 await el("export-format").selectOption("auto");
 assert.equal(await el("video-background").inputValue(),"#141417");
 for(const [name,data] of Object.entries({"nib.gif":gif,"nib.motion.json":sidecar,"nib.zip":originalBytes}))await writeFile("/tmp/"+name,data);
 assert.deepEqual(errors,[]);console.log("GIF download PASS");
}finally{await browser.close()}

await import("./motion-source-identity.smoke.mjs");
