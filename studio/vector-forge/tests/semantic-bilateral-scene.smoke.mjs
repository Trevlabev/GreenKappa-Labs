import {chromium} from "playwright";
import assert from "node:assert/strict";
import {readFile,writeFile} from "node:fs/promises";
const raw=await readFile(new URL("fixtures/beta-botanical-moth.svg",import.meta.url),"utf8");
// Retain exact existing geometry, fills, strokes and order. Normalize only
// IDs and names to neutral labels to prevent subject-specific hints.
let n=0;const svg=raw.replace(/<(path|circle)\b([^>]*)\/>/g,(_,tag,attrs)=>{n++;return '<'+tag+' id="vf-neutral-'+n+'" data-vf-label="Shape '+n+'"'+attrs.replace(/\s+id="[^"]+"/g,"")+'/>';});
const b=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox"]});
const dir=process.env.INKLITH_EVIDENCE_DIR;try{
 const page=await b.newPage({viewport:{width:1366,height:900},acceptDownloads:true}),$=s=>page.locator(s),errors=[],requests=[];
 page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());await page.route("**/api/**",r=>{if(r.request().url().includes("/api/ai/"))requests.push(r.request().url());return r.fulfill({json:{}});});
 await page.goto("http://127.0.0.1:8765/?experience=1");await $("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 await $("#import-project").setInputFiles({name:"unlabeled-moth.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,id:"vf-unlabeled-moth",name:"Unlabeled composition",svg,effects:{}}))});await $("#stage #vf-neutral-1").waitFor({state:"attached"});await $('[data-destination="illustrate"]').click();
 const before=await $("#stage svg").evaluate(e=>e.outerHTML),grab=async s=>{const dl=page.waitForEvent("download",{timeout:90000});if(["#geometry-large-download","#geometry-large-editable"].includes(s)&&!await $(".geometry-export-options").evaluate(e=>e.open))await $(".geometry-export-options > summary").click();await $(s).click();return readFile(await(await dl).path());};
 assert.equal(n,11);if(dir)await page.screenshot({path:dir+"/moth-unnamed-source.png"});
 await $("#experience-destination-geometry").click();await $("#geometry-reimagine-convert").click();
 try{await $("#geometry-large-preview").waitFor({state:"visible",timeout:30000});}catch(e){console.error("actual failure:",await $("#geometry-plan-feedback").textContent());throw e;}
 const recipe=JSON.parse(await grab("#geometry-large-editable")),glb=await grab("#geometry-large-download");
 await $("#geometry-large-production-plan > summary").click();const report=JSON.parse(await grab("#geometry-large-plan-download"));
 console.log("actual",recipe.parts.length,"components",report.parts.map(x=>[x.name,x.produced.map(y=>y.label)]),report.unresolvedGroups);
 assert.match(report.summary,/bilateral structural interpretation/);assert.equal(report.visibleLayers,11);assert.equal(new Set(report.parts.flatMap(p=>p.members)).size,11);
 const root=recipe.parts.find(p=>p.parent===null),pair=recipe.parts.filter(p=>p.parent===root.id&&p.recipe?.family==="semantic-panel");
 assert.equal(root.label,"Central structural volume");assert.equal(pair.length,2);assert.ok(pair.every(p=>p.recipe?.family==="semantic-panel"&&Math.abs(p.pivot[0])>.04));assert.ok(recipe.parts.length>=9);
 for(const [inner,outer] of [["Shape 8","Shape 3"],["Shape 9","Shape 4"],["Shape 10","Shape 3"],["Shape 11","Shape 4"]]){
 const id=part=>report.parts.find(p=>p.name.endsWith(part)).produced[0].id,child=recipe.parts.find(p=>p.id===id(inner));assert.equal(child.parent,id(outer));assert.ok(child.recipe.material.slice(0,3).every(c=>c>.55));assert.ok(child.recipe.parameters.edgeColor.every(c=>c<.45));
 }
 const thin=report.parts.find(p=>p.name.endsWith("Shape 6"));assert.equal(thin.produced.length,2);
 assert.equal(JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12))).meshes.length,recipe.parts.length);assert.equal(requests.length,0);
 const unresolved=report.parts.find(p=>p.name.endsWith("Shape 7")),sourceCanvas=$("#geometry-large-source-canvas"),readPixels=()=>sourceCanvas.evaluate(c=>Array.from(c.getContext("2d").getImageData(0,0,c.width,c.height).data).reduce((a,v,i)=>(a+v*((i%251)+1))%1000000007,0)),sourcePixels=await readPixels();
 const locate=page.getByRole("button",{name:"Locate source: "+unresolved.name,exact:true});await locate.click();assert.equal(await locate.getAttribute("aria-pressed"),"true");assert.notEqual(await readPixels(),sourcePixels);assert.match(await $("#geometry-large-source-focus").innerText(),/Shape 7/);if(dir)await page.screenshot({path:dir+"/moth-source-location.png"});await $("#geometry-large-source-clear").click();assert.equal(await readPixels(),sourcePixels);
 const relations=$("#geometry-large-plan-list li").filter({hasText:"Central structural volume"});assert.ok((await relations.allTextContents()).some(x=>x.includes("native root")));
 if(dir){await writeFile(dir+"/moth-geometry.glb",glb);await writeFile(dir+"/moth-geometry.json",JSON.stringify(recipe,null,2));await writeFile(dir+"/moth-report.json",JSON.stringify(report,null,2));}
 await $("#geometry-large-production-plan > summary").click();if(dir)await page.screenshot({path:dir+"/moth-quarter.png"});
 await $("[data-view='0,0']").click();if(dir)await page.screenshot({path:dir+"/moth-front.png"});
 await $("[data-view='90,0']").click();if(dir)await page.screenshot({path:dir+"/moth-side.png"});
 await $("[data-view='180,0']").click();if(dir)await page.screenshot({path:dir+"/moth-rear.png"});
 await $("#geometry-large-save").click();await $("#geometry-large-quick-status").filter({hasText:"Editable study saved"}).waitFor();await $("#geometry-large-production-plan > summary").click();await page.getByRole("button",{name:"Edit built part: "+pair[0].label,exact:true}).click();assert.equal(await $("#geometry-edit-part").inputValue(),pair[0].id);
 await page.getByText("Animate 3D parts",{exact:true}).click();for(const [i,item] of pair.entries()){await $("#geometry-motion-part").selectOption(item.id);await $("#geometry-motion-axis").selectOption("y");await $("#geometry-motion-middle").fill(String(i===0?45:-45));await $("#geometry-motion-interpolation").selectOption("smooth");await $("#geometry-motion-track").click();}
 const anim=await grab("#geometry-motion-glb"),j=JSON.parse(anim.subarray(20,20+anim.readUInt32LE(12)));assert.ok(j.animations[0].channels.length>=4);if(dir)await writeFile(dir+"/moth-animated.glb",anim);
 await $("#geometry-motion-save").click();await $("#geometry-motion-status").filter({hasText:"Editable 3D motion study saved"}).waitFor();
 const ctx=page.context();await ctx.route("**/api/**",r=>{if(r.request().url().includes("/api/ai/"))requests.push(r.request().url());return r.fulfill({json:{}});});
 await $("#studio-menu-open").click();await $("#studio-menu-search").fill("animate artwork from");await page.getByRole("button",{name:"Animate artwork from layers",exact:true}).click();const opened=ctx.waitForEvent("page",{timeout:45000});await $("#open-motion-assist").click();const motion=await opened;motion.on("pageerror",e=>errors.push(e.message));motion.on("dialog",d=>d.accept());
 await motion.locator("#motion-project-status").filter({hasText:/Save Motion here|Recovered saved Motion/}).waitFor({state:"attached",timeout:45000});await motion.locator("#studio-menu-open").click();await motion.locator("#studio-guide-cards [data-guide=motion-3d]").click();await motion.locator("#studio-guide-steps").getByRole("button",{name:"Open a 3D study",exact:true}).press("Enter");await motion.locator("#motion-geometry-status").filter({hasText:"Select a saved study"}).waitFor();const options=motion.locator("#motion-geometry-study option:not([value=''])");assert.ok(await options.count()>=1);
 await motion.locator("#motion-geometry-study").selectOption({label:await options.last().textContent()});await motion.locator("#motion-geometry-status").filter({hasText:"editable parts"}).waitFor();
 const motionGrab=async selector=>{const pending=motion.waitForEvent("download",{timeout:90000});await motion.locator(selector).click();return readFile(await(await pending).path());};
 assert.deepEqual(await motionGrab("#motion-geometry-glb"),anim);const still0=await motion.locator("#motion-geometry-canvas").evaluate(c=>c.toDataURL());await motion.locator("#motion-geometry-time").fill("1");assert.notEqual(await motion.locator("#motion-geometry-canvas").evaluate(c=>c.toDataURL()),still0);
 await motion.locator("#motion-geometry-time").fill("0");const fullStill=await motionGrab("#motion-geometry-png");if(dir)await writeFile(dir+"/moth-motion-reference.png",fullStill);const gif=await motionGrab("#motion-geometry-gif");assert.equal(gif.subarray(0,6).toString(),"GIF89a");await motion.locator("#motion-geometry-status").filter({hasText:"GIF exported"}).waitFor();console.log("Actual GIF audit",await motion.locator("#motion-geometry-status").textContent());if(dir){await writeFile(dir+"/moth-motion.gif",gif);await motion.screenshot({path:dir+"/moth-motion-studio.png"});}await motion.close();
 assert.equal(await $("#stage svg").evaluate(e=>e.outerHTML),before);assert.deepEqual(errors,[]);assert.equal(requests.length,0);
 await page.setViewportSize({width:390,height:844});await $('[data-destination="illustrate"]').click();await $("#experience-destination-geometry").click();await $("#geometry-reimagine-convert").click();await $("#geometry-large-preview").waitFor({state:"visible",timeout:45000});
 await $("#geometry-large-production-plan > summary").click();const mobileLocate=page.getByRole("button",{name:"Locate source: "+unresolved.name,exact:true});await mobileLocate.click();assert.ok(await $("#geometry-large-source-focus").isVisible());assert.equal(await mobileLocate.getAttribute("aria-pressed"),"true");assert.ok(!(await $(".geometry-large-stage").isVisible()));assert.ok(await $("#geometry-large-preview").evaluate(e=>e.scrollWidth<=e.clientWidth+2));if(dir)await page.screenshot({path:dir+"/moth-mobile-source-location.png"});await $("#geometry-large-source-clear").click();assert.ok(await $(".geometry-large-stage").isVisible());await $("#geometry-large-close").click();assert.equal(await $("#stage svg").evaluate(e=>e.outerHTML),before);
 console.log("Actual original unlabeled source: native closed surfaces, source-accounted group partition, independent measured attachment pivots, two native animated tracks and unchanged source passed.");
}finally{await b.close();}
