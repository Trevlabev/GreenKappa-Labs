import {chromium} from "playwright";
import assert from "node:assert/strict";
import {readFile,writeFile} from "node:fs/promises";
import {readMotionZip} from "../motion-preview.mjs";
const b=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const dir=process.env.INKLITH_EVIDENCE_DIR;
try{
 const p=await b.newPage({viewport:{width:1440,height:900},acceptDownloads:true,hasTouch:true}),$=s=>p.locator(s),errors=[],requests=[];
 p.on("pageerror",e=>errors.push(e.message));p.on("dialog",d=>d.accept());await p.route("**/api/**",r=>{if(r.request().method()!=="GET")requests.push(r.request().url());return r.fulfill({status:503,json:{error:"Offline fixture"}});});
 const ready=()=>$("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"}),grab=async id=>{const dl=p.waitForEvent("download",{timeout:60000});await $(id).click();return readFile(await(await dl.catch(async e=>{console.error("Download failed",id,await $("#fitted-print-feedback").textContent(),await $("#native-uv-status").textContent(),errors);throw e;})).path());};
 await p.goto("http://127.0.0.1:8765/?experience=1");await ready();
 const svg=await readFile(new URL("fixtures/beta-botanical-moth.svg",import.meta.url),"utf8");await $("#import-project").setInputFiles({name:"moth.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,id:"vf-desk-moth",name:"Botanical moth",svg,effects:{}}))});await $('[data-destination="illustrate"]').click();
 const original=await $("#stage svg").evaluate(e=>e.outerHTML);
 for(const [w,h] of [[1920,1080],[1440,900],[1024,768],[768,1024],[390,844],[360,800]]){
  await p.setViewportSize({width:w,height:h});await p.waitForTimeout(160);const entry=$("#experience-destination-geometry");await entry.waitFor({state:"visible"});const box=await entry.boundingBox();assert.ok(box.width>=44&&box.height>=44&&box.x>=0&&box.x+box.width<=w+1&&box.y+box.height<=h+1,JSON.stringify({w,h,box}));
  assert.equal(await $("#experience-artist-task-tools [data-studio-destination]").count(),1);
  assert.equal(await $("#geometry-reimagine-convert").isVisible(),false);if(dir)await p.screenshot({path:dir+"/final-illustrate-"+w+".png"});
 }
 await $("#experience-destination-geometry").click();await $("#geometry-feature-guide").waitFor({state:"visible"});assert.equal(await $("#geometry-reimagine-convert").isVisible(),true);assert.equal(await $("#geometry-quick-convert").isVisible(),false);assert.equal(await $("#geometry-plan-provider").isVisible(),false);
 assert.equal(await $("#geometry-plan-provider").isChecked(),false);if(dir)await p.screenshot({path:dir+"/final-geometry-360.png"});
 await $("#geometry-method-options > summary").click();assert.ok(await $("#geometry-quick-convert").isVisible()&&await $("#geometry-plan-convert").isVisible());await $("#geometry-method-options > summary").click();
 await $("#geometry-other-workflows > summary").click();assert.equal(await $('[data-geometry-shortcut="geometry-project-studies"]').isVisible(),true);await $("#geometry-other-workflows > summary").click();
 await $("#geometry-reimagine-convert").click();await $("#geometry-large-preview").waitFor({state:"visible",timeout:60000});const summary=await $("#geometry-large-quick-status").textContent();assert.match(summary,/11 genuine editable 3D components/);assert.equal(await $("#stage svg").evaluate(e=>e.outerHTML),original);
 const cv=$("#geometry-large-canvas"),front=await cv.evaluate(c=>c.toDataURL());await $('[data-view="90,0"]').click();assert.notEqual(await cv.evaluate(c=>c.toDataURL()),front);assert.equal(await $("#geometry-large-yaw").isVisible(),false);await $(".geometry-camera-settings > summary").click();assert.equal(await $("#geometry-large-yaw").isVisible(),true);await $("#geometry-large-lighting").selectOption("clay");await $(".geometry-camera-settings > summary").click();
 await $('[data-view="35,15"]').click();await $(".geometry-camera-settings > summary").click();await $("#geometry-large-lighting").selectOption("studio");await $(".geometry-camera-settings > summary").click();
 if(dir)await p.screenshot({path:dir+"/final-model-360.png"});await $(".geometry-export-options > summary").click();const glb=await grab("#geometry-large-download"),recipe=JSON.parse(await grab("#geometry-large-editable"));assert.equal(JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12))).meshes.length,recipe.parts.length);assert.equal(recipe.parts.length,11);
 await $("#geometry-large-save").click();await $("#geometry-large-quick-status").filter({hasText:"Editable study saved"}).waitFor();await $("#geometry-large-close").click();
 await p.setViewportSize({width:1440,height:900});await $('[data-destination="illustrate"]').click();await $("#experience-destination-geometry").click();if(dir)await p.screenshot({path:dir+"/final-geometry-1440.png"});
 await $('[data-destination="tattoo"]').click();await $("#native-uv-region-info").filter({hasText:"0/12 tattoos"}).waitFor({state:"attached"});await $("#native-uv-capture").evaluate(e=>e.click());await $("#native-uv-list option").nth(1).waitFor({state:"attached"});
 const change=async(id,v)=>$(id).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event("change",{bubbles:true}));},v);
 await change("#native-uv-width","8");await change("#native-uv-art-height","8");
 const first=await $("#native-uv-list").inputValue();const layout=async()=>{const d=p.waitForEvent("download");await $("#native-uv-save").evaluate(e=>e.click());return JSON.parse(await readFile(await(await d).path()));};
 const before=await layout();
 await $("#native-uv-image").setInputFiles({name:"independent.png",mimeType:"image/png",buffer:Buffer.from(before.placements[0].image.split(",")[1],"base64")});await $("#native-uv-list option").nth(2).waitFor({state:"attached"});const second=await $("#native-uv-list").inputValue(),both=await layout();
 await $("#experience-tattoo-steps").getByRole("button",{name:"Stencil & print"}).click();await $("#fitted-print-select").waitFor({state:"visible"});assert.equal(await $("#fitted-print-select").inputValue(),second);assert.equal(await $("#fitted-print-native").isDisabled(),true);
 await $("#fitted-print-select").selectOption(first);assert.equal(await $("#native-uv-list").inputValue(),second);assert.match(await $("#fitted-print-size").textContent(),/8\.00 × 8\.00 in/);assert.equal(await $("#fitted-print-native").isEnabled(),true);
 if(dir)await p.screenshot({path:dir+"/final-print-1440.png"});
 // The moth's outlines are above the default threshold; preserve refusal and use real preflight control.
 await $("#fitted-print-native").click();await $("#fitted-print-feedback").filter({hasText:"No dark coverage"}).waitFor({timeout:60000});
 await $("#experience-tattoo-steps").getByRole("button",{name:"Preflight"}).click();await $("#preflight-black").fill("80");await $("#experience-tattoo-steps").getByRole("button",{name:"Stencil & print"}).click();await $("#fitted-print-select").selectOption(first);
 const packet=readMotionZip(new Uint8Array(await grab("#fitted-print-native"))),meta=JSON.parse(Buffer.from(packet.read("04-placement-print.json")));assert.equal(meta.source,"verified matching editable artwork render");assert.ok(meta.sourcePPI.every(x=>x>=299.8));assert.deepEqual(await layout(),both);assert.equal(await $("#native-uv-list").inputValue(),second);
 await p.setViewportSize({width:390,height:844});await $('[data-destination="tattoo"]').click();await $("#experience-tattoo-steps").getByRole("button",{name:"Stencil & print"}).click();await $("#fitted-print-select").waitFor({state:"visible"});await $("#fitted-print-select").selectOption(first);if(dir)await p.screenshot({path:dir+"/final-print-390.png"});
 await $("#fitted-print-artboard-jump").click();assert.equal(await $("#fitted-print-artboard-heading").evaluate(e=>e===document.activeElement),true);assert.equal(await $("#print-pdf").isVisible(),true);
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);console.log("Artist-first 3D & fitted output: 6 responsive widths, one visible 3D doorway, collapsed advanced options, actual 11-mesh export/save, alternate views, exact 8-inch selected placement without changing Body state, artboard route, no provider posts or browser errors.");
}finally{await b.close();}
