import {chromium} from "playwright";
import assert from "node:assert/strict";
import {readFile,writeFile} from "node:fs/promises";
import {evaluateFramedJSON} from "../frames.mjs";
// Independently drawn single atom: visibly forked ornamental branch, not a named template.
const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs><linearGradient id="vf-branch-gradient" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#205e49"/><stop offset=".55" stop-color="#6a9b62"/><stop offset="1" stop-color="#d1ba74"/></linearGradient></defs><path id="vf-neutral-1" d="M100 180 Q107 144 101 105 Q93 73 44 29 M101 105 Q132 84 155 30" stroke="url(#vf-branch-gradient)" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>';
const b=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox"]});const dir=process.env.INKLITH_EVIDENCE_DIR;
try{
 const p=await b.newPage({viewport:{width:1366,height:900},acceptDownloads:true}),$=s=>p.locator(s),errors=[],requests=[];
 p.on("pageerror",e=>errors.push(e.message));p.on("dialog",d=>d.accept());await p.route("**/api/**",r=>{if(r.request().url().includes("/api/ai/"))requests.push(r.request().url());return r.fulfill({json:{}});});
 await p.goto("http://127.0.0.1:8765/?experience=1");await $("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 await $("#import-project").setInputFiles({name:"unnamed-branch.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,id:"vf-neutral-branch",name:"Single forked structural study",svg,effects:{}}))});await $("#stage #vf-neutral-1").waitFor({state:"attached"});await $('[data-destination="illustrate"]').click();
 const before=await $("#stage svg").evaluate(e=>e.outerHTML),grab=async s=>{const dl=p.waitForEvent("download",{timeout:60000});if(["#geometry-large-download","#geometry-large-editable"].includes(s)&&!await $(".geometry-export-options").evaluate(e=>e.open))await $(".geometry-export-options > summary").click();await $(s).click();return readFile(await(await dl).path());};
 if(dir)await p.screenshot({path:dir+"/branch-source.png"});
 await $("#experience-destination-geometry").click();await $("#geometry-reimagine-convert").click();try{await $("#geometry-large-preview").waitFor({state:"visible",timeout:20000});}catch(e){console.log(await $("#geometry-plan-feedback").textContent());throw e;}
 const recipe=JSON.parse(await grab("#geometry-large-editable")),glb=await grab("#geometry-large-download");await $("#geometry-large-production-plan > summary").click();const report=JSON.parse(await grab("#geometry-large-plan-download"));
 assert.match(report.summary,/single branch junction/);assert.equal(report.visibleLayers,1);assert.equal(report.unresolvedGroups.length,0);assert.equal(recipe.parts.length,3);
 const root=recipe.parts.find(x=>x.parent===null);assert.ok(recipe.parts.every(x=>x.sweep?.path.length>=6&&x.sweep.vertexColors?.length>80));assert.ok(new Set(root.sweep.vertexColors.map(c=>c.join(","))).size>5);
 assert.ok(recipe.parts.filter(x=>x.parent).every(x=>x.parent===root.id));const actual=evaluateFramedJSON(JSON.stringify(recipe));assert.ok(actual.nodes.every(n=>n.asset.report.valid));
 await $("#geometry-large-production-plan > summary").click();if(dir){await p.screenshot({path:dir+"/branch-quarter.png"});await writeFile(dir+"/branch-native.glb",glb);await writeFile(dir+"/branch-recipe.json",JSON.stringify(recipe,null,2));await writeFile(dir+"/branch-report.json",JSON.stringify(report,null,2));}
 await $("[data-view='90,0']").click();if(dir)await p.screenshot({path:dir+"/branch-side.png"});
 await $("#geometry-large-save").click();await $("#geometry-large-quick-status").filter({hasText:"Editable study saved"}).waitFor();await $("#geometry-large-edit").click();
 if(!await $("#geometry-motion-part").isVisible())await p.getByText("Animate 3D parts",{exact:true}).click();
 await $("#geometry-motion-part").selectOption(recipe.parts.find(x=>x.parent).id);await $("#geometry-motion-axis").selectOption("z");await $("#geometry-motion-track").click();
 const animated=await grab("#geometry-motion-glb"),metadata=JSON.parse(animated.subarray(20,20+animated.readUInt32LE(12)));assert.ok(metadata.animations[0].channels.length>=2);assert.ok(metadata.meshes.every(m=>m.primitives[0].attributes.COLOR_0!==undefined));
 if(dir)await writeFile(dir+"/branch-animated.glb",animated);
 await $("#geometry-motion-save").click();await $("#geometry-project-status").filter({hasText:"saved local stud"}).waitFor();
 const ctx=p.context();await ctx.route("**/api/**",r=>{if(r.request().url().includes("/api/ai/"))requests.push(r.request().url());return r.fulfill({json:{}});});
 await $("#studio-menu-open").click();await $("#studio-menu-search").fill("animate artwork from");await p.getByRole("button",{name:"Animate artwork from layers",exact:true}).click();const opened=ctx.waitForEvent("page",{timeout:45000});await $("#open-motion-assist").click();const motion=await opened;motion.on("pageerror",e=>errors.push(e.message));motion.on("dialog",d=>d.accept());
 await motion.locator("#motion-project-status").filter({hasText:/Save Motion here|Recovered saved Motion/}).waitFor({state:"attached",timeout:45000});await motion.locator("#studio-menu-open").click();await motion.locator("#studio-guide-cards [data-guide=motion-3d]").click();await motion.locator("#studio-guide-steps").getByRole("button",{name:"Open a 3D study",exact:true}).press("Enter");await motion.locator("#motion-geometry-status").filter({hasText:"Select a saved study"}).waitFor();const options=motion.locator("#motion-geometry-study option:not([value=''])");assert.ok(await options.count()>=1);
 await motion.locator("#motion-geometry-study").selectOption({label:await options.last().textContent()});await motion.locator("#motion-geometry-status").filter({hasText:"editable parts"}).waitFor();
 const motionGrab=async selector=>{const pending=motion.waitForEvent("download",{timeout:90000});await motion.locator(selector).click();return readFile(await(await pending).path());};
 assert.deepEqual(await motionGrab("#motion-geometry-glb"),animated);const still0=await motion.locator("#motion-geometry-canvas").evaluate(c=>c.toDataURL());await motion.locator("#motion-geometry-time").fill("1");assert.notEqual(await motion.locator("#motion-geometry-canvas").evaluate(c=>c.toDataURL()),still0);
 const gif=await motionGrab("#motion-geometry-gif");assert.equal(gif.subarray(0,6).toString(),"GIF89a");await motion.locator("#motion-geometry-status").filter({hasText:"GIF exported"}).waitFor();if(dir){await writeFile(dir+"/branch-motion.gif",gif);await motion.screenshot({path:dir+"/branch-motion-studio.png"});}await motion.close();
 assert.equal(await $("#stage svg").evaluate(e=>e.outerHTML),before);assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);console.log(report.summary);console.log("Actual single forked SVG: three independently editable native sweep components with shared source lineage, native motion and isolated front color, unchanged original.");
}finally{await b.close();}
