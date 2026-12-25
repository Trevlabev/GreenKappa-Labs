import {chromium} from "playwright";import assert from "node:assert/strict";import {readFile,writeFile} from "node:fs/promises";
import {evaluateFramedJSON} from "../frames.mjs";
const b=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox"]});
try{
 const p=await b.newPage({viewport:{width:1366,height:900},acceptDownloads:true}),$=s=>p.locator(s),errors=[],provider=[];
 p.on("pageerror",e=>errors.push(e.message));p.on("dialog",d=>d.accept());await p.route("**/api/**",r=>{if(r.request().url().includes("/api/ai/"))provider.push(r.request().url());return r.fulfill({json:{}})});
 await p.goto("http://127.0.0.1:8765/?experience=1");await $("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 const grab=async s=>{const dl=p.waitForEvent("download",{timeout:90000});if(["#geometry-large-download","#geometry-large-editable"].includes(s)&&!await $(".geometry-export-options").evaluate(e=>e.open))await $(".geometry-export-options > summary").click();await $(s).click();return readFile(await(await dl).path());};
 for(const subject of ["koi","serpent"]){
  await $('[data-destination="illustrate"]').click();await $("#experience-edit > summary").click();await p.getByRole("button",{name:"Create editable artwork",exact:true}).click();await $("#creative-subject").selectOption(subject);await $("#creative-palette").selectOption("nocturne");await $("#creative-variation").fill("0.8");await $("#creative-finish").selectOption("directional");await $("#creative-preview").click();await $("#review-board").waitFor({state:"visible"});await $("#review-apply").click();await $("#review-board").waitFor({state:"hidden"});
  const source=await $("#stage svg").evaluate(e=>e.outerHTML);if(process.env.INKLITH_EVIDENCE_DIR)await p.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/"+subject+"-source.png"});
  await $('[data-destination="illustrate"]').click();await $("#experience-destination-geometry").click();await $("#geometry-reimagine-convert").click();
  try{await $("#geometry-large-preview").waitFor({state:"visible",timeout:30000})}catch(e){console.log("failure",subject,await $("#geometry-plan-feedback").textContent().catch(()=>""),await p.locator("body").innerText());throw e}
  const reference=await $("#geometry-large-source-canvas").evaluate(c=>({w:c.width,h:c.height,pixels:c.getContext("2d").getImageData(0,0,c.width,c.height).data.filter((x,i)=>i%4===3&&x>0).length}));assert.ok(reference.w>1&&reference.h>1&&reference.pixels>500);assert.ok(await $("#geometry-large-source-compare").isVisible());
  const status=await $("#geometry-large-quick-status").textContent();console.log(subject,status);
  const recipe=JSON.parse(await grab("#geometry-large-editable")),glb=await grab("#geometry-large-download");
  const actual=evaluateFramedJSON(JSON.stringify(recipe));assert.ok(actual.nodes.every(x=>x.asset.report.valid));assert.equal(JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12))).meshes.length,actual.nodes.length);
  await $("#geometry-large-production-plan > summary").click();const report=JSON.parse(await grab("#geometry-large-plan-download"));console.log("Group accounting",subject,report.parts.map(x=>[x.name,x.produced.length]),report.unresolvedGroups);
  assert.ok(report.visibleLayers>=45);assert.equal(report.parts.flatMap(x=>x.members).length,report.visibleLayers);assert.ok(report.unresolvedGroups.length>0);assert.ok(report.unresolvedGroups.every(id=>report.parts.find(p=>p.id===id).produced.length===0));
  assert.ok(recipe.parts.find(p=>p.id==="axial-body").sweep.path.length>=6);
  if(subject==="koi"){const widths=recipe.parts.find(p=>p.id==="axial-body").sweep.scales;const lowest=Math.min(...widths.slice(5,19));assert.ok(lowest>.52,"The middle of the koi should retain a continuous torso, not collapse into a narrow hinge: "+lowest);}
assert.ok(recipe.parts.filter(p=>/^axial-fin-/.test(p.id)).length>=3);
  assert.ok(recipe.parts.length>=10);assert.ok(recipe.parts.find(p=>p.id==="axial-body").sweep.vertexColors?.length>100);assert.ok(new Set(recipe.parts.find(p=>p.id==="axial-body").sweep.vertexColors.map(c=>c.join(","))).size>=2);
  if(subject==="koi")assert.ok(recipe.parts.some(p=>p.recipe?.family==="semantic-fin"));
  else {assert.ok(recipe.parts.find(p=>p.id==="axial-head").sweep?.path.length>=4);assert.ok(recipe.parts.filter(p=>/^axial-horn/.test(p.id)).every(p=>p.sweep.path.length>=4));assert.ok(recipe.parts.some(p=>p.id==="axial-crest"));assert.ok(recipe.parts.some(p=>p.id==="axial-tongue"));assert.ok(recipe.parts.filter(p=>/^axial-fin-/.test(p.id)).every(p=>!!p.sweep));}
  await $("#geometry-large-production-plan > summary").click();
  await $("[data-view='0,0']").click();
  if(process.env.INKLITH_EVIDENCE_DIR){await p.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/"+subject+"-front.png"});await writeFile(process.env.INKLITH_EVIDENCE_DIR+"/"+subject+".glb",glb);await writeFile(process.env.INKLITH_EVIDENCE_DIR+"/"+subject+".json",JSON.stringify(recipe,null,2));await writeFile(process.env.INKLITH_EVIDENCE_DIR+"/"+subject+"-report.json",JSON.stringify(report,null,2));}
  await $("[data-view='90,0']").click();if(process.env.INKLITH_EVIDENCE_DIR)await p.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/"+subject+"-side.png"});
  await $("#geometry-large-save").click();await $("#geometry-large-quick-status").filter({hasText:"Editable study saved"}).waitFor();await $("#geometry-large-edit").click();
  if(!await $("#geometry-motion-part").isVisible())await p.getByText("Animate 3D parts",{exact:true}).click();
  const motionId="axial-fin-0";
  await $("#geometry-motion-part").selectOption(motionId);await $("#geometry-motion-axis").selectOption("z");await $("#geometry-motion-track").click();
  const animated=await grab("#geometry-motion-glb"),info=JSON.parse(animated.subarray(20,20+animated.readUInt32LE(12)));
  assert.ok(info.animations[0].channels.length>=2);if(process.env.INKLITH_EVIDENCE_DIR)await writeFile(process.env.INKLITH_EVIDENCE_DIR+"/"+subject+"-motion.glb",animated);
  await $("#geometry-motion-save").click();await $("#geometry-project-status").filter({hasText:"saved local stud"}).waitFor();
  assert.equal(await $("#stage svg").evaluate(e=>e.outerHTML),source);assert.equal(await $("#geometry-large-source-canvas").evaluate(c=>c.width),1);
 }
 assert.deepEqual(errors,[]);assert.deepEqual(provider,[]);console.log("Both actual authored complex artworks reimagined locally, original unchanged, exact editable native topology, no provider requests.");
}finally{await b.close()}
