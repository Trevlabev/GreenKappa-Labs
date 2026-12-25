import {chromium} from "playwright";import assert from "node:assert/strict";import {readFile,writeFile} from "node:fs/promises";
import {validateGeometryPlanInput,localGeometryProductionPlan} from "../geometry-production-plan.mjs";
import {localReimaginationPlan} from "../semantic-reimagination.mjs";
// Deterministic first-party synthetic composition, not a client image.
const groups=[
 ["Clawed feet","anatomy",'<ellipse cx="42" cy="166" rx="16" ry="12" fill="#243c64"/><ellipse cx="158" cy="166" rx="16" ry="12" fill="#243c64"/>'],
 ["Lower chest","armor",'<rect x="48" y="117" width="104" height="57" rx="8" fill="#344a69"/><rect x="48" y="160" width="104" height="7" fill="#dcae4e"/>'],
 ["Open crooked grin","anatomy",'<rect x="49" y="65" width="103" height="69" rx="14" fill="#6a325d"/><path d="M50 125 L64 105 L72 125 Z" fill="#ffe5b5"/>'],
 ["Wide gleaming eye","anatomy",'<ellipse cx="98" cy="97" rx="25" ry="19" fill="#3dcbea"/><ellipse cx="105" cy="98" rx="11" ry="14" fill="#263e9a"/>'],
 ["Tilted chest lid","armor",'<rect x="43" y="23" width="113" height="49" rx="13" fill="#203651"/><rect x="43" y="62" width="113" height="9" fill="#dfaa37"/>'],
 ["Gold compass crest","ornament",'<path d="M101 39 L114 50 L101 61 L88 50 Z" fill="#dcae4e"/>'],
 ["Flicking tongue","anatomy",'<path d="M103 123 Q130 109 153 127 T182 121 Q153 146 130 140 Z" fill="#2366dc"/>'],
 ["Twenty-sided die","accessory",'<path d="M162 68 L183 72 L192 90 L183 107 L162 108 L150 91 Z" fill="#284c79"/>'],
 ["Spark trails","effect",'<path d="M190 55 L193 62 L198 64 L193 68 L190 75 L187 68 L182 64 L187 62 Z" fill="#fac75a"/>']
];
let sequence=0;
const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">'+groups.map(([name,role,s],i)=>'<g id="vf-group-'+i+'" data-vf-label="'+name+'" data-vf-object-kind="'+role+'">'+s.replace(/<(ellipse|rect|path) /g,(_,el)=>'<'+el+' id="vf-'+i+'-'+(++sequence)+'" ')+'</g>').join("")+'</svg>';
const b=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox"]});
try{
 const p=await b.newPage({viewport:{width:1366,height:900},acceptDownloads:true}),$=s=>p.locator(s),errors=[],requests=[];
 p.on("pageerror",e=>errors.push(e.message));p.on("dialog",d=>d.accept());await p.route("**/api/**",r=>{if(r.request().url().endsWith("/api/ai/geometry-reimagine")){const input=validateGeometryPlanInput(r.request().postDataJSON());requests.push(input);assert.equal(input.metadataConsent,true);assert.equal(input.includePreview,false);const plan=localGeometryProductionPlan(input),scene=localReimaginationPlan(plan,input);return r.fulfill({json:{proposal:{plan,scene},model:"fixture-not-provider"}});}return r.fulfill({json:{}});});
 await p.goto("http://127.0.0.1:8765/?experience=1");await $("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 await $("#import-project").setInputFiles({name:"synthetic-constructive.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,id:"vf-constructive-fixture",name:"Synthetic constructive",svg,effects:{}}))});
 await $("#stage #vf-group-0").waitFor({state:"attached"});await $('[data-destination="illustrate"]').click();
 const before=await $("#stage svg").evaluate(e=>e.outerHTML),grab=async s=>{const dl=p.waitForEvent("download",{timeout:90000});if(["#geometry-large-download","#geometry-large-editable"].includes(s)&&!await $(".geometry-export-options").evaluate(e=>e.open))await $(".geometry-export-options > summary").click();await $(s).click();return readFile(await(await dl).path());};
 const direct=$("#experience-destination-geometry");await direct.click();await $("#geometry-reimagine-convert").click();await $("#geometry-large-preview").waitFor({state:"visible",timeout:60000});assert.match(await $("#geometry-large-quick-status").textContent(),/All named groups represented/);
 const recipe=JSON.parse(await grab("#geometry-large-editable")),glb=await grab("#geometry-large-download");await $("#geometry-large-production-plan > summary").click();const report=JSON.parse(await grab("#geometry-large-plan-download"));assert.equal(report.unresolvedGroups.length,0);assert.equal(report.parts.length,groups.length);assert.equal(recipe.parts.length,JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12))).meshes.length);assert.ok(recipe.parts.some(x=>x.recipe?.family==="semantic-open-box"));assert.ok(recipe.parts.some(x=>x.recipe?.family==="semantic-icosahedron"));assert.equal(requests.length,0);
 await $("#geometry-large-production-plan > summary").click();
 if(process.env.INKLITH_EVIDENCE_DIR){await p.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/semantic-constructive-actual.png"});await writeFile(process.env.INKLITH_EVIDENCE_DIR+"/semantic-constructive.glb",glb);}
 await $("[data-view='90,0']").click();assert.equal(await $("#geometry-large-yaw").inputValue(),"90");await $("#geometry-large-save").click();await $("#geometry-large-quick-status").filter({hasText:"Editable study saved"}).waitFor();
 await $("#geometry-large-edit").click();await $("#geometry-edit-part").selectOption("chest");const field=$("#geometry-structural-parameters [data-semantic-parameter=width]");assert.ok(await field.isVisible());const old=Number(await field.inputValue());await field.fill(String(old*.93));await $("#geometry-edit-apply").click();await $("#procedural-geometry-status").filter({hasText:"linked parts"}).waitFor();assert.ok(Math.abs(JSON.parse(await grab("#procedural-geometry-source")).parts.find(x=>x.id==="chest").recipe.parameters.width-old*.93)<1e-8);
 await p.getByText("Animate 3D parts",{exact:true}).click();await $("#geometry-motion-part").selectOption("lid");await $("#geometry-motion-axis").selectOption("x");await $("#geometry-motion-track").click();const anim=await grab("#geometry-motion-glb");assert.ok(JSON.parse(anim.subarray(20,20+anim.readUInt32LE(12))).animations[0].channels.length>=2);
 assert.equal(await $("#stage svg").evaluate(e=>e.outerHTML),before);
 await $("#geometry-provider-settings > summary").click();await $("#geometry-plan-provider").check();await $("#geometry-reimagine-convert").click();await $("#geometry-large-preview").waitFor({state:"visible",timeout:60000});assert.equal(requests.length,1);assert.ok(!(await $("#geometry-plan-provider").isChecked()));await $("#geometry-large-close").click();
 await p.setViewportSize({width:390,height:844});await $('[data-destination="illustrate"]').click();const box=await direct.boundingBox();assert.ok(box&&box.width>=44&&box.height>=44&&box.x>=0&&box.x+box.width<=390);await direct.click();await $("#geometry-reimagine-convert").click();await $("#geometry-large-preview").waitFor({state:"visible",timeout:60000});assert.equal(requests.length,1);await $("#geometry-large-close").click();assert.deepEqual(errors,[]);
 console.log("Native semantic reimagination: authored SVG grouping, real closed 3D solids, editable source + native GLB, save, dimensions, native hinge motion, consent-bound mock planner, mobile and original artwork preserved.");
}finally{await b.close();}
