import {chromium} from "playwright";
import assert from "node:assert/strict";
import {writeFile} from "node:fs/promises";
const browser=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox"]});
try{
 const page=await browser.newPage({viewport:{width:1366,height:900}}),errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
 await page.route("**/api/**",r=>r.fulfill({json:{}}));await page.goto("http://127.0.0.1:8765/index.html?experience=0");const at=s=>page.locator(s),click=s=>at(s).click();
 await at("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 const png=await page.evaluate(()=>{const c=document.createElement("canvas");c.width=220;c.height=160;const x=c.getContext("2d");x.fillStyle="#b44157";x.fillRect(15,24,55,74);x.fillRect(139,24,55,74);x.fillStyle="#426b77";x.fillRect(70,24,46,74);x.fillStyle="#dab86d";x.fillRect(90,110,40,30);return c.toDataURL().split(",")[1];});
 const bytes=Buffer.from(png,"base64"),original=await at("#stage svg").evaluate(e=>e.outerHTML);if(process.env.INKLITH_EVIDENCE_DIR)await writeFile(process.env.INKLITH_EVIDENCE_DIR+"/raster-source.png",bytes);
 await at("#import-reference").setInputFiles({name:"region-studies.png",mimeType:"image/png",buffer:bytes});
 await click('.workspaces button[data-workspace="studio"]');await click('.tabs button[data-tab="trace"]');await at("#trace-engine").selectOption("guided");await click("#trace-guide-load");
 await at("#trace-guide-canvas").waitFor({state:"visible"});await click("#trace-guide-discovery > summary");
 await click("#trace-discovery-run");assert.equal(await at("#trace-discovery-results fieldset").count(),4);
 await click("#trace-discovery-results fieldset:first-child button");
 if(process.env.INKLITH_EVIDENCE_DIR)await page.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/raster-region-candidate.png"});
 assert.equal(await at("#stage svg").evaluate(e=>e.outerHTML),original);assert.equal(await at("#trace-guide-list option").count(),0);
 for(const field of await at("#trace-discovery-results fieldset input[type=checkbox]").all())await field.check();
 await click("#trace-discovery-apply");assert.equal(await at("#trace-guide-list option").count(),4);
 await click("#trace-discovery-run");assert.equal(await at("#trace-discovery-results fieldset").count(),0);assert.match(await at("#trace-discovery-status").textContent(),/existing owned samples untouched/);
 await click("#trace-discovery-discard");await click("#trace-start");await at("#trace-apply:not([disabled])").waitFor({state:"visible",timeout:45000});assert.equal(await at("#stage svg").evaluate(e=>e.outerHTML),original);
 await click("#trace-apply");await at("#stage svg [data-vf-label]").first().waitFor({state:"attached"});assert.notEqual(await at("#stage svg").evaluate(e=>e.outerHTML),original);
 const groups=await at("#stage svg").evaluate(e=>[...e.querySelectorAll("g[data-vf-label]")].map(g=>g.getAttribute("data-vf-label")));
 assert.ok(groups.filter(g=>/Discovered region/.test(g)).length>=4,JSON.stringify(groups));
 if(process.env.INKLITH_EVIDENCE_DIR)await page.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/raster-editable-reconstruction.png"});assert.deepEqual(errors,[]);
 console.log("Raster discovery: four separately reviewed masks, disconnected matching paint separated, existing ownership excluded, untouched master before trace application, editable groups rendered PASS.");
}finally{await browser.close();}
