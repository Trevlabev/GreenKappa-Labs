"use strict";
const FiniteAuthoring=(()=>{
 const copy=x=>JSON.parse(JSON.stringify(x));
 function defaultUnit(x){const functions={opening:["inciting"],elastic:["exploration","transformation"],finale:["exploration","transformation","culmination"],closure:["consequence"]}[x.b.kind];return {encounter:x.e.id,functions,essential:"DRAFT — establish the essential dramatic function.",alternative:"DRAFT — author credible alternate delivery.",protected:"DRAFT — identify consequences and decisions that must survive."}}
 function scaffold(a){return {version:1,archetype:"Draft",theme:"DRAFT — define the thematic question.",units:flatten(a).map(defaultUnit),opportunities:[{title:"Draft baseline opportunity",detail:"DRAFT — define a viable unconditional resolution opportunity.",requires:[]}],terminal:"DRAFT — author a terminal procedure that preserves player intentions and meaningful closure.",state:{version:1,variables:[],facts:[]}}}
 function attach(a,m){const d=copy(a);if(m)d.method=copy(m);else delete d.method;validate(d);return d}
 function syncAdded(a,id){if(a.method){const x=flatten(a).find(x=>x.e.id===id);if(!x)throw Error("Missing new unit.");a.method.units.push(defaultUnit(x))}return a}
 function removeUnits(a,ids){if(!a.method)return a;const m=a.method,removed=new Set(ids);
 if(m.opportunities.some(o=>o.requires.some(r=>removed.has(r.encounter)))||m.state?.variables.some(v=>removed.has(v.encounter))||m.state?.facts.some(f=>f.sources.some(s=>removed.has(s.encounter))))throw Error("Remove or reassign method references before deleting this scene.");
 m.units=m.units.filter(u=>!removed.has(u.encounter));return a}
 function diagnostics(a){const rows=flatten(a),m=a.method,total=a.beats.reduce((s,b)=>s+b.minutes,0)+a.reserve,issues=[];try{validate(a)}catch(e){issues.push({level:"error",text:e.message})}
 if(!m)issues.push({level:"notice",text:"Legacy package — no Method contract authored."});else{
  if(JSON.stringify(m).includes("DRAFT —")||m.archetype==="Draft")issues.push({level:"notice",text:"Draft method text remains. Replace placeholders before play."});
  for(const f of methodFunctions){const n=m.units.filter(u=>u.functions.includes(f)).length;if(!n)issues.push({level:"error",text:"No carrier for "+f});else if(n===1&&["exploration","transformation"].includes(f))issues.push({level:"notice",text:"Only one carrier for "+f+"; consider alternate delivery."})}
  for(const f of m.state?.facts||[])if(f.essential&&f.sources.length<3)issues.push({level:"notice",text:f.title+": fewer than three authored delivery routes."});
  if(!m.state?.facts.length)issues.push({level:"notice",text:"No explicit information-source map authored."});
  if(![30,60,120,180,240].includes(a.duration))issues.push({level:"notice",text:"Custom duration, outside the proposed standard FINITE categories."});
 }
 const minimum=rows.filter(x=>x.e.required).reduce((s,x)=>s+Math.min(...profiles(x.e).map(p=>p.minutes)),0);
 return {total,minimum,unallocated:a.duration-total,issues}
 }
 return {copy,defaultUnit,scaffold,attach,syncAdded,removeUnits,diagnostics}
})();
