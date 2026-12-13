"use strict";
const FiniteContent=(()=>{
 const copy=x=>JSON.parse(JSON.stringify(x));
 function extract(x){return {approaches:copy(x.e.approaches),outcomes:copy(x.e.outcomes),requires:copy(x.e.requires||[]),npcs:copy(x.s.production?.npcs||[]),handouts:copy(x.s.production?.handouts||[])}}
 function apply(x,c,paths){
  x.e.approaches=copy(c.approaches);x.e.outcomes=copy(c.outcomes);
  if(c.requires.length)x.e.requires=copy(c.requires);else delete x.e.requires;
  if(x.s.production||c.npcs.length||c.handouts.length||Object.values(paths).some(Boolean)){
   const p={...x.s.production};for(const k of ["art","map","audio"])if(paths[k]!==undefined)p[k]=paths[k];
   if(c.npcs.length||p.npcs!==undefined)p.npcs=copy(c.npcs);
   if(c.handouts.length||p.handouts!==undefined)p.handouts=copy(c.handouts);
   FiniteProduction.validateScene(p);x.s.production=p;
  }
  return x
 }
 return {copy,extract,apply}
})();
function makeContentEditor(roots,changed){
 const C=FiniteContent,N=(tag,t="",cls="")=>{const n=document.createElement(tag);n.textContent=t;if(cls)n.className=cls;return n};
 const B=(t,fn)=>{const b=N("button",t);b.type="button";b.onclick=fn;return b};
 let a,x,c;
 const field=(parent,label,value,set,multi=false)=>{const l=N("label",label),n=N(multi?"textarea":"input");n.value=value;n.oninput=()=>{set(n.value);changed()};l.append(n);parent.append(l);return n};
 const choose=(parent,label,options,value,set,redraw=false)=>{const l=N("label",label),n=N("select");n.setAttribute("aria-label",label);for(const v of options){const o=N("option",v.label);o.value=v.value;n.append(o)}n.value=value;n.onchange=()=>{set(n.value);changed();if(redraw)render()};l.append(n);parent.append(l)};
 const cards=(key,title,fields,initial,min=0,max=30)=>{
  const root=roots[key];root.replaceChildren();
  for(const [i,v] of c[key].entries()){
   const p=N("div","","method-item");const bar=N("div","","toolbar");bar.append(N("strong",title+" "+(i+1)));const remove=B("Remove",()=>{c[key].splice(i,1);changed();render()});remove.disabled=c[key].length<=min;bar.append(remove);
   const up=B("Move up",()=>{[c[key][i-1],c[key][i]]=[c[key][i],c[key][i-1]];changed();render()});up.disabled=i===0;bar.append(up);p.append(bar);
   for(const [k,label,multi] of fields){if(key==="approaches")field(p,label,v,s=>c[key][i]=s,multi);else field(p,label,v[k]??"",s=>v[k]=s,multi)}
   root.append(p);
  }
  const add=B("Add "+title.toLowerCase(),()=>{c[key].push(typeof initial==="string"?initial:C.copy(initial));changed();render()});add.disabled=c[key].length>=max;root.append(add)
 };
 function render(){
  cards("approaches","Approach",[[null,"Player approach",true]],"New approach");
  cards("outcomes","Outcome",[["label","Outcome label",false],["effect","Persistent consequence",true]],{label:"New outcome",effect:"Describe the actual result."},1,20);
  cards("npcs","NPC",[["name","NPC name",false],["role","Role",false],["motivation","Motivation",true],["secret","GM-only truth",true]],{name:"New NPC",role:"",motivation:"",secret:""});
  cards("handouts","Handout",[["title","Handout title",false],["text","Public handout text",true]],{title:"New handout",text:""});
  const r=roots.requires;r.replaceChildren();
  if(x.b.kind!=="elastic"||x.e.required){r.append(N("p","Only optional elastic encounters can have prerequisites.","muted"));return}
  const targets=flatten(a).filter(y=>y.e.id!==x.e.id&&["opening","elastic"].includes(y.b.kind));
  for(const [i,dep] of c.requires.entries()){
   const p=N("div","","method-item");p.append(B("Remove dependency",()=>{c.requires.splice(i,1);changed();render()}));
   choose(p,"Prerequisite encounter",targets.map(y=>({value:y.e.id,label:y.e.title+" ("+y.e.id+")"})),dep.encounter,v=>{dep.encounter=v;delete dep.outcome},true);
   const target=targets.find(y=>y.e.id===dep.encounter);
   choose(p,"Required outcome",[{value:"",label:"Any actual completion"},...(target?.e.outcomes||[]).map(o=>({value:o.label,label:o.label}))],dep.outcome||"",v=>{if(v)dep.outcome=v;else delete dep.outcome});
   r.append(p)
  }
  const add=B("Add encounter dependency",()=>{c.requires.push({encounter:targets[0].e.id});changed();render()});add.disabled=!targets.length||c.requires.length>=30;r.append(add)
 }
 return {load(adventure,row){a=adventure;x=row;c=C.extract(row);render()},value(){return C.copy(c)}}
}
