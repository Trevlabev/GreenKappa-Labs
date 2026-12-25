import {chromium} from "playwright";
import assert from "node:assert/strict";
import {readFile,writeFile} from "node:fs/promises";
import {evaluateFramedJSON} from "../frames.mjs";
// Independently drawn single atom: two measured junctions in one ornamental branch. No named template.
const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><defs><linearGradient id="vf-branch-gradient" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#205e49"/><stop offset=".55" stop-color="#6a9b62"/><stop offset="1" stop-color="#d1ba74"/></linearGradient></defs><path id="vf-neutral-1" d="M76 141 Q79 116 80 82 Q69 53 35 18 M80 82 Q100 65 126 25 M79 116 Q45 108 21 83" stroke="url(#vf-branch-gradient)" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>';
const b=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox"]});const dir=process.env.INKLITH_EVIDENCE_DIR;
try{
 const p=await b.newPage({viewport:{width:1366,height:900},acceptDownloads:true}),$=s=>p.locator(s),errors=[],requests=[];
 p.on("pageerror",e=>errors.push(e.message));p.on("dialog",d=>d.accept());await p.route("**/api/**",r=>{if(r.request().url().includes("/api/ai/"))requests.push(r.request().url());return r.fulfill({json:{}});});
 await p.goto("http://127.0.0.1:8765/?experience=1");await $("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 await $("#import-project").setInputFiles({name:"unnamed-spatial-tree.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,id:"vf-neutral-spatial-tree",name:"Two-junction ornamental study",svg,effects:{}}))});await $("#stage #vf-neutral-1").waitFor({state:"attached"});await $('[data-destination="illustrate"]').click();
 const before=await $("#stage svg").evaluate(e=>e.outerHTML),grab=async s=>{const dl=p.waitForEvent("download",{timeout:60000});if(["#geometry-large-download","#geometry-large-editable"].includes(s)&&!await $(".geometry-export-options").evaluate(e=>e.open))await $(".geometry-export-options > summary").click();await $(s).click();return readFile(await(await dl).path());};
 if(dir)await p.screenshot({path:dir+"/tree-source.png"});
 await $("#experience-destination-geometry").click();await $("#geometry-reimagine-convert").click();
 if(process.env.INKLITH_BRANCH_BASELINE==="1"){
  await $("#geometry-plan-feedback").filter({hasText:"Not enough structural evidence"}).waitFor({timeout:30000});
  assert.ok(!await $("#geometry-large-preview").isVisible());
  if(dir)await p.screenshot({path:dir+"/tree-baseline-refused.png"});
  console.log(await $("#geometry-plan-feedback").textContent());
 } else {
 try{await $("#geometry-large-preview").waitFor({state:"visible",timeout:20000});}catch(e){console.log(await $("#geometry-plan-feedback").textContent());throw e;}
 const recipe=JSON.parse(await grab("#geometry-large-editable")),glb=await grab("#geometry-large-download");await $("#geometry-large-production-plan > summary").click();const report=JSON.parse(await grab("#geometry-large-plan-download"));
 assert.match(report.summary,/2 measured branch junctions/);assert.equal(report.visibleLayers,1);assert.equal(report.unresolvedGroups.length,0);assert.equal(recipe.parts.length,5);
 const root=recipe.parts.find(x=>x.parent===null);assert.ok(recipe.parts.every(x=>x.sweep?.path.length>=6&&x.sweep.vertexColors?.length>80));assert.ok(new Set(root.sweep.vertexColors.map(c=>c.join(","))).size>5);
 assert.ok(recipe.parts.some(x=>x.parent&&x.parent!==root.id));
 const actual=evaluateFramedJSON(JSON.stringify(recipe));assert.ok(actual.nodes.every(n=>n.asset.report.valid));
 assert.ok(recipe.parts.some(x=>x.sweep.path.some(v=>Math.abs(v[2])>.018)));
 for(const child of actual.nodes.filter(n=>n.parent)){const parent=actual.nodes.find(n=>n.id===child.parent);assert.ok(parent);}

 await $("#geometry-large-production-plan > summary").click();
 await $("[data-view='0,0']").click();if(dir)await p.screenshot({path:dir+"/tree-front.png"});
 await $("[data-view='35,15']").click();if(dir){await p.screenshot({path:dir+"/tree-quarter.png"});await writeFile(dir+"/tree-native.glb",glb);await writeFile(dir+"/tree-recipe.json",JSON.stringify(recipe,null,2));await writeFile(dir+"/tree-report.json",JSON.stringify(report,null,2));}
 await $("[data-view='90,0']").click();if(dir)await p.screenshot({path:dir+"/tree-side.png"});
 await $("#geometry-large-save").click();await $("#geometry-large-quick-status").filter({hasText:"Editable study saved"}).waitFor();await $("#geometry-large-edit").click();
 // A real editable branch length change must carry its exact children to
 // the changed centerline station, rather than leave floating branches.
 const intermediate=recipe.parts.find(x=>x.parent&&recipe.parts.some(y=>y.parent===x.id));
 await $("#geometry-edit-part").selectOption(intermediate.id);
 await $("#geometry-structural-parameters [data-semantic-parameter=pathLengthPercent]").fill("115");
 const bend=$("#geometry-structural-parameters [data-semantic-parameter=depthBendPercent]");await bend.waitFor({state:"visible"});await bend.fill("130");
 await $("#geometry-edit-apply").click();await $("#procedural-geometry-status").filter({hasText:"linked parts"}).waitFor({timeout:60000});
 const revised=JSON.parse(await grab("#procedural-geometry-source")),edited=revised.parts.find(x=>x.id===intermediate.id);
 assert.ok(Math.abs(edited.sweep.path.at(-1)[1]-intermediate.sweep.path.at(-1)[1]*1.15)<1e-8);
 assert.ok(Math.abs(edited.sweep.path.at(-1)[2]-intermediate.sweep.path.at(-1)[2]*1.15*1.30)<1e-8);
 for(const child of revised.parts.filter(x=>x.parent===edited.id)){
  assert.ok(Math.hypot(...child.offset.map((v,i)=>v-edited.sweep.path.at(-1)[i]))<1e-7,"child stays joined after real parent path edit");
 }
 assert.notDeepEqual(await grab("#procedural-geometry-glb"),glb);
 assert.deepEqual(revised.parts.find(x=>x.id===root.id),root);
 if(dir){await p.screenshot({path:dir+"/tree-structural-edit.png"});await writeFile(dir+"/tree-refined-recipe.json",JSON.stringify(revised));await $("#geometry-large-preview-open").click();await $("#geometry-large-preview").waitFor({state:"visible"});await p.screenshot({path:dir+"/tree-refined-actual.png"});await $("#geometry-large-close").click();}
 if(!await $("#geometry-motion-part").isVisible())await p.getByText("Animate 3D parts",{exact:true}).click();
 await $("#geometry-motion-part").selectOption(intermediate.id);await $("#geometry-motion-axis").selectOption("z");await $("#geometry-motion-track").click();
 const animated=await grab("#geometry-motion-glb"),metadata=JSON.parse(animated.subarray(20,20+animated.readUInt32LE(12)));assert.ok(metadata.animations[0].channels.length>=2);assert.ok(metadata.meshes.every(m=>m.primitives[0].attributes.COLOR_0!==undefined));
 if(dir)await writeFile(dir+"/tree-animated.glb",animated);
 await $("#geometry-motion-save").click();await $("#geometry-project-status").filter({hasText:"saved local stud"}).waitFor();
 const ctx=p.context();await ctx.route("**/api/**",r=>{if(r.request().url().includes("/api/ai/"))requests.push(r.request().url());return r.fulfill({json:{}});});
 await $("#studio-menu-open").click();await $("#studio-menu-search").fill("animate artwork from");await p.getByRole("button",{name:"Animate artwork from layers",exact:true}).click();const opened=ctx.waitForEvent("page",{timeout:45000});await $("#open-motion-assist").click();const motion=await opened;motion.on("pageerror",e=>errors.push(e.message));motion.on("dialog",d=>d.accept());
 await motion.locator("#motion-project-status").filter({hasText:/Save Motion here|Recovered saved Motion/}).waitFor({state:"attached",timeout:45000});await motion.locator("#studio-menu-open").click();await motion.locator("#studio-guide-cards [data-guide=motion-3d]").click();await motion.locator("#studio-guide-steps").getByRole("button",{name:"Open a 3D study",exact:true}).press("Enter");await motion.locator("#motion-geometry-status").filter({hasText:"Select a saved study"}).waitFor();const options=motion.locator("#motion-geometry-study option:not([value=''])");assert.ok(await options.count()>=1);
 await motion.locator("#motion-geometry-study").selectOption({label:await options.last().textContent()});await motion.locator("#motion-geometry-status").filter({hasText:"editable parts"}).waitFor();
 const motionGrab=async selector=>{const pending=motion.waitForEvent("download",{timeout:90000});await motion.locator(selector).click();return readFile(await(await pending).path());};
 assert.deepEqual(await motionGrab("#motion-geometry-glb"),animated);const still0=await motion.locator("#motion-geometry-canvas").evaluate(c=>c.toDataURL());await motion.locator("#motion-geometry-time").fill("1");assert.notEqual(await motion.locator("#motion-geometry-canvas").evaluate(c=>c.toDataURL()),still0);
 const gif=await motionGrab("#motion-geometry-gif");assert.equal(gif.subarray(0,6).toString(),"GIF89a");await motion.locator("#motion-geometry-status").filter({hasText:"GIF exported"}).waitFor();if(dir){await writeFile(dir+"/tree-motion.gif",gif);await motion.screenshot({path:dir+"/tree-motion-studio.png"});}await motion.close();
 assert.equal(await $("#stage svg").evaluate(e=>e.outerHTML),before);assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);console.log(report.summary);console.log("Actual unnamed two-junction SVG: five independently editable native sweep components with shared source lineage, native motion and isolated front color, unchanged original.");
 // Different orientation and a third junction, using the actual
 // imported artwork path, with more native color arrays and reopen.
 const second=svg.replace('M79 116 Q45 108 21 83','M79 116 Q45 108 21 83 M69 53 Q70 32 72 8').replace('id="vf-neutral-1"','id="vf-neutral-2" transform="rotate(90 80 80)"');
 await $('[data-destination="illustrate"]').click();
 await $("#import-project").setInputFiles({name:"unnamed-spatial-tree-rotated.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,id:"vf-neutral-spatial-tree-rotated",name:"Rotated branching ornament",svg:second,effects:{}}))});
 await $("#stage #vf-neutral-2").waitFor({state:"attached"});
 const secondBefore=await $("#stage svg").evaluate(e=>e.outerHTML);
 await $("#experience-destination-geometry").click();await $("#geometry-reimagine-convert").click();await $("#geometry-large-preview").waitFor({state:"visible",timeout:60000});
 const secondSource=await grab("#geometry-large-editable"),secondRecipe=JSON.parse(secondSource),secondGLB=await grab("#geometry-large-download");
 assert.equal(secondRecipe.parts.length,7);
 assert.ok(evaluateFramedJSON(JSON.stringify(secondRecipe)).nodes.every(x=>x.asset.report.valid));
 assert.ok(secondRecipe.parts.every(x=>x.sweep.vertexColors?.length>80));
 assert.ok(secondSource.length>200000,"actual editable source uses more than the raw-text budget when pretty printed");
 await $("#geometry-large-production-plan > summary").click();const secondReport=JSON.parse(await grab("#geometry-large-plan-download"));assert.match(secondReport.summary,/3 measured branch junctions/);
 await $("#geometry-large-production-plan > summary").click();await $("[data-view='35,15']").click();
 if(dir){await p.screenshot({path:dir+"/rotated-tree-quarter.png"});await writeFile(dir+"/rotated-tree-native.glb",secondGLB);await writeFile(dir+"/rotated-tree-recipe.json",secondSource);await writeFile(dir+"/rotated-tree-report.json",JSON.stringify(secondReport,null,2));}
 await $("#geometry-large-save").click();await $("#geometry-large-quick-status").filter({hasText:"Editable study saved"}).waitFor();await $("#geometry-large-edit").click();
 await $("#procedural-geometry-reopen").setInputFiles({name:"rotated-tree.json",mimeType:"application/json",buffer:secondSource});
 await $("#procedural-geometry-status").filter({hasText:"7 linked parts"}).waitFor({timeout:60000});
 assert.deepEqual(await grab("#procedural-geometry-glb"),secondGLB);
 assert.equal(await $("#stage svg").evaluate(e=>e.outerHTML),secondBefore);
 await p.setViewportSize({width:390,height:844});await $('[data-destination="illustrate"]').click();await $("#experience-destination-geometry").click();await $("#geometry-reimagine-convert").click();await $("#geometry-large-preview").waitFor({state:"visible",timeout:60000});if(dir)await p.screenshot({path:dir+"/rotated-tree-phone.png"});
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);console.log(secondReport.summary);console.log("Rotated independent 3-junction artwork: seven native parts, compact validation of dense color fields and exact GLB reopen.");
 }
}finally{await b.close();}
