"use strict";
const FiniteStructure=(()=>{
 const A=FiniteAuthoring,copy=A.copy;
 const sum=xs=>xs.reduce((n,x)=>n+x.minutes,0);
 const free=a=>a.duration-a.reserve-sum(a.beats);
 function allocator(a,seed){
  const used=new Set([a.id,...a.beats.flatMap(b=>[b.id,...b.scenes.flatMap(s=>[s.id,...s.encounters.map(e=>e.id)])])]);let n=0;
  return kind=>{let id;do{id=kind+"-"+seed+"-"+(++n).toString(36)}while(used.has(id));used.add(id);return id}
 }
 const unit=(id,m,required=false)=>({id,title:"New narrative unit",kind:"Social",minutes:m,required,situation:"DRAFT — establish the playable situation.",approaches:[],resolution:"DRAFT — author a consequential bounded procedure.",outcomes:[{label:"Actual resolution",effect:"DRAFT — record the actual consequence."}]});
 const scene=(id,e,m)=>({id,title:"New scene",minutes:m,location:"To be authored",purpose:"DRAFT — establish the scene objective.",readAloud:"",encounters:[e]});
 function skeleton(seed,duration=120){
  if(![30,60,120,180,240].includes(duration))throw Error("Choose a standard duration.");
  const reserve=Math.max(2,Math.floor(duration/12)),opening=Math.max(4,Math.floor(duration/8)),finale=Math.max(8,Math.floor(duration*0.29)),closure=Math.max(4,Math.floor(duration/8));
  const a={type:"finite.adventure",version:1,id:"adventure-"+seed,title:"Untitled FINITE adventure",author:"GreenKappa Labs",premise:"DRAFT — establish the central dramatic question.",duration,reserve,beats:[]},next=allocator(a,seed);
  for(const [kind,title,m] of [["opening","Opening",opening],["finale","Culmination",finale],["closure","Consequence",closure]]){const e=unit(next("unit"),m,true);e.title=title+" narrative unit";const s=scene(next("scene"),e,m);s.title=title+" scene";a.beats.push({id:next("beat"),title,kind,minutes:m,scenes:[s]})}
  a.method=A.scaffold(a);validate(a);return a
 }
 function ensureBeat(a,b,additional){const deficit=Math.max(0,sum(b.scenes)+additional-b.minutes);if(deficit>free(a))throw Error("Insufficient unallocated session time. Reduce other budgets or increase the session duration first.");b.minutes+=deficit}
 function ensureScene(a,b,s,additional){const deficit=Math.max(0,sum(s.encounters)+additional-s.minutes);ensureBeat(a,b,deficit);s.minutes+=deficit}
 function shift(list,id,delta){if(delta!==1&&delta!==-1)throw Error("Choose earlier or later.");const i=list.findIndex(x=>x.id===id),j=i+delta;if(i<0||j<0||j>=list.length)throw Error("Already at the boundary.");[list[i],list[j]]=[list[j],list[i]]}
 function removeRefs(a,ids){const set=new Set(ids);if(flatten(a).some(x=>!set.has(x.e.id)&&(x.e.requires||[]).some(r=>set.has(r.encounter))))throw Error("Remove dependent encounter prerequisites before deletion.");A.removeUnits(a,ids)}
 function trim(a,b,s){if(!s.encounters.length)b.scenes=b.scenes.filter(x=>x.id!==s.id);if(!b.scenes.length)a.beats=a.beats.filter(x=>x.id!==b.id)}
 function apply(original,selected,op,seed){
  const a=copy(original),x=flatten(a).find(r=>r.e.id===selected);if(!x)throw Error("Select a narrative unit.");const {b,s,e}=x,next=allocator(a,seed);
  let id=selected;
  const elastic=()=>{if(b.kind!=="elastic")throw Error("This operation is limited to optional development content.")};
  const minutes=()=>{const m=Number(op.minutes);if(!Number.isInteger(m)||m<1||m>720)throw Error("Enter whole minutes between 1 and 720.");return m};
  const addMethod=e=>A.syncAdded(a,e.id);
  const cloneMethod=(old,n)=>{if(a.method){const u=copy(a.method.units.find(u=>u.encounter===old));u.encounter=n;a.method.units.push(u)}};
  switch(op.type){
   case "addBeat":{const m=minutes();if(free(a)<m)throw Error("Not enough unallocated session time.");const u=unit(next("unit"),m),sc=scene(next("scene"),u,m);a.beats.splice(a.beats.length-2,0,{id:next("beat"),kind:"elastic",title:"Development",minutes:m,scenes:[sc]});id=u.id;addMethod(u);break}
   case "addScene":{elastic();const m=minutes();ensureBeat(a,b,m);const u=unit(next("unit"),m);b.scenes.push(scene(next("scene"),u,m));id=u.id;addMethod(u);break}
   case "addUnit":{elastic();const m=minutes();ensureScene(a,b,s,m);const u=unit(next("unit"),m);s.encounters.push(u);id=u.id;addMethod(u);break}
   case "duplicateUnit":{elastic();ensureScene(a,b,s,e.minutes);const n=copy(e);n.id=next("unit");n.title+=" (copy)";s.encounters.splice(s.encounters.indexOf(e)+1,0,n);cloneMethod(e.id,n.id);id=n.id;break}
   case "duplicateScene":{elastic();ensureBeat(a,b,s.minutes);const n=copy(s);n.id=next("scene");n.title+=" (copy)";const map=new Map();for(const u of n.encounters){const old=u.id;u.id=next("unit");map.set(old,u.id);cloneMethod(old,u.id)}for(const u of n.encounters)for(const r of u.requires||[])if(map.has(r.encounter))r.encounter=map.get(r.encounter);b.scenes.splice(b.scenes.indexOf(s)+1,0,n);id=map.get(e.id);break}
   case "shiftBeat":{elastic();const i=a.beats.indexOf(b),j=i+op.delta;if(a.beats[j]?.kind!=="elastic")throw Error("Opening, culmination and closure order is protected.");shift(a.beats,b.id,op.delta);break}
   case "shiftScene":elastic();shift(b.scenes,s.id,op.delta);break;
   case "shiftUnit":elastic();shift(s.encounters,e.id,op.delta);break;
   case "moveScene":{elastic();const t=a.beats.find(z=>z.id===op.target&&z.kind==="elastic"&&z.id!==b.id);if(!t)throw Error("Choose a different development beat.");b.scenes=b.scenes.filter(z=>z.id!==s.id);b.minutes-=s.minutes;if(!b.scenes.length)a.beats=a.beats.filter(z=>z.id!==b.id);ensureBeat(a,t,s.minutes);t.scenes.push(s);break}
   case "moveUnit":{elastic();const t=a.beats.filter(z=>z.kind==="elastic").flatMap(z=>z.scenes.map(sc=>({b:z,s:sc}))).find(z=>z.s.id===op.target&&z.s.id!==s.id);if(!t)throw Error("Choose another development scene.");if(s.encounters.length===1)throw Error("Move the whole scene when it contains only one unit.");s.encounters=s.encounters.filter(z=>z.id!==e.id);s.minutes-=e.minutes;b.minutes-=e.minutes;ensureScene(a,t.b,t.s,e.minutes);t.s.encounters.push(e);break}
   case "deleteUnit":elastic();removeRefs(a,[e.id]);s.encounters=s.encounters.filter(z=>z.id!==e.id);trim(a,b,s);break;
   case "deleteScene":elastic();removeRefs(a,s.encounters.map(z=>z.id));b.scenes=b.scenes.filter(z=>z.id!==s.id);if(!b.scenes.length)a.beats=a.beats.filter(z=>z.id!==b.id);break;
   case "deleteBeat":elastic();removeRefs(a,b.scenes.flatMap(z=>z.encounters.map(u=>u.id)));a.beats=a.beats.filter(z=>z.id!==b.id);break;
   case "releaseSlack":{elastic();for(const z of b.scenes)z.minutes=sum(z.encounters);b.minutes=sum(b.scenes);break}
   default:throw Error("Unknown structural operation.")
  }
  validate(a);if(!flatten(a).some(z=>z.e.id===id))id=flatten(a)[0].e.id;return {adventure:a,selected:id,delta:free(original)-free(a)}
 }
 return {free,skeleton,apply}
})();
