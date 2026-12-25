import test from "node:test";
import assert from "node:assert/strict";
import {localGeometryProductionPlan} from "../geometry-production-plan.mjs";
import {localReimaginationPlan,compileReimaginationScene,reimaginationReport} from "../semantic-reimagination.mjs";
import {evaluateFramedJSON} from "../frames.mjs";
function fixture(rows){
 const w=200,h=240,layers=rows.map(([name,bounds,parent],i)=>({id:"a"+i,name,kind:"vector",bounds,role:"base",owner:"g"+i,ownerName:name,parentOwner:parent===null?null:"g"+parent,locked:false})),input={layers,proposals:[],metadataConsent:false,includePreview:false,image:null},plan=localGeometryProductionPlan(input),masks=new Map();
 for(const g of plan.parts){const l=layers.find(x=>g.members.includes(x.id)),[x,y,bw,bh]=l.bounds,rgba=new Uint8ClampedArray(w*h*4);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const dx=((i+.5)/w-x-bw/2)/(bw/2),dy=((j+.5)/h-y-bh/2)/(bh/2);if(dx*dx+dy*dy<=1){const k=(j*w+i)*4;rgba.set([190,110,80,255],k)}}masks.set(g.id,{w,h,rgba});}
 return {input,plan,sample:{w,h,contourMasks:masks}};
}
const portrait=[["Coat",[.1,.68,.8,.3],null],["Face",[.27,.10,.46,.6],0],["Left eye",[.34,.31,.12,.08],1],["Right eye",[.54,.31,.12,.08],1],["Left iris",[.38,.33,.04,.04],2],["Right iris",[.58,.33,.04,.04],3],["Nose",[.46,.39,.08,.13],1],["Mouth",[.4,.53,.20,.055],1],["Unknown detail",[.1,.1,.05,.05],null]];
const mechanical=[["Housing",[.2,.35,.60,.60],null],["Cap",[.31,.11,.38,.26],0],["Control knob",[.4,.56,.2,.14],0],["Button",[.38,.77,.09,.08],0],["Button",[.53,.77,.09,.08],0]];
test("independent measured contours drive native profiles and paired semantic attachments across distinct subjects",()=>{
 for(const fixtureRows of [portrait,mechanical]){
  const {input,plan,sample}=fixture(fixtureRows),before=structuredClone(input),scene=localReimaginationPlan(plan,input,sample),recipe=compileReimaginationScene(scene,plan),native=evaluateFramedJSON(JSON.stringify(recipe));
  assert.deepEqual(input,before);assert.ok(native.nodes.every(n=>n.asset.report.valid));assert.ok(scene.parts.length>=5);
  const root=scene.parts.find(p=>p.parent===null);assert.equal(root.kind,"sweep");assert.ok(root.path.length>=7);assert.ok(new Set(root.scales.map(x=>x.toFixed(3))).size>4);
  assert.ok(scene.parts.filter(p=>p.kind==="sweep").length>=2);
  assert.ok(scene.parts.some(p=>p.position[2]>.05));assert.ok(scene.parts.filter(p=>p.parent).every(p=>scene.parts.some(q=>q.id===p.parent)));
  assert.ok(native.nodes.some(n=>Math.max(...n.asset.mesh.positions.map(v=>v[2]))-Math.min(...n.asset.mesh.positions.map(v=>v[2]))>.15));
  assert.equal(scene.unresolvedGroups.length,fixtureRows===portrait?1:0);
  if(fixtureRows===portrait){const byLabel=new Map(scene.parts.map(p=>[p.label,p]));assert.equal(byLabel.get("Left iris").parent,byLabel.get("Left eye").id);assert.equal(byLabel.get("Right iris").parent,byLabel.get("Right eye").id);}
  const report=reimaginationReport({plan,scene,origin:"local semantic reimagination",visibleLayers:input.layers.length,hiddenRegions:0,recipe});assert.equal(report.parts.length,plan.parts.length);
 }
});
test("disconnected, unavailable or ambiguous source evidence cannot invent structural completion",()=>{
 const {input,plan,sample}=fixture(portrait);const root=plan.parts.find(g=>g.name==="Coat");sample.contourMasks.get(root.id).rgba.fill(0);
 assert.throws(()=>localReimaginationPlan(plan,input,sample),/structural evidence/i);
 const generic=fixture([["Shape one",[.1,.1,.5,.5],null],["Shape two",[.2,.2,.5,.5],0]]);
 assert.throws(()=>localReimaginationPlan(generic.plan,generic.input,generic.sample),/structural evidence/i);
});
test("a group of separated silhouettes must not be turned into one inferred solid",()=>{
 const {input,plan,sample}=fixture(portrait),root=plan.parts.find(g=>g.name==="Coat"),m=sample.contourMasks.get(root.id);
 // A one-pixel horizontal break lies between the eleven profile stations.
 for(let x=0;x<m.w;x++)m.rgba[(197*m.w+x)*4+3]=0;
 assert.throws(()=>localReimaginationPlan(plan,input,sample),/structural evidence/i);
});
test("unnamed aligned separate volumes with uniquely supported repeated surface components produce an editable stacked structure",()=>{
 const {input,sample}=fixture(mechanical.map(([,b,parent],i)=>["Shape "+i,b,parent])),plan=localGeometryProductionPlan(input),scene=localReimaginationPlan(plan,input,sample),model=evaluateFramedJSON(JSON.stringify(compileReimaginationScene(scene,plan)));
 assert.match(scene.summary,/stacked structural interpretation/);assert.equal(scene.parts.length,5);assert.equal(scene.unresolvedGroups.length,0);assert.ok(model.nodes.every(n=>n.asset.report.valid));
 const root=scene.parts.find(p=>p.parent===null),upper=scene.parts.find(p=>p.label==="Upper structural volume");assert.equal(upper.parent,root.id);assert.equal(root.kind,"sweep");
});

