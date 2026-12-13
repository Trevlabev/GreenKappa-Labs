import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdir,readFile} from "node:fs/promises";
const browser=await chromium.launch({headless:true,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 for(const [width,height] of [[820,1180],[390,844]]){
  const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,acceptDownloads:true});
  const page=await context.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/api/**",r=>r.fulfill({status:503,contentType:"application/json",body:'{"error":"Offline fixture"}'}));
  await page.goto("http://127.0.0.1:8765/index.html?experience=1");
  await page.locator("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached",timeout:30000});
  const open=async id=>page.locator("#"+id+" > summary").click();
  await page.locator('#experience-mode [data-destination="gallery"]').click();await page.locator('[data-home-tab="body"]').click();assert.equal(await page.locator('[data-home-tab="body"]').getAttribute("aria-pressed"),"true");assert.equal(await page.locator('#experience-mode [data-destination="gallery"]').getAttribute("aria-current"),"page");
  await page.locator("#native-uv-region-info").filter({hasText:"0/12 tattoos"}).waitFor({state:"attached",timeout:30000});
  assert.ok(await page.locator("#native-uv-preview").isVisible());
  assert.equal(await page.locator(".native-stage-toolbar").isVisible(),false);
  assert.equal(await page.locator("#studio-inspector").isVisible(),false);
  await open("experience-body-camera");assert.ok(await page.locator("#experience-body-camera #native-uv-region").isVisible());
  await page.locator('[data-body-command="native-mode-orbit"]').click();
  assert.equal(await page.locator("#native-mode-orbit").getAttribute("aria-pressed"),"true");
  await page.locator("#experience-body-layers").click();
  const png=await page.evaluate(()=>{const c=document.createElement("canvas");c.width=96;c.height=72;const g=c.getContext("2d");g.fillStyle="#8756c9";g.fillRect(0,0,96,72);return c.toDataURL().split(",")[1];});
  await page.locator("#native-uv-image").setInputFiles({name:"tattoo.png",mimeType:"image/png",buffer:Buffer.from(png,"base64")});
  await page.locator("#native-uv-list option").nth(1).waitFor({state:"attached",timeout:30000});
  await page.locator("#native-uv-duplicate").click();
  await page.locator("#native-uv-list option").nth(2).waitFor({state:"attached",timeout:30000});
  await open("experience-body-tattoo");await page.locator('[data-body-command="native-mode-rotate"]').click();
  assert.equal(await page.locator("#native-mode-rotate").getAttribute("aria-pressed"),"true");
  await open("experience-body-tattoo");await page.locator("#experience-body-tattoo button").filter({hasText:"Size & rotation"}).click();
  await page.locator("#native-uv-width").fill("3.5");await page.locator("#native-uv-width").press("Tab");
  assert.ok(Math.abs(Number(await page.locator("#native-uv-width").inputValue())-3.5)<.02);
  await page.locator("#native-rotate-cw").click();
  await open("experience-body-more");const download=page.waitForEvent("download");await page.locator('[data-body-command="native-uv-save"]').click();
  const layout=JSON.parse(await readFile(await (await download).path(),"utf8"));assert.equal(layout.format,"inklith.anatomy-layout");assert.equal(layout.placements.length,2);
  await open("experience-body-more");await page.locator("#experience-body-more button").filter({hasText:"Photo mockup"}).click();
  assert.equal(await page.locator("body").getAttribute("data-active-panel"),"placement");
  assert.ok(await page.locator("#experience-photo-back").isVisible());
  await page.locator("#experience-photo-back").click();
  assert.equal(await page.locator("body").getAttribute("data-active-panel"),"body3d");
  await mkdir("/tmp/inklith-body-touch",{recursive:true});await page.screenshot({path:"/tmp/inklith-body-touch/experience-"+width+".png"});
  await page.locator(".account-menu summary").click();await page.locator("#experience-toggle").click();
  assert.ok(await page.locator(".native-stage-toolbar").isVisible());assert.ok(await page.locator('[data-panel="body3d"] #native-uv-region').count()===1);
  assert.deepEqual(errors,[]);console.log("Body experience "+width+"x"+height+" passed");await context.close();
 }
}finally{await browser.close();}
