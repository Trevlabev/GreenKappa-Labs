// Actual production-panel downloads. No provider calls or private artwork.
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {chromium} from "playwright";
const browser=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox"]});
try{
 const page=await browser.newPage({viewport:{width:1366,height:900},acceptDownloads:true});const errors=[];
 page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
 await page.route("**/api/**",r=>r.fulfill({status:503,contentType:"application/json",body:'{"error":"Offline fixture"}'}));
 await page.goto("http://127.0.0.1:8765/?experience=0");
 await page.locator("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 await page.locator('.workspaces button[data-workspace="library"]').click();
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">'+["#356a96","#8a559b","#ea8644","#55af88"].map((fill,i)=>'<rect id="vf-batch-'+i+'" data-vf-label="Batch '+(i+1)+'" width="100" height="100" fill="'+fill+'" opacity=".5"/>').join("")+'</svg>';
 await page.locator("#import-svg").setInputFiles({name:"batch-registration.svg",mimeType:"image/svg+xml",buffer:Buffer.from(svg)});
 await page.locator("#status").filter({hasText:"SVG imported locally."}).waitFor({state:"attached"});
 await page.locator('.workspaces button[data-workspace="production"]').click();
 await page.locator('.tabs button[data-tab="export"]').click();
 await page.locator("#psd-layer-mode").selectOption("components");
 const start=page.locator("#psd-component-start"),end=page.locator("#psd-component-end"),edge=page.locator("#psd-component-edge"),link=page.locator("#psd-save-link");
 const status=page.locator("#psd-export-status");
 async function selection(first,last,size){await start.fill(String(first));await end.fill(String(last));await edge.selectOption(String(size))}
 async function downloadBatch(first,last,size){
  await selection(first,last,size);await page.locator("#export-psd").click();await link.waitFor({state:"visible",timeout:45000});
  const d=page.waitForEvent("download");await link.click();const downloaded=await d;const bytes=await readFile(await downloaded.path());
  assert.equal(bytes.subarray(0,4).toString(),"8BPS");assert.equal(bytes.readUInt32BE(14),size);assert.equal(bytes.readUInt32BE(18),size);
  let at=26;for(let i=0;i<2;i++)at+=4+bytes.readUInt32BE(at);assert.equal(Math.abs(bytes.readInt16BE(at+8)),last-first+1);
  const names=await page.evaluate(async b64=>{const {loadPSDLibrary}=await import("/psd-export.mjs");const psd=(await loadPSDLibrary()).readPsd(Uint8Array.from(atob(b64),c=>c.charCodeAt(0)),{skipLayerImageData:true,skipCompositeImageData:true,skipThumbnail:true});return psd.children.map(l=>l.name)},bytes.toString("base64"));
  assert.deepEqual(names,Array.from({length:last-first+1},(_,i)=>"Batch "+(first+i)));
  assert.match(await status.textContent(),new RegExp(size+" × "+size+" px"));assert.ok(!(await status.textContent()).includes("Resolution reduced"));
  return downloaded.suggestedFilename();
 }
 const a=await downloadBatch(1,2,1000),b=await downloadBatch(3,4,1000);assert.match(a,/components-1-2\.psd$/);assert.match(b,/components-3-4\.psd$/);
 await selection(1,4,1500);await page.locator("#export-psd").click();await status.filter({hasText:"Fixed component batch exceeds the mobile memory budget"}).waitFor({state:"attached",timeout:45000});assert.equal(await link.isVisible(),false);assert.equal(await edge.inputValue(),"1500");
 await downloadBatch(1,4,750);
 await page.locator("#psd-layer-mode").selectOption("compact");
 await page.locator("#resolution").selectOption("3000");
 await page.locator("#export-psd").click();await link.waitFor({state:"visible",timeout:45000});
 assert.match(await status.textContent(),/Requested 3000 × 3000 px; rendered 1500 × 1500 px to fit the PSD pixel budget/);
 const capped=page.waitForEvent("download");await link.click();const compact=await readFile(await (await capped).path());
 assert.equal(compact.readUInt32BE(14),1500);assert.equal(compact.readUInt32BE(18),1500);
 assert.deepEqual(errors,[]);console.log("PSD batch browser PASS: same 1000px registration, independent names, explicit 1500px budget refusal, 750px recovery.");
}finally{await browser.close()}
