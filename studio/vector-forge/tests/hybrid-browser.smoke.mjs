// Browser-level smoke test for the actual private Worker static bundle, not a mock DOM.
import {chromium} from "playwright";
import assert from "node:assert/strict";
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:1366,height:900}}),errors=[];page.on("pageerror",err=>errors.push(err.message));page.on("dialog",d=>d.accept());
 // No credentials or real paid calls; static preview API requests are intercepted.
 await page.route("**/api/**",route=>route.fulfill({status:503,contentType:"application/json",body:'{"error":"Offline smoke test"}'}));
 await page.goto("http://127.0.0.1:8765/index.html");
 await page.waitForFunction(()=>document.querySelector("#document-status")?.textContent.includes("Unified local project ready"));
 await page.locator("#raster-paint-mode").click();await page.locator("#raster-layer-add").click();
 const layer=page.locator('#stage svg > image[data-vf-raster="paint"]');await layer.waitFor({state:"attached"});
 const initial=await layer.getAttribute("href"),canvas=page.locator("#stage svg"),b=await canvas.boundingBox();assert.ok(b&&b.width>20&&b.height>20);
 await page.mouse.move(b.x+b.width*.3,b.y+b.height*.35);await page.mouse.down();await page.mouse.move(b.x+b.width*.65,b.y+b.height*.6,{steps:8});await page.mouse.up();
 await page.waitForFunction(initial=>document.querySelector('#stage svg > image[data-vf-raster="paint"]')?.getAttribute("href")!==initial,initial);
 await page.waitForFunction(()=>document.querySelector("#status")?.textContent.includes("Raster pigment applied."));
 const painted=await layer.getAttribute("href");assert.notEqual(painted,initial);
 await page.locator("#raster-mask-add").click();const mask=page.locator('#stage mask > image[data-vf-raster="mask"]');await mask.waitFor({state:"attached"});const maskStart=await mask.getAttribute("href");
 await page.locator("#raster-mask-target").selectOption("mask");await page.locator("#raster-erase-mode").click();
 const b2=await canvas.boundingBox();await page.mouse.move(b2.x+b2.width*.5,b2.y+b2.height*.5);await page.mouse.down();await page.mouse.move(b2.x+b2.width*.58,b2.y+b2.height*.55,{steps:4});await page.mouse.up();
 await page.waitForFunction(()=>document.querySelector("#status")?.textContent.includes("Mask stroke applied"));
 const maskEnd=await mask.getAttribute("href");assert.notEqual(maskEnd,maskStart);assert.equal(await layer.getAttribute("href"),painted);
 await page.locator("#undo").click();assert.equal(await mask.getAttribute("href"),maskStart);
 await page.locator("#redo").click();assert.equal(await mask.getAttribute("href"),maskEnd);
 await page.waitForFunction(()=>document.querySelector("#save-state")?.textContent.includes("Unified local draft saved"));
 await page.reload();await page.waitForFunction(()=>document.querySelector("#document-status")?.textContent.includes("Unified local project ready"));
 await layer.waitFor({state:"attached"});assert.equal(await layer.getAttribute("href"),painted);assert.equal(await mask.getAttribute("href"),maskEnd);
 await page.locator('[data-workspace="production"]').click();await page.locator('[data-tab="export"]').click();
 const dl=page.waitForEvent("download");await page.locator("#export-transparent").click();const download=await dl;assert.match(download.suggestedFilename(),/transparent\.png$/);
 assert.deepEqual(errors,[]);console.log("Hybrid browser smoke: paint, non-destructive mask, undo/redo, reload and PNG export passed.");
}finally{await browser.close();}
