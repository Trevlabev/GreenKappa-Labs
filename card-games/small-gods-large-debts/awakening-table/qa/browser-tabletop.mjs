// Real Chromium integration QA. No human participants; pinned Three.js.
// SGLD_PUBLIC_DIST=1 exercises the curated public output, retaining the source-only proof check on a separate local server.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { createHash } from 'node:crypto';
const root=process.cwd(),folder='card-games/small-gods-large-debts/awakening-table',out=resolve(root,'sgld-browser-evidence');
await mkdir(out,{recursive:true});
const publicDist=process.env.SGLD_PUBLIC_DIST==='1';
const webRoot=publicDist?resolve(root,'dist'):root;
if(publicDist){
 for(const file of ['reference-cards.html','qa/browser-tabletop.mjs']){
  await assert.rejects(readFile(resolve(webRoot,folder,file)),{code:'ENOENT'},'Private file published: '+file);
 }
}
const manifest=JSON.parse(await readFile(resolve(webRoot,folder,'assets.json'),'utf8'));
let assetCount=0;for(const group of Object.values(manifest.assets))for(const model of group){
 const bytes=await readFile(resolve(webRoot,folder,model.file));
 assert.equal(bytes.length,model.bytes,model.file);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),model.sha256,model.file);assetCount++;
}
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.css':'text/css','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
const importMap='<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","https://esm.sh/three@0.170.0":"/node_modules/three/build/three.module.js","https://esm.sh/three@0.170.0/examples/jsm/":"/node_modules/three/examples/jsm/"}}</script>';
// QA-only same-origin module resolution. No app logic or GLB is substituted.
const makeServer=webRoot=>createServer(async(req,res)=>{try{
 const url=new URL(req.url,'http://localhost'),path=decodeURIComponent(url.pathname);
 // QA vendor only: never publish node_modules or expose another repository path.
 const isVendor=path.startsWith('/node_modules/three/');
 const allowedRoot=isVendor?resolve(root,'node_modules/three'):webRoot;
 const file=resolve(isVendor?root:webRoot,'.'+path);
 if(!file.startsWith(allowedRoot+sep))return res.writeHead(403).end();
 let bytes=await readFile(file);if(extname(file)==='.html')bytes=Buffer.from(bytes.toString('utf8').replace('<head>','<head>'+importMap));
 res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream','Cache-Control':'no-store'}).end(bytes);
 }catch(e){res.writeHead(404).end('Not found')}});
