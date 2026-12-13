"use strict";
const FiniteGraph=(()=>{
 const width=224,height=98,stepX=270,stepY=132;
 function layout(a){const nodes=[];let column=0;for(const b of a.beats){let index=0;for(const s of b.scenes)for(const e of s.encounters){nodes.push({id:e.id,title:e.title,scene:s.title,beat:b.title,kind:b.kind,minutes:e.minutes,required:e.required,x:32+column*stepX,y:64+index++*stepY})}column++}return nodes}
 function edges(a){return flatten(a).flatMap(x=>(x.e.requires||[]).map((r,i)=>({from:r.encounter,to:x.e.id,outcome:r.outcome??null,index:i})))}
 function connect(original,target,source,outcome){const a=FiniteAuthoring.copy(original),rows=flatten(a),t=rows.find(x=>x.e.id===target);if(!t)throw Error("Missing destination unit.");if((t.e.requires||[]).some(r=>r.encounter===source))throw Error("A dependency on this unit already exists; remove it before replacing.");t.e.requires=[...(t.e.requires||[]),outcome?{encounter:source,outcome}:{encounter:source}];validate(a);return a}
 function disconnect(original,target,index){const a=FiniteAuthoring.copy(original),t=flatten(a).find(x=>x.e.id===target);if(!Number.isInteger(index)||index<0||index>=(t?.e.requires||[]).length)throw Error("Missing dependency.");t.e.requires.splice(index,1);if(!t.e.requires.length)delete t.e.requires;validate(a);return a}
 function allowed(a,target){const rows=flatten(a),t=rows.find(x=>x.e.id===target);if(!t||t.e.required||t.b.kind!=="elastic")return [];return rows.filter(x=>x.e.id!==target&&["opening","elastic"].includes(x.b.kind)&&!(t.e.requires||[]).some(r=>r.encounter===x.e.id))}
 function sanitize(nodes,raw){return nodes.map(n=>{const p=raw&&Object.hasOwn(raw,n.id)?raw[n.id]:null;return p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.y>=0&&p.x<=50000&&p.y<=50000?{...n,x:p.x,y:p.y}:n})}
 return {width,height,layout,edges,connect,disconnect,allowed,sanitize}
})();
