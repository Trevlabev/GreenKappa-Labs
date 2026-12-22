import {chromium} from "playwright";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const browser=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox"]});
try{
 const context=await browser.newContext({viewport:{width:1366,height:900},acceptDownloads:true});
 const page=await context.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
 await page.route("**/api/**",r=>r.fulfill({json:{}}));
 await page.goto("http://127.0.0.1:8765/index.html?experience=0");
 const at=s=>page.locator(s);
 await at("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 await at("#import-svg").setInputFiles({name:"beta-botanical-moth.svg",mimeType:"image/svg+xml",buffer:await readFile(new URL("fixtures/beta-botanical-moth.svg",import.meta.url))});
 await at('#stage path[fill="#557a60"]').first().waitFor({state:"attached"});
 const before=await at("#stage").innerHTML();
 async function open(){await at('.workspaces button[data-workspace="color"]').click();if(!await at("#pigment-inventory").evaluate(e=>e.open))await at("#pigment-inventory > summary").click();}
 await open();
 const inks=[{brand:"Synthetic fixture",name:"Forest",hex:"#557a60",owned:true},{brand:"Synthetic fixture",name:"Ochre",hex:"#d5ad64",owned:true},{brand:"Synthetic fixture",name:"Paper",hex:"#f4e7cb",owned:false}];
 await at("#pigment-import").setInputFiles({name:"synthetic-catalog.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,inks}))});
 await at("#pigment-status").filter({hasText:"2 owned of 3"}).waitFor();
 await at("#pigment-match-artwork").click();
 await at("#pigment-matches").filter({hasText:"Forest"}).waitFor();
 assert.ok((await at("#pigment-matches").innerText()).includes("Ochre"));assert.match(await at("#pigment-matches").innerText(),/Artwork #557a60/);
 assert.ok(!(await at("#pigment-matches").innerText()).includes("Paper"));
 await at("#pigment-owned-only").uncheck();
 await at("#pigment-matches").filter({hasText:"Paper"}).waitFor();
 assert.equal(await at("#stage").innerHTML(),before,"Matching swatches does not change original artwork");
 // Explicit digital pigment application affects one vector fill; matching alone never mutates the master.
 const id=await at('#stage path[fill="#557a60"]').first().getAttribute("id");
 await at('.workspaces button[data-workspace="studio"]').click();await at('.tabs button[data-tab="geometry"]').click();
 await at("#regions").evaluate((e,id)=>{e.value=id;e.dispatchEvent(new Event("change",{bubbles:true}));},id);
 await open();await at("#pigment-select").selectOption({label:"Synthetic fixture · Ochre · owned"});await at("#pigment-apply-fill").click();
 assert.equal(await at('#stage #'+id).getAttribute("fill"),"#d5ad64");
 await at("#pigment-select").selectOption({label:"Synthetic fixture · Paper"});await at("#pigment-apply-fill").click();
 await at("#pigment-status").filter({hasText:"Choose an owned pigment."}).waitFor();
 assert.equal(await at('#stage #'+id).getAttribute("fill"),"#d5ad64");
 await at("#undo").click();assert.equal(await at('#stage #'+id).getAttribute("fill"),"#557a60");

 await at("#pigment-suggest").click();await at("#pigment-status").filter({hasText:"Not an ink mixing recipe."}).waitFor();
 await at("#pigment-mix-a").selectOption({label:"Synthetic fixture · Forest · owned"});
 await at("#pigment-mix-b").selectOption({label:"Synthetic fixture · Ochre · owned"});
 await at("#pigment-mix-ratio").fill("50");await at("#pigment-mix-result").filter({hasText:"digital 50:50"}).waitFor();
 const dl=page.waitForEvent("download");await at("#pigment-export").click();const download=await dl;
 const exported=JSON.parse(await readFile(await download.path(),"utf8"));assert.deepEqual(exported,{version:1,inks});
 if(process.env.INKLITH_EVIDENCE_DIR)await page.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/pigment-moth.png"});
 await page.reload();await at("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});await at('#stage path[fill="#557a60"]').first().waitFor({state:"attached"});await open();
 await at("#pigment-status").filter({hasText:"2 owned of 3"}).waitFor();
 await at("#pigment-match-artwork").click();await at("#pigment-matches").filter({hasText:"Forest"}).waitFor();
 assert.deepEqual(errors,[]);console.log("Botanical moth: rendered palette extraction, catalog and ownership, color comparison, exact inventory export and browser reopen PASS");
}finally{await browser.close();}