const server=makeServer(webRoot);
const proofServer=publicDist?makeServer(root):server;
await new Promise(r=>server.listen(0,'127.0.0.1',r));
if(publicDist)await new Promise(r=>proofServer.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/'+folder+'/play.html';
const proofUrl='http://127.0.0.1:'+proofServer.address().port+'/'+folder+'/reference-cards.html';
if(publicDist){
 assert.equal(assetCount,120,'Complete published model inventory required');
 assert.equal((await fetch(url.replace('play.html','reference-cards.html'))).status,404);
}
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const report={assetCount,servedFrom:publicDist?'dist':'source',privateProofServedFrom:'source',tests:[],errors:[]};let failure=false;
const variants=[{n:3,w:1366,h:900},{n:4,w:1366,h:900},{n:5,w:820,h:1180},{n:6,w:1366,h:900},{n:6,w:390,h:844,mobile:true}];
// Limit random values only while the synchronous start handler selects the first seat.
// Preserve variation (including Three.js UUIDs); immediately restore native random.
async function startFrom(locator){await locator.evaluate(el=>{const native=Math.random;Math.random=()=>native()*0.1;try{el.click()}finally{Math.random=native}})}
async function run(v){
 const name=v.n+'gods-'+v.w+'x'+v.h,ctx=await browser.newContext({viewport:{width:v.w,height:v.h},deviceScaleFactor:1,isMobile:!!v.mobile,hasTouch:!!v.mobile,reducedMotion:'reduce'});
 const page=await ctx.newPage(),errors=[],modelErrors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/SGLD spatial|SGLD animated|WebGL/i.test(m.text()))errors.push(m.text());if(/spatial model unavailable/.test(m.text()))modelErrors.push(m.text())});
 page.on('response',r=>{if(r.status()>=400&&r.url().includes('.glb'))modelErrors.push(r.status()+' '+r.url())});
 // First seat is deterministic; GLB rendering retains native random.
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.locator('#party-size').selectOption(String(v.n));await page.locator('#deity').selectOption('Veshka');await startFrom(page.locator('#start'));
  const host=page.locator('#tabletop-host');
  if(v.mobile){assert.equal(await host.isVisible(),false);await page.locator('#tabletop-toggle').tap()}
  await host.locator('canvas').waitFor({timeout:60000});await page.waitForFunction(n=>{const d=document.querySelector('#tabletop-host')?.dataset;return Number(d?.seats)===n&&Number(d.modelsPending)===0&&Number(d.modelsLoaded)>0},v.n,{timeout:120000});
  const metrics=await host.evaluate(e=>({...e.dataset,canvasWidth:e.querySelector('canvas').width,canvasHeight:e.querySelector('canvas').height}));
  assert.equal(metrics.webgl,'ready');assert.equal(metrics.view,v.mobile?'ritual':'table');assert.equal(Number(metrics.modelsFailed),0,'Original model fallback');assert.equal(modelErrors.length,0,modelErrors.join('\n'));
  assert.equal(await page.locator('#spatial-scores .spatial-score').count(),v.n);
  assert.equal(await page.locator('#spatial-hand button').count(),3);
  assert.equal(await page.locator('#stat-dev').textContent(),'6 / 10');
  assert.match(await page.locator('#spatial-turn').textContent(),/Veshka.*your turn/);assert.equal(await page.locator('#spatial-debt').textContent(),'No outstanding debt');assert.equal(await page.locator('.spatial-action-group').count(),2);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontal overflow');
  await host.scrollIntoViewIfNeeded();await host.screenshot({path:resolve(out,name+'-initial.png'),timeout:60000});await host.locator('#tableReset').click();await host.screenshot({path:resolve(out,name+'-table.png'),timeout:60000});
  await host.locator('[data-table-view="overhead"]').click();assert.equal(await host.locator('[data-table-view="overhead"]').getAttribute('aria-pressed'),'true');
  await page.locator('#liveStage').screenshot({path:resolve(out,name+'-overhead.png')});
  for(const mode of ['ritual','ledger','die']){await host.locator('[data-table-view="'+mode+'"]').click();assert.equal(await host.getAttribute('data-view'),mode);assert.equal(await host.locator('[data-table-view="'+mode+'"]').getAttribute('aria-pressed'),'true');await page.locator('#liveStage').screenshot({path:resolve(out,name+'-'+mode+'.png')})}
  await activate(page,host.locator('[data-table-view="hand"]'),v.mobile?'touch':'mouse');await activate(page,host.locator('#spatial-hand button').first(),v.mobile?'touch':'mouse');assert.equal(await host.locator('#spatial-hand button').first().getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('#hand .miracle').first().getAttribute('aria-pressed'),'true');assert.equal(await page.locator('#spatial-selection p').textContent(),await page.locator('#hand .miracle').first().locator('small').textContent());assert.equal(await page.locator('#spatial-selection .spatial-funding').textContent(),await page.locator('#hand .miracle').first().locator('.funding').textContent());
  await page.locator('#liveStage').screenshot({path:resolve(out,name+'-hand.png')});
  await host.locator('#tableReset').click();const gather=host.locator('#spatial-actions').getByRole('button',{name:'Gather · +2 Dev',exact:true});await activate(page,gather,v.mobile?'touch':'mouse');assert.equal(await page.locator('#stat-dev').textContent(),'8 / 10');assert.equal(await gather.isDisabled(),true);assert.equal(await page.locator('#spatial-phase').textContent(),'Settlement');await page.waitForFunction(()=>document.querySelector('#spatial-event-copy')?.textContent.includes('gathers · +2 D'),null,{timeout:10000});await host.screenshot({path:resolve(out,name+'-gather.png')});
  await page.locator('#tabletop-toggle').click();assert.equal(await host.isVisible(),false);assert.equal(await page.locator('#controls').getByRole('button',{name:'End turn',exact:true}).isEnabled(),true);
  await page.locator('#tabletop-toggle').click();assert.equal(await host.isVisible(),true);assert.equal(await page.locator('#spatial-scores .spatial-score').count(),v.n);
  await page.locator('#restart').click();await startFrom(page.locator('#dialog-choices').getByRole('button',{name:'Restart',exact:true}));assert.equal(await page.locator('#stat-dev').textContent(),'6 / 10');
  assert.equal(errors.length,0,errors.join('\n'));
  report.tests.push({name,status:'pass',metrics});
 }catch(e){failure=true;report.tests.push({name,status:'fail',error:e.stack,errors,modelErrors});await page.screenshot({path:resolve(out,name+'-FAIL.png'),fullPage:true,timeout:30000}).catch(()=>{})}
 finally{await ctx.close()}
}
// Complete real UI matches: no direct game-state writes, no mocked rule functions.
// Every normal round must be observed. The low-range startup fixture excludes OG08,
// so these cases exercise the scheduled Final Reckoning rather than instant victory.
async function tabTo(page,locator){
 await locator.waitFor({state:'visible'});
 for(let i=0;i<160;i++){if(await locator.evaluate(el=>el===document.activeElement))return;await page.keyboard.press('Tab')}
 throw new Error('Keyboard navigation could not reach required control');
}
async function activate(page,locator,mode){
 if(mode==='keyboard'){await tabTo(page,locator);await page.keyboard.press('Enter')}
 else if(mode==='touch')await locator.tap();
 else await locator.click();
}
async function startWithInput(page,mode){
 if(mode==='mouse')return startFrom(page.locator('#start'));
 // Wrap the synchronous handler itself. Real input events can drain microtasks
 // between capture and target listeners, restoring Math.random prematurely.
 await page.locator('#start').evaluate(el=>{
  const handler=el.onclick;if(typeof handler!=='function')throw Error('Missing start handler');
  el.onclick=function(event){el.onclick=handler;const native=Math.random;Math.random=()=>native()*0.1;
   try{return handler.call(this,event)}finally{Math.random=native}
  }
 });
 await activate(page,page.locator('#start'),mode);
}
async function fullMatch(n,deity,mobile){
 const inputMode=n===3?'keyboard':mobile?'touch':'mouse';
 const name='full-match-'+n+'-'+deity,ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1366,height:900},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),p=await ctx.newPage();
 const errors=[],modelErrors=[],rounds=new Set(),dialogTitles=[],moves=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(/SGLD spatial model unavailable/.test(m.text()))modelErrors.push(m.text())});
 try{
  await p.goto(url,{waitUntil:'domcontentloaded'});
  if(inputMode==='keyboard'){
   await tabTo(p,p.locator('#deity'));assert.equal(await p.locator('#deity').inputValue(),deity);
   await tabTo(p,p.locator('#party-size'));assert.equal(await p.locator('#party-size').inputValue(),String(n));
  }else{await p.locator('#party-size').selectOption(String(n));await p.locator('#deity').selectOption(deity)}
  await startWithInput(p,inputMode);
  // The fixture must start the human turn before the optional spatial toggle.
  // Fail immediately if the fixture regresses, rather than tapping through a dialog.
  assert.equal(await p.locator('#stat-dev').textContent(),'6 / 10','First-seat fixture must worship the human first');
  assert.equal(await p.locator('#modal').evaluate(el=>el.classList.contains('open')),false,'Unexpected starting dialog');
  if(mobile)await activate(p,p.locator('#tabletop-toggle'),inputMode);
  await p.locator('#tabletop-host canvas').waitFor({timeout:60000});
  const deadline=Date.now()+480000;
  let final='',copy='',lastAction=Date.now();
  while(Date.now()<deadline){
   const state=await p.evaluate(()=>({round:document.querySelector('#round')?.textContent||'',dialog:document.querySelector('#modal')?.classList.contains('open'),title:document.querySelector('#dialog-title')?.textContent||'',copy:document.querySelector('#dialog-copy')?.textContent||'',options:[...document.querySelectorAll('#dialog-choices button')].map(b=>b.textContent),actions:[...document.querySelectorAll('#controls button')].filter(b=>!b.disabled).map(b=>b.textContent),cards:[...document.querySelectorAll('#hand .miracle')].map((c,i)=>({i,disabled:c.disabled,funding:c.querySelector('.funding')?.textContent||''})),balances:[...document.querySelectorAll('#spatial-scores .spatial-score')].map(e=>e.textContent),ready:document.querySelector('#tabletop-host')?.dataset.webgl}));
   const round=state.round.match(/Round (\d+) \/ (\d+)/);if(round)rounds.add(Number(round[1]));
   if(state.dialog){
    if(/^(The Final Reckoning|The Unfinished Constant)$/.test(state.title)){final=state.title;copy=state.copy;break}
    dialogTitles.push(state.title);let index=state.options.findIndex(x=>/^Pay \d+ Devotion$/.test(x));
    if(index<0)index=state.options.findIndex(x=>x==='Accept');if(index<0)index=state.options.findIndex(x=>!/^Cancel$/.test(x));assert.ok(index>=0,'No legal modal option');
    if(inputMode==='keyboard'){
     assert.ok(await p.locator('#modal').evaluate(el=>el.contains(document.activeElement)),'Modal must own focus');
     const buttons=p.locator('#dialog-choices button');await tabTo(p,buttons.first());await p.keyboard.press('Shift+Tab');assert.ok(await buttons.last().evaluate(el=>el===document.activeElement));await p.keyboard.press('Tab');assert.ok(await buttons.first().evaluate(el=>el===document.activeElement));
    }
    await activate(p,p.locator('#dialog-choices button').nth(index),inputMode);lastAction=Date.now();continue
   }
   if(state.actions.includes('End turn')){await activate(p,p.locator('#controls').getByRole('button',{name:'End turn',exact:true}),inputMode);lastAction=Date.now();continue}
   if(state.actions.includes('Gather · +2 Dev')){
    // Alternate a legal self-funded Miracle with Petition; gather when necessary.
    const c=state.cards.find(x=>!x.disabled&&x.funding.startsWith('Self-funded'));
    if(c&&moves.length%2===0){await activate(p,p.locator('#hand .miracle').nth(c.i),inputMode);await activate(p,p.locator('#controls').getByRole('button',{name:'Perform selected Miracle',exact:true}),inputMode);moves.push('Miracle')}
    else if(state.actions.includes('Petition · 4 Dev → 1 Glory')){await activate(p,p.locator('#controls').getByRole('button',{name:'Petition · 4 Dev → 1 Glory',exact:true}),inputMode);moves.push('Petition')}
    else{await activate(p,p.locator('#controls').getByRole('button',{name:'Gather · +2 Dev',exact:true}),inputMode);moves.push('Gather')}
    lastAction=Date.now();continue
   }
   assert.ok(Date.now()-lastAction<150000,'No legal UI progress for 150 seconds');await p.waitForTimeout(150)
  }
  assert.equal(final,'The Final Reckoning',copy||'Match did not complete normally');assert.match(copy,/All equal turns and simultaneous settlements are complete/);
  assert.deepEqual([...rounds].sort((a,b)=>a-b),Array.from({length:n<=4?5:4},(_,i)=>i+1));
  assert.equal(moves.length,n<=4?5:4,'Human must make one move per round');
  assert.match(await p.locator('#ledger').textContent(),/No active Covenants/);
  const score=await p.locator('#spatial-scores .spatial-score').evaluateAll(es=>es.map(e=>{const m=e.querySelector('span').textContent.match(/(-?\d+) D · (-?\d+) G/);return{name:e.querySelector('strong').textContent.replace(' · YOU',''),dev:Number(m[1]),glory:Number(m[2])}}));assert.equal(score.length,n);assert.ok(score.every(x=>x.dev>=0&&x.dev<=10));
  const sorted=[...score].sort((a,b)=>b.glory-a.glory||b.dev-a.dev),winners=sorted.filter(x=>x.glory===sorted[0].glory&&x.dev===sorted[0].dev).map(x=>x.name);
  const actual=copy.split(' wins!')[0].split(' & ');assert.deepEqual(actual.sort(),winners.sort());
  assert.equal(errors.length,0,errors.join('\n'));assert.equal(modelErrors.length,0,modelErrors.join('\n'));
  await p.screenshot({path:resolve(out,name+'-final.png'),fullPage:true,timeout:60000});
  if(inputMode==='keyboard'){
   assert.ok(await p.locator('#modal').evaluate(el=>el.contains(document.activeElement)),'Final dialog focus');
  }
  report.tests.push({name,status:'pass',inputMode,rounds:[...rounds],moves,dialogTitles,score,winners});
 }catch(e){failure=true;report.tests.push({name,status:'fail',error:e.stack,errors,modelErrors,rounds:[...rounds],moves,dialogTitles});await p.screenshot({path:resolve(out,name+'-FAIL.png'),fullPage:true,timeout:30000}).catch(()=>{})}
 finally{await ctx.close()}
}
try{
 const proof=await browser.newContext({viewport:{width:390,height:844}}),proofPage=await proof.newPage();
 try{await proofPage.goto(proofUrl);await proofPage.locator('[data-card-id]').last().waitFor();const ids=await proofPage.locator('[data-card-id]').evaluateAll(es=>es.map(e=>e.dataset.cardId));assert.equal(ids.length,43);assert.equal(new Set(ids).size,43);assert.ok(ids.includes('M06')&&ids.includes('M18')&&ids.includes('C01')&&ids.includes('C18')&&ids.includes('GB08')&&ids.includes('BB08'));assert.ok(await proofPage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await proofPage.screenshot({path:resolve(out,'reference-deck-mobile.png'),fullPage:true,timeout:60000});report.tests.push({name:'reference-deck-43-faces',status:'pass',count:ids.length})}catch(e){failure=true;report.tests.push({name:'reference-deck-43-faces',status:'fail',error:e.stack})}finally{await proof.close()}
 for(const v of variants)await run(v);
 await Promise.all([fullMatch(3,'Veshka',false),fullMatch(4,'Gilt',false)]);
 await Promise.all([fullMatch(5,'Keth',false),fullMatch(6,'Noid',true)]);

 const motion=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'no-preference'});const m=await motion.newPage();const me=[];m.on('pageerror',e=>me.push(e.message));
 try{await m.goto(url);await m.locator('#party-size').selectOption('3');await m.locator('#deity').selectOption('Veshka');await startFrom(m.locator('#start'));await m.locator('#tabletop-toggle').click();const h=m.locator('#tabletop-host');await h.locator('canvas').waitFor({timeout:60000});await m.waitForFunction(()=>{const d=document.querySelector('#tabletop-host')?.dataset;return Number(d?.modelsPending)===0&&Number(d?.modelsLoaded)>0},null,{timeout:120000});await h.locator('#spatial-actions').getByRole('button',{name:'Awaken · Sealed Titan 1',exact:true}).click();assert.equal(await m.locator('#stat-dev').textContent(),'2 / 10');await m.waitForFunction(()=>document.querySelector('#spatial-event-kind')?.textContent==='TITAN AWAKENED');await m.waitForFunction(()=>Number(document.querySelector('#tabletop-host')?.dataset.modelsPending)===0);await m.waitForTimeout(1100);await h.screenshot({path:resolve(out,'motion-awakened.png')});await h.locator('[data-table-view="die"]').click();await h.locator('#spatial-actions').getByRole('button',{name:/^Invoke · /}).first().evaluate(el=>{const native=Math.random;Math.random=()=>0.9;try{el.click()}finally{Math.random=native}});assert.match(await m.locator('#die').textContent(),/D8 · 8/);await m.waitForTimeout(1400);await m.locator('#liveStage').screenshot({path:resolve(out,'motion-natural-eight.png')});assert.equal(me.length,0,me.join('\n'));report.tests.push({name:'mobile-normal-motion-awaken-invoke',status:'pass'})}catch(e){failure=true;report.tests.push({name:'mobile-normal-motion-awaken-invoke',status:'fail',error:e.stack,errors:me});await m.screenshot({path:resolve(out,'motion-FAIL.png'),fullPage:true}).catch(()=>{})}finally{await motion.close()}

 const ctx=await browser.newContext({viewport:{width:1366,height:900},reducedMotion:'reduce'});const p=await ctx.newPage();
 await p.route('**/tabletop-v09.js?*',r=>r.abort());
 try{await p.goto(url);await startFrom(p.locator('#start'));await p.waitForFunction(()=>document.querySelector('#tabletop-message')?.textContent.includes('Spatial 3D could not load'),null,{timeout:30000});await p.locator('#controls').getByRole('button',{name:'Gather · +2 Dev',exact:true}).click();assert.equal(await p.locator('#stat-dev').textContent(),'8 / 10');await p.screenshot({path:resolve(out,'fallback.png'),fullPage:true});report.tests.push({name:'blocked-spatial-module',status:'pass'})}
 catch(e){failure=true;report.tests.push({name:'blocked-spatial-module',status:'fail',error:e.stack})}finally{await ctx.close()}
 }finally{await browser.close();server.close();if(publicDist)proofServer.close();await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));if(failure)process.exitCode=1}
