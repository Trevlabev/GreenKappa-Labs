import {chromium} from "playwright";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const browser=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox"]});
try{
 for(const [width,height] of [[1366,900],[390,844]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<600,acceptDownloads:true});
  const page=await context.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/api/**",r=>r.fulfill({status:200,contentType:"application/json",body:'{}'}));
  await page.goto("http://127.0.0.1:8765/index.html?experience=1");
  await page.locator("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
  await page.locator("#quick-export").click();await page.locator("#experience-production-hub").waitFor({state:"visible"});
  for(const title of ["Deliver or keep editing","Tattoo & placement","Animation & backup"])await page.locator("#experience-production-hub").getByRole("group",{name:title,exact:true}).waitFor({state:"visible"});
  const choose=async id=>{
   const card=page.locator(`[data-production-intent="${id}"]`);await card.click();
   assert.equal(await card.getAttribute("aria-pressed"),"true");
   assert.equal(await card.getAttribute("aria-controls"),"production-task-"+id);
   assert.equal(await page.locator("#production-task-title-"+id).evaluate(e=>e===document.activeElement),true);
  };
  assert.ok(await page.locator('[data-production-section=share] #export-svg').isVisible());
  await page.locator('[data-production-section=share] #export-svg').click({trial:true});
  // Audit IKX-05: actual computed selected text contrast across every theme.
  const contrast=async target=>target.evaluate(el=>{
   const s=getComputedStyle(el),luminance=rgb=>rgb.match(/\d+(?:\.\d+)?/g).slice(0,3).map(Number).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
   const a=luminance(s.color),b=luminance(s.backgroundColor);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
  });
  const theme=async value=>page.locator("#theme").evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event("change",{bubbles:true}));},value);
  for(const scheme of ["dark","light","neutral"]){await theme(scheme);for(const id of ["back","print","check"]){
   const legacy=page.locator("#experience-production-"+id),step=id==="print"?"print":id==="check"?"preflight":null,route=step?page.locator('[data-tattoo-step="'+step+'"]'):legacy;await (await legacy.isVisible()?legacy:route).click();const target=step?route:legacy;assert.equal(await target.getAttribute("aria-pressed"),"true");assert.ok(await contrast(target)>=4.5,scheme+" selected "+id);
   if(width>600){await target.hover();assert.ok(await contrast(target)>=4.5,scheme+" hovered "+id);await target.focus();assert.ok(await contrast(target)>=4.5,scheme+" focused "+id);}
  }}
  await theme("dark");await page.locator("#experience-production-back").click();await choose("share");
  await choose("edit");assert.ok(await page.locator("#psd-layer-mode").isVisible());
  await choose("archive");const pending=page.waitForEvent("download");await page.locator("#export-complete").click();
  const file=await pending,doc=JSON.parse(await readFile(await file.path(),"utf8"));assert.equal(doc.format,"inklith.document");assert.ok(doc.artwork);
  await choose("animate");assert.ok(await page.locator('[data-production-section=animate] #export-motion').isVisible());
  await choose("tattoo");await page.locator('[data-production-section=tattoo] button').filter({hasText:"Size & print PDF"}).click();
  assert.ok(await page.locator("#print-size").isVisible());await page.locator("#print-plan").click();assert.ok((await page.locator("#print-status").textContent()).trim());
  await page.locator('[data-tattoo-step="preflight"]').click();assert.ok(await page.locator("#preflight-run").isVisible());
  await page.locator("#experience-production-back").click();await choose("present");await page.locator('[data-production-section=present] button').filter({hasText:"Private photo mockup"}).click();
  assert.equal(await page.locator("body").getAttribute("data-active-panel"),"placement");
  await page.locator("#quick-export").click();await page.locator(".account-menu > summary").click();await page.locator("#experience-toggle").click();
  assert.equal(await page.locator("#experience-production-hub").isVisible(),false);
  assert.ok(await page.locator('[data-panel=export] #export-motion').isVisible());
  assert.equal(await page.locator('[data-panel=export] #export-svg').count(),1);
  assert.deepEqual(errors,[]);console.log("Production experience "+width+"x"+height+" passed");await context.close();
 }
}finally{await browser.close();}
