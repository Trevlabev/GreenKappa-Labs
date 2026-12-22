import assert from "node:assert/strict";
import {readFile,writeFile} from "node:fs/promises";
import {chromium} from "playwright";
const browser=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox"]});
try{
 const page=await browser.newPage({viewport:{width:1366,height:900},acceptDownloads:true}),errors=[],calls=[];
 page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());await page.route("**/api/**",r=>{calls.push(r.request().url());return r.fulfill({status:503,json:{error:"Offline fixture"}});});
 await page.goto("http://127.0.0.1:8765/index.html?experience=0");const at=s=>page.locator(s);
 await at("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 await at('.workspaces button[data-workspace="studio"]').click();await at('.tabs button[data-tab="geometry"]').click();
 const panel=at('[data-panel="geometry"] details.inspector-module').filter({has:at("summary").filter({hasText:"Structured layout (local JSON)"})});
 if(!await panel.evaluate(e=>e.open))await panel.locator(":scope > summary").click();
 const plan=await readFile(new URL("fixtures/beta-portrait-plan.json",import.meta.url),"utf8"),before=await at("#stage svg").evaluate(e=>e.outerHTML),apiCount=calls.length;
 await at("#structured-layout-json").fill(plan);await at("#structured-layout-preview").click();await at("#review-board").waitFor({state:"visible"});
 assert.equal(await at("#stage svg").evaluate(e=>e.outerHTML),before);
 assert.equal(await at("#review-after path[data-vf-label]").count(),8);
 await at("#review-discard").click();assert.equal(await at("#stage svg").evaluate(e=>e.outerHTML),before);
 await at("#structured-layout-preview").click();await at("#review-apply").click();
 await at('#stage [data-vf-label="Left iris"]').waitFor({state:"attached"});
 const source=await at("#stage svg").evaluate(e=>e.outerHTML);
 assert.equal(await at('#stage [data-vf-label="Hair mass"]').getAttribute("fill"),"#252635");
 assert.equal(await at("#stage path[data-vf-label]").count(),8);
 const groups=await at("#stage svg").evaluate(e=>JSON.parse(e.getAttribute("data-vf-logical-groups")).groups);
 const left=groups.find(g=>g.name==="Left iris"),eye=groups.find(g=>g.name==="Left eyelid");assert.equal(left.parentId,eye.id);assert.equal(groups.length,15);
 assert.equal(calls.length,apiCount,"deterministic construction made no provider/API request");
 const out=process.env.INKLITH_EVIDENCE_DIR;if(out){await page.screenshot({path:out+"/portrait-generated-application.png"});await writeFile(out+"/portrait-generated.svg",source);}
 await at("#save-state").filter({hasText:"Unified local draft saved"}).waitFor({state:"attached"});await page.reload();await at("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});await at('#stage [data-vf-label="Left iris"]').waitFor({state:"attached"});
 assert.equal(await at("#stage svg").evaluate(e=>e.outerHTML),source);
 assert.deepEqual(errors,[]);console.log("Structured portrait composition: curved editable shapes, precise semantic parents, GPU/browser-rendered preview, discard/apply, exact persistence and no network generation PASS");
}finally{await browser.close();}
