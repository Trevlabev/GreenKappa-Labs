// Full game qualification against the real local Worker; no provider calls.
import assert from 'node:assert/strict';
import { publicShow } from '../shared-ui/room-ux.mjs';
const base=process.argv[2]||'http://127.0.0.1:8787';
assert.match(base,/^http:\/\/127\.0\.0\.1:\d+$/);
const text='The assistant insists that the goose mayor has issued a municipal order and invites every resident to an absurdly official pond meeting.';
for(const mode of ['physical','digital'])for(const edition of ['classic','cascade']){
 const cas=edition==='cascade',prefix=cas?'/cascade':'',tag=edition+'-'+mode;let bad=0;
 async function http(route,method='GET',data,token,expected=true){const r=await fetch(base+prefix+'/api/rooms'+route,{method,headers:{...(data?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},body:data?JSON.stringify(data):undefined});const value=await r.json();if(expected)assert(r.ok,tag+' '+route+' '+r.status+' '+JSON.stringify(value));else{assert(!r.ok,tag+' accepted invalid operation');bad++}return value;}
 const room=await http('','POST',{play_mode:mode}),seats=[];
 for(let i=0;i<4;i++)seats.push(await http('/'+room.code+'/join','POST',{name:'Party '+(i+1)}));
 const read=token=>http('/'+room.code,'GET',undefined,token),act=(token,name,data={},ok=true)=>http('/'+room.code+'/action','POST',{name,data},token,ok);
 await act(seats[0].token,'start',{},false);await act(room.token,'start');
 let h=await read(room.token),rounds=h.round_limit,seen=[],scores=0;
 assert.equal(rounds,cas?4:8);assert.equal(h.ai_configured,false);
 for(let i=0;i<rounds;i++){
  h=await read(room.token);assert.equal(h.round,i+1);assert.equal(h.phase,'setup');
  const views=await Promise.all(seats.map(s=>read(s.token))),j=views.findIndex(v=>v.me.id===h.judge_id);assert(j>=0);seen.push(j);
  if(mode==='physical'){
   await act(room.token,'set_scenario',{card_id:'AF-SCN-'+String(i+1).padStart(3,'0')});
   await act(seats[j].token,'set_fault',{card_id:'AF-FLT-'+String((i%6)+1).padStart(3,'0')});
   assert(views.every(v=>v.me.hand.length===0));
  }else assert(views.every(v=>v.me.hand.length===4));
  const before=await read(room.token);assert.equal(before.fault,null);assert.equal(before.profile,null);
  await act(seats[j].token,'lock_profile',{profile:'A nervous town clerk'});
  if(cas)await act(room.token,'manual_reply',{text});
  let n=0;for(let k=0;k<4;k++)if(k!==j){const v=await read(seats[k].token);const card_id=mode==='physical'?'AF-INF-'+String(i*3+(++n)).padStart(3,'0'):v.me.hand[0].id;
   await act(seats[k].token,cas?'lock_card':'submit',{card_id});if(n===1||mode==='digital'&&k===(j+1)%4)await act(seats[k].token,cas?'lock_card':'submit',{card_id},false);
  }
  if(cas){
   for(let n=0;n<20;n++){h=await read(room.token);if(h.phase==='judging')break;if(h.phase==='cascade')await act(room.token,'manual_reply',{text});else if(h.phase==='handoff'){const a=await Promise.all(seats.map(s=>read(s.token))),k=a.findIndex(v=>v.me.can_handoff);assert(k>=0);await act(seats[k].token,'handoff',{message:'Make the town meeting a mandatory parade.'});}else assert.fail('Unexpected '+h.phase);}
   h=await read(room.token);assert.equal(h.phase,'judging');assert.equal(h.replies.length,6);assert.equal(h.replies.filter(r=>r.trigger==='card').length,3);assert.equal(h.replies.filter(r=>r.trigger==='handoff').length,3);
   await act(seats[j].token,'propose_awards',{spotlight:h.replies[0].id,bonus:null});await act(room.token,'finalize');
  }else{
   h=await read(room.token);assert.equal(h.phase,'generate');await act(room.token,'manual_answers',{text:['A: '+text,'B: The mayor requires absurdly formal approval for honking.','C: The office orders everyone to wear tiny hats.'].join('\n')});
   await act(seats[j].token,'spotlight',{label:'A'});await act(seats[j].token,'propose_bonus',{});for(const s of seats)await act(s.token,'approve',{yes:true});await act(room.token,'finalize');
  }
  h=await read(room.token);assert.equal(h.phase,'results');assert.equal(h.players.reduce((sum,p)=>sum+p.score,0),++scores);assert(publicShow(edition,h).scores.length===4);await act(room.token,'finalize',{},false);await act(room.token,'next');
 }
 h=await read(room.token);assert.equal(h.phase,'finished');assert.equal(h.history.length,rounds);assert.equal(h.generation_calls,0);assert.equal(new Set(seen).size,4);assert.match(publicShow(edition,h).title,/Top score/);const next=await http('','POST',{play_mode:mode});assert.notEqual(next.code,room.code);assert.equal((await http('/'+next.code,'GET',undefined,next.token)).phase,'lobby');console.log('PASS',tag,rounds+' rounds; '+scores+' points; '+bad+' invalid operations rejected; finished/restart, private role checks, zero provider calls');
}
