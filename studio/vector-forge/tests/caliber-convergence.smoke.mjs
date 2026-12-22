import {chromium} from "playwright";
import assert from "node:assert/strict";
import {readFile,writeFile,mkdir} from "node:fs/promises";
const out=process.env.INKLITH_EVIDENCE_DIR;
const browser=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 const errors=[];let context,page;
 const wire=p=>{p.on("pageerror",e=>errors.push(e.message));p.on("dialog",d=>d.accept());};
 const fresh=async()=>{context=await browser.newContext({viewport:{width:1366,height:900},acceptDownloads:true});await context.route("**/api/**",r=>r.fulfill({status:503,json:{error:"Offline test"}}));page=await context.newPage();wire(page);await page.goto("http://127.0.0.1:8765/index.html?experience=0");await page.locator("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});};
 const at=s=>page.locator(s),capture=async(name,p=page)=>{if(out)await p.screenshot({path:out+"/"+name+".png"});};
 const grab=async(p,id)=>{const pending=p.waitForEvent("download",{timeout:60000});await p.locator(id).evaluate(e=>e.click());return readFile(await(await pending).path());};
 const click=async id=>at(id).click();
 await fresh();
 await click('.workspaces button[data-workspace="studio"]');await click('.tabs button[data-tab="geometry"]');
 const structured=at('[data-panel="geometry"] details.inspector-module').filter({has:at("summary").filter({hasText:"Structured layout (local JSON)"})});
 if(!await structured.evaluate(e=>e.open))await structured.locator(":scope > summary").click();
 await at("summary").filter({hasText:"Construct a botanical radial ornament"}).click();
 const before=await at("#stage svg").evaluate(e=>e.outerHTML);
 await click("#ornament-preview");await at("#review-board").waitFor({state:"visible"});assert.equal(await at("#stage svg").evaluate(e=>e.outerHTML),before);
 await capture("ornament-review");await click("#review-apply");await at('#stage [data-vf-label="Outer petal 1"]').waitFor({state:"attached"});
 assert.equal(await at("#stage path[data-vf-label]").count(),16);const art=await at("#stage svg").evaluate(e=>JSON.parse(e.getAttribute("data-vf-logical-groups")).groups);assert.equal(art.length,28);
 await capture("ornament-editable");
 await click('.workspaces button[data-workspace="color"]');if(!await at("#pigment-inventory").evaluate(e=>e.open))await click("#pigment-inventory > summary");
 const inks=[["Ebony","#202127"],["Coral","#b96b67"],["Gold","#d2b572"],["Forest","#466c58"]].map(([name,hex])=>({brand:"Fixture",name,hex,owned:true}));
 await at("#pigment-import").setInputFiles({name:"ink.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,inks}))});await click("#pigment-plan-palette");
 await at("#pigment-palette-plan p").first().waitFor();assert.equal(await at("#pigment-palette-plan p").count(),4);
 const untouched=await at("#stage svg").evaluate(e=>e.outerHTML);await capture("owned-palette-review");await click("#pigment-apply-palette");
 const recolored=await at("#stage svg").evaluate(e=>e.outerHTML);assert.notEqual(recolored,untouched);await click("#undo");assert.equal(await at("#stage svg").evaluate(e=>e.outerHTML),untouched);await click("#redo");assert.equal(await at("#stage svg").evaluate(e=>e.outerHTML),recolored);await capture("owned-palette-art");
 // Geometry: select independent semantic regions in existing batch selection.
 await click('.workspaces button[data-workspace="studio"]');await click('.tabs button[data-tab="layers"]');
 await page.getByRole("checkbox",{name:"Include Outer petal 1 in batch",exact:true}).check();await page.getByRole("checkbox",{name:"Include Inset leaf 1 in batch",exact:true}).check();
 await click('.tabs button[data-tab="geometry"]');const geom=at("#procedural-geometry");if(!await geom.evaluate(e=>e.open))await geom.locator(":scope > summary").click();
 await at("#procedural-geometry-family").selectOption("linked-assembly");await click("#procedural-assembly-from-parts");
 await at("#procedural-geometry-status").filter({hasText:"linked parts"}).waitFor({timeout:7000}).catch(async e=>{throw Error(await at("#procedural-geometry-status").textContent(),{cause:e})});
 await click("#geometry-save-project");await at("#geometry-project-status").filter({hasText:"Editable study saved"}).waitFor();
 const glb=await grab(page,"#procedural-geometry-glb");assert.equal(glb.subarray(0,4).toString(),"glTF");if(out)await writeFile(out+"/ornament-relief.glb",glb);await capture("ornament-linked-relief");
 // Place this same revised master on a real anatomical leg region and bend.
 await click('.workspaces button[data-workspace="body"]');await at("#native-uv-region-info").filter({hasText:"0/12 tattoos"}).waitFor({state:"attached"});
 await at("#native-uv-region").selectOption("l-calf");await click("#native-uv-capture");await at("#native-uv-list option").nth(1).waitFor({state:"attached"});await at("#native-uv-region-info").filter({hasText:"1/12 tattoos"}).waitFor({state:"attached"});
 const atlas=await at("#native-uv-atlas").evaluate(e=>e.toDataURL()),rest=await at("#native-uv-preview").evaluate(e=>e.toDataURL());
 await at("#native-bend").evaluate(e=>{e.value="30";e.dispatchEvent(new Event("change"));});
 assert.notEqual(await at("#native-uv-preview").evaluate(e=>e.toDataURL()),rest);assert.ok(await at("#native-uv-atlas").evaluate(e=>e.toDataURL())===atlas,"Bend must preserve atlas");await capture("knee-articulation");if(out)await writeFile(out+"/atlas-before.png",Buffer.from(atlas.split(",")[1],"base64"));
 const direct=async()=>{await click('.workspaces button[data-workspace="production"]');await click('.tabs button[data-tab="export"]');const pending=context.waitForEvent("page",{timeout:45000});await click("#open-motion-assist");const motion=await pending;wire(motion);await motion.locator("#motion-project-status").filter({hasText:/Save Motion here|Recovered saved Motion/}).waitFor({state:"attached",timeout:45000});return motion;};
 let motion=await direct(),m=s=>motion.locator(s);await m('#motion-workspaces [data-workspace="advanced"]').click();await m("#advanced-motion > summary").click();
 const layer=await m("#object option").nth(1).getAttribute("value");await m("#object").selectOption(layer);await m("#channel").selectOption("rotation");for(const [ms,v] of [[0,0],[1000,20],[2000,0]]){await m("#key-time").fill(String(ms));await m("#key-value").fill(String(v));await m("#set-key").click();}
 await m("#motion-file-menu > summary").click();const expected=JSON.parse(await grab(motion,"#save-scene"));if(!await m("#motion-file-menu").evaluate(e=>e.open))await m("#motion-file-menu > summary").click();await m("#save-project-motion").click();await m("#motion-project-status").filter({hasText:"Saved with the Illustration project"}).waitFor();await capture("ornament-motion",motion);await motion.close();
 const origDoc=JSON.parse(await grab(page,"#export-complete"));const portable=await grab(page,"#export-studio-archive");if(out)await writeFile(out+"/ornament.inklith.zip",portable);
 const original=await at("#stage svg").evaluate(e=>e.outerHTML);
 await context.close();await fresh();await at("#import-complete").setInputFiles({name:"ornament.inklith.zip",mimeType:"application/zip",buffer:portable});
 await at("#stage svg [data-vf-label='Outer petal 1']").waitFor({state:"attached",timeout:60000});
 assert.equal(await at("#stage svg").evaluate(e=>e.outerHTML),original);
 await click('.workspaces button[data-workspace="body"]');await at("#native-uv-region-info").filter({hasText:"1/12 tattoos"}).waitFor({state:"attached"});const restoredAtlas=await at("#native-uv-atlas").evaluate(e=>e.toDataURL());if(out)await writeFile(out+"/atlas-after.png",Buffer.from(restoredAtlas.split(",")[1],"base64"));const restoredDoc=JSON.parse(await grab(page,"#export-complete"));assert.ok(JSON.stringify(restoredDoc.anatomy)===JSON.stringify(origDoc.anatomy),"Anatomy document must retain exact layout and image");await capture("portable-body-restored");
 motion=await direct();m=s=>motion.locator(s);assert.match(await m("#motion-project-status").textContent(),/Recovered saved Motion/);await m("#motion-file-menu > summary").click();assert.deepEqual(JSON.parse(await grab(motion,"#save-scene")),expected);await motion.close();
 await click('.workspaces button[data-workspace="studio"]');await click('.tabs button[data-tab="geometry"]');if(!await at("#procedural-geometry").evaluate(e=>e.open))await at("#procedural-geometry > summary").click();await at("#geometry-project-status").filter({hasText:"1 saved local study"}).waitFor();await at("#geometry-project-studies").selectOption({index:1});await click("#geometry-load-project");await at("#procedural-geometry-status").filter({hasText:"linked parts"}).waitFor();assert.deepEqual(await grab(page,"#procedural-geometry-glb"),glb);await capture("portable-geometry-restored");
 assert.deepEqual(errors,[]);console.log("One coherent workflow: procedural editable ornament, distinct owned palette/undo, tapered linked relief, knee/UV invariance, editable Motion, complete portable ZIP clean-profile recovery PASS.");
}finally{await browser.close();}
