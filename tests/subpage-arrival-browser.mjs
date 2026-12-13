import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright';
const routes=["/tablearc/","/tools/inklith/","/card-games/agent-fault/","/tools/kappadex/","/card-games/","/worlds/","/tools/","/media/","/media/motion/","/discover/","/work/","/interactive/","/card-games/small-gods-large-debts/","/card-games/bi-panic/","/card-games/not-to-scale/","/tablearc/lite/","/tablearc-red/","/worlds/sourcebooks/","/worlds/adventures/","/card-games/playtest/","/journal/","/work/inklith/","/work/tablearc/","/work/agent-fault/","/worlds/finite/"],origin='http://127.0.0.1:8765';
const videoRoutes=new Set([...routes.slice(0,4),'/worlds/finite/']);
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
const output='artifacts/subpage-arrival';fs.mkdirSync(output,{recursive:true});
try{
 const reduced=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
 const rp=await reduced.newPage();
 for(const path of routes){let media=0;const req=r=>{if(r.url().includes('/arrival/')&&r.url().endsWith('.mp4'))media++};rp.on('request',req);const res=await rp.goto(origin+path,{waitUntil:'domcontentloaded'});assert.ok(res?.ok(),path);assert.equal(await rp.locator('.gkl-page-arrival,.gkl-branded-intro').count(),0,path+' reduced motion');assert.equal(media,0);rp.off('request',req);}
 await reduced.close();
 for(const width of [390,1366]){
  const context=await browser.newContext({viewport:{width,height:844},reducedMotion:'no-preference',isMobile:width===390,hasTouch:width===390});
  const page=await context.newPage();
  for(const path of [...routes.slice(0,5),...routes.slice(12,15),'/worlds/finite/']){
   await page.goto(origin+path,{waitUntil:'domcontentloaded'});
   const dialog=page.locator('.gkl-page-arrival[open]');
   await dialog.waitFor({state:'visible',timeout:3000});
   if(videoRoutes.has(path))await page.waitForFunction(()=>{const v=document.querySelector('.gkl-page-arrival video');return v&&v.currentTime>0.12&&!v.paused;},{},{timeout:3000});
   else if(path===routes[4])assert.ok(await dialog.locator('.gkl-page-arrival-title strong').isVisible());else{assert.equal(await dialog.locator('.ga-title span').count(),2);await page.waitForTimeout(2050);assert.ok(await dialog.locator('.ga-art').isVisible());const imgs=await dialog.locator('.ga-art img').evaluateAll(ns=>ns.every(n=>n.complete&&n.naturalWidth>0));assert.ok(imgs,path+' original art failed to load');}
   const geometry=await dialog.evaluate(el=>({w:el.clientWidth,h:el.clientHeight,sw:el.scrollWidth,sh:el.scrollHeight}));
   assert.ok(geometry.sw<=geometry.w+2&&geometry.sh<=geometry.h+2,path+' dialog overflow');
   await page.screenshot({path:output+'/'+path.replace(/\//g,'-')+width+'.png'});
   await dialog.waitFor({state:'hidden',timeout:5000});
   assert.equal(await page.locator('.gkl-page-arrival').count(),0);
   await page.reload({waitUntil:'domcontentloaded'});await dialog.waitFor({state:'visible',timeout:3000});
   if(videoRoutes.has(path))await page.waitForFunction(()=>{const v=document.querySelector('.gkl-page-arrival video');return v&&v.currentTime>0.12&&!v.paused;},{},{timeout:3000});
   else assert.ok(await dialog.locator('.ga-title,.gkl-page-arrival-title strong').isVisible());
   await dialog.waitFor({state:'hidden',timeout:5000});
   await page.reload({waitUntil:'domcontentloaded'});await dialog.waitFor({state:'visible',timeout:3000});await dialog.locator('.gkl-page-arrival-skip').click();
   await dialog.waitFor({state:'hidden',timeout:5000});
   await page.goto(origin+path,{waitUntil:'domcontentloaded'});assert.equal(await page.locator('.gkl-page-arrival').count(),0,path+' ordinary revisit');
  }
  await context.close();
 }
 for(const mode of ['skip','escape','error','anchor','anchor-skip','anchor-error','anchor-reduced','no-js']){
  const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:mode==='anchor-reduced'?'reduce':'no-preference',javaScriptEnabled:mode!=='no-js'}),page=await context.newPage();
  let requested=0;await page.route('**/arrival/inklith-arrival.mp4',r=>{requested++;return mode==='error'||mode==='anchor-error'?r.abort():r.continue();});
  await page.goto(origin+'/tools/inklith/'+(mode.startsWith('anchor')?'#evidence':''),{waitUntil:'domcontentloaded'});
  if(mode==='anchor'){await page.locator('.gkl-page-arrival[open]').waitFor({state:'visible'});await page.waitForFunction(()=>{const v=document.querySelector('.gkl-page-arrival video');return v&&v.currentTime>0.12&&!v.paused;},{},{timeout:3000});}
  if(mode==='skip'||mode==='anchor-skip')await page.locator('.gkl-page-arrival-skip').click();
  if(mode==='escape'){await page.locator('.gkl-page-arrival[open]').waitFor();await page.keyboard.press('Escape');}
  await page.locator('.gkl-page-arrival').waitFor({state:'hidden',timeout:5000});
  assert.ok(await page.locator('main').isVisible(),mode+' page content');
  if(mode==='anchor-reduced'||mode==='no-js')assert.equal(requested,0);
  if(mode.startsWith('anchor')){assert.equal(new URL(page.url()).hash,'#evidence');await page.waitForFunction(()=>{const r=document.getElementById('evidence').getBoundingClientRect();return r.top>=-8&&r.top<innerHeight*.75;});if(mode==='anchor')assert.ok(requested>0,'section entry must request animation');}
  if(mode==='anchor'||mode==='skip'){await page.reload({waitUntil:'domcontentloaded'});await page.locator('.gkl-page-arrival[open]').waitFor({state:'visible'});await page.locator('.gkl-page-arrival-skip').click();}
  await context.close();
 }
 // The Worlds division retains its distinct branded-film intro; test it separately.
 for(const width of [390,1366]){
  const context=await browser.newContext({viewport:{width,height:844},reducedMotion:'no-preference'}),page=await context.newPage();
  await page.goto(origin+'/worlds/',{waitUntil:'domcontentloaded'});
  const dialog=page.locator('.gkl-branded-intro[open]');
  await dialog.waitFor({state:'visible',timeout:3000});
  await page.waitForFunction(()=>{const v=document.querySelector('.gkl-branded-intro video');return v&&v.currentTime>0.12&&!v.paused;},{},{timeout:3000});
  await dialog.waitFor({state:'hidden',timeout:5000});
  await page.reload({waitUntil:'domcontentloaded'});
  await dialog.waitFor({state:'visible',timeout:3000});
  await dialog.getByRole('button',{name:'Skip intro'}).click();
  await dialog.waitFor({state:'hidden',timeout:5000});
  assert.ok(await page.locator('main').isVisible());
  await context.close();
 }
 // Follow a real cross-page section link twice, including after the destination has been seen.
 for(const width of [390,1366]){
  const context=await browser.newContext({viewport:{width,height:844},reducedMotion:'no-preference'}),page=await context.newPage();
  for(let visit=0;visit<2;visit++){
   await page.goto(origin+'/media/',{waitUntil:'domcontentloaded'});await page.locator('.gkl-page-arrival').waitFor({state:'hidden',timeout:5000});
   await page.locator('a[href="/card-games/agent-fault/#showcase"]').first().click();
   await page.waitForURL('**/card-games/agent-fault/#showcase');await page.locator('.gkl-page-arrival[open]').waitFor({state:'visible'});
   await page.waitForFunction(()=>{const v=document.querySelector('.gkl-page-arrival video');return v&&v.currentTime>0.12&&!v.paused;},{},{timeout:3000});
   await page.locator('.gkl-page-arrival').waitFor({state:'hidden',timeout:5000});
   await page.waitForFunction(()=>{const r=document.getElementById('showcase').getBoundingClientRect();return r.top>=-8&&r.top<innerHeight*.75;});
  }
  await context.close();
 }
 console.log('PASS: cross-page section links replay even on repeated visits; reveal target after playback, skip and failed media.');
 console.log('PASS: 25 reduced-motion routes, eighteen normal shared arrival sequences and two Worlds film sequences, repeated refresh replay and ordinary revisit suppression, responsive geometry, skip, Escape, media failure, deep link and no-JS.');
}finally{await browser.close();}
