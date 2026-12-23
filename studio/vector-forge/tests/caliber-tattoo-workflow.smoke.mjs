import {chromium} from "playwright";
import assert from "node:assert/strict";
import {readFile,writeFile} from "node:fs/promises";
const browser=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const evidence=process.env.INKLITH_EVIDENCE_DIR;
try{
 const page=await browser.newPage({viewport:{width:1366,height:900},acceptDownloads:true});const errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());await page.route("**/api/**",r=>r.fulfill({status:503,json:{error:"Offline fixture"}}));
 const at=s=>page.locator(s),ready=()=>at("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 const download=async id=>{const pending=page.waitForEvent("download");await at(id).evaluate(e=>e.click());return readFile(await(await pending).path());};
 await page.goto("http://127.0.0.1:8765/index.html?experience=0");await ready();
 const svg=await readFile(new URL("fixtures/caliber-botanical-crest.svg",import.meta.url),"utf8");
 await at("#import-project").setInputFiles({name:"crest.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,id:"vf-caliber-crest",name:"Botanical crest",svg,effects:{}}))});await at("#stage #vf-petal-east").waitFor({state:"attached"});
 const components=()=>at("#stage svg").evaluate(e=>Object.fromEntries([...e.querySelectorAll("[id^='vf-']")].map(el=>[el.id,[el.getAttribute("d"),el.getAttribute("fill"),el.getAttribute("transform")]])));
 const before=await components();await at('.workspaces button[data-workspace="studio"]').click();await at('.tabs button[data-tab="geometry"]').click();
 await at("#regions").evaluate(e=>{e.value="vf-petal-east";e.dispatchEvent(new Event("change",{bubbles:true}));});
 const prior=await at("#path-data").inputValue();await at("#path-data").fill(prior.replace("296 112","300 103"));await at("#apply-path").click();assert.notEqual(await at("#stage #vf-petal-east").getAttribute("d"),before["vf-petal-east"][0]);
 await at('.workspaces button[data-workspace="color"]').click();if(!await at("#pigment-inventory").evaluate(e=>e.open))await at("#pigment-inventory > summary").click();
 const inks=[{brand:"CALIBER synthetic",name:"Rose",hex:"#b75858",owned:true},{brand:"CALIBER synthetic",name:"Jade",hex:"#41634e",owned:true},{brand:"CALIBER synthetic",name:"Coral",hex:"#d4746a",owned:true}];
 await at("#pigment-import").setInputFiles({name:"catalog.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,inks}))});await at("#pigment-status").filter({hasText:"3 owned of 299"}).waitFor();
 await at("#pigment-match-artwork").click();await at("#pigment-matches").filter({hasText:"Rose"}).waitFor();
 await at("#pigment-select").selectOption({label:"CALIBER synthetic · Coral · owned"});await at("#pigment-apply-fill").click();
 const changed=await components();assert.deepEqual(Object.keys(changed).sort(),Object.keys(before).sort());
 for(const [id,value] of Object.entries(before)){if(id==="vf-petal-east")assert.equal(changed[id][1],"#d4746a");else assert.deepEqual(changed[id],value);}
 if(evidence)await page.screenshot({path:evidence+"/crest-lite-contour-ink.png"});
 await at('.workspaces button[data-workspace="body"]').click();await at("#native-uv-region-info").filter({hasText:"0/12 tattoos"}).waitFor({state:"attached"});
 await at("#native-uv-capture").click();await at("#native-uv-list option").nth(1).waitFor({state:"attached"});
 // Use ordinary size control instead of a miniature default placement.
 await at("#native-uv-width").evaluate(e=>{e.value="3";e.dispatchEvent(new Event("change"));});
 await at("#save-state").filter({hasText:"Unified local draft saved"}).waitFor({state:"attached"});
 const ink=await at("#native-uv-atlas").evaluate(e=>e.toDataURL()),rest=await at("#native-uv-preview").evaluate(e=>e.toDataURL());
 await at("#native-bend").evaluate(e=>{e.value="30";e.dispatchEvent(new Event("change"));});
 assert.notEqual(await at("#native-uv-preview").evaluate(e=>e.toDataURL()),rest);assert.equal(await at("#native-uv-atlas").evaluate(e=>e.toDataURL()),ink);
 if(evidence)await page.screenshot({path:evidence+"/crest-lite-body.png"});
 const complete=JSON.parse(await download("#export-complete"));assert.equal(complete.anatomy.placements.length,1);
 await page.reload();await ready();await at('.workspaces button[data-workspace="body"]').click();await at("#native-uv-region-info").filter({hasText:"1/12 tattoos"}).waitFor({state:"attached"});assert.equal(await at("#native-uv-atlas").evaluate(e=>e.toDataURL()),ink);assert.deepEqual(JSON.parse(await download("#export-complete")),complete);
 if(evidence)await writeFile(evidence+"/crest-lite.inklith.json",JSON.stringify(complete));
 assert.deepEqual(errors,[]);console.log("CALIBER Lite: 13 separate components, one contour and owned digital swatch edited, anatomical atlas preserved at 30°, exact saved project reopened PASS.");
}finally{await browser.close();}
