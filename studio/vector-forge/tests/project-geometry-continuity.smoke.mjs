import {chromium} from "playwright";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const browser=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox"]});
try{
 const page=await browser.newPage({viewport:{width:820,height:1180},isMobile:true,hasTouch:true,acceptDownloads:true});const errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());await page.route("**/api/**",r=>r.fulfill({status:503,json:{error:"Offline fixture"}}));
 const at=s=>page.locator(s),ready=()=>at("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 await page.goto("http://127.0.0.1:8765/index.html?experience=1");await ready();
 const artwork=await readFile(new URL("fixtures/beta-portrait-structure.svg",import.meta.url),"utf8");
 await at("#import-project").setInputFiles({name:"geometry.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,id:"vf-portrait-geometry",name:"Portrait geometry",svg:artwork,effects:{}}))});await at("#stage #vf-mouth").waitFor({state:"attached"});
 const source=()=>at("#stage svg").evaluate(e=>{const copy=e.cloneNode(true);copy.querySelectorAll(".vf-selected").forEach(n=>{n.classList.remove("vf-selected");if(!n.className.baseVal)n.removeAttribute("class");});return copy.outerHTML;});const unchanged=await source();
 async function route(){await at("#studio-menu-open").click();await at("#studio-menu-search").fill("editable 3d");await at("#studio-menu-dialog").getByRole("button",{name:"Build editable 3D geometry",exact:true}).click();await at("#procedural-geometry > summary").waitFor({state:"visible"});}
 await route();
 await at("#regions").evaluate(e=>{e.value="vf-mouth";e.dispatchEvent(new Event("change",{bubbles:true}));});await at("#procedural-geometry-family").selectOption("artwork-extrusion");await at("#procedural-geometry-curves").check();
 const status=at("#procedural-geometry-status"),project=at("#geometry-project-status");
 for(const depth of ["0.03","0.07"]){
  await at('#procedural-geometry-parameters [data-parameter="depth"]').fill(depth);await at("#procedural-geometry-build").click();await status.filter({hasText:"closed solid"}).waitFor({timeout:15000});
  await at("#geometry-save-project").click();await at("#procedural-geometry").evaluate(e=>e.dispatchEvent(new Event("toggle")));await project.filter({hasText:"Editable study saved"}).waitFor();
  // A queued list refresh must not erase the successful save or its selection.
  await page.waitForTimeout(350);assert.match(await project.textContent(),/Editable study saved/);assert.ok(await at("#geometry-project-studies").inputValue());
 }
 assert.equal(await at("#geometry-project-studies option").count(),3);
 await at("#save-state").filter({hasText:"Unified local draft saved"}).waitFor({state:"attached"});
 await page.reload();await ready();await at("#stage #vf-mouth").waitFor({state:"attached"});await route();
 await project.filter({hasText:"2 saved local studies"}).waitFor();
 for(const [index,depth] of [[1,"0.03"],[2,"0.07"]]){
  await at("#geometry-project-studies").selectOption({index});await at("#geometry-load-project").click();await status.filter({hasText:"closed solid"}).waitFor({timeout:15000});
  assert.equal(await at('#procedural-geometry-parameters [data-parameter="depth"]').inputValue(),depth);
 }
 const download=page.waitForEvent("download");await at("#procedural-geometry-glb").click();assert.equal((await readFile(await(await download).path())).subarray(0,4).toString(),"glTF");
 assert.equal(await source(),unchanged);assert.equal(await at("#stage #vf-mouth").evaluate(e=>e.classList.contains("vf-selected")),true);
 if(process.env.INKLITH_EVIDENCE_DIR)await page.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/geometry-reopened-project-studies.png"});
 assert.deepEqual(errors,[]);console.log("Tablet portrait: two editable curved geometry studies saved locally, exact artwork reopened, both depths restored, valid GLB exported, original SVG unchanged PASS.");
}finally{await browser.close();}