test("artist directs an asymmetric structural interpretation with exact source groups and explicit attachments",()=>{
 const data=fixture(mechanical.map(([,b,parent],i)=>["Shape "+i,i===4?[.58,.67,.09,.08]:b,parent])),{input,plan,sample}=data;
 assert.throws(()=>localReimaginationPlan(plan,input,sample),/structural evidence/i);
 const ids=input.layers.map(l=>plan.parts.find(p=>p.members.includes(l.id)).id);
 const guide=ids.map((id,i)=>({id,role:i===0?"body":i===1?"upper":"surface",parent:i===0?null:ids[0]}));
 const before=structuredClone(input),scene=localReimaginationPlan(plan,input,sample,guide);
 assert.match(scene.summary,/Artist-directed/);assert.equal(scene.parts.length,5);assert.equal(scene.unresolvedGroups.length,0);assert.deepEqual(input,before);
 const root=scene.parts.find(p=>p.groupId===ids[0]);assert.ok(scene.parts.filter(p=>p!==root).every(p=>p.parent===root.id));
 assert.ok(evaluateFramedJSON(JSON.stringify(compileReimaginationScene(scene,plan))).nodes.every(n=>n.asset.report.valid));
 assert.throws(()=>localReimaginationPlan(plan,input,sample,guide.map((g,i)=>i===2?{...g,parent:ids[1]}:g)),/authored ownership/i);
 assert.throws(()=>localReimaginationPlan(plan,input,sample,guide.map((g,i)=>i===0?{...g,parent:ids[2]}:g)),/root/i);
 assert.throws(()=>localReimaginationPlan(plan,input,sample,guide.slice(1)),/root/i);
 assert.throws(()=>localReimaginationPlan(plan,input,sample,[...guide,guide[0]]),/repeated/i);
});
test("artist can intentionally construct a root and a surface attachment, leaving the rest unresolved",()=>{
 const {input,plan,sample}=fixture(mechanical);
 const root=plan.parts.find(p=>p.name==="Housing"),detail=plan.parts.find(p=>p.name==="Control knob");
 const scene=localReimaginationPlan(plan,input,sample,[{id:root.id,role:"body",parent:null},{id:detail.id,role:"surface",parent:root.id}]);
 assert.equal(scene.parts.length,2);assert.equal(scene.unresolvedGroups.length,3);
 assert.equal(scene.parts.find(p=>p.groupId===detail.id).parent,scene.parts.find(p=>p.groupId===root.id).id);
});
