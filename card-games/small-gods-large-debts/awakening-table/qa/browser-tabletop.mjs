// Real Chromium integration QA. No human participants; repository GLBs and pinned Three.js.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { createHash } from 'node:crypto';
const root=process.cwd(),folder='card-games/small-gods-large-debts/awakening-table',out=resolve(root,'sgld-browser-evidence');
await mkdir(out,{recursive:true});
const manifest=JSON.parse(await readFile(resolve(root,folder,'assets.json'),'utf8'));
let assetCount=0;for(const group of Object.values(manifest.assets))for(const model of group){
 const bytes=await readFile(resolve(root,folder,model.file));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),model.sha256,model.file);assetCount++;
}
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.css':'text/css','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
const importMap='<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","https://esm.sh/three@0.170.0":"/node_modules/three/build/three.module.js","https://esm.sh/three@0.170.0/examples/jsm/":"/node_modules/three/examples/jsm/"}}</script>';
// QA-only same-origin module resolution. No app logic or GLB is substituted.
const server=createServer(async(req,res)=>{try{
 const url=new URL(req.url,'http://localhost'),file=resolve(root,'.'+decodeURIComponent(url.pathname));
 if(!file.startsWith(root+sep))return res.writeHead(403).end();
 let bytes=await readFile(file);if(extname(file)==='.html')bytes=Buffer.from(bytes.toString('utf8').replace('<head>','<head>'+importMap));
 res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream','Cache-Control':'no-store'}).end(bytes);
 }catch(e){res.writeHead(404).end('Not found')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/'+folder+'/play.html';
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const report={assetCount,tests:[],errors:[]};let failure=false;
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
  if(v.mobile){assert.equal(await host.isVisible(),false);await page.locator('#tabletop-toggle').click()}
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
  await host.locator('[data-table-view="hand"]').click();await host.locator('#spatial-hand button').first().click();assert.equal(await host.locator('#spatial-hand button').first().getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('#hand .miracle').first().getAttribute('aria-pressed'),'true');assert.equal(await page.locator('#spatial-selection p').textContent(),await page.locator('#hand .miracle').first().locator('small').textContent());assert.equal(await page.locator('#spatial-selection .spatial-funding').textContent(),await page.locator('#hand .miracle').first().locator('.funding').textContent());
  await page.locator('#liveStage').screenshot({path:resolve(out,name+'-hand.png')});
  await host.locator('#tableReset').click();const gather=host.locator('#spatial-actions').getByRole('button',{name:'Gather · +2 Dev',exact:true});await gather.click();assert.equal(await page.locator('#stat-dev').textContent(),'8 / 10');assert.equal(await gather.isDisabled(),true);assert.equal(await page.locator('#spatial-phase').textContent(),'Settlement');await page.waitForFunction(()=>document.querySelector('#spatial-event-copy')?.textContent.includes('gathers · +2 D'),null,{timeout:10000});await host.screenshot({path:resolve(out,name+'-gather.png')});
  await page.locator('#tabletop-toggle').click();assert.equal(await host.isVisible(),false);assert.equal(await page.locator('#controls').getByRole('button',{name:'End turn',exact:true}).isEnabled(),true);
  await page.locator('#tabletop-toggle').click();assert.equal(await host.isVisible(),true);assert.equal(await page.locator('#spatial-scores .spatial-score').count(),v.n);
  await page.locator('#restart').click();await startFrom(page.locator('#dialog-choices').getByRole('button',{name:'Restart',exact:true}));assert.equal(await page.locator('#stat-dev').textContent(),'6 / 10');
  assert.equal(errors.length,0,errors.join('\n'));
  report.tests.push({name,status:'pass',metrics});
 }catch(e){failure=true;report.tests.push({name,status:'fail',error:e.stack,errors,modelErrors});await page.screenshot({path:resolve(out,name+'-FAIL.png'),fullPage:true,timeout:30000}).catch(()=>{})}
 finally{await ctx.close()}
}
try{for(const v of variants)await run(v);
 const motion=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'no-preference'});const m=await motion.newPage();const me=[];m.on('pageerror',e=>me.push(e.message));
 try{await m.goto(url);await m.locator('#party-size').selectOption('3');await m.locator('#deity').selectOption('Veshka');await startFrom(m.locator('#start'));await m.locator('#tabletop-toggle').click();const h=m.locator('#tabletop-host');await h.locator('canvas').waitFor({timeout:60000});await m.waitForFunction(()=>{const d=document.querySelector('#tabletop-host')?.dataset;return Number(d?.modelsPending)===0&&Number(d?.modelsLoaded)>0},null,{timeout:120000});await h.locator('#spatial-actions').getByRole('button',{name:'Awaken · Sealed Titan 1',exact:true}).click();assert.equal(await m.locator('#stat-dev').textContent(),'2 / 10');await m.waitForFunction(()=>document.querySelector('#spatial-event-kind')?.textContent==='TITAN AWAKENED');await m.waitForFunction(()=>Number(document.querySelector('#tabletop-host')?.dataset.modelsPending)===0);await m.waitForTimeout(1100);await h.screenshot({path:resolve(out,'motion-awakened.png')});await h.locator('[data-table-view="die"]').click();await h.locator('#spatial-actions').getByRole('button',{name:/^Invoke · /}).first().evaluate(el=>{const native=Math.random;Math.random=()=>0.9;try{el.click()}finally{Math.random=native}});assert.match(await m.locator('#die').textContent(),/D8 · 8/);await m.waitForTimeout(1400);await m.locator('#liveStage').screenshot({path:resolve(out,'motion-natural-eight.png')});assert.equal(me.length,0,me.join('\n'));report.tests.push({name:'mobile-normal-motion-awaken-invoke',status:'pass'})}catch(e){failure=true;report.tests.push({name:'mobile-normal-motion-awaken-invoke',status:'fail',error:e.stack,errors:me});await m.screenshot({path:resolve(out,'motion-FAIL.png'),fullPage:true}).catch(()=>{})}finally{await motion.close()}

 const ctx=await browser.newContext({viewport:{width:1366,height:900},reducedMotion:'reduce'});const p=await ctx.newPage();
 await p.route('**/tabletop-v09.js?*',r=>r.abort());
 try{await p.goto(url);await startFrom(p.locator('#start'));await p.waitForFunction(()=>document.querySelector('#tabletop-message')?.textContent.includes('Spatial 3D could not load'),null,{timeout:30000});await p.locator('#controls').getByRole('button',{name:'Gather · +2 Dev',exact:true}).click();assert.equal(await p.locator('#stat-dev').textContent(),'8 / 10');await p.screenshot({path:resolve(out,'fallback.png'),fullPage:true});report.tests.push({name:'blocked-spatial-module',status:'pass'})}
 catch(e){failure=true;report.tests.push({name:'blocked-spatial-module',status:'fail',error:e.stack})}finally{await ctx.close()}
 }finally{await browser.close();server.close();await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));if(failure)process.exitCode=1}
