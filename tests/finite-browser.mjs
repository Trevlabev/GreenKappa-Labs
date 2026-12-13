import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const origin=process.env.FINITE_TEST_ORIGIN||'http://127.0.0.1:8765';
const root=origin+'/worlds/finite/play/';
fs.mkdirSync('artifacts/finite-browser',{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
const ctx=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'});
const page=await ctx.newPage(),errors=[];
function monitor(p){p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400&&r.url().startsWith(root))errors.push(r.status()+' '+r.url())});p.on('dialog',d=>d.accept())}
monitor(page);
const eq=async (locator,value)=>assert.equal(await locator.textContent(),value);
const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('finite-director-v2')));
const select=async t=>page.locator('#tree button').filter({hasText:t}).first().click();
const outcome=async t=>page.locator('#outcomes button').filter({hasText:t}).first().click();
try{
 await page.goto(root+'?story=last-train');await page.locator('#prepareTitle').waitFor({state:'visible'});
 await eq(page.locator('#prepareTitle'),'The Last Train to Nowhere');assert.equal(await page.locator('.appnav svg.fn-nav-icon').count(),5);
 await page.locator('#agreement').check();await page.locator('#launch').click();await page.waitForURL('**/director.html*');
 await page.locator('#encTitle').waitFor({state:'visible'});assert.equal((await state()).setup.party,4);await page.locator('#focusLocation').waitFor({state:'visible'});assert.ok((await page.locator('#focusLocation').textContent()).trim());assert.ok((await page.locator('#focusObjective').textContent()).trim());assert.equal(await page.locator('.focus-tabs svg.fn-nav-icon').count(),5);assert.equal(await page.locator('#view-run').evaluate(e=>getComputedStyle(e).display),'grid');await page.screenshot({path:'artifacts/finite-browser/director-new-theme.png',fullPage:true});
 await page.locator('#startEncounter').click();await eq(page.locator('#focusState'),'Live');await outcome('Boarded');
 await page.locator('#methodPanel > summary').click();await page.locator('#methodReadiness input[data-function=inciting]').check();assert.equal((await state()).methodConfirmed.inciting,true);assert.match(await page.locator('#methodEstimate').textContent(),/Estimated minimum/);assert.match(await page.locator('#methodOpportunities').textContent(),/Accept the offered route/);assert.doesNotMatch(await page.locator('#methodOpportunities').textContent(),/Restore a named destination/);
 await select('Recover the lost names');assert.equal(await page.locator('#view-media').isHidden(),true);await page.locator('[data-view=media]').click();await page.locator('#showMap').click();
 await page.waitForFunction(()=>document.querySelector('#sceneImage').naturalWidth>0);
 const player=await ctx.newPage();monitor(player);await player.goto(root+'player.html');
 await page.locator('#revealMedia').click();await player.waitForFunction(()=>document.querySelector('#media').naturalWidth>0);
 assert.match(await player.locator('#media').getAttribute('src'),/carriage-map.svg/);
 // Real local media upload and cross-window IndexedDB lookup.
 await page.locator('.production-card details summary').click();
 await page.locator('#assetKind').selectOption('map');
 await page.locator('#assetFile').setInputFiles({name:'pixel.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aKk0AAAAASUVORK5CYII=','base64')});
 await page.waitForFunction(()=>document.querySelector('#sceneImage').src.startsWith('blob:')&&document.querySelector('#sceneImage').naturalWidth>0);
 await page.locator('#revealMedia').click();await player.waitForFunction(()=>document.querySelector('#media').src.startsWith('blob:')&&document.querySelector('#media').naturalWidth>0);
 await page.locator('[data-view=notes]').click();await page.locator('#clearPlayer').click();await player.waitForFunction(()=>document.querySelector('#media').hidden);
 await page.locator('[data-view=table]').click();await page.locator('#partyName').fill('Browser test actor');await page.locator('#partyHP').fill('20');await page.locator('#addParty').click();assert.equal((await state()).production.party[0].hp,20);
 await page.locator('[data-view=run]').click();await page.getByText('Timing & resolution profile',{exact:true}).click();await page.locator('#profileSelect').selectOption('brief');await page.locator('#startEncounter').click();await outcome('Names recovered');assert.match(await page.locator('#methodOpportunities').textContent(),/Restore a named destination/);
 await select('Choose the final route');await page.locator('#startEncounter').click();await outcome('Arrival');
 await select('One last ticket');await page.locator('#startEncounter').click();await outcome('Story concluded');await page.locator('#finish').click();
 assert.equal((await state()).closed,true);await page.screenshot({path:'artifacts/finite-browser/director.png',fullPage:true});
 await page.goto(root+'retrospective.html');await page.getByRole('button',{name:'Review',exact:true}).first().click();assert.match(await page.locator('#detail').textContent(),/Completed within budget/);assert.match(await page.locator('#detail').textContent(),/inciting: Confirmed/);
 await page.goto(root+'architect.html');await page.locator('[data-edit=story]').click();await page.locator('#title').fill('Browser QA draft');await page.locator('#saveFields').click();await page.locator('#saveLibrary').click();assert.match(await page.locator('#status').textContent(),/Saved a separate library copy/);
 await page.goto(root);assert.match(await page.locator('#library').textContent(),/Browser QA draft/);
 await page.screenshot({path:'artifacts/finite-browser/library.png',fullPage:true});
 await page.setViewportSize({width:390,height:844});await page.goto(root+'director.html');await page.locator('#encTitle').waitFor({state:'visible'});
 assert.equal((await state()).closed,true);assert.equal(await page.locator('#storyNav').evaluate(e=>e.open),false);await page.screenshot({path:'artifacts/finite-browser/mobile-director.png',fullPage:true});
 const geometry=await page.evaluate(()=>({viewport:innerWidth,document:document.documentElement.scrollWidth}));assert.ok(geometry.document<=geometry.viewport+2,JSON.stringify(geometry));
 assert.deepEqual(errors,[]);console.log('FINITE actual browser: library, preparation, Director, map, local media, player window, party, resolution, archive, Architect, mobile and persistence PASS');
}finally{await browser.close()}
