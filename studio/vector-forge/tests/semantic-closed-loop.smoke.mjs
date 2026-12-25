import {chromium} from "playwright";
import assert from "node:assert/strict";
import {readFile,writeFile} from "node:fs/promises";
import {evaluateFramedJSON} from "../frames.mjs";
// Original asymmetric Art Nouveau ornament: independent compound path
// with a deliberate opening and copper-to-gold pigment gradient.
function pendant(rot=0){
 const curve=side=>Array.from({length:160},(_,i)=>{
  const a=i*Math.PI*2/160,r=(1/Math.hypot(Math.cos(a)/59,Math.sin(a)/69))*(1+.075*Math.cos(3*a))+side*(7+1.6*Math.sin(a)+1.2*Math.cos(2*a));
  return [90+r*Math.cos(a),90+r*Math.sin(a)].map(v=>v.toFixed(2)).join(" ");
 }).map((v,i)=>(i?"L":"M")+v).join(" ")+" Z";
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180"><defs><linearGradient id="vf-loop-gold" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#6b292d"/><stop offset=".35" stop-color="#b9653a"/><stop offset=".7" stop-color="#e6b96d"/><stop offset="1" stop-color="#f4e9b7"/></linearGradient></defs><path id="vf-loop-art" transform="rotate('+rot+' 90 90)" fill-rule="evenodd" d="'+curve(1)+' '+curve(-1)+'" fill="url(#vf-loop-gold)"/></svg>';
}
const browser=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox"]}),dir=process.env.INKLITH_EVIDENCE_DIR;
try{
 const p=await browser.newPage({viewport:{width:1366,height:900},acceptDownloads:true}),$=s=>p.locator(s),errors=[],requests=[];
 p.on("pageerror",e=>errors.push(e.message));p.on("dialog",d=>d.accept());await p.route("**/api/**",r=>{if(r.request().url().includes("/api/ai/"))requests.push(r.request().url());return r.fulfill({json:{}});});
 await p.goto("http://127.0.0.1:8765/?experience=1");await $("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 await $("#import-project").setInputFiles({name:"ornamental-loop.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,id:"vf-ornamental-loop",name:"Art Nouveau pendant",svg:pendant(),effects:{}}))});
 await $("#stage #vf-loop-art").waitFor({state:"attached"});await $('[data-destination="illustrate"]').click();
 const before=await $("#stage svg").evaluate(e=>e.outerHTML);
 if(dir)await p.screenshot({path:dir+"/pendant-source.png"});
 const grab=async s=>{const dl=p.waitForEvent("download",{timeout:60000});if(["#geometry-large-download","#geometry-large-editable"].includes(s)&&!await $(".geometry-export-options").evaluate(e=>e.open))await $(".geometry-export-options > summary").click();await $(s).click();return readFile(await(await dl).path());};
 await $("#experience-destination-geometry").click();await $("#geometry-reimagine-convert").click();
 if(process.env.INKLITH_LOOP_BASELINE==="1"){
  await $("#geometry-plan-feedback").filter({hasText:"Not enough structural evidence"}).waitFor({timeout:30000});assert.ok(!await $("#geometry-large-preview").isVisible());
  if(dir)await p.screenshot({path:dir+"/pendant-baseline-refused.png"});
  console.log("0.116 refused the actual authored compound ornament");
 }else{
  try{await $("#geometry-large-preview").waitFor({state:"visible",timeout:60000});}catch(e){console.log(await $("#geometry-plan-feedback").textContent());throw e;}
  const source=await grab("#geometry-large-editable"),recipe=JSON.parse(source),glb=await grab("#geometry-large-download");
  await $("#geometry-large-production-plan > summary").click();const report=JSON.parse(await grab("#geometry-large-plan-download"));assert.match(report.summary,/closed ornamental loop/);assert.equal(report.unresolvedGroups.length,0);assert.equal(report.visibleLayers,1);assert.equal(recipe.parts.length,1);const root=recipe.parts[0];assert.equal(root.sweep.closed,true);assert.ok(root.sweep.vertexColors.length>400);
  const model=evaluateFramedJSON(JSON.stringify(recipe));assert.ok(model.nodes[0].asset.report.valid);
  await $("#geometry-large-production-plan > summary").click();
  for(const [key,angle] of [["front","0,0"],["quarter","35,15"],["side","90,0"]]){await $("[data-view='"+angle+"']").click();if(dir)await p.screenshot({path:dir+"/pendant-"+key+".png"});}
  if(dir){await writeFile(dir+"/pendant-native.glb",glb);await writeFile(dir+"/pendant-recipe.json",source);await writeFile(dir+"/pendant-report.json",JSON.stringify(report,null,2));}
  await $("#geometry-large-save").click();await $("#geometry-large-quick-status").filter({hasText:"Editable study saved"}).waitFor();await $("#geometry-large-edit").click();
  await $("#geometry-edit-part").selectOption(root.id);await $("#geometry-structural-parameters [data-semantic-parameter=pathLengthPercent]").fill("110");await $("#geometry-structural-parameters [data-semantic-parameter=depthBendPercent]").fill("145");await $("#geometry-edit-apply").click();
  await $("#procedural-geometry-status").filter({hasText:"linked part"}).waitFor({timeout:60000});
  const revised=await grab("#procedural-geometry-source"),refined=JSON.parse(revised);assert.equal(refined.parts[0].sweep.closed,true);assert.notDeepEqual(refined.parts[0].sweep.path,root.sweep.path);assert.deepEqual(refined.parts[0].sweep.vertexColors,root.sweep.vertexColors);
  const refinedGlb=await grab("#procedural-geometry-glb");assert.notDeepEqual(refinedGlb,glb);
  await $("#procedural-geometry-reopen").setInputFiles({name:"pendant-refined.json",mimeType:"application/json",buffer:revised});
  await $("#procedural-geometry-status").filter({hasText:"linked part"}).waitFor({timeout:60000});assert.deepEqual(await grab("#procedural-geometry-glb"),refinedGlb);
  if(dir){await writeFile(dir+"/pendant-refined.glb",refinedGlb);await writeFile(dir+"/pendant-refined.json",revised);await p.screenshot({path:dir+"/pendant-edit.png"});}
  if(!await $("#geometry-motion-part").isVisible())await p.getByText("Animate 3D parts",{exact:true}).click();
  await $("#geometry-motion-part").selectOption(root.id);await $("#geometry-motion-axis").selectOption("y");await $("#geometry-motion-track").click();
  const animated=await grab("#geometry-motion-glb"),metadata=JSON.parse(animated.subarray(20,20+animated.readUInt32LE(12)));assert.ok(metadata.animations[0].channels.length>=2);assert.ok(metadata.meshes.every(m=>m.primitives[0].attributes.COLOR_0!==undefined));
  if(dir)await writeFile(dir+"/pendant-animated.glb",animated);
  await $("#geometry-motion-save").click();await $("#geometry-project-status").filter({hasText:"saved local stud"}).waitFor();
  const ctx=p.context();await ctx.route("**/api/**",r=>{if(r.request().url().includes("/api/ai/"))requests.push(r.request().url());return r.fulfill({json:{}});});
  await $("#studio-menu-open").click();await $("#studio-menu-search").fill("animate artwork from");await p.getByRole("button",{name:"Animate artwork from layers",exact:true}).click();const opened=ctx.waitForEvent("page",{timeout:45000});await $("#open-motion-assist").click();const motion=await opened;motion.on("pageerror",e=>errors.push(e.message));motion.on("dialog",d=>d.accept());
  await motion.locator("#motion-project-status").filter({hasText:/Save Motion here|Recovered saved Motion/}).waitFor({state:"attached",timeout:45000});await motion.locator("#studio-menu-open").click();await motion.locator("#studio-guide-cards [data-guide=motion-3d]").click();await motion.locator("#studio-guide-steps").getByRole("button",{name:"Open a 3D study",exact:true}).press("Enter");await motion.locator("#motion-geometry-status").filter({hasText:"Select a saved study"}).waitFor();const options=motion.locator("#motion-geometry-study option:not([value=''])");assert.ok(await options.count()>=1);
  await motion.locator("#motion-geometry-study").selectOption({label:await options.last().textContent()});await motion.locator("#motion-geometry-status").filter({hasText:"editable parts"}).waitFor();
  const motionGrab=async selector=>{const pending=motion.waitForEvent("download",{timeout:90000});await motion.locator(selector).click();return readFile(await(await pending).path());};
  assert.deepEqual(await motionGrab("#motion-geometry-glb"),animated);const still0=await motion.locator("#motion-geometry-canvas").evaluate(c=>c.toDataURL());await motion.locator("#motion-geometry-time").fill("1");assert.notEqual(await motion.locator("#motion-geometry-canvas").evaluate(c=>c.toDataURL()),still0);
  const gif=await motionGrab("#motion-geometry-gif");assert.equal(gif.subarray(0,6).toString(),"GIF89a");await motion.locator("#motion-geometry-status").filter({hasText:"GIF exported"}).waitFor();if(dir){await writeFile(dir+"/pendant-motion.gif",gif);await motion.screenshot({path:dir+"/pendant-motion.png"});}await motion.close();
  assert.equal(await $("#stage svg").evaluate(e=>e.outerHTML),before);
  await p.setViewportSize({width:390,height:844});await $('[data-destination="illustrate"]').click();
  await $("#import-project").setInputFiles({name:"rotated-ornament.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,id:"vf-rotated-loop",name:"Rotated pendant",svg:pendant(77),effects:{}}))});
  await $("#stage #vf-loop-art").waitFor({state:"attached"});await $("#experience-destination-geometry").click();await $("#geometry-reimagine-convert").click();await $("#geometry-large-preview").waitFor({state:"visible",timeout:60000});
  const second=JSON.parse(await grab("#geometry-large-editable"));assert.equal(second.parts[0].sweep.closed,true);if(dir)await p.screenshot({path:dir+"/pendant-phone.png"});
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);console.log(report.summary);console.log("Actual browser: source, closed native model, editable dimensions/depth, exact reopen, shared Motion GIF/GLB, rotated phone fixture passed.");
 }
}finally{await browser.close();}
