import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium} from 'playwright';
const origin='http://127.0.0.1:8765',out='artifacts/studio-release';
await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
const findings=[];
async function context(width,height=844,record=false){
 const c=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:width<=390,hasTouch:width<=390,reducedMotion:'reduce',...(record?{recordVideo:{dir:out+'/recordings',size:{width,height}}}:{})});
 // Restrict test and capture to the checked-out static site. Never invoke production AI services.
 await c.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
 return c;
}
async function checked(label,fn){try{await fn();console.log('PASS',label)}catch(e){findings.push({label,error:String(e)});console.error('FAIL',label,String(e))}}
async function open(p,route){await p.goto(origin+route,{waitUntil:'domcontentloaded',timeout:15000});}
async function screenshot(p,name){await p.screenshot({path:out+'/'+name+'.png',animations:'disabled'});}
try{
 for(const width of [320,390,820,1440]){
 await checked('homepage '+width,async()=>{
 const c=await context(width,width>820?900:844);
 try{
 const p=await c.newPage();p.setDefaultTimeout(6000);const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await open(p,'/');await p.locator('[data-showcase-slide].is-active').waitFor();
 assert.equal(await p.locator('[data-showcase-slide]').count(),11);
 assert.equal(await p.locator('.gkl-experience [data-product-id="awentities"]').count(),1);
 assert.equal(await p.locator('#home-awentities-title').count(),0);
 assert.equal(await p.locator('[data-showcase-slide][aria-label$="AWEntities: IRREGULAR"] a[href="https://awentities.online/"]').count(),1);
 assert.match(await p.locator('[data-showcase-slide].is-active').getAttribute('aria-label'),/TableArc$/);
 assert.equal(await p.locator('.gkl-showcase-thumb').count(),0);
 assert.equal(await p.locator('.gkl-experience [data-product-id]').count(),4);
 assert.equal(await p.locator('.gkl-experience [data-product-id="bi-panic"]').count(),0);
 const active=p.locator('[data-showcase-slide].is-active img').first();await active.evaluate(img=>img.decode());
 await screenshot(p,'home-'+width);
 const geometry=await p.locator('.gkl-showcase-controls').evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth}));
 assert.ok(geometry.scroll<=geometry.width+4,JSON.stringify(geometry));
 await p.locator('[data-portfolio-category="games"]').click();
 assert.equal(await p.locator('.gkl-studio-film').isVisible(),false);
 assert.equal(await p.locator('[data-focused-catalog="games"]').isVisible(),true);
 assert.match(await p.locator('[data-showcase-slide].is-active').getAttribute('aria-label'),/AGENT\/FAULT/);
 await p.locator('[data-showcase-next]').click();assert.match(await p.locator('[data-showcase-slide].is-active').getAttribute('aria-label'),/Small Gods/);
 await screenshot(p,'games-'+width);
 await p.locator('[data-portfolio-category="all"]').click();
 assert.equal(await p.locator('.gkl-studio-film').isVisible(),true);
 if(width===390||width===1440){
 const video=p.locator('video.gkl-studio-native-video');await video.scrollIntoViewIfNeeded();
 await video.evaluate(async v=>{v.muted=true;await v.play()});
 await p.waitForFunction(()=>document.querySelector('video.gkl-studio-native-video').currentTime>0.3,null,{timeout:8000});
 const duration=await video.evaluate(v=>v.duration);assert.ok(duration>30&&duration<33,'duration '+duration);
 await p.locator('[data-portfolio-category="tools"]').click();assert.equal(await video.evaluate(v=>v.paused),true);
 await p.locator('[data-portfolio-category="all"]').click();await video.scrollIntoViewIfNeeded();await screenshot(p,'video-'+width);
 }
 assert.deepEqual(errs,[]);
 }finally{await c.close()}
 });
 }
 await checked('directory filtering and empty/reset states',async()=>{
 const c=await context(390);try{const p=await c.newPage();await open(p,'/discover/');
 await p.locator('#directory-search').fill('tablearc lite');await p.waitForFunction(()=>document.querySelector('#directory-count').textContent.startsWith('1 of'));
 assert.equal(await p.locator('[data-directory-grid] [data-product-id]:visible').count(),1);
 await p.locator('#directory-division').selectOption('games');assert.equal(await p.locator('#directory-empty').isVisible(),true);
 await p.locator('#directory-reset').click();assert.equal(await p.locator('[data-directory-grid] [data-product-id]:visible').count(),20);await screenshot(p,'directory-390');
 await p.getByRole('radio',{name:'List',exact:true}).check();assert.equal(await p.locator('[data-directory-grid] [data-product-id]:visible').count(),20);
 assert.equal(await p.locator('[data-directory-grid]').evaluate(n=>getComputedStyle(n).gridTemplateColumns.split(' ').length),1);
 await p.locator('#directory-stage').selectOption('published');assert.equal(await p.locator('[data-directory-grid] [data-product-id]:visible').count(),2);
 await p.locator('#directory-reset').click();assert.equal(await p.locator('#directory-stage').inputValue(),'all');
 await p.locator('#directory-search').fill('KappaDex');assert.equal(await p.locator('[data-directory-grid] [data-product-id]:visible').count(),1);
 await p.getByRole('radio',{name:'Gallery',exact:true}).check();assert.equal(await p.locator('[data-directory-grid] [data-product-id]:visible').count(),1);
 }finally{await c.close()}
 });
 await checked('Dedicated product site links',async()=>{
 const c=await context(390);try{const p=await c.newPage();await open(p,'/discover/');const card=p.locator('[data-product-id="kappadex"]');assert.equal(await card.locator('a[href="https://kappadex.site/"]').count(),2);assert.equal(await card.locator('a[href*="/tools/kappadex/"],a[href*="/tools/creator-kappadex/"]').count(),0);const af=p.locator('[data-product-id="agent-fault"]');assert.ok(await af.locator('a[href="https://agentfault.site/"]').count());assert.equal(await af.locator('a[href^="/card-games/agent-fault/"]').count(),0);}
 finally{await c.close()}
 });
 await checked('AGENT/FAULT scripted Classic walkthrough recording',async()=>{
 const c=await context(1280,900,true);let video;try{const p=await c.newPage();video=p.video();await open(p,'/card-games/agent-fault/classic-demo.html');
 await p.locator('.afd-viewer').waitFor();assert.equal(await p.locator('.afd-dot').count(),6);
 for(let i=0;i<6;i++){await p.locator('.afd-dot').nth(i).click();await p.waitForTimeout(1200);if(i===2){await p.locator('[data-afd-card="AF-INF-001"]').click();assert.equal(await p.locator('[data-afd-card="AF-INF-001"]').getAttribute('aria-pressed'),'true');await p.waitForTimeout(900)}await screenshot(p,'agent-fault-classic-'+i)}
 assert.match(await p.locator('.afd-title').innerText(),/Which disaster wins/);await p.waitForTimeout(1000);
 }finally{await c.close();if(video)await video.saveAs(out+'/agent-fault-scripted-classic.webm')}
 });
}finally{await browser.close();await fs.writeFile(out+'/results.json',JSON.stringify({commit:process.env.GITHUB_SHA||'local',scope:'Checked-out website and scripted/public previews; external network disabled. Not live AI gameplay, private runtime footage, or physical iPhone acceptance.',findings},null,2))}
if(findings.length)process.exitCode=1;
