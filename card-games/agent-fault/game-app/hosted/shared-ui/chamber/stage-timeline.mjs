// The only authority here is a public presentation cue. Never consume gameplay state.
const classic={lobby:0,setup:1,submit:2,generate:3,spotlight:4,adjudicate:6,review:6,results:7,finished:8};
const cascade={lobby:0,setup:0,baseline:1,lock_cards:2,cascade:3,handoff:4,judging:7,challenge:7,vote:7,results:8,finished:9};
export function normalizeCue(input){
 const {edition,phase}=input??{};
 if(edition!=='classic'&&edition!=='cascade')return null;
 const phases=edition==='classic'?classic:cascade;
 if(typeof phase!=='string'||!Object.hasOwn(phases,phase))return null;
 const progress=Math.min(8,Math.max(0,Math.trunc(Number(input.progress)||0)));
 const event=edition==='classic'&&phase==='spotlight'?4+progress%2:edition==='cascade'&&phase==='cascade'?(progress>=3?6:progress>=2?5:3):phases[phase];
 return {edition,phase,progress,event,key:edition+':'+phase+':'+progress};
}
export function timeline(){
 let cue=normalizeCue({edition:'classic',phase:'lobby',progress:0}),ambient=0,age=0,last=null;
 return {
  accept(input){const next=normalizeCue(input);if(!next||next.key===cue.key)return false;cue=next;age=0;return true},
  pause(){last=null},
  sample(now,reduced=false){const dt=last===null?0:Math.max(0,Math.min(.15,(now-last)/1000));last=now;if(!reduced){ambient+=dt;age+=dt}return {cue,ambient:reduced?0:ambient,age:reduced?2:age}},
  get cue(){return cue}
 }
}
