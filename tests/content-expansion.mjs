import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {chromium} from 'playwright';
const origin='http://127.0.0.1:8765',out='artifacts/content-expansion';
fs.mkdirSync(out,{recursive:true});
execFileSync(process.execPath,['scripts/build-cloudflare-pages.mjs'],{stdio:'inherit'});
const registry=JSON.parse(fs.readFileSync('data/products.json','utf8'));
const products=registry.products.filter(p=>p.editorial?.exhibit);
assert.equal(products.length,7);
const worlds=registry.products.find(p=>p.id==='worlds').editorial.library;
assert.equal(worlds.length,9);
const files=[...products.map(p=>p.route.slice(1)+'index.html'),...worlds.map(w=>w.route.slice(1)+'index.html'),'assets/exhibits/editorial.css','assets/exhibits/editorial.js'];
for(const file of files)assert.ok(fs.existsSync('dist/'+file),'publisher omitted '+file);
assert.ok(!fs.existsSync('dist/card-games/agent-fault/game-app'),'private game implementation exposed');
new Function(fs.readFileSync('assets/exhibits/editorial.js','utf8'));
const reports=[];
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
try{
 for(const width of [390,1280]){
  const context=await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce',isMobile:width===390,hasTouch:width===390});
  const page=await context.newPage();page.setDefaultTimeout(15000);
  for(const p of products){
   const errors=[];const error=e=>errors.push(e.message);page.on('pageerror',error);
   const res=await page.goto(origin+p.route,{waitUntil:'domcontentloaded'});assert.ok(res?.ok(),p.route);
   const root=page.locator('#gx-'+p.id);assert.equal(await root.count(),1,p.id);await root.scrollIntoViewIfNeeded();
   if(p.id==='inklith'){await page.locator('#gx-ik-project').selectOption('revenant');await root.getByRole('button',{name:'Components',exact:true}).click();assert.match(await page.locator('#gx-ik-image').getAttribute('src'),/revenant-groups/);await root.getByRole('button',{name:'Motion study',exact:true}).click();assert.ok(await page.locator('#gx-ik-video').isVisible());await root.getByRole('button',{name:'Composition',exact:true}).click();}
   if(p.id==='tablearc'){await page.locator('[name="gx-ta-result"][value="failure"]').check();for(let i=0;i<4;i++)await page.locator('#gx-ta-next').click();assert.deepEqual(JSON.parse(await page.locator('#gx-ta-state').innerText()),{door:'locked',location:'hall',saved:true});await page.locator('[name="gx-ta-result"][value="success"]').check();for(let i=0;i<2;i++)await page.locator('#gx-ta-next').click();assert.deepEqual(JSON.parse(await page.locator('#gx-ta-state').innerText()),{door:'open',location:'study',saved:false});}
   if(p.id==='kappadex'){await page.locator('#gx-kd-name').fill('Moss');assert.equal(await page.locator('#gx-kd-live-name').innerText(),'Sprout');await page.locator('#gx-kd-publish').click();assert.equal(await page.locator('#gx-kd-live-name').innerText(),'Moss');}
   if(p.id==='agent-fault'){assert.equal(await page.locator('#gx-af-select option').count(),66);await page.locator('#gx-af-category').selectOption('Scenario');assert.equal(await page.locator('#gx-af-select option').count(),24);await page.locator('#gx-af-query').fill('Goose');assert.equal(await page.locator('#gx-af-select option').count(),1);await page.locator('#gx-af-query').fill('no-match-xyz');assert.equal(await page.locator('#gx-af-title').innerText(),'No matching cards');await page.locator('#gx-af-query').fill('');}
   if(p.id==='small-gods'){assert.equal(await page.locator('#gx-sg-select option').count(),8);await page.locator('#gx-sg-select').selectOption('Nulve');assert.equal(await page.locator('#gx-sg-name').innerText(),'Nulve');assert.match(await page.locator('#gx-sg-image').getAttribute('src'),/nulve/);}
   if(p.id==='bi-panic'){await root.getByRole('button',{name:'BI PANIC twist',exact:true}).click();assert.match(await page.locator('#gx-bp-prompt').innerText(),/Name one famous/);await page.locator('#gx-bp-pass').click();assert.match(await page.locator('#gx-bp-prompt').innerText(),/Prompt passed/);}
   if(p.id==='no-such-room'){assert.equal(await page.locator('#gx-nsr-grid .gx-room').count(),9);await page.locator('#gx-nsr-shift').click();assert.equal(await page.locator('#gx-nsr-grid .gx-room').nth(5).getAttribute('data-player'),'true');await page.locator('#gx-nsr-reset').click();assert.equal(await page.locator('#gx-nsr-grid .gx-room').first().getAttribute('data-player'),'true');}
   const metrics=await root.evaluate(async n=>{await Promise.all([...n.querySelectorAll('img:not([hidden])')].map(i=>i.decode().catch(()=>{})));return {overflow:n.scrollWidth-n.clientWidth,images:[...n.querySelectorAll('img:not([hidden])')].every(i=>i.complete&&i.naturalWidth>0)};});
   assert.ok(metrics.overflow<=4,p.id+' exhibit overflow '+metrics.overflow);assert.ok(metrics.images,p.id+' original artwork unavailable');assert.deepEqual(errors,[],p.id+' runtime errors');
   if(width===390)await root.screenshot({path:out+'/'+p.id+'-390.png'});reports.push({id:p.id,width,...metrics});page.off('pageerror',error);
  }
  for(const w of worlds){const r=await page.goto(origin+w.route,{waitUntil:'domcontentloaded'});assert.ok(r?.ok(),w.route);assert.equal(await page.locator('main h1').innerText(),w.title.replace(/&amp;/g,'&'));assert.equal(await page.locator('.gx-dossier-hero img').getAttribute('src'),w.cover);const m=await page.locator('.gx-dossier').evaluate(async n=>{const i=n.querySelector('img');await i.decode();return {overflow:n.scrollWidth-n.clientWidth,cover:i.naturalWidth>0};});assert.ok(m.overflow<=4&&m.cover,w.id);reports.push({id:w.id,width,...m});if(width===390&&w.id==='oldest-house')await page.locator('.gx-dossier-hero').screenshot({path:out+'/worlds-390.png'});}
  await context.close();
 }
 console.log('PASS: seven interactive exhibits and nine Worlds dossiers at two widths; all functional interactions, asset loads, scoped overflow and publisher inclusion.');
}finally{fs.writeFileSync(out+'/measurements.json',JSON.stringify(reports,null,2));await browser.close();}
