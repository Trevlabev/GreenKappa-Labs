/** Four real virtual browser seats, printed-card IDs, original local Worker.
 * No provider requests; all generated answers are manual fixture text. */
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base=process.argv[2]||'http://127.0.0.1:8787';
assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/);
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const shot=process.env.AF_EVIDENCE;
const errors=[];
try{
 for(const edition of ['classic','cascade']){
  const cas=edition==='cascade',prefix=cas?'/cascade':'',act=cas?'data-action':'data-act',ns=cas?'cascade':'aflive';
  const action=(p,id)=>p.locator(`[${act}="${id}"]`);
  const call=async(path,method='GET',data,token)=>{const r=await fetch(base+prefix+'/api/rooms'+path,{method,headers:{...(data?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},body:data?JSON.stringify(data):undefined});const o=await r.json();assert(r.ok,JSON.stringify(o));return o};
  const room=await call('','POST',{play_mode:'physical'});
  const people=[];for(let i=0;i<4;i++)people.push(await call('/'+room.code+'/join','POST',{name:'Printed '+(i+1)}));
  const host=await browser.newPage({viewport:{width:1440,height:900}});
  const judge=await browser.newPage({viewport:{width:390,height:844}});
  const player=await browser.newPage({viewport:{width:390,height:844}});
  for(const p of [host,judge,player])p.on('pageerror',e=>errors.push(edition+': '+e.message));
  async function open(p,role,t){await p.addInitScript(({k,t})=>localStorage.setItem(k,t),{k:ns+':'+role+':'+room.code,t});await p.goto(base+prefix+'/'+(role==='host'?'host':'play')+'/'+room.code);}
  await open(host,'host',room.token);await open(judge,'player',people[0].token);await open(player,'player',people[1].token);
  await action(host,'start').waitFor();
  // The full original scene must render on the host, not on private phones.
  await host.locator('#af-chamber>summary').click();
  const stage=host.frameLocator('#af-chamber iframe');
  await stage.locator('canvas').waitFor({timeout:30000});
  await host.waitForFunction(()=>{const f=document.querySelector('#af-chamber iframe');return !!f?.contentWindow?.frameAt&&f.contentDocument.querySelector('#flat').hidden},{timeout:30000});
  const chamber=await stage.locator('canvas').evaluate(c=>({w:c.width,h:c.height,png:c.toDataURL().length}));
  assert(chamber.w>100&&chamber.h>100&&chamber.png>5000,'Actual WebGL chamber image');
  assert.equal(await judge.locator('#af-chamber iframe').count(),0);
  if(shot)await host.screenshot({path:shot+'/'+edition+'-3d-lobby.png'});
  await action(host,'start').click();
  await host.locator('#physical-scenario').fill('1');
  await host.locator('#physical-scenario-preview').getByText(/The Goose Administration/).waitFor();
  await action(host,cas?'set-scenario':'set_scenario').click();
  await judge.locator('#physical-fault').fill('1');
  await judge.locator('#physical-fault-preview').getByText(/AF-FLT-001/).waitFor();
  await action(judge,cas?'set-fault':'set_fault').click();
  await judge.locator('#profile').fill('A very nervous town clerk');
  assert.equal(await host.locator('#physical-fault').count(),0,'No fault entry in shared view');
  if(shot)await judge.screenshot({path:shot+'/'+edition+'-printed-judge.png'});
  await action(judge,cas?'lock-profile':'lock_profile').click();
  if(cas){
    await host.locator('details summary').filter({hasText:'MANUAL AI RESPONSE'}).click();
    await host.locator('#manual').fill('The municipal assistant requests a stamped permit before the citizens can submit any more unusually formal questions to the town council.');
    await action(host,'manual').click();
  }
  const field=player.locator('#physical-interference');await field.fill('5');
  await player.locator('#physical-interference-preview').getByText(/AF-INF-005/).waitFor();
  if(shot)await player.screenshot({path:shot+'/'+edition+'-printed-hand.png'});
  await action(player,cas?'lock-card':'submit').click();
  await player.getByText(cas?'WAITING FOR THE TABLE':'CARD LOCKED.',{exact:true}).first().waitFor({timeout:18000});
  const ps=await call('/'+room.code,'GET',null,people[1].token),hs=await call('/'+room.code,'GET',null,room.token);
  assert(!ps.me.hand?.length); // actual physical hand is not dealt, may be [] depending on state projection
  assert.equal(hs.fault,null);assert(!hs.me.hand?.length);
  assert(cas?ps.me.has_locked:ps.players.find(p=>p.id===ps.me.id).submitted);
  assert(!(await host.locator('body').innerText()).includes('AF-INF-005'),'Unrevealed physical card stays private');
  const perform=(t,name,data={})=>call('/'+room.code+'/action','POST',{name,data},t);
  for(let i=2;i<4;i++)await perform(people[i].token,cas?'lock_card':'submit',{card_id:'AF-INF-00'+(i+4)});
  const reply='The municipal assistant requires all residents to fill in a needlessly official form before attending a cheerful emergency town meeting about the goose.';
  if(cas){
   for(let step=0;step<12;step++){
    const h=await call('/'+room.code,'GET',null,room.token);
    if(h.phase==='judging')break;
    if(h.phase==='cascade')await perform(room.token,'manual_reply',{text:reply});
    else if(h.phase==='handoff'){
     let recipient=null;
     for(const person of people){const pv=await call('/'+room.code,'GET',null,person.token);if(pv.me.can_handoff)recipient=person;}
     assert(recipient,'Designated physical Handoff recipient');
     await perform(recipient.token,'handoff',{message:'Make the emergency meeting a mandatory parade.'});
    }else assert.fail('Unexpected printed phase '+h.phase);
   }
   await judge.locator('input[name=spotlight]').first().waitFor({timeout:20000});
   await judge.locator('input[name=spotlight]').first().check();await action(judge,'propose-awards').click();
   await host.locator('[data-action=finalize]').waitFor({timeout:20000});
   await action(host,'finalize').click();
  }else{
   await host.locator('details').filter({has:host.locator('#responses')}).locator('summary').click();
   await host.locator('#responses').fill(['A: '+reply,'B: The goose asks everyone to wear a tiny hat.','C: The intern creates an elaborate permit for honking.'].join('\n'));
   await action(host,'manual_answers').click();
   await action(judge,'spotlight:A').waitFor({timeout:20000});
   await action(judge,'spotlight:A').click();await action(judge,'propose_bonus').click();
   await action(judge,'approve_yes').waitFor({timeout:20000});
   await action(judge,'approve_yes').click();
   await judge.locator('[data-act=approve_yes]').waitFor({state:'detached',timeout:20000});
   for(const person of people.slice(1))await perform(person.token,'approve',{yes:true});
   await action(host,'finalize').click();
  }
  await host.getByText(cas?'EVERY ACTION HAS AN OWNER':'POINTS ARE IN',{exact:true}).first().waitFor({timeout:20000});
  const final=await call('/'+room.code,'GET',null,room.token);
  assert.equal(final.phase,'results');assert.equal(final.generation_calls,0);assert.equal(final.players.reduce((a,p)=>a+p.score,0),1);
  if(shot)await host.screenshot({path:shot+'/'+edition+'-printed-results.png'});
  console.log('PASS',edition,'original WebGL chamber, complete printed round, private entries, manual AI, Handoffs where applicable, scoring, zero paid AI');
  await host.close();await judge.close();await player.close();
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
