import {chromium} from "playwright";
import assert from "node:assert/strict";
import {readFile,writeFile} from "node:fs/promises";
const b=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox"]});
try{
 const context=await b.newContext({viewport:{width:1366,height:900},acceptDownloads:true}),p=await context.newPage(),$=s=>p.locator(s),errors=[],paid=[];
 p.on("pageerror",e=>errors.push(e.message));p.on("dialog",d=>d.accept());await p.route("**/api/**",r=>{if(r.request().method()!=="GET")paid.push(r.request().url());return r.fulfill({json:{}})});
 await p.goto("http://127.0.0.1:8765/?experience=1");await $("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 const grab=async s=>{const dl=p.waitForEvent("download",{timeout:90000});await $(s).click();return readFile(await(await dl).path());};
 const plain='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200"><path id="vf-center" data-vf-label="Central petal" fill="#38595a" d="M120 12 Q166 48 149 124 Q120 184 91 124 Q74 48 120 12Z"/><path id="vf-left" data-vf-label="Left petal" fill="#ba8455" d="M96 122 Q36 138 19 69 Q67 40 96 122Z"/><path id="vf-right" data-vf-label="Right petal" fill="#c8b17b" d="M144 122 Q204 138 221 69 Q173 40 144 122Z"/></svg>';
 await $("#import-project").setInputFiles({name:"plain-ornament.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,id:"vf-auto-ornament",name:"Plain ungrouped ornament",svg:plain,effects:{}}))});
 await $("#stage #vf-center").waitFor({state:"attached"});await $('[data-destination="illustrate"]').click();await $("#experience-layers").click();
 const act=$("#experience-destination-design-3d");assert.equal(await act.isVisible(),true);
 const original=await $("#stage svg").evaluate(e=>e.outerHTML);
 await act.click();await $("#geometry-large-preview").waitFor({state:"visible",timeout:90000});const summary=await $("#geometry-large-quick-status").textContent();console.log("Plain ornament",summary);assert.match(summary,/3 separate authored volumes from visible artwork components/);assert.equal(await $("#stage svg").evaluate(e=>e.outerHTML),original);
 const glb=await grab("#geometry-large-download"),json=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)));assert.equal(json.meshes.length,3);assert.equal(await $("#geometry-large-parts li").count(),3);const canvas=$("#geometry-large-canvas"),angle=await canvas.evaluate(c=>c.toDataURL());await $('[data-view="90,0"]').click();assert.notEqual(await canvas.evaluate(c=>c.toDataURL()),angle);await $('[data-view="35,15"]').click();assert.equal(await canvas.evaluate(c=>c.toDataURL()),angle);
 if(process.env.INKLITH_EVIDENCE_DIR){await p.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/one-click-ungrouped-3d.png"});await writeFile(process.env.INKLITH_EVIDENCE_DIR+"/one-click-ungrouped.glb",glb);}
 await $("#geometry-large-save").click();await $("#geometry-large-quick-status").filter({hasText:"Editable study saved"}).waitFor();await $("#geometry-large-close").click();
 // Complex authored subjects; actual art generated inside INKLITH, not a mockup.
 for(const [subject,viewport] of [["scarab",{width:1366,height:900}],["fernwork",{width:390,height:844}]]){
  await p.setViewportSize(viewport);await $('[data-destination="illustrate"]').click();
  await $("#experience-edit > summary").click();await p.getByRole("button",{name:"Create editable artwork",exact:true}).click();
  await $("#creative-subject").selectOption(subject);await $("#creative-palette").selectOption("nocturne");await $("#creative-variation").fill("0.8");await $("#creative-finish").selectOption("directional");await $("#creative-preview").click();await $("#review-board").waitFor({state:"visible"});await $("#review-apply").click();await $("#review-board").waitFor({state:"hidden"});
  await $('[data-destination="illustrate"]').click();const source=await $("#stage svg").evaluate(e=>e.outerHTML);assert.equal(await act.isVisible(),true);
  const r=await act.boundingBox();assert.ok(r.width>=44&&r.height>=44&&r.x>=0&&r.x+r.width<=viewport.width+1);
  await act.click();await $("#geometry-large-preview").waitFor({state:"visible",timeout:120000});const summary=await $("#geometry-large-quick-status").textContent();console.log(subject,summary);assert.match(summary,/separate authored volumes|authored volumes and \d+ separate recovery patches/);assert.equal(await $("#stage svg").evaluate(e=>e.outerHTML),source);
  const recipe=JSON.parse((await grab("#geometry-large-editable")).toString()),g=await grab("#geometry-large-download");const meta=JSON.parse(g.subarray(20,20+g.readUInt32LE(12)));assert.ok(recipe.parts.length>=2);assert.equal(meta.meshes.length,recipe.parts.length);assert.equal(await $("#geometry-large-parts li").count(),recipe.parts.length);assert.ok(recipe.parts.some(x=>x.parent));
  if(/unsupported|out-of-budget/.test(summary)&&/Partial 3D model/.test(summary))assert.match(summary,/Unresolved parts remain/);
  if(process.env.INKLITH_EVIDENCE_DIR){await p.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/one-click-"+subject+".png"});await writeFile(process.env.INKLITH_EVIDENCE_DIR+"/one-click-"+subject+".glb",g);await writeFile(process.env.INKLITH_EVIDENCE_DIR+"/one-click-"+subject+".json",JSON.stringify(recipe,null,2));}
  await $("#geometry-large-close").click();
 }
 assert.deepEqual(paid,[]);assert.deepEqual(errors,[]);console.log("Whole design one-click: ungrouped vector + complex authored scarab, fern; desktop and phone, no provider calls, source preserved, GLB separate parts.");
 await context.close();
}finally{await b.close();}
