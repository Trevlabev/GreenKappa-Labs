// Licensed-free synthetic artwork, real Illustration export, Motion import and exact sidecar reopen.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const browser=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{})});
const origin=process.env.INKLITH_TEST_ORIGIN||"http://127.0.0.1:8765";
try{
 const context=await browser.newContext({viewport:{width:1366,height:900},acceptDownloads:true});
 const page=await context.newPage(),editor=await context.newPage(),errors=[];
 for(const p of [page,editor]){p.on("pageerror",e=>errors.push(e.message));p.on("dialog",d=>d.accept());await p.route("**/api/**",r=>r.fulfill({status:503,json:{error:"Offline fixture"}}));}
 editor.setDefaultTimeout(12000);
 const next=await page.goto(origin+"/index.html?experience=0");
 assert.ok(next?.ok());
 await page.locator("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 const registry={version:2,groups:[
  {id:"soi-hand-left",parentId:null,kind:"other",name:"Hand",members:["vf-left-one","vf-left-two"]},
  {id:"soi-hand-right",parentId:null,kind:"other",name:"Hand",members:["vf-right-one","vf-right-two"]},
  {id:"soi-star",parentId:null,kind:"other",name:"Star",members:["vf-star"]}
 ]};
 const parts=[["left-one",10,10],["right-one",70,10],["left-two",10,34],["right-two",70,34],["star",48,73]];
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" data-vf-logical-groups='${JSON.stringify(registry)}'>${parts.map(([id,x,y],i)=>`<rect id="vf-${id}" data-vf-label="${id}" x="${x}" y="${y}" width="13" height="15" fill="${i%2?"#527bd5":"#d45b4f"}"/>`).join("")}</svg>`;
 await page.locator("#import-project").setInputFiles({name:"source.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,id:"vf-motion-source",name:"Source identity test",svg,effects:{}}))});
 await page.locator("#stage #vf-left-one").waitFor({state:"attached"});
 await page.locator('.workspaces button[data-workspace="studio"]').click();
 await page.locator('.tabs button[data-tab="layers"]').click();
 await page.locator("#layer-artistic-objects > summary").click();
 await page.locator("#logical-group").selectOption("soi-hand-left");
 await page.locator("#logical-edit > summary").click();
 await page.locator("#logical-edit-channel").selectOption("move");
 await page.locator("#logical-edit-x").fill("12");
 await page.locator("#logical-edit-preview").click();
 await page.locator("#logical-edit-apply").click();
 assert.equal(await page.locator("#stage #vf-left-one").getAttribute("transform"),"matrix(1 0 0 1 12 0)");
 assert.equal(await page.locator("#stage #vf-right-one").getAttribute("transform"),null);
 await page.locator('.workspaces button[data-workspace="production"]').click();
 await page.locator('.tabs button[data-tab="export"]').click();
 await page.locator("#motion-edge").selectOption("750");
 async function download(tab,id){
  if(id==="#save-scene"){
   const launcher=tab.locator("#motion-file-menu > summary");
   if(!await launcher.evaluate(e=>e.parentElement.open))await launcher.click();
  }
  const got=tab.waitForEvent("download");await tab.locator(id).click();
  return readFile(await (await got).path());
 }
 const pkg=await download(page,"#export-motion");
 await editor.goto(origin+"/motion-assist.html");
 const el=id=>editor.locator("#"+id),workspace=id=>editor.locator(`#motion-workspaces [data-workspace="${id}"]`).click();
 const openArtwork=async()=>{await el("package-file").setInputFiles({name:"source.zip",mimeType:"application/zip",buffer:pkg});await el("motion-notice").filter({hasText:"Artwork verified against master"}).waitFor();};
 await openArtwork();
 const save=async()=>JSON.parse(await download(editor,"#save-scene"));
 const initial=await save();
 assert.equal(initial.objects.length,5);
 // 100 artboard units map to 750 raster pixels; allow for the existing crop pad.
 assert.ok(Math.abs(initial.objects[0].origin[0]-165)<=2,"moved 22-unit x-position remains registered");
 assert.ok(Math.abs(initial.objects[1].origin[0]-525)<=2,"unrelated x-position stays registered");
 await workspace("relationships");await el("art-intelligence > summary").click();
 for(const [layer,objectId] of [["layer-00001","soi-hand-left"],["layer-00002","soi-hand-right"],["layer-00005","soi-star"]]){
  await el("art-target").selectOption(layer);
  assert.match(await el("source-family-detail").textContent(),new RegExp(objectId));
  await el("source-family-apply").click();
  assert.match(await el("source-family-detail").textContent(),/Approved source object/);
  assert.equal(await el("art-family").evaluate(e=>e.readOnly),true);
 }
 const approved=await save();assert.deepEqual(approved.objects,initial.objects);
 assert.deepEqual(approved.artwork.layers.map(a=>a.sourceObjectId),["soi-hand-left","soi-hand-right","soi-hand-left","soi-hand-right","soi-star"]);
 await el("art-target").selectOption("layer-00001");
 await el("anchor-x").fill("25");await el("anchor-y").fill("70");await el("art-set-pivot").click();
 const withPivot=await save();
 assert.deepEqual(withPivot.objects[0].pivot,[initial.objects[0].asset.width*.25,initial.objects[0].asset.height*.7]);
 await el("link-panel > summary").click();
 await el("link-follower").selectOption("layer-00003");await el("link-leader").selectOption("layer-00001");
 await el("link-mode").selectOption("attach");await el("link-family").click();
 const linked=await save();assert.deepEqual(linked.links.items.map(x=>x.follower),["layer-00003"]);
 await editor.reload();await openArtwork();
 const file=scene=>({name:"source.motion.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(scene))});
 const forged=structuredClone(linked);forged.artwork.layers[0].sourceObjectId="soi-hand-right";
 await el("scene-file").setInputFiles(file(forged));
 await el("motion-notice").filter({hasText:"artwork package registration"}).waitFor();
 await el("scene-file").setInputFiles(file(linked));
 await el("motion-notice").filter({hasText:"Motion scene restored"}).waitFor();
 assert.deepEqual(await save(),linked);
 assert.deepEqual(errors,[]);
 console.log("Moved illustration, exact registration, two same-name source objects + singleton, scoped linkage, pivot/reopen and mismatched source refusal PASS");
}finally{await browser.close();}
