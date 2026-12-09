import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {chromium} from 'playwright';
const origin='http://127.0.0.1:8765';
const output=path.resolve('artifacts/marketing-responsive/motion');
fs.mkdirSync(output,{recursive:true});
execFileSync(process.execPath,['scripts/build-cloudflare-pages.mjs'],{stdio:'inherit'});
for(const file of ['media/motion/index.html','assets/motion/motion-player.js','assets/motion/v03/showcase.mp4','assets/motion/v03/revenant-groups.webp'])assert.ok(fs.existsSync('dist/'+file),'curated output missing '+file);
const routes=['/','/tools/inklith/','/work/inklith/','/card-games/agent-fault/','/tablearc/','/tools/kappadex/','/media/','/media/motion/'];
const reports=[];
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
try{
 for(const width of [390,1366]){
  const context=await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce',isMobile:width===390,hasTouch:width===390});
  const page=await context.newPage();page.setDefaultTimeout(10000);
  for(const route of routes){
   const requests=[],errors=[];const onRequest=r=>{if(r.url().includes('/assets/motion/v03/')&&r.url().endsWith('.mp4'))requests.push(r.url())};const onError=e=>errors.push(e.message);
   page.on('request',onRequest);page.on('pageerror',onError);
   const response=await page.goto(origin+route,{waitUntil:'domcontentloaded'});
   assert.ok(response?.ok(),route+' HTTP '+response?.status());
   if(route==='/'){
    await page.locator('.gm-slide-motion-toggle').waitFor({state:'attached'});
    assert.equal(await page.locator('#gkl-arrival[open]').count(),0,'reduced motion must skip intro');
    assert.equal(await page.locator('.gm-companion').count(),0,'redundant home panels');
   }else await page.locator('.gkl-motion').first().waitFor({state:'attached'});
   const panels=page.locator(route==='/'?'.gkl-showcase-frame':'.gkl-motion');
   for(const panel of await panels.all())if(await panel.isVisible()){
    const overflow=await panel.evaluate(n=>n.scrollWidth-n.clientWidth);
    assert.ok(overflow<=3,route+' motion panel overflow '+overflow);
   }
   assert.equal(await page.locator('.gm-player video[src]').count(),0,route+' unexpected reduced-motion preload');
   assert.equal(requests.length,0,route+' unexpected media fetch');
   if(route==='/tools/inklith/'||route==='/work/inklith/'){
    const study=page.locator('.gm-card').filter({has:page.getByRole('heading',{name:'Prism Knot',exact:true})}).first();
    await study.getByRole('button',{name:'Components',exact:true}).click();
    assert.match(await study.locator('.gm-art-image').getAttribute('src'),/prism-groups\.webp$/);
    await study.getByRole('button',{name:'Motion',exact:true}).click();
    assert.ok(await study.locator('.gm-player').isVisible());
    await study.getByRole('button',{name:'Artwork',exact:true}).click();
    assert.match(await study.locator('.gm-art-image').getAttribute('src'),/prism-art\.webp$/);
   }
   if(route==='/card-games/agent-fault/'){
    const panel=page.locator('.gkl-motion').filter({has:page.getByRole('heading',{name:'One bot. Three terrible states.'})});
    await page.locator('#af-tab-cascade').click();
    assert.equal(await panel.getByRole('button',{name:'Interfere',exact:true}).getAttribute('aria-pressed'),'true');
    await panel.getByRole('button',{name:'Break it',exact:true}).click();
    assert.equal(await panel.getByRole('button',{name:'Break it',exact:true}).getAttribute('aria-pressed'),'true');
    await page.locator('#af-tab-classic').click();
    assert.equal(await panel.getByRole('button',{name:'Start',exact:true}).getAttribute('aria-pressed'),'true');
   }
   if(route==='/media/motion/'){
    assert.equal(await page.locator('.gm-player').count(),10);
    const card=page.locator('[data-motion-asset="showcase"]');
    await card.getByRole('button',{name:'Play with sound',exact:true}).click();
    await page.waitForFunction(()=>{const v=document.querySelector('[data-motion-asset="showcase"] video');return v&&!v.paused&&!v.muted&&v.currentTime>0.05;},{},{timeout:15000});
    await card.getByRole('button',{name:'Pause animation',exact:true}).click();
    assert.ok(await card.locator('video').evaluate(v=>v.paused));
   }
   assert.equal(errors.length,0,route+' runtime errors: '+errors.join('; '));
   await panels.first().scrollIntoViewIfNeeded();
   await page.screenshot({path:path.join(output,(route==='/'?'home':route.replace(/^\//,'').replace(/\/$/,'').replaceAll('/','-'))+'-'+width+'.png')});
   reports.push({route,width,motionPanels:await panels.count(),passed:true});
   page.off('request',onRequest);page.off('pageerror',onError);
  }
  await context.close();
 }
 console.log('PASS: 16 actual-site motion route/viewport checks; reduced-motion, responsive panels, artwork views, mascot state and explicit sound.');
}finally{fs.writeFileSync(path.join(output,'measurements.json'),JSON.stringify(reports,null,2));await browser.close();}
