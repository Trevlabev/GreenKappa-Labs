import {chromium} from "playwright";
import assert from "node:assert/strict";
import {readFile,writeFile} from "node:fs/promises";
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
 await at("#pigment-status").filter({hasText:"0 owned of 296"}).waitFor();
 await at("#pigment-match-custom").click();
 assert.match(await at("#pigment-matches").innerText(),/Eternal Ink/);
 await at("#pigment-owned-only").check();
 const inks=[{brand:"Synthetic fixture",name:"Forest",hex:"#557a60",owned:true},{brand:"Synthetic fixture",name:"Ochre",hex:"#d5ad64",owned:true},{brand:"Synthetic fixture",name:"Paper",hex:"#f4e7cb",owned:false}];
 await at("#pigment-import").setInputFiles({name:"synthetic-catalog.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,inks}))});
 await at("#pigment-status").filter({hasText:"2 owned of 299"}).waitFor();
 await at("#pigment-match-artwork").click();
 await at("#pigment-matches").filter({hasText:"Forest"}).waitFor();
 await at("#pigment-artwork-coverage").waitFor({state:"visible"});const coverageText=await at("#pigment-coverage-rows").innerText();assert.match(coverageText,/of visible sample/);assert.match(coverageText,/Owned:/);assert.match(coverageText,/Catalog:/);
 assert.ok(await at("#pigment-coverage-rows .pigment-coverage-card").count()<=4);if(await at("#pigment-coverage-more").isVisible()){await at("#pigment-coverage-more").click();assert.ok(await at("#pigment-coverage-rows .pigment-coverage-card").count()>4);await at("#pigment-coverage-more").click();}
 if(process.env.INKLITH_EVIDENCE_DIR){await at("#pigment-artwork-coverage h3").scrollIntoViewIfNeeded();await page.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/artwork-ink-coverage-plan.png"});}
 const coverageDownload=page.waitForEvent("download");await at("#pigment-export-coverage").click();const coverageCSV=await readFile(await(await coverageDownload).path(),"utf8");assert.match(coverageCSV,/not ink amount/);const percentages=coverageCSV.split("\n").slice(1).map(line=>Number(line.split(",")[1].replace(/"/g,"")));assert.ok(Math.abs(percentages.reduce((a,b)=>a+b,0)-100)<.15);assert.equal(await at("#stage").innerHTML(),before);
 if(process.env.INKLITH_EVIDENCE_DIR){await writeFile(process.env.INKLITH_EVIDENCE_DIR+"/artwork-ink-coverage.csv",coverageCSV);}

 assert.ok((await at("#pigment-matches").innerText()).includes("Ochre"));assert.match(await at("#pigment-matches").innerText(),/Artwork #557a60/);
 assert.ok(!(await at("#pigment-matches").innerText()).includes("Paper"));
 const targetCard=at('[data-pigment-match-target="#557a60"]');await targetCard.getByRole("button",{name:"Select Synthetic fixture Forest reference",exact:true}).click();assert.equal(await at("#pigment-select option:checked").innerText(),"Synthetic fixture · Forest · owned");assert.equal(await at("#stage").innerHTML(),before);await at("#pigment-paint-swatch").click();assert.equal(await at("#brush-color").inputValue(),"#557a60");assert.equal(await at("#pen-color").inputValue(),"#557a60");await at("#pigment-pin-ink").click();await at("#pigment-project-references").filter({hasText:"Planned ink"}).waitFor();assert.equal(await at("#stage").innerHTML(),before);
 await targetCard.getByRole("button",{name:"Compare digital blend for #557a60",exact:true}).click();await at("#pigment-blend-comparison").filter({hasText:"Target #557a60"}).waitFor();assert.equal(await at("#stage").innerHTML(),before);await at("#pigment-multiple-blend > summary").click();
 await at("#pigment-custom-hex").fill("#bb8855");await at("#pigment-match-custom").click();await at('[data-pigment-match-target="#bb8855"]').waitFor();assert.equal(await at("#pigment-artwork-coverage").isVisible(),false);assert.equal(await at("[data-pigment-match-target]").count(),1);assert.equal(await at("#stage").innerHTML(),before);
 if(process.env.INKLITH_EVIDENCE_DIR)await at("#pigment-custom-target").screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/custom-ink-color-match.png"});
 await at("#pigment-match-artwork").click();await at('[data-pigment-match-target="#557a60"]').waitFor();
 await at("#pigment-owned-only").uncheck();
 await at("#pigment-matches").filter({hasText:"Paper"}).waitFor();
 assert.equal(await at("#stage").innerHTML(),before,"Matching swatches does not change original artwork");
 // Explicit digital pigment application affects one vector fill; matching alone never mutates the master.
 const id=await at('#stage path[fill="#557a60"]').first().getAttribute("id");
 await at('.workspaces button[data-workspace="studio"]').click();await at('.tabs button[data-tab="geometry"]').click();
 await at("#regions").evaluate((e,id)=>{e.value=id;e.dispatchEvent(new Event("change",{bubbles:true}));},id);
 await open();await at("#pigment-custom-hex").fill("#d5ad64");await at("#pigment-match-custom").click();await at('[data-pigment-match-target="#d5ad64"]').getByRole("button",{name:"Apply Synthetic fixture Ochre reference to selected artwork fill",exact:true}).click();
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
 const exported=JSON.parse(await readFile(await download.path(),"utf8"));assert.equal(exported.version,1);assert.equal(exported.inks.length,299);assert.deepEqual(exported.inks.filter(x=>x.brand==="Synthetic fixture"),inks);assert.equal(exported.inks.filter(x=>x.brand==="Eternal Ink"&&x.owned).length,0);
 if(process.env.INKLITH_EVIDENCE_DIR)await page.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/pigment-moth.png"});
 await page.reload();await at("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});await at('#stage path[fill="#557a60"]').first().waitFor({state:"attached"});await open();
 await at("#pigment-status").filter({hasText:"2 owned of 299"}).waitFor();
 await at("#pigment-match-artwork").click();await at("#pigment-matches").filter({hasText:"Forest"}).waitFor();

 await at("#pigment-load-eternal").click();await at("#pigment-status").filter({hasText:"Manufacturer reference catalog loaded"}).waitFor();
 await at("#pigment-select").selectOption({label:"Eternal Ink · Bright Orange"});await at("#pigment-toggle-owned").click();await at("#pigment-status").filter({hasText:"3 owned of 299"}).waitFor();
 await at("#pigment-mix-a").selectOption({label:"Eternal Ink · Bright Orange · owned"});await at("#pigment-mix-b").selectOption({label:"Synthetic fixture · Forest · owned"});await at("#pigment-mix-ratio").fill("35");await at("#pigment-recipe-name").fill("Moth amber study");await at("#pigment-save-recipe").click();await at("#pigment-project-references").filter({hasText:"Moth amber study"}).waitFor();
 await at("#pigment-project-skin").fill("#90654d");await at("#pigment-project-opacity").fill("65");await at("#pigment-project-references").filter({hasText:"digital skin preview"}).waitFor();

 // Another manufacturer fixture imports through a quoted, provenance-aware CSV.
 await at("#pigment-import").setInputFiles({name:"sample-maker.csv",mimeType:"text/csv",buffer:Buffer.from('brand,name,hex,reference,source,owned\n"Fixture, Co.","Cream",#ead5b3,C01,Synthetic QA,true')});await at("#pigment-status").filter({hasText:"4 owned of 300"}).waitFor();
 await at("#pigment-multiple-blend > summary").click();await at("#pigment-blend-add").click();for(const [i,label,weight] of [[1,"Eternal Ink · Bright Orange","2"],[2,"Synthetic fixture · Forest","3"],[3,"Fixture, Co. · Cream","1"]]){await page.getByLabel("Digital blend swatch "+i,{exact:true}).selectOption({label});await page.getByLabel("Digital blend weight "+i,{exact:true}).fill(weight);}
 await at("#pigment-blend-name").fill("Moth three-color study");await at("#pigment-blend-save").click();await at("#pigment-project-references").filter({hasText:"Moth three-color study"}).waitFor();
 await at("#pigment-blend-suggest").click();await at("#pigment-blend-comparison").filter({hasText:"closest single"}).waitFor();await at("#pigment-blend-name").fill("Moth suggested target");await at("#pigment-blend-save").click();await at("#pigment-project-references").filter({hasText:"Moth suggested target"}).waitFor();
 if(process.env.INKLITH_EVIDENCE_DIR)await at("#pigment-multiple-blend").screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/suggested-owned-color-match.png"});
 await at("#pigment-artwork-skin-preview").click();await at("#pigment-artwork-preview-output").waitFor({state:"visible"});assert.ok(await at("#pigment-artwork-preview").evaluate(c=>c.width>0&&c.getContext("2d").getImageData(c.width>>1,c.height>>1,1,1).data[3]===255));
 if(process.env.INKLITH_EVIDENCE_DIR){await at("#pigment-artwork-preview-output").screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/moth-digital-skin-preview.png"});await at("#pigment-multiple-blend").screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/three-swatch-digital-blend.png"});}
 // Local chart pixel sample with explicit provenance and no stored image.
 const chart=await page.evaluate(()=>{const c=document.createElement("canvas");c.width=100;c.height=70;const g=c.getContext("2d");g.fillStyle="#6789ab";g.fillRect(0,0,100,70);return c.toDataURL("image/png").split(",")[1];});
 await at("#pigment-chart-sampler > summary").click();await at("#pigment-chart-file").setInputFiles({name:"synthetic-swatch.png",mimeType:"image/png",buffer:Buffer.from(chart,"base64")});await at("#pigment-chart-canvas").waitFor({state:"visible"});await at("#pigment-chart-canvas").click();await at("#pigment-chart-use").click();assert.equal(await at("#pigment-hex").inputValue(),"#6789ab");await at("#pigment-brand").fill("Local fixture");await at("#pigment-name").fill("Sample blue");await at("#pigment-reference").fill("Test 01");await at("#pigment-save").click();await at("#pigment-status").filter({hasText:"301"}).waitFor();
 if(process.env.INKLITH_EVIDENCE_DIR)await at("#pigment-chart-sampler").screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/local-chart-sampling.png"});
 await at("#pigment-chart-clear").click();assert.equal(await at("#pigment-chart-canvas").isVisible(),false);
 const refDownload=page.waitForEvent("download");await at("#pigment-export-reference").click();const sheet=await readFile(await(await refDownload).path(),"utf8");assert.ok(sheet.includes("Project ink plan")&&sheet.includes("Moth amber study")&&sheet.includes("Moth three-color study")&&sheet.includes("digital weights")&&sheet.includes("#90654d"));
 if(process.env.INKLITH_EVIDENCE_DIR){await at("#pigment-project-references").screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/pigment-project-reference.png"});await writeFile(process.env.INKLITH_EVIDENCE_DIR+"/pigment-reference-sheet.svg",sheet);}
 await at("#save-state").filter({hasText:"Unified local draft saved"}).waitFor({state:"attached"});await page.reload();await at("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});await open();await at("#pigment-project-references").filter({hasText:"Moth amber study"}).waitFor();assert.equal(await at("#pigment-project-skin").inputValue(),"#90654d");
 const cp=page.waitForEvent("download");await at("#export-complete").evaluate(e=>e.click());const doc=JSON.parse(await readFile(await(await cp).path(),"utf8"));assert.equal(doc.settings.pigments.recipes[0].name,"Moth amber study");assert.equal(doc.settings.pigments.inkPlan[0].name,"Forest");assert.equal(doc.settings.tools.brushColor,"#557a60");assert.equal(doc.settings.pigments.recipes[1].ingredients.length,3);assert.match(doc.settings.pigments.recipes[2].target,/^#[a-f0-9]{6}$/);
 const zipPending=page.waitForEvent("download");await at("#export-studio-archive").evaluate(e=>e.click());const zipBytes=await readFile(await(await zipPending).path());
 const fresh=await browser.newContext({viewport:{width:1366,height:900}}),freshPage=await fresh.newPage();freshPage.on("dialog",d=>d.accept());await freshPage.route("**/api/**",r=>r.fulfill({json:{}}));await freshPage.goto("http://127.0.0.1:8765/index.html?experience=0");await freshPage.locator("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});await freshPage.locator("#import-complete").setInputFiles({name:"pigment-project.inklith.zip",mimeType:"application/zip",buffer:zipBytes});await freshPage.locator("#stage path[fill='#557a60']").first().waitFor({state:"attached"});await freshPage.locator('.workspaces button[data-workspace="color"]').click();if(!await freshPage.locator("#pigment-inventory").evaluate(e=>e.open))await freshPage.locator("#pigment-inventory > summary").click();await freshPage.locator("#pigment-project-references").filter({hasText:"Moth amber study"}).waitFor();await fresh.close();
 console.log("Manufacturer references, owned toggle, named digital blend, skin display approximation, export, local and cross-profile project recovery PASS");
 assert.deepEqual(errors,[]);console.log("Botanical moth: rendered palette extraction, catalog and ownership, color comparison, exact inventory export and browser reopen PASS");
}finally{await browser.close();}
