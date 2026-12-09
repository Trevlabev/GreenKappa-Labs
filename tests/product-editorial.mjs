import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright';
const origin='http://127.0.0.1:8765',out='artifacts/product-editorial';
const routes=[
 ['/tablearc/','.tablearc-hero','a[href="#product"]'],
 ['/tools/kappadex/','.kd-hero','a[href="#preview"]'],
 ['/tools/inklith/','.gkl-fp-hero','a[href="https://vector-forge-private.grenkappa459.workers.dev/"]'],
 ['/card-games/agent-fault/','.gd-hero','.gd-actions a.gd-button-primary'],
 ['/card-games/small-gods-large-debts/','.sgld-hero','.sgld-hero__actions a[href="awakening-table/play.html"]'],
 ['/card-games/bi-panic/','.bp-campaign','.bp-campaign-copy a[href="play/"]'],
 ['/card-games/not-to-scale/','.nsr-hero','.nsr-entry-actions a[href="/playground/not-to-scale/"]']
];
fs.mkdirSync(out,{recursive:true});
const report=[],browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
try{
 for(const width of [320,390,768,1280]){
  const context=await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce',isMobile:width<=390,hasTouch:width<=390});
  const page=await context.newPage();page.setDefaultTimeout(12000);
  for(const [route,selector,action] of routes){
   const errors=[],externalFonts=[];const onError=e=>errors.push(e.message),onRequest=r=>{if(r.resourceType()==='font'&&!r.url().startsWith(origin+'/'))externalFonts.push(r.url())};page.on('pageerror',onError);page.on('request',onRequest);
   const res=await page.goto(origin+route,{waitUntil:'domcontentloaded'});assert.ok(res?.ok(),route);
   const fonts=await page.evaluate(async()=>{const faces=await Promise.all([document.fonts.load('700 24px "Space Grotesk"'),document.fonts.load('400 16px "Manrope"')]);await document.fonts.ready;return {loaded:faces.map(a=>a.some(f=>f.status==='loaded')),body:getComputedStyle(document.body).fontFamily};});assert.deepEqual(fonts.loaded,[true,true],route+' local font loads');assert.match(fonts.body,/Manrope/);assert.deepEqual(externalFonts,[]);
   const hero=page.locator(selector),cta=hero.locator(action).first();assert.ok(await cta.isVisible(),route+' missing primary action');
   await hero.locator('img').evaluateAll(async imgs=>{await Promise.all(imgs.map(img=>img.decode().catch(()=>{})));});
   const m=await hero.evaluate((n,action)=>{const rect=n.getBoundingClientRect(),a=n.querySelector(action).getBoundingClientRect();return {width:rect.width,height:rect.height,overflow:document.documentElement.scrollWidth-innerWidth,ctaY:a.top+scrollY,ctaWidth:a.width,ctaHeight:a.height,clip:n.scrollWidth-n.clientWidth};},action);
   assert.ok(m.overflow<=8,route+' document overflow '+m.overflow);
   assert.ok(m.clip<=8,route+' hero clipping '+m.clip);
   assert.ok(m.ctaHeight>=40&&m.ctaWidth>40,route+' primary action sizing');
   if(route==='/tablearc/'){assert.ok(await page.locator('#product').evaluate(n=>Boolean(n.compareDocumentPosition(document.querySelector('#showcase'))&Node.DOCUMENT_POSITION_FOLLOWING)));await page.getByRole('tab',{name:'Adventure Foundry',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#galleryImage')?.getAttribute('src')?.includes('adventure-foundry')&&document.querySelector('#galleryCaption strong')?.textContent==='Adventure Foundry');assert.equal(await page.getByRole('tab',{name:'Adventure Foundry',exact:true}).getAttribute('aria-selected'),'true');assert.match(await page.locator('#galleryImage').getAttribute('src'),/adventure-foundry/);}
   if(route==='/tools/kappadex/'){assert.ok(await page.locator('#preview').evaluate(n=>Boolean(n.compareDocumentPosition(document.querySelector('.gkl-choice-kd'))&Node.DOCUMENT_POSITION_FOLLOWING)));await page.locator('#kd-scene').selectOption('gameplay');assert.equal(await page.locator('#kd-stage').getAttribute('data-scene'),'gameplay');}
   if(route.includes('/inklith/')){await page.locator('#artwork-studies').waitFor();assert.ok(await hero.evaluate(n=>n.nextElementSibling.id==='artwork-studies'));await page.locator('#artwork-studies').getByRole('button',{name:'Components',exact:true}).click();assert.match(await page.locator('#artwork-studies .gm-art-image').getAttribute('src'),/prism-groups\.webp/);}
   if(route.includes('/agent-fault/')){assert.equal(await hero.locator('#af-hero-motion').count(),1);assert.ok(await page.locator('.gkl-choice-af').evaluate(n=>Boolean(n.compareDocumentPosition(document.querySelector('#showcase'))&Node.DOCUMENT_POSITION_FOLLOWING)));assert.equal(await page.locator('#af-hero-motion source[src]').count(),0);}
   if(route.includes('/small-gods')){assert.ok(await page.locator('#play-and-explore').evaluate(n=>Boolean(n.compareDocumentPosition(document.querySelector('#showcase'))&Node.DOCUMENT_POSITION_FOLLOWING)));assert.ok(await hero.locator('.sgld-hero__art img').evaluate(n=>n.complete&&n.naturalWidth>0));}
   if(route.includes('/bi-panic/'))assert.match(await hero.locator('.bp-hero-consent').innerText(),/18\+.*without penalty/);
   if(route.includes('/not-to-scale/')){assert.equal(await hero.locator('.nsr-art-study-figure img').count(),1);assert.equal(await page.locator('.nsr-art-study-figure img').count(),1);assert.ok(await hero.locator('.nsr-art-study-figure img').evaluate(n=>n.complete&&n.naturalWidth>0));}
   assert.equal(errors.length,0,route+' errors '+errors.join('; '));report.push({route,viewport:width,...m});
   if(width===390||width===1280)await hero.screenshot({path:out+'/'+route.replace(/^\/|\/$/g,'').replaceAll('/','-')+'-'+width+'.png'});
   page.off('pageerror',onError);page.off('request',onRequest);
  }
  await context.close();
 }
 console.log('PASS: seven distinct product heroes at four widths; local font loading, TableArc gallery, KappaDex preview, primary actions, artwork, motion and section order.');
}finally{fs.writeFileSync(out+'/measurements.json',JSON.stringify(report,null,2));await browser.close();}
