import {chromium} from "playwright";
import assert from "node:assert/strict";
import {readFile,writeFile} from "node:fs/promises";
// Same mechanically distinct source as the earlier authored semantic fixture,
// with its names deliberately neutralized to exercise purely measured roles.
const shapes=[
 '<path id="vf-generic-1" d="M150 100 Q230 100 247 139 L247 260 Q245 306 150 310 Q55 306 53 260 L53 139 Q70 100 150 100Z" fill="#244a59"/>',
 '<path id="vf-generic-2" d="M85 109 Q85 38 150 30 Q215 38 215 109Z" fill="#ad9364"/>',
 '<ellipse id="vf-generic-3" cx="150" cy="177" rx="33" ry="32" fill="#e3c894"/>',
 '<ellipse id="vf-generic-4" cx="100" cy="249" rx="18" ry="15" fill="#65c3b5"/>',
 '<ellipse id="vf-generic-5" cx="200" cy="249" rx="18" ry="15" fill="#c47b71"/>',
 '<path id="vf-generic-6" d="M90 322L210 322L150 331Z" fill="#715d50"/>'
],svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 340">'+shapes.join("")+'</svg>';
const b=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox"]});const dir=process.env.INKLITH_EVIDENCE_DIR;try{
 const p=await b.newPage({viewport:{width:820,height:1180},acceptDownloads:true}),$=s=>p.locator(s),errors=[],requests=[];p.on("pageerror",e=>errors.push(e.message));p.on("dialog",d=>d.accept());await p.route("**/api/**",r=>{if(r.request().url().includes("/api/ai/"))requests.push(r.request().url());return r.fulfill({json:{}});});
 await p.goto("http://127.0.0.1:8765/?experience=1");await $("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});await $("#import-project").setInputFiles({name:"unnamed-stack.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,id:"vf-generic-stack",name:"Independent unlabeled fixture",svg,effects:{}}))});await $("#stage #vf-generic-1").waitFor({state:"attached"});await $('[data-destination="illustrate"]').click();
 const before=await $("#stage svg").evaluate(e=>e.outerHTML),grab=async s=>{const dl=p.waitForEvent("download",{timeout:60000});if(["#geometry-large-download","#geometry-large-editable"].includes(s)&&!await $(".geometry-export-options").evaluate(e=>e.open))await $(".geometry-export-options > summary").click();await $(s).click();return readFile(await(await dl).path());};if(dir)await p.screenshot({path:dir+"/stack-source.png"});
 await $("#experience-destination-geometry").click();await $("#geometry-reimagine-convert").click();try{await $("#geometry-large-preview").waitFor({state:"visible",timeout:20000});}catch(e){console.log("stack failure",await $("#geometry-plan-feedback").textContent());throw e;}
 const recipe=JSON.parse(await grab("#geometry-large-editable")),glb=await grab("#geometry-large-download");await $("#geometry-large-production-plan > summary").click();const report=JSON.parse(await grab("#geometry-large-plan-download"));
 assert.match(report.summary,/stacked structural interpretation/);assert.equal(report.visibleLayers,6);assert.equal(report.unresolvedGroups.length,1);assert.equal(recipe.parts.length,5);
 const lower=recipe.parts.find(x=>x.parent===null),upper=recipe.parts.find(x=>x.label==="Upper structural volume");assert.equal(upper.parent,lower.id);assert.ok(lower.sweep&&upper.sweep);assert.equal(requests.length,0);await $("#geometry-large-production-plan > summary").click();
 if(dir){await p.screenshot({path:dir+"/stack-quarter.png"});await writeFile(dir+"/stack-native.glb",glb);await writeFile(dir+"/stack-recipe.json",JSON.stringify(recipe,null,2));await writeFile(dir+"/stack-report.json",JSON.stringify(report,null,2));}
 await $("[data-view='90,0']").click();if(dir)await p.screenshot({path:dir+"/stack-side.png"});await $("#geometry-large-save").click();await $("#geometry-large-quick-status").filter({hasText:"Editable study saved"}).waitFor();assert.equal(await $("#stage svg").evaluate(e=>e.outerHTML),before);assert.deepEqual(errors,[]);console.log("Independent original unlabeled stacked surface fixture: five native solid parts, one explicit unresolved original group, exact source, tablet viewport, local only.");
}finally{await b.close();}
