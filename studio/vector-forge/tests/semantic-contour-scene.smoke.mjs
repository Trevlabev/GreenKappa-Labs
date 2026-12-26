import {chromium} from "playwright";
import assert from "node:assert/strict";
import {readFile,writeFile} from "node:fs/promises";
const raw=await readFile(new URL("fixtures/beta-portrait-structure.svg",import.meta.url),"utf8"),plan=JSON.parse(await readFile(new URL("fixtures/beta-portrait-plan.json",import.meta.url),"utf8"));
const group=(name,id,markup)=>'<g id="vf-group-'+id+'" data-vf-label="'+name+'" data-vf-object-kind="anatomy">'+markup+'</g>';
// Recover exact original portrait primitives and their approved names, not a
// new reference illustration. Each shape stays independently editable.
const portrait='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 350 400">'+[...raw.matchAll(/<(?:path|ellipse|circle) id="vf-([^"]+)"[^>]+\/>/g)].map(([markup,key])=>group(plan.elements.find(e=>e.key===key).label,key,markup)).join("")+'</svg>';
const consoleArt='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 340">'+[
 ["Housing","housing",'<path id="vf-housing" d="M150 100 Q230 100 247 139 L247 260 Q245 306 150 310 Q55 306 53 260 L53 139 Q70 100 150 100Z" fill="#244a59"/>'],
 ["Cap","cap",'<path id="vf-cap" d="M85 109 Q85 38 150 30 Q215 38 215 109Z" fill="#ad9364"/>'],
 ["Control knob","knob",'<ellipse id="vf-knob" cx="150" cy="177" rx="33" ry="32" fill="#e3c894"/>'],
 ["Left button","left-button",'<ellipse id="vf-left-button" cx="100" cy="249" rx="18" ry="15" fill="#65c3b5"/>'],
 ["Right button","right-button",'<ellipse id="vf-right-button" cx="200" cy="249" rx="18" ry="15" fill="#c47b71"/>'],
 ["Unresolved decoration","extra",'<path id="vf-extra" d="M90 322L210 322L150 331Z" fill="#715d50"/>']
].map(x=>group(...x)).join("")+'</svg>';
const browser=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox"]});
const dir=process.env.INKLITH_EVIDENCE_DIR;
try{
 for(const [name,svg] of [["portrait",portrait],["console",consoleArt]]){
  const page=await browser.newPage({viewport:{width:1366,height:900},acceptDownloads:true}),$=s=>page.locator(s),errors=[],requests=[];
  page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());await page.route("**/api/**",r=>{if(r.request().url().includes("/api/ai/"))requests.push(r.request().url());return r.fulfill({json:{}});});
  await page.goto("http://127.0.0.1:8765/?experience=1");await $("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
  await $("#import-project").setInputFiles({name:name+".json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,id:"vf-contour-"+name,name,svg,effects:{}}))});
  await $("#stage #vf-group-"+(name==="portrait"?"coat":"housing")).waitFor({state:"attached"});await $('[data-destination="illustrate"]').click();
  const before=await $("#stage svg").evaluate(e=>e.outerHTML),grab=async s=>{const dl=page.waitForEvent("download",{timeout:90000});if(["#geometry-large-download","#geometry-large-editable"].includes(s)&&!await $(".geometry-export-options").evaluate(e=>e.open))await $(".geometry-export-options > summary").click();await $(s).click();return readFile(await(await dl).path());};
  if(dir)await page.screenshot({path:dir+"/"+name+"-source.png"});
  await $("#experience-destination-geometry").click();await $("#geometry-reimagine-convert").click();await $("#geometry-large-preview").waitFor({state:"visible",timeout:45000}).catch(async e=>{console.error("FAILED",name,await $("#procedural-geometry-status").textContent(),await $("#document-status").textContent());throw e});
  const recipe=JSON.parse(await grab("#geometry-large-editable")),glb=await grab("#geometry-large-download");await $("#geometry-large-production-plan > summary").click();const report=JSON.parse(await grab("#geometry-large-plan-download"));
  assert.match(report.summary,/Source-contour structural interpretation/);assert.equal(report.parts.length,name==="portrait"?14:6);
  assert.ok(recipe.parts.filter(p=>p.sweep).length>=2);assert.ok(recipe.parts.length>=5);assert.equal(requests.length,0);
  const scene=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)));assert.equal(scene.meshes.length,recipe.parts.length);
  if(name==="portrait"){
   const find=l=>recipe.parts.find(x=>x.label===l);assert.ok(find("Left iris")&&find("Right iris"));assert.equal(find("Hair mass").recipe.family,"semantic-dome");assert.equal(find("Hair mass").parent,find("Face").id);assert.equal(find("Left collar").recipe.family,"semantic-panel");assert.equal(find("Right collar").recipe.family,"semantic-panel");assert.equal(find("Left iris").parent,find("Left eyelid").id);assert.equal(find("Right iris").parent,find("Right eyelid").id);
  }else assert.ok(report.unresolvedGroups.length===1);
  await $("#geometry-large-production-plan > summary").click();
  if(dir){await page.screenshot({path:dir+"/"+name+"-three-quarter.png"});await $("[data-view='0,0']").click();await page.screenshot({path:dir+"/"+name+"-front.png"});await writeFile(dir+"/"+name+".glb",glb);await writeFile(dir+"/"+name+"-recipe.json",JSON.stringify(recipe,null,2));await writeFile(dir+"/"+name+"-report.json",JSON.stringify(report,null,2));}
  await $("[data-view='90,0']").click();if(dir)await page.screenshot({path:dir+"/"+name+"-side.png"});
  await $("[data-view='180,0']").click();if(dir)await page.screenshot({path:dir+"/"+name+"-rear.png"});await $("#geometry-large-save").click();await $("#geometry-large-quick-status").filter({hasText:"Editable study saved"}).waitFor();
  await $("#geometry-large-edit").click();const chosen=name==="portrait"?recipe.parts.find(p=>p.label==="Hair mass"):recipe.parts.find(p=>p.parent!==null);await $("#geometry-edit-part").selectOption(chosen.id);
  const input=name==="portrait"?$("#geometry-structural-parameters [data-semantic-parameter=wall]"):$("#geometry-structural-parameters [data-semantic-parameter=crossSectionPercent]");
  assert.ok(await input.isVisible());await input.fill(String(Number(await input.inputValue())*.92));await $("#geometry-edit-apply").click();await $("#procedural-geometry-status").filter({hasText:"linked parts"}).waitFor();
  const edited=JSON.parse(await grab("#procedural-geometry-source"));assert.notDeepEqual(edited.parts.find(p=>p.id===chosen.id),recipe.parts.find(p=>p.id===chosen.id));
  await page.getByText("Animate 3D parts",{exact:true}).click();await $("#geometry-motion-part").selectOption(recipe.parts.find(p=>p.parent!==null).id);await $("#geometry-motion-axis").selectOption("x");await $("#geometry-motion-track").click();const animation=await grab("#geometry-motion-glb");
  assert.ok(JSON.parse(animation.subarray(20,20+animation.readUInt32LE(12))).animations[0].channels.length>=2);
  assert.equal(await $("#stage svg").evaluate(e=>e.outerHTML),before);assert.deepEqual(errors,[]);assert.equal(requests.length,0);
  if(dir)await writeFile(dir+"/"+name+"-animated.glb",animation);
  console.log(name,recipe.parts.length,"native parts,",report.unresolvedGroups.length,"unresolved groups; original SVG, independent editable source and GLB, save and native motion passed");
  await page.close();
 }
}finally{await browser.close();}
