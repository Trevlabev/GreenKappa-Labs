import {chromium} from "playwright";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const browser=await chromium.launch({headless:true});
try{
 for(const [width,height] of [[1366,900],[390,844]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<600,acceptDownloads:true});
  const page=await context.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/api/**",r=>r.fulfill({status:200,contentType:"application/json",body:'{}'}));
  await page.goto("http://127.0.0.1:8765/index.html?experience=1");
  await page.locator("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
  await page.locator("#quick-export").click();await page.locator("#experience-production-hub").waitFor({state:"visible"});
  const choose=async id=>page.locator('[data-production-intent="'+id+'"]').click();
  assert.ok(await page.locator('[data-production-section=share] #export-svg').isVisible());
  await page.locator('[data-production-section=share] #export-svg').click({trial:true});
  await choose("edit");assert.ok(await page.locator("#psd-layer-mode").isVisible());
  await choose("archive");const pending=page.waitForEvent("download");await page.locator("#export-complete").click();
  const file=await pending,doc=JSON.parse(await readFile(await file.path(),"utf8"));assert.equal(doc.format,"inklith.document");assert.ok(doc.artwork);
  await choose("animate");assert.ok(await page.locator('[data-production-section=animate] #export-motion').isVisible());
  await choose("tattoo");await page.locator('[data-production-section=tattoo] button').filter({hasText:"Size & print PDF"}).click();
  assert.ok(await page.locator("#print-size").isVisible());await page.locator("#print-plan").click();assert.ok((await page.locator("#print-status").textContent()).trim());
  await page.locator("#experience-production-check").click();assert.ok(await page.locator("#preflight-run").isVisible());
  await page.locator("#experience-production-back").click();await choose("present");await page.locator('[data-production-section=present] button').filter({hasText:"Private photo mockup"}).click();
  assert.equal(await page.locator("body").getAttribute("data-active-panel"),"placement");
  await page.locator("#quick-export").click();await page.locator(".account-menu summary").click();await page.locator("#experience-toggle").click();
  assert.equal(await page.locator("#experience-production-hub").isVisible(),false);
  assert.ok(await page.locator('[data-panel=export] #export-motion').isVisible());
  assert.equal(await page.locator('[data-panel=export] #export-svg').count(),1);
  assert.deepEqual(errors,[]);console.log("Production experience "+width+"x"+height+" passed");await context.close();
 }
}finally{await browser.close();}
