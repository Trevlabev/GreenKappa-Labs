import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdir,readFile} from "node:fs/promises";
const browser=await chromium.launch({headless:true,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 for(const [width,height] of [[1366,900],[820,1180],[390,844]]){
  const context=await browser.newContext({viewport:{width,height},isMobile:width<1000,hasTouch:width<1000,deviceScaleFactor:1,acceptDownloads:true});
  const page=await context.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/api/**",r=>r.fulfill({status:503,contentType:"application/json",body:'{"error":"Offline fixture"}'}));
  await page.goto("http://127.0.0.1:8765/index.html?experience=1");
  await page.locator("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached",timeout:30000});
  const open=async id=>page.locator("#"+id+" > summary").click();
  await page.locator('#experience-mode [data-destination="gallery"]').click();await page.locator("#experience-current-thumbnail svg").waitFor({state:"attached"});if(process.env.INKLITH_EVIDENCE_DIR&&width===1366)await page.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/0.87-current-artwork.png"});await page.locator('[data-destination="tattoo"]').click();assert.equal(await page.locator('[data-destination="tattoo"]').getAttribute("aria-current"),"page");assert.equal(await page.locator('#experience-mode [data-destination="gallery"]').getAttribute("aria-current"),"false");
  await page.locator("#native-uv-region-info").filter({hasText:"0/12 tattoos"}).waitFor({state:"attached",timeout:30000});
  assert.ok(await page.locator("#native-uv-preview").isVisible());
  assert.equal(await page.locator(".native-stage-toolbar").isVisible(),false);
  assert.equal(await page.locator("#studio-inspector").isVisible(),false);
  await page.locator('[data-direct-body-command="native-mode-orbit"]').click();assert.equal(await page.locator("#native-mode-orbit").getAttribute("aria-pressed"),"true");if(process.env.INKLITH_EVIDENCE_DIR&&width===1366)await page.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/0.87-body-tools.png"});
  await open("experience-body-camera");
  const camera=page.locator("#experience-body-camera");
  await camera.getByRole("group",{name:"Body region & pose"}).getByLabel("Focus area",{exact:true}).waitFor({state:"visible"});
  for(const label of ["Camera movement","Preset views","Zoom & fit"])await camera.getByRole("group",{name:label,exact:true}).waitFor({state:"visible"});
  assert.ok(await page.locator("#experience-body-camera #native-uv-region").isVisible());
  if(width===1366){
   const region=page.locator("#native-uv-region"),prior=await region.inputValue(),shortcut=camera.locator('[data-region-key="headneck"]');
   await shortcut.click();assert.equal(await region.inputValue(),"headneck");assert.equal(await shortcut.getAttribute("aria-pressed"),"true");
   await region.selectOption(prior);
   if(process.env.INKLITH_EVIDENCE_DIR)await page.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/body-region-picker.png"});
  }
  await page.locator('[data-body-command="native-mode-orbit"]').click();
  assert.equal(await page.locator("#native-mode-orbit").getAttribute("aria-pressed"),"true");
  await page.locator("#experience-body-layers").click();
  const png=await page.evaluate(()=>{const c=document.createElement("canvas");c.width=96;c.height=72;const g=c.getContext("2d");g.fillStyle="#8756c9";g.fillRect(0,0,96,72);return c.toDataURL().split(",")[1];});
  await page.locator("#native-uv-image").setInputFiles({name:"tattoo.png",mimeType:"image/png",buffer:Buffer.from(png,"base64")});
  await page.locator("#native-uv-list option").nth(1).waitFor({state:"attached",timeout:30000});
  const bend=page.locator("#native-bend");
  if(!await bend.isVisible())await open("experience-body-camera");
  const render=async angle=>{
   await bend.selectOption(String(angle));
   return page.evaluate(()=>{
    document.querySelector("#native-bend").dispatchEvent(new Event("change"));
    return document.querySelector("#native-uv-preview").toDataURL();
   });
  };
  const atlas=()=>page.locator("#native-uv-atlas").evaluate(c=>c.toDataURL());
  const rest=await render(0),ink=await atlas(),flex=await render(30);
  assert.ok(rest.length>5000 && flex!==rest && flex.length>5000);
  assert.ok(await atlas()===ink);
  assert.ok(await render(0)===rest);
  console.log(width,"native elbow flex, unchanged atlas, exact rest PASS");
  const half=await render(15);
  assert.ok(half!==rest&&half!==flex&&await atlas()===ink);
  assert.ok(await render(30)===flex);
  const save=async id=>{
   const pending=page.waitForEvent("download");
   await page.locator("#"+id).evaluate(e=>e.click());
   return readFile(await (await pending).path());
  };
  const exported=await save("native-uv-view-export");
  const delta=await page.evaluate(async pair=>{
   async function pixels(src){
    const im=new Image();im.src=src;await im.decode();
    const c=document.createElement("canvas");c.width=im.naturalWidth;c.height=im.naturalHeight;
    const g=c.getContext("2d");g.drawImage(im,0,0);
    return g.getImageData(0,0,c.width,c.height).data;
   }
   const [a,b]=await Promise.all(pair.map(pixels));
   return a.length===b.length?a.reduce((n,x,i)=>n+(x!==b[i]),0):-1;
  },[flex,"data:image/png;base64,"+exported.toString("base64")]);
  assert.equal(delta,0,"decoded PNG differs from pose");
  const saved=await save("native-uv-save");
  page.once("dialog",d=>d.accept());
  await page.locator("#native-uv-import").setInputFiles({name:"restore.json",mimeType:"application/json",buffer:saved});
  await page.locator("#native-uv-status").filter({hasText:"Surface layout restored"}).waitFor({state:"attached"});
  assert.equal(await bend.inputValue(),"0");
  assert.deepEqual(JSON.parse(await save("native-uv-save")),JSON.parse(saved));
  assert.ok(await atlas()===ink);
  assert.ok(await render(30)===flex,"restored pose differs");
  assert.ok(await render(0)===rest);
  console.log(width,"native layout reopen, rest UV and pose PNG PASS");
  if(width===1366){await context.close();continue;}
  await page.locator('[data-body-command="native-mode-orbit"]').click();
  if(!await page.locator("#native-uv-duplicate").isVisible())await page.locator("#experience-body-layers").click();
  await page.locator("#native-uv-list").selectOption({index:1});
  await page.locator("#native-uv-duplicate").click();
  await page.locator("#native-uv-list option").nth(2).waitFor({state:"attached",timeout:30000});
  await open("experience-body-tattoo");
  for(const label of ["Add artwork","Place & reshape"])await page.locator("#experience-body-tattoo").getByRole("group",{name:label,exact:true}).waitFor({state:"visible"});
  const resize=page.locator('[data-body-command="native-mode-stretch"]');assert.equal((await resize.textContent()).trim(),"Resize");assert.equal((await page.locator("#native-mode-stretch").textContent()).trim(),"Resize");await resize.click();assert.equal(await page.locator("#native-mode-stretch").getAttribute("aria-pressed"),"true");
  await open("experience-body-tattoo");await page.locator('[data-body-command="native-mode-rotate"]').click();
  assert.equal(await page.locator("#native-mode-rotate").getAttribute("aria-pressed"),"true");
  await open("experience-body-tattoo");await page.locator("#experience-body-tattoo button").filter({hasText:"Size & rotation"}).click();
  await page.locator("#native-uv-width").fill("3.5");await page.locator("#native-uv-width").press("Tab");
  assert.ok(Math.abs(Number(await page.locator("#native-uv-width").inputValue())-3.5)<.02);
  await page.locator("#native-rotate-cw").click();
  // Audit IKX-06: rotate placed artwork with controls open; keep the preview and controls side by side.
  if(width===390){
   const selected=await page.locator("#native-uv-list").inputValue(),size=await page.locator("#native-uv-width").inputValue();
   await page.setViewportSize({width:844,height:390});await page.locator("#studio-inspector").waitFor({state:"visible"});
   await page.waitForFunction(()=>{const w=document.querySelector(".workspace").getBoundingClientRect(),p=document.querySelector("#studio-inspector").getBoundingClientRect();return w.right<=p.left+1&&p.width>0;});
   const inspector=await page.locator("#studio-inspector").boundingBox(),preview=await page.locator("#native-uv-preview").boundingBox(),workspace=await page.locator(".workspace").boundingBox();
   assert.ok(inspector&&preview&&workspace&&preview.height>80&&workspace.x+workspace.width<=inspector.x+1,"short landscape must dock controls without obscuring the anatomy preview");
   assert.ok(await page.locator("#native-uv-preview").evaluate(el=>{const r=el.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el;}),"preview center is reachable");
   await page.locator("#inspector-toggle").click();await page.locator("#studio-inspector").waitFor({state:"hidden"});assert.ok((await page.locator(".workspace").boundingBox()).width>=workspace.width);
   await page.locator("#experience-body-layers").click();await page.setViewportSize({width,height});
   assert.equal(await page.locator("#native-uv-list").inputValue(),selected);assert.equal(await page.locator("#native-uv-width").inputValue(),size);
  }
  await open("experience-body-more");
  const outputs=page.locator("#experience-body-more").getByRole("group",{name:"Save & export",exact:true});
  await outputs.getByRole("button",{name:"Save placement layout",exact:true}).waitFor({state:"visible"});
  const download=page.waitForEvent("download");await page.locator('[data-body-command="native-uv-save"]').click();
  const layout=JSON.parse(await readFile(await (await download).path(),"utf8"));assert.equal(layout.format,"inklith.anatomy-layout");assert.equal(layout.placements.length,2);

  // IKX-13 diagnostic: one actual tap on the experience capture command must create one placement.
  await open("experience-body-tattoo");await page.locator('[data-body-command="native-uv-capture"]').tap();
  await page.locator("#native-uv-list option").nth(3).waitFor({state:"attached",timeout:30000});
  assert.equal(await page.locator("#native-uv-list option").count(),4);
  await open("experience-body-more");const capturedDownload=page.waitForEvent("download");await page.locator('[data-body-command="native-uv-save"]').click();
  const captured=JSON.parse(await readFile(await (await capturedDownload).path(),"utf8"));assert.equal(captured.placements.length,3);
  assert.deepEqual(captured.placements.slice(0,2),layout.placements);assert.equal(new Set(captured.placements.map(p=>p.id)).size,3);
  await open("experience-body-more");await page.locator('[data-body-command="native-undo"]').click();
  const captureDeadline=Date.now()+30000;
  while(await page.locator("#native-uv-list option").count()!==3&&Date.now()<captureDeadline)await new Promise(r=>setTimeout(r,50));
  assert.equal(await page.locator("#native-uv-list option").count(),3);
  await open("experience-body-more");const undoDownload=page.waitForEvent("download");await page.locator('[data-body-command="native-uv-save"]').click();
  assert.deepEqual(JSON.parse(await readFile(await (await undoDownload).path(),"utf8")),layout);
  console.log("IKX-13 diagnostic: one capture tap, one independent placement, one undo PASS");

  await open("experience-body-more");await page.locator("#experience-body-more button").filter({hasText:"Photo mockup"}).click();
  assert.equal(await page.locator("body").getAttribute("data-active-panel"),"placement");
  assert.ok(await page.locator("#experience-photo-back").isVisible());
  await page.locator("#experience-photo-back").click();
  assert.equal(await page.locator("body").getAttribute("data-active-panel"),"body3d");
  await mkdir("/tmp/inklith-body-touch",{recursive:true});await page.screenshot({path:"/tmp/inklith-body-touch/experience-"+width+".png"});
  await page.locator(".account-menu > summary").click();await page.locator("#experience-toggle").click();
  assert.ok(await page.locator(".native-stage-toolbar").isVisible());assert.ok(await page.locator('[data-panel="body3d"] #native-uv-region').count()===1);
  assert.deepEqual(errors,[]);console.log("Body experience "+width+"x"+height+" passed");await context.close();
 }
}finally{await browser.close();}

await import("./bilateral-elbow.smoke.mjs");
