import {chromium} from "playwright";
import assert from "node:assert/strict";
import {assertPortableAnatomyCopy} from "./portable-anatomy-assert.mjs";
import {readFile} from "node:fs/promises";
const browser=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 const page=await browser.newPage({viewport:{width:1366,height:900},acceptDownloads:true});const errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());await page.route("**/api/**",r=>r.fulfill({status:503,json:{error:"Offline fixture"}}));
 const experience=process.argv.includes("--experience");await page.goto("http://127.0.0.1:8765/index.html?experience="+(experience?1:0));const at=s=>page.locator(s);
 await at("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 await at("#import-svg").setInputFiles({name:"beta-botanical-moth.svg",mimeType:"image/svg+xml",buffer:await readFile(new URL("fixtures/beta-botanical-moth.svg",import.meta.url))});
 await at('#stage path[fill="#557a60"]').first().waitFor({state:"attached"});
 // Save a real Color Studio reference before entering anatomical work.
 if(experience){await at('[data-destination="tattoo"]').click();await at("#experience-destination-ink").click();}else await at('.workspaces button[data-workspace="color"]').click();
 if(!await at("#pigment-inventory").evaluate(e=>e.open))await at("#pigment-inventory > summary").click();
 await at("#pigment-project-skin").fill("#a36f55");await at("#pigment-project-opacity").fill("70");await at("#pigment-project-opacity").dispatchEvent("change");
 if(experience){await at('#experience-mode [data-destination="gallery"]').click();await at('[data-destination="tattoo"]').click();}else await at('.workspaces button[data-workspace="body"]').click();
 await at("#native-uv-region-info").filter({hasText:"0/12 tattoos"}).waitFor({state:"attached"});
 if(experience){await at("#experience-body-tattoo > summary").click();await at('#experience-body-tattoo [data-body-command="native-uv-capture"]').click();}else await at("#native-uv-capture").click();await at("#native-uv-list option").nth(1).waitFor({state:"attached"});
 // The placement list updates immediately, but the atlas is composed in the
 // next animation frame. Wait for the actual nativeDraw receipt, not a list row.
 await at("#native-uv-region-info").filter({hasText:"1/12 tattoos"}).waitFor({state:"attached"});
 const before=await at("#native-uv-atlas").evaluate(e=>{const d=e.getContext("2d").getImageData(0,0,e.width,e.height).data;for(let i=3;i<d.length;i+=4)if(d[i])return e.toDataURL();throw Error("Tattoo atlas contains no painted pixels");});
 const png=await page.evaluate(()=>{const c=document.createElement("canvas");c.width=c.height=90;const g=c.getContext("2d");g.fillStyle="#bc8a70";g.fillRect(0,0,90,90);g.fillStyle="#f3cfb5";g.fillRect(30,30,30,30);return c.toDataURL().split(",")[1];});
 if(experience){await at("#experience-body-more > summary").click();await at("#experience-body-more").getByRole("button",{name:"Client skin reference"}).click();}else await at("#client-skin-reference > summary").click();
 await at("#skin-reference-file").setInputFiles({name:"synthetic-skin-study.png",mimeType:"image/png",buffer:Buffer.from(png,"base64")});
 await page.getByRole("button",{name:"Reference row 2 column 2 #f3cfb5"}).click();
 await at("#skin-reference-apply").click();await at("#skin-reference-status").filter({hasText:"Applied #f3cfb5"}).waitFor();
 assert.equal(await at("#native-uv-skin").inputValue(),"#f3cfb5");
 assert.equal(await at("#native-uv-atlas").evaluate(e=>e.toDataURL()),before);
 assert.equal(await at("#skin-reference-grid button").count(),0);
 const save=async id=>{const dl=page.waitForEvent("download");await at("#"+id).evaluate(e=>e.click());return readFile(await(await dl).path());};
 const layout=JSON.parse(await save("native-uv-save"));assert.equal(layout.skin,"#f3cfb5");assert.equal(layout.placements.length,1);assert.ok(!JSON.stringify(layout).includes(png),"Raw reference photograph must not appear in the layout");
 if(process.env.INKLITH_EVIDENCE_DIR){await page.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/moth-body.png"});}
 // Compare the actual same posed anatomy and tattoo under independent digital
 // display studies. No artwork, opacity or canonical body layout mutation.
 if(experience){await at("#experience-body-more > summary").click();await at("#experience-body-more").getByRole("button",{name:"Compare skin & tattoo appearance",exact:true}).click();}else await at("#native-appearance-open").click();
 await at("#body-appearance-dialog").waitFor({state:"visible"});assert.equal(await at("#body-appearance-a-skin").inputValue(),"#a36f55");assert.equal(await at("#body-appearance-a-coverage").inputValue(),"70");await at("#body-appearance-status").filter({hasText:"Three actual rendered views"}).waitFor();
 const current=await at("#body-appearance-current").evaluate(c=>c.toDataURL()),studyA=await at("#body-appearance-a").evaluate(c=>c.toDataURL()),studyB=await at("#body-appearance-b").evaluate(c=>c.toDataURL());assert.notEqual(current,studyB);
 await at("#body-appearance-frame").selectOption("tattoo");
 await at("#body-appearance-status").filter({hasText:"Tattoo close-up"}).waitFor();
 assert.notEqual(await at("#body-appearance-current").evaluate(c=>c.toDataURL()),current);
 assert.equal(await at("#native-uv-atlas").evaluate(e=>e.toDataURL()),before);
 if(process.env.INKLITH_EVIDENCE_DIR)await page.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/body-appearance-close-up-"+(experience?"experience":"classic")+".png"});
 await at("#body-appearance-frame").selectOption("camera");await at("#body-appearance-status").filter({hasText:"Three actual rendered views"}).waitFor();
 assert.equal(await at("#body-appearance-current").evaluate(c=>c.toDataURL()),current);

 await at("#body-appearance-a-skin").fill("#3d2020");await at("#body-appearance-use-color").click();assert.equal(await at("#body-appearance-a-skin").inputValue(),"#a36f55");await at("#body-appearance-a-skin").fill("#70472e");await at("#body-appearance-a-coverage").fill("75");await at("#body-appearance-a-saturation").fill("60");assert.ok(await at("#body-appearance-export").isDisabled());await at("#body-appearance-render").click();await at("#body-appearance-status").filter({hasText:"Three actual rendered views"}).waitFor();assert.notEqual(await at("#body-appearance-a").evaluate(c=>c.toDataURL()),studyA);
 assert.equal(await at("#native-uv-atlas").evaluate(c=>c.toDataURL()),before);assert.equal(await at("#native-uv-skin").inputValue(),"#f3cfb5");
 const comparison=await save("body-appearance-export");assert.equal(comparison.subarray(1,4).toString(),"PNG");assert.equal(comparison.readUInt32BE(16),1800);
 if(process.env.INKLITH_EVIDENCE_DIR){await page.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/body-appearance-comparison"+(experience?"-experience":"-classic")+".png"});const {writeFile}=await import("node:fs/promises");await writeFile(process.env.INKLITH_EVIDENCE_DIR+"/body-appearance-study-sheet.png",comparison);}
 if(experience){for(const [w,h] of [[820,1180],[1180,820],[390,844],[844,390]]){await page.setViewportSize({width:w,height:h});await at("#body-appearance-dialog").evaluate(e=>e.scrollTop=e.scrollHeight);await page.waitForTimeout(100);const close=await at("#body-appearance-close").evaluate(e=>{const r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {hit:hit===e||e.contains(hit),h:r.height};});assert.ok(close.hit&&close.h>=40,"comparison close accessible at "+w+"×"+h);await at("#body-appearance-dialog").evaluate(e=>e.scrollTop=0);if(process.env.INKLITH_EVIDENCE_DIR)await page.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/body-appearance-"+w+"x"+h+".png"});}await page.setViewportSize({width:1366,height:900});}
 await at("#body-appearance-a-apply").click();assert.equal(await at("#native-uv-skin").inputValue(),"#70472e");assert.equal(await at("#native-uv-atlas").evaluate(c=>c.toDataURL()),before);await at("#body-appearance-close").click();
 const applied=JSON.parse(await save("native-uv-save"));assert.deepEqual(applied.placements,layout.placements);assert.equal(applied.skin,"#70472e");
 // Undo only the explicitly applied skin reference, not the prior tattoo.
 await at("#native-undo").evaluate(e=>e.click());for(let i=0;i<40&&await at("#native-uv-skin").inputValue()!=="#f3cfb5";i++)await page.waitForTimeout(100);assert.equal(await at("#native-uv-skin").inputValue(),"#f3cfb5");assert.deepEqual(JSON.parse(await save("native-uv-save")),layout);
 console.log("Actual anatomical skin/ink comparison, labeled PNG, explicit skin-only apply, Undo, exact tattoo preservation PASS");

 await at("#native-uv-import").setInputFiles({name:"restore.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(layout))});await at("#native-uv-status").filter({hasText:"Surface layout restored"}).waitFor({state:"attached"});
 assert.equal(await at("#native-uv-skin").inputValue(),"#f3cfb5");
 assert.equal(await at("#native-uv-atlas").evaluate(e=>e.toDataURL()),before);
 // An isolated existing tattoo is a separate reference layer, not an inferred segmentation.
 const reference=await page.evaluate(()=>{const c=document.createElement("canvas");c.width=96;c.height=96;const g=c.getContext("2d");g.strokeStyle="#48384f";g.lineWidth=3;g.beginPath();g.arc(48,48,28,0,Math.PI*2);g.stroke();g.beginPath();g.moveTo(25,48);g.lineTo(71,48);g.stroke();return c.toDataURL().split(",")[1];});
 await at("#native-uv-image").setInputFiles({name:"existing-isolated-reference.png",mimeType:"image/png",buffer:Buffer.from(reference,"base64")});
 await at("#native-uv-list option").nth(2).waitFor({state:"attached"});
 await at("#native-layer-lock").evaluate(e=>{e.checked=true;e.dispatchEvent(new Event("change"));});
 const mapped=JSON.parse(await save("native-uv-save"));assert.equal(mapped.placements.length,2);assert.equal(mapped.placements[1].locked,true);assert.notEqual(mapped.placements[0].id,mapped.placements[1].id);
 await at("#native-uv-region-info").filter({hasText:"2/12 tattoos"}).waitFor({state:"attached"});
 const atlas=await at("#native-uv-atlas").evaluate(e=>e.toDataURL());
 const bend=at("#native-bend");const rest=await at("#native-uv-preview").evaluate(e=>e.toDataURL());
 await bend.evaluate(e=>{e.value="30";e.dispatchEvent(new Event("change"));});
 const flex=await at("#native-uv-preview").evaluate(e=>e.toDataURL());
 assert.notEqual(flex,rest);assert.equal(await at("#native-uv-atlas").evaluate(e=>e.toDataURL()),atlas);
 if(process.env.INKLITH_EVIDENCE_DIR&&experience){await page.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/anatomy-existing-tattoo-flex.png"});}
 await at("#native-uv-import").setInputFiles({name:"reference-layout.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(mapped))});
 await at("#native-uv-status").filter({hasText:"Surface layout restored"}).waitFor({state:"attached"});
 assert.deepEqual(JSON.parse(await save("native-uv-save")),mapped);
 assert.equal(await at("#native-uv-atlas").evaluate(e=>e.toDataURL()),atlas);
 await at("#save-state").filter({hasText:"Unified local draft saved"}).waitFor({state:"attached"});
 const complete=JSON.parse(await save("export-complete"));assert.equal(complete.version,2);assert.deepEqual(complete.anatomy,mapped);
 await page.reload();await at("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 // Save a real Color Studio reference before entering anatomical work.
 if(experience){await at('[data-destination="tattoo"]').click();await at("#experience-destination-ink").click();}else await at('.workspaces button[data-workspace="color"]').click();
 if(!await at("#pigment-inventory").evaluate(e=>e.open))await at("#pigment-inventory > summary").click();
 await at("#pigment-project-skin").fill("#a36f55");await at("#pigment-project-opacity").fill("70");await at("#pigment-project-opacity").dispatchEvent("change");
 if(experience){await at('#experience-mode [data-destination="gallery"]').click();await at('[data-destination="tattoo"]').click();}else await at('.workspaces button[data-workspace="body"]').click();
 await at("#native-uv-region-info").filter({hasText:"2/12 tattoos"}).waitFor({state:"attached"});
 assert.equal(await at("#native-uv-atlas").evaluate(e=>e.toDataURL()),atlas);
 const resumed=JSON.parse(await save("export-complete"));assert.deepEqual(resumed,complete);
 await at("#import-complete").setInputFiles({name:"moth-complete.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(complete))});
 await at("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 await at("#native-uv-region-info").filter({hasText:"2/12 tattoos"}).waitFor({state:"attached"});
 const imported=JSON.parse(await save("export-complete"));assert.notEqual(imported.id,complete.id);assertPortableAnatomyCopy(complete,imported);
 console.log("Complete artwork + two anatomy placements persist across browser close/reload and reversible backup re-import.");
 console.log("Two distinct tattoo placements, isolated existing reference locked, elbow articulation and exact layout restore PASS.");
 assert.deepEqual(errors,[]);console.log("Botanical moth Body Studio: artwork placement, private synthetic reference sampling, explicit screen-color apply, no raw photo in layout, exact atlas and layout reopen PASS");
}finally{await browser.close();}
