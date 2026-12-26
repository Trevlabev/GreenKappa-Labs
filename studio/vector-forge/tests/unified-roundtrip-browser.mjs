import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {assertPortableAnatomyCopy} from "./portable-anatomy-assert.mjs";

// Called after the existing tablet placement/edit/layout-export workflow. All data synthetic.
export async function verifyUnifiedRoundtrip(page){
 const route=async (workspace,panel)=>{
  await page.locator('.workspaces button[data-workspace="'+workspace+'"]').click();
  const controls=page.locator("#mobile-controls");
  if(await controls.isVisible()&&await controls.getAttribute("aria-expanded")==="false")await controls.click();
  await page.locator('.tabs button[data-tab="'+panel+'"]').click();
 };
 const ready=()=>page.locator("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached",timeout:30000});
 const saved=()=>page.locator("#save-state").filter({hasText:"Unified local draft saved"}).waitFor({state:"attached",timeout:30000});
 const downloadJSON=async id=>{
  const pending=page.waitForEvent("download",{timeout:30000});
  await page.locator("#"+id).evaluate(el=>el.click());
  const file=await pending;return JSON.parse(await readFile(await file.path(),"utf8"));
 };
 const readStored=id=>page.evaluate(async id=>{
  const {readLocalDocument}=await import("./document-model.mjs");
  const db=await new Promise((resolve,reject)=>{const request=indexedDB.open("greenKappaVectorForge-v1",3);request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});
  try{return await readLocalDocument(db,id);}finally{db.close();}
 },id);
 const setControls=values=>page.evaluate(values=>{
  for(const [id,value] of Object.entries(values)){const el=document.getElementById(id);if(typeof value==="boolean")el.checked=value;else el.value=String(value);el.dispatchEvent(new Event("change",{bubbles:true}));}
 },values);
 // Capture the actual illustration into the existing Body Studio composition.
 await page.locator("#native-uv-capture").evaluate(el=>el.click());
 await page.locator("#native-uv-list option").nth(3).waitFor({state:"attached",timeout:30000});
 await saved();
 const anatomy=await downloadJSON("native-uv-save");
 assert.equal(anatomy.placements.length,3);
 assert.equal(new Set(anatomy.placements.map(p=>p.id)).size,3);
 assert.ok(anatomy.placements.every(p=>p.image.startsWith("data:image/png;base64,")));
 // Non-default physical settings, using existing controls and change handlers.
 await route("production","print");
 await setControls({"production-units":"mm","print-size":215.9,"print-overlap":12.7,"print-paper":"a4","print-mirror":true});
 await saved();
 await route("production","export");
 const original=await downloadJSON("export-complete");
 assert.equal(original.format,"inklith.document");assert.equal(original.version,2);assert.equal(original.id,original.artwork.id);
 assert.match(original.artwork.svg,/data-vf-label="Housing silhouette"/);
 assert.deepEqual(original.anatomy,anatomy);
 assert.deepEqual(original.settings.production,{...original.settings.production,unit:"mm",sizeMM:215.9,overlapMM:12.7,paper:"a4",mirror:true});
 assert.deepEqual(await readStored(original.id),original,"original canonical stored document agrees with actual export");
 // Restore the actual downloaded envelope, not a fabricated in-memory document.
 await route("library","project");
 page.once("dialog",dialog=>dialog.accept());
 await page.locator("#import-complete").setInputFiles({name:"unified-cross-workspace.inklith.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(original))});
 await page.locator("#status").filter({hasText:"Unified project restored as a new local project."}).waitFor({state:"attached",timeout:30000});
 await ready();await saved();
 await route("production","export");
 const restored=await downloadJSON("export-complete");
 assert.notEqual(restored.id,original.id,"restore allocates a new project namespace");
 const rebound=assertPortableAnatomyCopy(original,restored);assert.deepEqual(restored,{...original,id:restored.id,artwork:{...original.artwork,id:restored.id},anatomy:rebound},"all portable sections survive restore");
 assert.deepEqual(await readStored(original.id),original,"restoring does not overwrite original project");
 assert.deepEqual(await readStored(restored.id),restored,"copy is saved independently");
 await page.reload();await ready();
 await route("production","print");
 assert.equal(await page.locator("#production-units").inputValue(),"mm");
 assert.equal(Number(await page.locator("#print-size").inputValue()),215.9);
 assert.equal(Number(await page.locator("#print-overlap").inputValue()),12.7);
 assert.equal(await page.locator("#print-paper").inputValue(),"a4");
 assert.equal(await page.locator("#print-mirror").isChecked(),true);
 await route("body","body3d");
 await page.locator("#native-save-state").filter({hasText:/Restored unified composition|Composition saved with project/}).waitFor({state:"attached",timeout:30000});
 assert.equal(await page.locator("#native-uv-list option").count(),4);
 assert.deepEqual(await downloadJSON("native-uv-save"),rebound,"rendered Body Studio restores exact placement data and artwork bytes");
 await route("production","export");
 assert.deepEqual(await downloadJSON("export-complete"),restored,"reload preserves the full envelope");
 // CI-01D: a delayed local layout file belongs to the project that started the import.
 await route("body","body3d");
 await page.locator("#native-save-state").filter({hasText:/Restored unified composition|Composition saved with project/}).waitFor({state:"attached",timeout:30000});
 const subset={...anatomy,placements:anatomy.placements.slice(0,1)};
 await page.evaluate(()=>{
  const originalText=File.prototype.text;
  window.__layoutReadStarted=false;
  File.prototype.text=function(){
   if(this.name!=="delayed-layout.json")return originalText.call(this);
   window.__layoutReadStarted=true;
   return new Promise((resolve,reject)=>{window.__releaseLayoutRead=()=>{File.prototype.text=originalText;originalText.call(this).then(resolve,reject);};});
  };
 });
 await page.locator("#native-uv-import").setInputFiles({name:"delayed-layout.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(subset))});
 const deadline=Date.now()+10000;
 while(!await page.evaluate(()=>window.__layoutReadStarted)&&Date.now()<deadline)await new Promise(r=>setTimeout(r,50));
 assert.equal(await page.evaluate(()=>window.__layoutReadStarted),true,"layout import is suspended during file read");
 await route("library","project");
 page.once("dialog",dialog=>dialog.accept());
 await page.locator("#import-complete").setInputFiles({name:"layout-race-target.inklith.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(restored))});
 await page.locator("#status").filter({hasText:"Unified project restored as a new local project."}).waitFor({state:"attached",timeout:30000});
 await ready();await saved();
 await route("production","export");
 const target=await downloadJSON("export-complete");assert.notEqual(target.id,restored.id);const targetLayout=assertPortableAnatomyCopy(restored,target);
 let unexpectedConfirmation=false;
 const onUnexpected=dialog=>{unexpectedConfirmation=true;return dialog.dismiss();};
 page.on("dialog",onUnexpected);
 try{
  await page.evaluate(()=>{window.__releaseLayoutRead();});
  await page.locator("#status").filter({hasText:"Project changed during layout import."}).waitFor({state:"attached",timeout:10000});
 }finally{page.off("dialog",onUnexpected);}
 assert.equal(unexpectedConfirmation,false,"stale import must not ask to replace the new project");
 assert.deepEqual(await downloadJSON("export-complete"),target,"stale import leaves the new document unchanged");
 assert.deepEqual(await readStored(restored.id),restored,"source project remains unchanged");
 await route("body","body3d");
 await page.locator("#native-save-state").filter({hasText:/Restored unified composition|Composition saved with project/}).waitFor({state:"attached",timeout:30000});
 assert.deepEqual(await downloadJSON("native-uv-save"),targetLayout);
 page.once("dialog",dialog=>dialog.accept());
 await page.locator("#native-uv-import").setInputFiles({name:"valid-layout.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(subset))});
 await page.locator("#status").filter({hasText:"Surface layout restored."}).waitFor({state:"attached",timeout:30000});
 assert.deepEqual(await downloadJSON("native-uv-save"),subset,"fresh import succeeds after stale rejection");
 await page.locator("#native-undo").evaluate(el=>el.click());
 await page.locator("#native-uv-list option").nth(3).waitFor({state:"attached",timeout:30000});
 assert.deepEqual(await downloadJSON("native-uv-save"),targetLayout,"successful layout import is one undo transaction");
 console.log("CI-01D layout file-read project-switch isolation, fresh import and undo PASS");

 console.log("CI-01C unified cross-workspace roundtrip: captured artwork, three placements, metric production settings, independent restore identity, original stored record and reload verified.");
}
