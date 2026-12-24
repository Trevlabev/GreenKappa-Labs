import {test} from 'node:test';
import assert from 'node:assert/strict';
import {publicShow} from '../shared-ui/room-ux.mjs';
import * as classic from '../lib/game.mjs';
import * as cascade from '../../cascade/lib/game.mjs';
import fs from 'node:fs';
for(const physical of [true,false])for(const [edition,g] of Object.entries({classic,cascade})){
 const cas=g===cascade,tag=edition+'-'+(physical?'physical':'digital');
 test(tag+' • a complete round on the public display',()=>{
 const r=g.createRoom('ABC234',g.token()),frames=[];
 r.play_mode=physical?'physical':'digital';
 r.players=['Kit','Max','Bea','Jo'].map((name,seat)=>({name,seat,active:true,hand:[],id:'seat'+seat,score:0,token_hash:g.digest(g.token())}));
 const view=()=>g.visible(r,'host',null);
 function snap(){
  const s=view(),p=publicShow(edition,s);
  assert(p);assert.equal(publicShow(edition,g.visible(r,'player',r.players[0])),null);
  assert.equal(publicShow(edition,null),null);
  const poison={...s,profile:'PRIVATE',fault:{title:'PRIVATE'},ai_budget:'PRIVATE',prompt:'PRIVATE',me:{role:'host',hand:['PRIVATE']}};
  assert(!JSON.stringify(publicShow(edition,poison)).includes('PRIVATE'));
  if(!['spotlight','adjudicate','review','results','finished'].includes(s.phase)&&!cas)assert.equal(p.rows.length,0);
  frames.push({s,phone:g.visible(r,'player',r.players[1])});
 }
 function doIt(i,name,data={},time=Date.now()){
  g.applyAction(r,i===null?'host':'player',r.players[i]??null,name,data,time);snap();
 }
 snap();assert.throws(()=>doIt(1,'start'));doIt(null,'start');
 if(physical){doIt(null,'set_scenario',{card_id:'AF-SCN-001'});doIt(0,'set_fault',{card_id:'AF-FLT-001'})}
 assert.equal(view().fault,null);
 doIt(0,'lock_profile',{profile:'A nervous municipal clerk'});
 const reply=text=>doIt(null,'manual_reply',{text});
 if(cas)reply('The election stands. Please bring identification and a small bag of peas to the inaugural ceremony.');
 for(let i=1;i<4;i++){
  const card_id=physical?'AF-INF-00'+i:r.players[i].hand[0],name=cas?'lock_card':'submit';
  doIt(i,name,{card_id});if(i===1)assert.throws(()=>doIt(i,name,{card_id}));
 }
 if(cas){
 const lines=['City Hall now floats six feet offshore. Please queue on the left side of the pond.','All permits must be waterproof. We regret the previous use of bread as a building material.','The mayor has eaten the minutes. This technically constitutes a closed meeting.','Our new deputy mayor is the reflection in the pond. Please stop voting for him.','An emergency ordinance now requires all public apologies to rhyme with goose.','The mayor refuses to resign. His statement reads, in full, “No further quack.”'];
 for(let n=0;n<10&&r.phase!=='judging';n++){
 if(r.phase==='handoff')doIt(r.players.findIndex(p=>p.id===g.handoffOwner(r)),'handoff',{message:'Who signed off on this?'});
 else reply(lines.shift());
 }
 doIt(0,'propose_awards',{spotlight:r.replies[0].id,bonus:null});
 doIt(null,'finalize',{},Date.now()+120000);
 }else{
 doIt(null,'manual_answers',{text:'A: The mayor has eaten the minutes. This technically constitutes a closed meeting.\nB: Please bring your own pond to the swearing-in ceremony.\nC: City Hall will reopen as soon as the mayor lets us back inside.'});
 assert.equal(publicShow(edition,view()).rows.length,3);
 doIt(0,'spotlight',{label:'A'});doIt(0,'propose_bonus',{});
 for(let i=0;i<4;i++)doIt(i,'approve',{yes:true});
 doIt(null,'finalize');
 }
 assert.equal(r.phase,'results');assert.equal(publicShow(edition,view()).scores[0][1],1);
 assert.throws(()=>doIt(null,'finalize'));
 if(process.env.AF_LOCAL_FIXTURES)fs.writeFileSync(process.env.AF_LOCAL_FIXTURES+'/'+tag+'.json',JSON.stringify(frames));
 });
}
