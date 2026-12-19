import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdir} from "node:fs/promises";
const browser=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox"]});
const cases=[["desktop",1366,900,false,["plate","gear"]],["phone",390,844,true,["crystal","cylinder"]],["tablet",820,1180,true,["torus","vessel"]]];
try{
 for(const [name,width,height,touch,families] of cases){
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch}),errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/api/**",r=>r.fulfill({json:{}}));
  await page.goto("http://127.0.0.1:8765/index.html?experience=0");
  const at=s=>page.locator(s),click=s=>at(s).click(),status=at("#procedural-geometry-status");
  await at("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
  await click('.workspaces button[data-workspace="studio"]');
  if(width<=600)await click('#phone-sheet [data-sheet="split"]');
  else if(touch&&await at("#mobile-controls").getAttribute("aria-expanded")==="false")await click("#mobile-controls");
  await click('.tabs button[data-tab="geometry"]');
  if(width<=600)await click('#phone-sheet [data-sheet="split"]');
  const module=at('[data-panel="geometry"] details.inspector-module').filter({has:at("summary").filter({hasText:"Shape construction studies"})});
  if(!await module.evaluate(e=>e.open))await module.locator(":scope > summary").click();
  await click("#procedural-geometry > summary");
  const snapshot=()=>at("#stage svg").evaluate(el=>el.outerHTML),before=await snapshot();
  const grab=async id=>{const wait=page.waitForEvent("download");await click(id);const d=await wait;if(process.env.INKLITH_GEOMETRY_EVIDENCE){await mkdir(process.env.INKLITH_GEOMETRY_EVIDENCE,{recursive:true});await d.saveAs(process.env.INKLITH_GEOMETRY_EVIDENCE+"/"+d.suggestedFilename());}const bytes=[];for await(const b of await d.createReadStream())bytes.push(b);return Buffer.concat(bytes);};
  for(const family of families){
   await at("#procedural-geometry-family").selectOption(family);
   await click("#procedural-geometry-build");
   await status.filter({hasText:"closed solid"}).waitFor({state:"visible"});
   assert.ok(await at("#procedural-geometry-preview").evaluate(c=>c.getContext("2d").getImageData(0,0,c.width,c.height).data.some((x,i)=>i%4===3&&x)));
   const glb=await grab("#procedural-geometry-glb"),object=JSON.parse(await grab("#procedural-geometry-source"));
   assert.equal(glb.toString("utf8",0,4),"glTF");assert.equal(glb.readUInt32LE(8),glb.length);assert.equal(object.recipe.family,family);
   assert.ok(object.report.valid&&object.mesh.faces.length===object.report.faceCount);
   assert.equal(await snapshot(),before);
  }
  const parameter=at("#procedural-geometry-parameters input").first();
  await parameter.fill("9999");assert.equal(await at("#procedural-geometry-glb").isDisabled(),true);
  await click("#procedural-geometry-build");await status.filter({hasText:"Unsupported parameters"}).waitFor({state:"visible"});
  await at("#procedural-geometry-family").selectOption("plate");
  await page.evaluate(()=>{document.querySelector("#procedural-geometry-build").click();document.querySelector("#procedural-geometry-cancel").click();});
  await status.filter({hasText:"Build cancelled"}).waitFor({state:"visible"});
  assert.equal(await at("#procedural-geometry-glb").isDisabled(),true);
  assert.equal(await snapshot(),before);assert.deepEqual(errors,[]);
  console.log(name+" geometry preview, six-family matrix, real downloads, invalidation and cancel PASS");
  await page.close();
 }
}finally{await browser.close();}
