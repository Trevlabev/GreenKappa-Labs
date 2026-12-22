import {chromium} from "playwright";
import assert from "node:assert/strict";
const browser=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 for(const [width,height,experience] of [[1366,900,0],[1366,900,1],[390,844,1]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:width<600,hasTouch:width<600});const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/api/**",r=>r.fulfill({status:503,json:{error:"Offline fixture"}}));
  await page.goto("http://127.0.0.1:8765/index.html?experience="+experience);
  await page.locator("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
  for(const [query,label,panel,selector] of [
   ["owned ink","Match owned ink","color","#pigment-inventory > summary"],
   ["editable 3d","Build editable 3D geometry","geometry","#procedural-geometry > summary"],
   ["client skin","Sample client skin","body3d","#client-skin-reference > summary"],
   ["structured artwork","Create structured artwork","geometry","#structured-layout-json"],
   ["animate artwork from","Animate artwork from layers","export","#open-motion-assist"],
   ["semantic objects","Edit semantic objects","layers","#logical-edit > summary"]
  ]){
   console.log("route",width,experience,label);
   await page.locator("#studio-menu-open").click();await page.locator("#studio-menu-search").fill(query);
   await page.locator("#studio-menu-dialog").getByRole("button",{name:label,exact:true}).click();
   await page.locator('body[data-active-panel="'+panel+'"]').waitFor({state:"attached"});
   const target=page.locator(selector);await target.waitFor({state:"visible"});
   let focused=false;for(let i=0;i<20;i++){focused=await target.evaluate(e=>document.activeElement===e);if(focused)break;await page.waitForTimeout(100);}
   assert.ok(focused,selector+" should receive focus");
  }
  assert.deepEqual(errors,[]);await page.close();console.log(width,experience,"global tools route to actual controls with focus PASS");
 }
}finally{await browser.close();}
