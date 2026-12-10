// Actual packaged browser download, using only a synthetic artwork.
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {chromium} from "playwright";
import {crc32} from "../motion-export.mjs";
function unzip(bytes){
 const entries=new Map();let at=0;
 while(bytes.readUInt32LE(at)===0x04034b50){
  const size=bytes.readUInt32LE(at+18),n=bytes.readUInt16LE(at+26),extra=bytes.readUInt16LE(at+28),name=bytes.subarray(at+30,at+30+n).toString(),start=at+30+n+extra,data=bytes.subarray(start,start+size);
  assert.equal(bytes.readUInt16LE(at+8),0);assert.equal(crc32(data),bytes.readUInt32LE(at+14));assert.equal(data.length,size);assert.ok(!entries.has(name));entries.set(name,data);at=start+size;
 }
 assert.equal(bytes.readUInt32LE(at),0x02014b50);return entries;
}
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:1366,height:900},acceptDownloads:true}),errors=[];
 page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
 await page.route("**/api/**",r=>r.fulfill({status:503,contentType:"application/json",body:'{"error":"Offline fixture"}'}));
 await page.goto("http://127.0.0.1:8765/?experience=0");
 await page.locator("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 await page.locator('.workspaces button[data-workspace="library"]').click();
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect id="vf-motion-a" data-vf-label="First" x="10" y="20" width="30" height="40" fill="#ff0000"/><rect id="vf-motion-b" data-vf-label="Second" x="30" y="40" width="40" height="40" fill="#0000ff"/></svg>';
 await page.locator("#import-svg").setInputFiles({name:"motion-fixture.svg",mimeType:"image/svg+xml",buffer:Buffer.from(svg)});
 await page.locator("#status").filter({hasText:"SVG imported locally."}).waitFor({state:"attached"});
 await page.locator('.workspaces button[data-workspace="production"]').click();
 await page.locator('.tabs button[data-tab="export"]').click();
 await page.locator("#motion-edge").selectOption("1000");await page.locator("#motion-svg").check();
 const d=page.waitForEvent("download",{timeout:45000});await page.locator("#export-motion").click();const download=await d,entries=unzip(await readFile(await download.path()));
 const m=JSON.parse(entries.get("manifest.json").toString());assert.equal(m.format,"inklith.motion-package");assert.deepEqual([m.artboard.width,m.artboard.height],[1000,1000]);assert.equal(m.layers.length,2);assert.equal(m.comparison.acceptable,true);assert.deepEqual(m.layers.map(x=>[x.x,x.y,x.width,x.height]),[[100,200,300,400],[300,400,400,400]]);
 for(const x of m.layers){const png=entries.get(x.png);assert.equal(png.readUInt32BE(16),x.width);assert.equal(png.readUInt32BE(20),x.height);assert.ok(entries.has(x.svg));}
 for(const n of ["master.png","master.svg","artwork.json","selected-reference.png","reassembled.png","README.txt"])assert.ok(entries.has(n),n);
 await page.locator("#motion-start").fill("2");await page.locator("#motion-end").fill("1");await page.locator("#export-motion").click();await page.locator("#motion-status").filter({hasText:"Motion package failed"}).waitFor();assert.equal(await page.locator("#export-motion").isEnabled(),true);
 assert.deepEqual(errors,[]);console.log("Motion export browser PASS: actual ZIP download, CRCs, cropped PNG bounds, registered offsets, SVGs, exact reassembly and invalid range refusal.");
}finally{await browser.close();}
