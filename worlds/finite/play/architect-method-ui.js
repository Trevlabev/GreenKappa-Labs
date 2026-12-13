"use strict";
function makeMethodEditor(root,changed,selectUnit){
 const A=FiniteAuthoring,N=(tag,t="",cls="")=>{const n=document.createElement(tag);n.textContent=t;if(cls)n.className=cls;return n};
 const B=(t,fn)=>{const b=N("button",t);b.type="button";b.onclick=fn;return b};
 let a=null,m=null,id=null,view="unit";
 const notify=()=>{changed();updateDiagnostics()};
 const field=(parent,label,value,set,multi=false)=>{const l=N("label",label),n=N(multi?"textarea":"input");n.value=value??"";n.oninput=()=>{set(n.value);notify()};l.append(n);parent.append(l);return n};
 const choose=(parent,label,choices,value,set,redraw=false)=>{const l=N("label",label),n=N("select");n.setAttribute("aria-label",label);for(const x of choices){const v=typeof x==="string"?x:x.value,o=N("option",typeof x==="string"?x:x.label);o.value=v;n.append(o)}n.value=value??"";n.onchange=()=>{set(n.value);notify();if(redraw)render()};l.append(n);parent.append(l);return n};
 const tick=(parent,label,value,set)=>{const l=N("label","","method-check"),n=N("input");n.type="checkbox";n.checked=value;l.append(n,document.createTextNode(" "+label));n.onchange=()=>{set(n.checked);notify()};parent.append(l)};
 const rowBox=(parent,title,remove)=>{const p=N("div","","method-item");const h=N("div","","toolbar");h.append(N("strong",title));if(remove)h.append(B("Remove",()=>{remove();notify();render()}));p.append(h);parent.append(p);return p};
 const rows=()=>flatten(a);
 const encounterOptions=(filter=()=>true)=>rows().filter(filter).map(x=>({value:x.e.id,label:x.e.title+" ("+x.e.id+")"}));
 const outcomes=e=>rows().find(x=>x.e.id===e)?.e.outcomes.map(o=>o.label)||[];
 const updateDiagnostics=()=>{const out=root.querySelector("#methodDiagnostics");if(!out)return;out.replaceChildren();const d=A.copy(a);if(m)d.method=m;else delete d.method;const z=A.diagnostics(d);out.append(N("p","Allocated "+z.total+" / "+a.duration+" min · minimum required profiles "+z.minimum+"m · unallocated "+z.unallocated+"m"));for(const i of z.issues)out.append(N("p",i.text,i.level==="error"?"invalid":"muted"));if(!z.issues.length)out.append(N("p","No structural warnings in this method snapshot.","valid"));out.append(N("p","Structural review is not human playtesting or certification.","muted small"))};
 function render(){
  root.replaceChildren();root.append(N("h2","Narrative design"),N("p","Author dramatic functions independently of player actions. Apply field edits to validate and save the whole package.","muted"));
  const budget=N("div","","method-budget");for(const b of a.beats){const seg=N("div",b.title+" "+b.minutes+"m","method-segment "+b.kind);seg.style.flexGrow=b.minutes;budget.append(seg)}if(a.reserve){const seg=N("div","Reserve "+a.reserve+"m","method-segment reserve");seg.style.flexGrow=a.reserve;budget.append(seg)}root.append(budget);
  const diag=N("div","","method-item");diag.id="methodDiagnostics";root.append(diag);
  if(!m){root.append(N("p","This adventure has no Method metadata. Add a draft scaffold without changing the encounter structure."),B("Initialize Method draft",()=>{m=A.scaffold(a);notify();render()}));updateDiagnostics();return}
  const lanes=N("div","","method-lanes");for(const fn of methodFunctions){const lane=N("section","","method-lane");lane.append(N("strong",fn.charAt(0).toUpperCase()+fn.slice(1)));for(const u of m.units.filter(u=>u.functions.includes(fn))){const x=rows().find(x=>x.e.id===u.encounter);if(!x)continue;const b=B(x.e.title+" · "+x.e.minutes+"m",()=>selectUnit(u.encounter));b.setAttribute("aria-pressed",String(id===u.encounter));lane.append(b)}lanes.append(lane)}root.append(lanes);
  const tabs=N("div","","edit-tabs");for(const [v,label] of [["unit","Selected unit"],["story","Method contract"],["opportunities","Culmination"],["facts","Information"],["state","State variables"]]){const b=B(label,()=>{view=v;render()});b.setAttribute("aria-pressed",String(view===v));tabs.append(b)}root.append(tabs);
  const p=N("div","","method-item");root.append(p);
  if(view==="unit"){
   const x=rows().find(x=>x.e.id===id),u=m.units.find(u=>u.encounter===id);p.append(N("h3",x.e.title));
   for(const fn of methodFunctions)tick(p,fn,u.functions.includes(fn),v=>{u.functions=v?[...u.functions,fn]:u.functions.filter(k=>k!==fn)});
   field(p,"Essential content",u.essential,v=>u.essential=v,true);field(p,"Alternate delivery",u.alternative,v=>u.alternative=v,true);field(p,"Protected elements",u.protected,v=>u.protected=v,true);
   if(x.b.kind==="elastic"&&!x.e.required){
    p.append(N("h3","Observed state prerequisites"),N("p","All predicates must hold. Future outcomes are not assumed.","muted small"));
    for(const [i,c] of (u.conditions||[]).entries()){
     const q=rowBox(p,"Condition "+(i+1),()=>u.conditions.splice(i,1));
     choose(q,"Kind",["fact","variable"],c.type,v=>{c.type=v;c.id=(v==="fact"?m.state?.facts:m.state?.variables)?.[0]?.id||"";if(v==="variable")c.value=m.state?.variables.find(x=>x.id===c.id)?.initial||"";else delete c.value},true);
     const list=c.type==="fact"?m.state?.facts||[]:m.state?.variables||[];
     choose(q,"State item",[{value:"",label:"Choose item"},...list.map(x=>({value:x.id,label:x.title}))],c.id,v=>{c.id=v;if(c.type==="variable")c.value=list.find(x=>x.id===v)?.initial||""},true);
     if(c.type==="variable")choose(q,"Required value",list.find(x=>x.id===c.id)?.values||[],c.value,v=>c.value=v);
    }
    p.append(B("Add predicate",()=>{const f=m.state?.facts[0],v=m.state?.variables[0];if(!f&&!v){alert("Author an information item or variable first.");return}u.conditions=u.conditions||[];u.conditions.push(f?{type:"fact",id:f.id}:{type:"variable",id:v.id,value:v.initial});notify();render()}));
   }
  }else if(view==="story"){
   field(p,"Archetype",m.archetype,v=>m.archetype=v);field(p,"Thematic question",m.theme,v=>m.theme=v,true);field(p,"Terminal resolution protocol",m.terminal,v=>m.terminal=v,true);
  }else if(view==="opportunities"){
   p.append(N("p","At least one unconditional opportunity is required. Other opportunities can require actual authored outcomes.","muted"));
   for(const [i,o] of m.opportunities.entries()){const q=rowBox(p,"Opportunity "+(i+1),()=>m.opportunities.splice(i,1));field(q,"Title",o.title,v=>o.title=v);field(q,"Practical meaning",o.detail,v=>o.detail=v,true);
    for(const [j,r] of o.requires.entries()){const z=rowBox(q,"Required outcome",()=>o.requires.splice(j,1));choose(z,"Encounter",encounterOptions(x=>["opening","elastic"].includes(x.b.kind)),r.encounter,v=>{r.encounter=v;r.outcome=outcomes(v)[0]||""},true);choose(z,"Outcome",outcomes(r.encounter),r.outcome,v=>r.outcome=v)}
    q.append(B("Add outcome condition",()=>{const e=encounterOptions(x=>["opening","elastic"].includes(x.b.kind))[0]?.value;if(!e)return;o.requires.push({encounter:e,outcome:outcomes(e)[0]});notify();render()}))
   }p.append(B("Add opportunity",()=>{m.opportunities.push({title:"New opportunity",detail:"DRAFT — define practical meaning.",requires:[]});notify();render()}));
  }else if(view==="facts"){
   if(!m.state){p.append(B("Initialize state contract",()=>{m.state={version:1,facts:[],variables:[]};notify();render()}));updateDiagnostics();return}
   for(const [i,f] of m.state.facts.entries()){const q=rowBox(p,"Information "+(i+1),()=>m.state.facts.splice(i,1));field(q,"Stable ID",f.id,v=>f.id=v);field(q,"Title",f.title,v=>f.title=v);field(q,"Statement",f.statement,v=>f.statement=v,true);tick(q,"Essential information",f.essential,v=>f.essential=v);
    for(const [j,s] of f.sources.entries()){const z=rowBox(q,"Delivery route "+(j+1),()=>f.sources.splice(j,1));choose(z,"Carrier",encounterOptions(),s.encounter,v=>s.encounter=v);field(z,"Delivery instruction",s.delivery,v=>s.delivery=v,true)}
    q.append(B("Add source",()=>{const e=encounterOptions().find(x=>!f.sources.some(s=>s.encounter===x.value));if(!e)return;f.sources.push({encounter:e.value,delivery:"DRAFT — describe credible delivery."});notify();render()}));
   }p.append(B("Add information item",()=>{m.state.facts.push({id:"fact-"+Date.now().toString(36),title:"New information",statement:"DRAFT — establish a fact.",essential:false,sources:[{encounter:rows()[0].e.id,delivery:"DRAFT — describe delivery."}]});notify();render()}));
  }else if(view==="state"){
   if(!m.state){p.append(B("Initialize state contract",()=>{m.state={version:1,facts:[],variables:[]};notify();render()}));updateDiagnostics();return}
   for(const [i,v] of m.state.variables.entries()){const q=rowBox(p,"Variable "+(i+1),()=>m.state.variables.splice(i,1));field(q,"Stable ID",v.id,x=>v.id=x);field(q,"Title",v.title,x=>v.title=x);choose(q,"Dimension",narrativeDimensions,v.dimension,x=>v.dimension=x);field(q,"Values (one per line)",v.values.join("\n"),x=>v.values=x.split("\n").map(s=>s.trim()).filter(Boolean),true);field(q,"Initial value (exact)",v.initial,x=>v.initial=x);choose(q,"Authoritative encounter",encounterOptions(),v.encounter,x=>{v.encounter=x;v.effects=[]},true);
    for(const [j,e] of v.effects.entries()){const z=rowBox(q,"Outcome effect",()=>v.effects.splice(j,1));choose(z,"Outcome",outcomes(v.encounter),e.outcome,x=>e.outcome=x);field(z,"Resulting value (exact)",e.value,x=>e.value=x)}
    q.append(B("Add outcome effect",()=>{const o=outcomes(v.encounter).find(x=>!v.effects.some(e=>e.outcome===x));if(!o)return;v.effects.push({outcome:o,value:v.initial});notify();render()}));
   }p.append(B("Add state variable",()=>{m.state.variables.push({id:"state-"+Date.now().toString(36),dimension:"world",title:"New variable",initial:"Unknown",values:["Unknown","Established"],encounter:rows()[0].e.id,effects:[]});notify();render()}));
  }
  updateDiagnostics()
 }
 return {load(adventure,selected){a=adventure;id=selected;m=adventure.method?A.copy(adventure.method):null;render()},value(){return m?A.copy(m):null}}
}
