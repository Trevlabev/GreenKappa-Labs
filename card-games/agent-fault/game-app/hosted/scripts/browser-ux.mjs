/** Actual browser acceptance for shared Classic/Cascade UX. Local only.
 * Uses manual responses and never contacts an AI provider.
 * Run with Playwright installed and a local Worker: node scripts/browser-ux.mjs.
 */
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base=process.argv[2]||'http://127.0.0.1:8787';
assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/,'local Worker only');
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const errors=[];
const modes=[
 {edition:'Classic',home:'/',act:'data-act',join:'joinview',host:'create',solo:'solo_launch',profile:'profile_idea',lock:'lock_profile',select:'data-pick',submit:'submit',joinCode:'#roomcode',joinName:'#nickname'},
 {edition:'Cascade',home:'/cascade/',act:'data-action',join:'join',host:'create',solo:'solo-launch',profile:'profile-idea',lock:'lock-profile',select:'data-select',submit:'lock-card',joinCode:'#room-code',joinName:'#nickname'}
];
const action=(p,m,a)=>p.locator(`[${m.act}="${a}"]`);
const imageCheck=async p=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'No horizontal clipping');
try{
 for(const viewport of [{width:320,height:568},{width:390,height:844},{width:844,height:390},{width:1440,height:900}]){
  const p=await browser.newPage({viewport});
  p.on('pageerror',e=>errors.push(e.message));
  for(const m of modes){
   await p.goto(base+m.home);await action(p,m,m.solo).waitFor();
   await imageCheck(p);
   for(const a of [m.solo,m.host,m.join]){const box=await action(p,m,a).boundingBox();assert(box&&box.x>=0&&box.x+box.width<=viewport.width+1&&box.height>=44,m.edition+' accessible primary action');}
   await p.locator('.af-audio-dock>summary').click();
   assert(await p.locator('#af-audio-controls .af-room-music').isVisible());
   await p.locator('.af-audio-dock>summary').click();
   assert(!(await p.locator('#af-audio-controls .af-room-music').isVisible()));
   await action(p,m,m.join).click();await p.locator(m.joinCode).waitFor();await imageCheck(p);
   await p.goto(base+m.home);await action(p,m,m.solo).click();await p.locator('#profile').waitFor({timeout:20000});
   await p.locator('.af-turnline').getByText('YOU ARE THE JUDGE').waitFor();
   await action(p,m,m.profile).click();const idea=await p.locator('#profile').inputValue();assert(idea.length>10);
   await p.locator('#profile').fill('My carefully edited comic personality');
   assert.equal(await p.locator('#profile').inputValue(),'My carefully edited comic personality');
   await imageCheck(p);
   await action(p,m,m.lock).click();
   await p.locator('details.solo-manual').waitFor({timeout:20000});
   // A real second client must update the host lobby without erasing
   // the host's in-progress nickname. This exercises a live room snapshot.
   if(viewport.width===390){
    await p.goto(base+m.home);await action(p,m,m.host).click();
    const field=p.locator('#host-nickname');await field.waitFor({timeout:20000});
    const code=new URL(p.url()).pathname.split('/').pop();
    await field.fill('My unfinished nickname');await field.focus();await field.evaluate(e=>e.setSelectionRange(3,3));
    const guest=await browser.newPage({viewport});
    await guest.goto(base+(m.edition==='Cascade'?'/cascade':'')+'/play/'+code);
    await guest.locator(m.joinName).fill('Actual second player');
    await guest.locator('form button[type=submit]').click();
    await p.getByText('Actual second player',{exact:false}).first().waitFor({timeout:20000});
    assert.equal(await field.inputValue(),'My unfinished nickname');
    assert.equal(await field.evaluate(e=>e.selectionStart),3);assert.equal(await field.evaluate(e=>document.activeElement===e),true);
    await guest.close();
   }
   console.log('PASS',m.edition,viewport.width+'x'+viewport.height,'landing, join, sound controls, Judge, manual path');
  }
  await p.close();
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
