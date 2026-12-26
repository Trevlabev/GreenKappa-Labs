import {chromium} from "playwright";
import assert from "node:assert/strict";
import {readFile,writeFile} from "node:fs/promises";
const browser=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox"]});
const evidence=process.env.INKLITH_EVIDENCE_DIR;
try{
 const context=await browser.newContext({viewport:{width:1180,height:820},hasTouch:true,isMobile:true,acceptDownloads:true}),errors=[];
 const wire=p=>{p.on("pageerror",e=>errors.push(e.message));p.on("dialog",d=>d.accept());};
 await context.route("**/api/**",r=>r.fulfill({status:503,json:{error:"Offline fixture"}}));
 const page=await context.newPage();wire(page);await page.goto("http://127.0.0.1:8765/index.html?experience=1");
 const at=s=>page.locator(s);await at("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 const fixture=await readFile(new URL("fixtures/caliber-botanical-crest.svg",import.meta.url),"utf8");
 await at("#import-project").setInputFiles({name:"crest.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,id:"vf-crest-motion",name:"Motion crest",svg:fixture,effects:{}}))});
 await at("#stage #vf-petal-east").waitFor({state:"attached"});
 const source=await at("#stage svg").evaluate(e=>e.outerHTML);
 const open=async()=>{
  await at("#studio-menu-open").click();await at("#studio-menu-search").fill("animate artwork from");await at("#studio-menu-dialog").getByRole("button",{name:"Animate artwork from layers",exact:true}).click();
  const popup=context.waitForEvent("page",{timeout:45000});await at("#open-motion-assist").click();const p=await popup;wire(p);
  await p.locator("#motion-project-status").filter({hasText:/Save Motion here|Recovered saved Motion/}).waitFor({state:"attached",timeout:45000});return p;
 };
 const grab=async(p,id)=>{const menu=p.locator("#motion-file-menu > summary");if(!await menu.evaluate(e=>e.parentElement.open))await menu.click();const pending=p.waitForEvent("download");await p.locator(id).click();return readFile(await(await pending).path());};
 let motion=await open();let m=s=>motion.locator(s);
 await m('#motion-workspaces [data-workspace="relationships"]').click();await m("#art-intelligence > summary").click();
 const initial=JSON.parse(await grab(motion,"#save-scene"));const layer=initial.objects.find(o=>o.kind==="layer");assert.ok(layer);
 await m("#art-target").selectOption(layer.id);await m("#anchor-x").fill("80");await m("#anchor-y").fill("55");await m("#art-set-pivot").click();await m("#motion-notice").filter({hasText:"Animation pivot updated"}).waitFor();
 await m('#motion-workspaces [data-workspace="advanced"]').click();await m("#advanced-motion > summary").click();await m("#object").selectOption(layer.id);await m("#channel").selectOption("rotation");
 for(const [ms,v] of [[0,0],[1000,25],[2000,0]]){await m("#key-time").fill(String(ms));await m("#key-value").fill(String(v));await m("#set-key").click();}
 const expected=JSON.parse(await grab(motion,"#save-scene"));
 await m("#motion-file-menu > summary").click();if(!await m("#motion-file-menu").evaluate(e=>e.open))await m("#motion-file-menu > summary").click();
 await m("#save-project-motion").click();await m("#motion-project-status").filter({hasText:"Saved with the Illustration project"}).waitFor();
 if(evidence)await motion.screenshot({path:evidence+"/motion-saved-to-project.png"});
 await motion.close();
 assert.equal(await at("#stage svg").evaluate(e=>e.outerHTML),source);
 motion=await open();m=s=>motion.locator(s);assert.match(await m("#motion-project-status").textContent(),/Recovered saved Motion/);
 const restored=JSON.parse(await grab(motion,"#save-scene"));assert.deepEqual(restored,expected);
 if(evidence)await writeFile(evidence+"/reopened-motion-scene.json",JSON.stringify(restored,null,2));
 await motion.close();
 // Explicit local store protects concurrent edits and refuses reuse for a different artwork revision.
 const lease=await page.evaluate(async()=>{
  const m=await import("/motion-project-store.mjs"),p={id:"vf-test-lease",svg:"<svg/>",effects:{}},id=await m.motionProjectIdentity(p),other=await m.motionProjectIdentity({...p,svg:"<svg viewBox='0 0 1 1'/>"});
  const payload={package:new Blob(["123456789012345678901234567890"]),scene:"{}",name:"test.zip"};
  const t=await m.writeProjectMotion(id,payload,null);let rejected=false;try{await m.writeProjectMotion(id,payload,null);}catch{rejected=true;}
  return {rejected,retained:(await m.readProjectMotion(id)).token===t,other:await m.readProjectMotion(other)===null};
 });assert.deepEqual(lease,{rejected:true,retained:true,other:true});
 assert.deepEqual(errors,[]);console.log("Tablet landscape direct handoff, project-associated save, close/reopen exact scene, revision isolation and concurrent save protection PASS.");
}finally{await browser.close();}
