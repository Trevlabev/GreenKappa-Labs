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
  // Once each real download route is proven, check repeated exports at the
  // download boundary without relying on host Chromium's repeated-download policy.
  const repeatGLB=async()=>{
   await page.evaluate(()=>{
    delete window.__geometryExportBytes;
    const create=URL.createObjectURL;
    let output=null;
    URL.createObjectURL=function(value){
     const url=create.call(this,value);
     if(value instanceof Blob&&value.type==="model/gltf-binary")output={url,value};
     return url;
    };
    const capture=event=>{
     const anchor=event.target.closest?.('a[download][href^="blob:"]');
     if(!anchor||output?.url!==anchor.href)return;
     event.preventDefault();
     URL.createObjectURL=create;
     document.removeEventListener("click",capture,true);
     window.__geometryExportBytes=output.value.arrayBuffer().then(bytes=>Array.from(new Uint8Array(bytes)));
    };
    document.addEventListener("click",capture,true);
   });
   await click("#procedural-geometry-glb");
   const bytes=await page.evaluate(async()=>{
    if(!window.__geometryExportBytes)throw Error("Export did not create a downloadable Blob.");
    const bytes=await window.__geometryExportBytes;
    delete window.__geometryExportBytes;
    return bytes;
   });
   return Buffer.from(bytes);
  };
  for(const family of families){
   await at('.ik-geometry-choice[data-family="'+family+'"]').click();assert.equal(await at("#procedural-geometry-family").inputValue(),family);assert.ok(await at('.ik-geometry-choice[data-family="'+family+'"] canvas').evaluate(c=>c.getContext("2d").getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v>0)));if(process.env.INKLITH_EVIDENCE_DIR&&name==="desktop"&&family==="gear"){await at(".ik-geometry-choices").scrollIntoViewIfNeeded();await page.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/0.87-geometry-picker.png"});}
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
  if(name==="desktop"){
   page.on("dialog",d=>d.accept());
   await at("#import-svg").setInputFiles({name:"extrusion-fixture.svg",mimeType:"image/svg+xml",buffer:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><g transform="translate(2 3) scale(2 1)"><rect data-vf-label="Fixture plate" x="10" y="10" width="20" height="40" fill="#aa3377"/><circle data-vf-label="Fixture curve" cx="30" cy="30" r="8" fill="#cc4488"/></g></svg>')});
   await at('#stage [data-vf-label="Fixture plate"]').waitFor({state:"attached"});
   await at("#regions").evaluate((el,label)=>{el.value=[...el.options].find(o=>o.textContent===label).value;el.dispatchEvent(new Event("change",{bubbles:true}));},"Fixture plate");
   await at("#procedural-geometry-family").selectOption("artwork-extrusion");
   const source=await snapshot();
   await click("#procedural-geometry-build");
   await status.filter({hasText:"closed solid"}).waitFor({state:"visible"});
   const glb=await grab("#procedural-geometry-glb"),asset=JSON.parse(await grab("#procedural-geometry-source"));
   assert.equal(glb.toString("utf8",0,4),"glTF");
   assert.equal(asset.recipe.family,"artwork-extrusion");
   assert.equal(asset.provenance,"extruded-from-planar-outline");
   assert.equal(asset.report.boundaryEdgeCount,0);
   for(const [i,span] of [.2,.02,.2].entries())assert.ok(Math.abs(asset.report.bounds[i][1]-asset.report.bounds[i][0]-span)<1e-10);
   assert.equal(await snapshot(),source);
   await at("#regions").evaluate((el,label)=>{el.value=[...el.options].find(o=>o.textContent===label).value;el.dispatchEvent(new Event("change",{bubbles:true}));},"Fixture curve");
   assert.equal(await at("#procedural-geometry-glb").isDisabled(),true);
   await click("#procedural-geometry-build");
   await status.filter({hasText:"straight-edged outline"}).waitFor({state:"visible"});
   assert.equal(await at("#procedural-geometry-glb").isDisabled(),true);
   assert.deepEqual(errors,[]);
   console.log("Selected source extrusion, parent scale, actual GLB download, preserved SVG and unsupported curve PASS");
  }
  if(name!=="tablet"){
   await at("#procedural-geometry-family").selectOption("linked-assembly");
   await click("#procedural-assembly-example");
   const field=at("#procedural-assembly-recipe"),recipe=await field.inputValue(),svg=await snapshot();
   await click("#procedural-geometry-build");
   await status.filter({hasText:"3 linked parts"}).waitFor({state:"visible"});
   assert.ok(await at("#procedural-geometry-preview").evaluate(c=>c.getContext("2d").getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v)));
   const glb=await grab("#procedural-geometry-glb"), decoded=JSON.parse(glb.toString("utf8",20,20+glb.readUInt32LE(12)));
   assert.deepEqual(decoded.nodes.map(n=>[n.name,n.children??[]]),[["base",[1]],["stem",[2]],["head",[]]]);
   assert.deepEqual(JSON.parse(await grab("#procedural-geometry-source")),JSON.parse(recipe));
   if(name==="desktop"){
    await at("#procedural-pose-part").selectOption("stem");
    await at("#procedural-pose-axis").selectOption("z");
    await at("#procedural-pose-degrees").fill("45");
    await click("#procedural-pose-preview");
    await status.filter({hasText:"Pose: stem at 45° on Z"}).waitFor({state:"visible"});
    const posed=await grab("#procedural-geometry-glb"),nodes=JSON.parse(posed.toString("utf8",20,20+posed.readUInt32LE(12))).nodes;
    assert.deepEqual(nodes[0],decoded.nodes[0]);assert.notDeepEqual(nodes[1].rotation,decoded.nodes[1].rotation);
    assert.deepEqual(JSON.parse(await grab("#procedural-geometry-source")),JSON.parse(recipe));
    await at("#procedural-pose-degrees").fill("60");
    assert.equal(await at("#procedural-geometry-glb").isDisabled(),true);
    await click("#procedural-pose-rest");
    await status.filter({hasText:"3 linked parts"}).waitFor({state:"visible"});
    assert.deepEqual(await repeatGLB(),glb);
    console.log("Desktop assembly pose: targeted rotation, stale export cleared, rest GLB exact, source recipe immutable PASS");
   }
   if(name==="desktop"){
    await at("#procedural-assembly-base-width").fill(".42");
    await at("#procedural-assembly-base-depth").fill(".06");
    await click("#procedural-assembly-from-outline"); // Fixture curve still selected: reject without destroying the current recipe.
    await status.filter({hasText:"straight-edged outline"}).waitFor({state:"visible"});
    assert.equal(await field.inputValue(),recipe);
    await at("#regions").evaluate(el=>{el.value=[...el.options].find(o=>o.textContent==="Fixture plate").value;el.dispatchEvent(new Event("change",{bubbles:true}));});
    const drawing=await snapshot();
    await click("#procedural-assembly-from-outline");
    await status.filter({hasText:"3 linked parts"}).waitFor({state:"visible"});
    const generated=JSON.parse(await field.inputValue());
    assert.equal(generated.parts[0].recipe.family,"artwork-extrusion");assert.equal(generated.parts[0].recipe.parameters.depth,.06);
    const outlineGLB=await repeatGLB(),scene=JSON.parse(outlineGLB.toString("utf8",20,20+outlineGLB.readUInt32LE(12)));
    assert.equal(scene.nodes[0].extras.provenance,"extruded-from-planar-outline");assert.deepEqual(scene.nodes[0].children,[1]);
    assert.equal(await snapshot(),drawing);
    await at("#regions").evaluate(el=>{el.value=[...el.options].find(o=>o.textContent==="Fixture curve").value;el.dispatchEvent(new Event("change",{bubbles:true}));});
    assert.equal(await snapshot(),svg);
    console.log("Selected outline to linked assembly: one action, original drawing unchanged, unsafe replacement refused PASS");
   }
   const edit=JSON.parse(recipe);edit.parts[2].recipe.parameters.radius=.22;
   await field.fill(JSON.stringify(edit));assert.equal(await at("#procedural-geometry-glb").isDisabled(),true);
   await click("#procedural-geometry-build");await status.filter({hasText:"3 linked parts"}).waitFor({state:"visible"});
   assert.notDeepEqual(await repeatGLB(),glb);
   await field.fill("{");await click("#procedural-geometry-build");
   await status.filter({hasText:"Invalid assembly recipe"}).waitFor({state:"visible"});
   assert.equal(await at("#procedural-geometry-glb").isDisabled(),true);
   assert.equal(await snapshot(),svg);assert.deepEqual(errors,[]);
   console.log(name+" linked assembly: preview, editable recipe, named GLB hierarchy, rejected invalid input, original artwork unchanged PASS");
  }
  console.log(name+" geometry preview, six-family matrix, real downloads, invalidation and cancel PASS");
  await page.close();
 }
}finally{await browser.close();}

await import("./section-loft.smoke.mjs");

await import("./geometry-motion.smoke.mjs");
