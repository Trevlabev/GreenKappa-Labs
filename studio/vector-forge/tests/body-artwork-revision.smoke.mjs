import {chromium} from "playwright";
import assert from "node:assert/strict";
import {readFile,writeFile} from "node:fs/promises";
const browser=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const evidence=process.env.INKLITH_EVIDENCE_DIR;
try{
 const page=await browser.newPage({viewport:{width:1366,height:900},acceptDownloads:true}),$=s=>page.locator(s),errors=[];
 page.on("dialog",d=>d.accept());page.on("pageerror",e=>errors.push(e.message));await page.route("**/api/**",r=>r.fulfill({status:503,json:{error:"Offline fixture"}}));
 const click=id=>$(id).evaluate(e=>e.click()),change=(id,value)=>$(id).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event("change",{bubbles:true}));},value);
 const capture=async id=>{const download=page.waitForEvent("download");await click(id);return JSON.parse(await readFile(await(await download).path()));};
 const load=()=>$("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached",timeout:30000});
 const imageOnly=({image,sourceArtwork,...placement})=>placement;
 await page.goto("http://127.0.0.1:8765/index.html?experience=0");await load();
 const svg=await readFile(new URL("fixtures/caliber-botanical-crest.svg",import.meta.url),"utf8");
 await $("#import-project").setInputFiles({name:"crest.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,id:"vf-revision-crest",name:"Botanical crest",svg,effects:{}}))});await $("#stage #vf-petal-east").waitFor({state:"attached",timeout:10000}).catch(async e=>{console.log("import",await $("#status").textContent(),await $("#document-status").textContent(),errors);if(evidence)await page.screenshot({path:evidence+"/import-problem.png"});throw e;});
 await $('.workspaces button[data-workspace="body"]').click();await $("#native-uv-region-info").filter({hasText:"0/12 tattoos"}).waitFor({state:"attached"});
 await $("#native-uv-capture").click();await $("#native-uv-list option").nth(1).waitFor({state:"attached"});await change("#native-uv-width","3");await change("#native-rotate-angle","23");
 await $("#native-uv-duplicate").click();await $("#native-uv-list option").nth(2).waitFor({state:"attached"});await $("#native-uv-list").selectOption({index:2});await $("#native-uv-visible").uncheck();await $("#native-uv-list").selectOption({index:1});await change("#native-bend","30");await click("#native-zoom-in");await click("#native-zoom-in");
 const atlas=()=>$("#native-uv-atlas").evaluate(e=>e.toDataURL());const originalAtlas=await atlas();const before=await capture("#native-uv-save");assert.equal(before.placements.length,2);
 if(evidence)await page.screenshot({path:evidence+"/placement-before.png"});
 await $('.workspaces button[data-workspace="studio"]').click();await $('.tabs button[data-tab="geometry"]').click();await change("#regions","vf-petal-east");const prior=await $("#path-data").inputValue();await $("#path-data").fill(prior.replace("296 112","300 103"));await $("#apply-path").click();assert.notEqual(await $("#stage #vf-petal-east").getAttribute("d"),prior);
 await $('.workspaces button[data-workspace="color"]').click();if(!await $("#pigment-inventory").evaluate(e=>e.open))await $("#pigment-inventory > summary").click();
 await $("#pigment-import").setInputFiles({name:"catalog.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,inks:[{brand:"Synthetic revision",name:"Deep plum",hex:"#864b85",owned:true}]}))});
 await $("#pigment-select").selectOption({label:"Synthetic revision · Deep plum · owned"});await $("#pigment-apply-fill").click();assert.equal(await $("#stage #vf-petal-east").getAttribute("fill"),"#864b85");
 await $('.workspaces button[data-workspace="body"]').click();
 const artwork=await $("#stage svg").evaluate(e=>e.outerHTML);
 // The old path has no way to update a fitted tattoo without adding another.
 assert.equal(await $("#native-uv-revise").count(),1,"Placed artwork has no in-place revision command");
 assert.equal(await $("#native-uv-revise").isEnabled(),true);
 await $("#native-layer-lock").check();assert.equal(await $("#native-uv-revise").isDisabled(),true);await $("#native-layer-lock").uncheck();
 await $("#native-uv-revise").click();await $("#native-uv-status").filter({hasText:"Revised selected tattoo"}).waitFor({state:"attached"});
 const after=await capture("#native-uv-save");assert.equal(after.placements.length,2);assert.deepEqual(imageOnly(after.placements[0]),imageOnly(before.placements[0]));assert.deepEqual(after.placements[1],before.placements[1]);assert.notEqual(after.placements[0].image,before.placements[0].image);assert.notEqual(after.placements[0].sourceArtwork.revision,before.placements[0].sourceArtwork.revision);assert.equal(await $("#stage svg").evaluate(e=>e.outerHTML),artwork);assert.equal(await $("#native-bend").inputValue(),"30");
 for(let i=0;i<30&&await atlas()===originalAtlas;i++)await new Promise(r=>setTimeout(r,100));
 const newAtlas=await atlas();assert.notEqual(newAtlas,originalAtlas);
 if(evidence)await page.screenshot({path:evidence+"/placement-revised.png"});
 await $("#native-uv-revise").click();await $("#native-uv-status").filter({hasText:"already matches"}).waitFor({state:"attached"});assert.deepEqual(await capture("#native-uv-save"),after);
 await click("#native-undo");await $("#native-redo:not([disabled])").waitFor({state:"attached"});assert.deepEqual(await capture("#native-uv-save"),before);
 await click("#native-redo");await $("#native-undo:not([disabled])").waitFor({state:"attached"});await $("#native-redo[disabled]").waitFor({state:"attached"});assert.deepEqual(await capture("#native-uv-save"),after);
 await $("#save-state").filter({hasText:"Unified local draft saved"}).waitFor({state:"attached",timeout:30000});
 await page.reload();await load();await $('.workspaces button[data-workspace="body"]').click();await $("#native-uv-region-info").filter({hasText:"2/12 tattoos"}).waitFor({state:"attached"});assert.deepEqual(await capture("#native-uv-save"),after);
 if(evidence)await writeFile(evidence+"/placement-revision-layout.json",JSON.stringify(after));
 await page.setViewportSize({width:390,height:844});await page.goto("http://127.0.0.1:8765/index.html?experience=1");await load();
 await $('[data-destination="tattoo"]').click();await $("#native-uv-region-info").filter({hasText:"2/12 tattoos"}).waitFor({state:"attached"});await change("#native-uv-list",after.placements[0].id);
 await $("#experience-body-tattoo > summary").click();const revision=$('[data-body-command="native-uv-revise"]');assert.ok(await revision.isVisible()&&await revision.isEnabled());
 if(evidence)await page.screenshot({path:evidence+"/placement-revision-phone.png"});
 await revision.click();await $("#native-uv-status").filter({hasText:"already matches"}).waitFor({state:"attached",timeout:10000}).catch(async e=>{console.log("Mobile status:",await $("#native-uv-status").textContent());throw e;});assert.deepEqual(await capture("#native-uv-save"),after);
 
 assert.deepEqual(errors,[]);console.log("Actual contour + pigment revision, exactly same tattoo placement and independent sibling, lock protection, undo/redo and reopen PASS");
}finally{await browser.close();}
