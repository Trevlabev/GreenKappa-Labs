import {chromium} from "playwright";
import assert from "node:assert/strict";
import {readFile,writeFile} from "node:fs/promises";
import {readMotionZip} from "../motion-preview.mjs";
const browser=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const evidence=process.env.INKLITH_EVIDENCE_DIR;
try{
 const page=await browser.newPage({viewport:{width:1366,height:900},acceptDownloads:true}),$=s=>page.locator(s),errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());await page.route("**/api/**",r=>r.fulfill({status:503,json:{error:"Offline fixture"}}));
 const click=id=>$(id).evaluate(e=>e.click()),change=(id,v)=>$(id).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event("change",{bubbles:true}));},v);
 const download=async id=>{const pending=page.waitForEvent("download",{timeout:20000});await click(id);return readFile(await(await pending.catch(async e=>{console.log("download failure",id,await $("#native-uv-status").textContent(),errors);throw e;})).path());};
 const layout=async()=>JSON.parse(await download("#native-uv-save"));
 const ready=()=>$("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached",timeout:30000});
 await page.goto("http://127.0.0.1:8765/index.html?experience=0");await ready();
 const fixture=await readFile(new URL("fixtures/caliber-botanical-crest.svg",import.meta.url),"utf8");
 await $("#import-project").setInputFiles({name:"crest.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,id:"vf-print-placement",name:"Botanical crest",svg:fixture,effects:{}}))});await $("#stage #vf-petal-east").waitFor({state:"attached"});
 await $('.workspaces button[data-workspace="color"]').click();if(!await $("#pigment-inventory").evaluate(e=>e.open))await $("#pigment-inventory > summary").click();
 await $("#pigment-import").setInputFiles({name:"catalog.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,inks:[{brand:"Synthetic placement",name:"Deep plum",hex:"#864b85",owned:true}]}))});
 await $("#pigment-select").locator('option').filter({hasText:"Synthetic placement · Deep plum · owned"}).waitFor({state:"attached"});
 // Print settings intentionally differ from the actual placement.
 await change("#print-size","12");await change("#preflight-black","45");await $("#print-mirror").evaluate(e=>{e.checked=true;e.dispatchEvent(new Event("change",{bubbles:true}));});
 await $('.workspaces button[data-workspace="body"]').click();await $("#native-uv-region-info").filter({hasText:"0/12 tattoos"}).waitFor({state:"attached"});
 await $("#native-uv-capture").click();await $("#native-uv-list option").nth(1).waitFor({state:"attached"});
 const independent=await page.evaluate(()=>{const c=document.createElement("canvas");c.width=600;c.height=400;const g=c.getContext("2d");g.fillStyle="#864b85";g.fillRect(110,80,340,240);g.fillStyle="#101010";g.fillRect(110,80,40,240);return c.toDataURL("image/png").split(",")[1];});
 await $("#native-uv-image").setInputFiles({name:"Independent-plum-tattoo.png",mimeType:"image/png",buffer:Buffer.from(independent,"base64")});await $("#native-uv-list option").nth(2).waitFor({state:"attached"});await change("#native-uv-width","3");await change("#native-uv-art-height","2");await change("#native-rotate-angle","23");await change("#native-bend","30");
 const before=await layout(),art=await $("#stage svg").evaluate(e=>e.outerHTML);assert.equal(before.placements.length,2);assert.equal(before.placements[1].name,"Independent-plum-tattoo");
 if(evidence)await page.screenshot({path:evidence+"/placement-before-print.png"});
 assert.equal(await $("#native-uv-print-packet").count(),1,"No selected-placement print packet action");
 // Refuse a blank stencil rather than quietly providing an unusable file.
 await change("#preflight-black","0");await click("#native-uv-print-packet");await $("#native-uv-status").filter({hasText:"No dark coverage"}).waitFor({state:"attached"});assert.deepEqual(await layout(),before);await change("#preflight-black","45");
 const bytes=await download("#native-uv-print-packet"),zip=readMotionZip(new Uint8Array(bytes));
 const png=Buffer.from(zip.read("02-selected-color-reference.png"));assert.deepEqual(png,Buffer.from(before.placements[1].image.split(",")[1],"base64"));
 const pdf=Buffer.from(zip.read("01-selected-dark-stencil.pdf"));assert.match(pdf.toString("latin1"),/q 216\.0000 0 0 144\.0000 /);assert.match(pdf.toString("latin1"),/50 mm check - actual size/);assert.match(pdf.toString("latin1"),/Page 1\/1 - mirrored/);
 const meta=JSON.parse(Buffer.from(zip.read("04-placement-print.json")).toString());assert.equal(meta.name,before.placements[1].name);assert.ok(Math.abs(meta.widthMM-76.2)<1e-6&&Math.abs(meta.heightMM-50.8)<1e-6);assert.deepEqual(meta.sourcePixels,[600,400]);assert.ok(Math.abs(meta.sourcePPI[0]-200)<1e-6&&Math.abs(meta.sourcePPI[1]-200)<1e-6);assert.equal(meta.mirror,true);
 const csv=Buffer.from(zip.read("03-selected-ink-reference-plan.csv")).toString();assert.match(csv,/Deep plum/);assert.doesNotMatch(csv,/Botanical crest/);
 assert.match(Buffer.from(zip.read("README.txt")).toString(),/not a flattened curved skin surface/);assert.deepEqual(await layout(),before);assert.equal(await $("#stage svg").evaluate(e=>e.outerHTML),art);assert.equal(await $("#print-size").inputValue(),"12");assert.equal(await $("#native-bend").inputValue(),"30");
 if(evidence){await writeFile(evidence+"/actual-selected-tattoo-print.zip",bytes);await writeFile(evidence+"/actual-selected-stencil.pdf",pdf);await writeFile(evidence+"/actual-selected-color.png",png);await page.screenshot({path:evidence+"/placement-packet-exported.png"});}
 await $("#save-state").filter({hasText:"Unified local draft saved"}).waitFor({state:"attached",timeout:30000});await page.setViewportSize({width:390,height:844});await page.goto("http://127.0.0.1:8765/index.html?experience=1");await ready();await $('[data-destination="tattoo"]').click();await $("#native-uv-region-info").filter({hasText:"2/12 tattoos"}).waitFor({state:"attached"});await change("#native-uv-list",before.placements[1].id);
 await $("#experience-body-more > summary").click();const packet=$('[data-body-command="native-uv-print-packet"]');assert.ok(await packet.isVisible()&&await packet.isEnabled());if(evidence)await page.screenshot({path:evidence+"/selected-packet-mobile.png"});const dl=page.waitForEvent("download");await packet.click();assert.deepEqual(await readFile(await(await dl).path()),bytes);assert.deepEqual(await layout(),before);
 // Also export a complex existing authored tattoo, not only the asymmetric registration fixture.
 await change("#native-uv-list",before.placements[0].id);const crest=await download("#native-uv-print-packet"),cz=readMotionZip(new Uint8Array(crest)),cm=JSON.parse(Buffer.from(cz.read("04-placement-print.json")).toString());
 assert.equal(cm.name,"Botanical crest");assert.deepEqual(Buffer.from(cz.read("02-selected-color-reference.png")),Buffer.from(before.placements[0].image.split(",")[1],"base64"));assert.equal(cm.sourcePixels[1]>0,true);assert.ok(Math.abs(cm.widthMM-before.placements[0].width*before.bodyHeight*10)<1e-6);
 if(evidence){await writeFile(evidence+"/actual-crest-print.zip",crest);await writeFile(evidence+"/actual-crest-stencil.pdf",cz.read("01-selected-dark-stencil.pdf"));await writeFile(evidence+"/actual-crest-color.png",cz.read("02-selected-color-reference.png"));}
 assert.deepEqual(await layout(),before);
 assert.deepEqual(errors,[]);console.log("Actual selected 600x400 independent tattoo, 3x2 inches vs 12-inch current art, exact source PNG, calibrated mirror PDF, owned ink plan, unchanged project and byte-identical phone reopen PASS");
}finally{await browser.close();}
