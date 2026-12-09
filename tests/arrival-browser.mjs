import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const origin='http://127.0.0.1:8765';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
try{
 for(const width of [390,1366]){
  const context=await browser.newContext({viewport:{width,height:844},reducedMotion:'no-preference',isMobile:width===390,hasTouch:width===390});
  const page=await context.newPage();
  await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
  await page.locator('#gkl-arrival[open]').waitFor({state:'attached'});
  await page.waitForFunction(()=>document.querySelector('#gkl-arrival-video').currentTime>0.1,{},{timeout:3000});
  await page.locator('#gkl-arrival').waitFor({state:'hidden',timeout:5000});
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('#gkl-arrival[open]').waitFor({state:'attached'});
  await page.waitForFunction(()=>document.querySelector('#gkl-arrival-video').currentTime>0.1,{},{timeout:3000});
  await page.locator('#gkl-arrival').waitFor({state:'hidden',timeout:5000});
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('#gkl-arrival[open]').waitFor({state:'attached'});
  await page.locator('#gkl-arrival-skip').click();
  await page.locator('#gkl-arrival').waitFor({state:'hidden',timeout:5000});
  await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
  assert.equal(await page.locator('#gkl-arrival[open]').count(),0,'ordinary same-session revisit must skip');
  assert.equal(await page.locator('.gm-companion').count(),0);
  const button=page.locator('.gm-slide-motion-toggle');
  await button.waitFor({state:'visible'});
  await button.click();
  await page.waitForFunction(()=>{const v=document.querySelector('.gm-slide-motion video');return v&&!v.paused&&v.currentTime>0.05;},{},{timeout:12000});
  await page.locator('[data-showcase-next]').click();
  assert.equal(await page.locator('.gm-slide-motion').isVisible(),false,'changing slide restores project art');
  await context.close();
 }
 for(const mode of ['skip','escape','reduce','error','hash','no-js']){
  const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:mode==='reduce'?'reduce':'no-preference',javaScriptEnabled:mode!=='no-js'});
  const page=await context.newPage();let requested=0;
  await page.route('**/assets/motion/studio-arrival.mp4',route=>{requested++;return mode==='error'?route.abort():route.continue();});
  await page.goto(origin+'/'+(mode==='hash'?'#main':''),{waitUntil:'domcontentloaded'});
  if(mode==='skip')await page.locator('#gkl-arrival-skip').click();
  if(mode==='escape'){await page.locator('#gkl-arrival[open]').waitFor({state:'attached'});await page.keyboard.press('Escape');}
  await page.locator('#gkl-arrival').waitFor({state:'hidden',timeout:5000});
  assert.ok(await page.locator('main').isVisible(),mode+' content unavailable');
  if(['reduce','hash','no-js'].includes(mode))assert.equal(requested,0,mode+' unexpectedly fetched intro');
  if(mode==='hash'||mode==='skip'){await page.reload({waitUntil:'domcontentloaded'});await page.locator('#gkl-arrival[open]').waitFor({state:'attached'});await page.locator('#gkl-arrival-skip').click();}
  await context.close();
 }
 console.log('PASS: arrival completion, repeated refresh playback, ordinary revisit bypass, inline carousel motion, skip, Escape, reduced motion, failed media, direct anchor and no-JS fallback.');
}finally{await browser.close();}
