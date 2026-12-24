import {chromium} from "playwright";
import assert from "node:assert/strict";
const browser=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 for(const [width,height] of [[1366,900],[820,1180],[390,844]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:width<1000,hasTouch:width<1000,deviceScaleFactor:1}),errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/api/**",r=>r.fulfill({status:503,json:{error:"Offline fixture"}}));
  const at=s=>page.locator(s),click=s=>at(s).click();
  await page.goto("http://127.0.0.1:8765/index.html?experience=1");
  await at("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
  await click('#experience-mode [data-destination="gallery"]');await click('[data-destination="tattoo"]');
  await at("#native-uv-region-info").filter({hasText:"0/12 tattoos"}).waitFor({state:"attached"});
  await click("#experience-body-camera > summary");
  await at("#native-uv-region").selectOption("r-forearm");
  const bend=at("#native-bend"),view=at("#native-uv-preview"),atlas=at("#native-uv-atlas");
  assert.equal(await at("#native-bend-label").textContent(),"Right elbow preview");assert.equal(await bend.isEnabled(),true);
  const render=async degrees=>{await bend.selectOption(String(degrees));return view.evaluate(e=>e.toDataURL());};
  const skin=await atlas.evaluate(e=>e.toDataURL()),rest=await render(0),flex=await render(30);
  assert.ok(rest.length>5000&&flex.length>5000&&rest!==flex);
  assert.equal(await render(0),rest);assert.equal(await atlas.evaluate(e=>e.toDataURL()),skin);
  await at("#native-uv-region").selectOption("l-forearm");
  assert.equal(await at("#native-bend-label").textContent(),"Left elbow preview");assert.equal(await bend.inputValue(),"0");
  assert.deepEqual(errors,[]);console.log(width+" right-elbow live preview, immutable atlas and exact neutral restoration PASS");await page.close();
 }
}finally{await browser.close();}
