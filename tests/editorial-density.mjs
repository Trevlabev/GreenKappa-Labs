import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
const out='artifacts/editorial-density';fs.mkdirSync(out,{recursive:true});
const report=[];
try{
 for(const width of [320,390,768,1280]){
  const context=await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce',isMobile:width<=390,hasTouch:width<=390});
  const page=await context.newPage();await page.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
  assert.ok(await page.locator('.gkl-studio-film').evaluate(n=>Boolean(n.compareDocumentPosition(document.querySelector('.gkl-experience'))&Node.DOCUMENT_POSITION_FOLLOWING)),'studio introduction must precede working projects');
  assert.ok(await page.locator('.gkl-showcase-frame').evaluate(n=>Boolean(n.compareDocumentPosition(document.querySelector('.gkl-studio-film'))&Node.DOCUMENT_POSITION_FOLLOWING)),'studio introduction must follow the featured carousel');
  if(width<=760){
   const launch=page.locator('.gkl-header-arcana');
   await launch.waitFor({state:'visible'});
   assert.equal(await page.locator('#arcanaAssistantLauncher').isVisible(),false);
   await launch.click();
   await page.locator('#arcanaAssistantPanel').waitFor({state:'visible'});
   assert.equal(await page.locator('#arcanaAssistantPanel').getAttribute('aria-hidden'),'false');
   await page.locator('#arcanaWidgetClose').click();
   assert.equal(await page.locator('#arcanaAssistantPanel').getAttribute('aria-hidden'),'true');
   assert.ok(await launch.evaluate(n=>document.activeElement===n));
   await page.evaluate(()=>history.replaceState(null,'',location.pathname+location.search));
  }
  const next=page.locator('[data-showcase-next]');
  for(let i=0;i<10;i++){
   const active=page.locator('[data-showcase-slide].is-active');assert.equal(await active.count(),1);
   const m=await active.evaluate(n=>{const v=n.parentElement,r=n.getBoundingClientRect(),vr=v.getBoundingClientRect(),h=n.querySelector('h2:not([aria-hidden])');return {name:n.getAttribute('aria-label'),height:Math.round(vr.height),slideHeight:Math.round(r.height),overflow:document.documentElement.scrollWidth-innerWidth,clip:n.scrollHeight-n.clientHeight,title:!!h,link:!!n.querySelector('a[href]')};});
   assert.ok(m.overflow<=8,m.name+' page overflow '+m.overflow);assert.ok(m.height>100,m.name+' collapsed carousel');assert.ok(m.link,m.name+' missing project link');
   if(width<=760){assert.ok(Math.abs(m.height-m.slideHeight)<=3,m.name+' fixed-height gap');assert.ok(m.clip<=4,m.name+' content clipped '+m.clip);}
   report.push({width,...m});if(width===390)await page.locator('.gkl-showcase-frame').screenshot({path:out+'/slide-'+(i+1)+'.png'});
   await next.click();
  }
  for(const category of ['interactive','games','worlds','tools','media']){
   await page.locator('[data-portfolio-category="'+category+'"]').click();
   assert.equal(await page.locator('.gkl-studio-film').isVisible(),false,category+' studio film must remain overview only');
   assert.equal(await page.locator('.gkl-experience').isVisible(),false,category+' overview projects must be hidden');
   assert.ok(await page.locator('[data-focused-catalog="'+category+'"]').isVisible(),category+' focused catalog');
  }
  await page.locator('[data-portfolio-category="all"]').click();
  assert.ok(await page.locator('.gkl-studio-film').isVisible());
  await page.goto('http://127.0.0.1:8765/discover/?experience=play',{waitUntil:'domcontentloaded'});
  const grid=page.locator('[data-directory-grid]');
  assert.equal(await grid.locator('[data-product-id]:not([hidden])').count(),2);
  await page.locator('[data-experience-choice="try"]').click();
  assert.equal(await grid.locator('[data-product-id]:not([hidden])').count(),3);
  assert.equal(new URL(page.url()).searchParams.get('experience'),'try');
  await page.locator('#directory-search').fill('KappaDex');
  assert.equal(await grid.locator('[data-product-id]:not([hidden])').count(),1);
  await page.reload({waitUntil:'domcontentloaded'});
  assert.equal(await page.locator('#directory-search').inputValue(),'KappaDex');
  assert.equal(await grid.locator('[data-product-id]:not([hidden])').count(),1);
  await page.locator('#directory-reset').click();
  assert.equal(await grid.locator('[data-product-id]:not([hidden])').count(),12);
  assert.equal(new URL(page.url()).searchParams.has('q'),false);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=8));
  if(width===390)await page.screenshot({path:out+'/directory-390.png',fullPage:true});
  await context.close();
 }
 console.log('PASS: all 10 homepage slides at four viewport widths, active-slide geometry, project links and homepage section order.');
}finally{fs.writeFileSync(out+'/measurements.json',JSON.stringify(report,null,2));await browser.close();}
