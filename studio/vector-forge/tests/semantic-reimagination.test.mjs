import test from "node:test";
import assert from "node:assert/strict";
import {localGeometryProductionPlan,validateGeometryProductionReport} from "../geometry-production-plan.mjs";
import {localReimaginationPlan,compileReimaginationScene,validateReimaginationScene,reimaginationReport,buildReimaginationRequest,readReimaginationResponse} from "../semantic-reimagination.mjs";
import {compileAssemblyStudy} from "../procedural-assembly.mjs";
import {evaluateFramedJSON,rotate} from "../frames.mjs";
const source=names=>({layers:names.map(([name,bounds],i)=>({id:"a"+i,name,kind:"vector",bounds,role:"base",owner:"g"+i,ownerName:name,parentOwner:null,locked:false})),proposals:[],metadataConsent:false,includePreview:false,image:null});
const mimic=source([["Lower chest",[.15,.55,.65,.3]],["Open jaw mouth",[.15,.3,.65,.35]],["Tilted chest lid",[.12,.06,.7,.24]],["Gleaming eye",[.32,.36,.3,.23]],["Flicking tongue",[.42,.51,.5,.2]],["Front claws",[.08,.75,.76,.2]],["Twenty-sided die",[.78,.36,.15,.15]],["Compass crest",[.4,.16,.15,.16]],["Spark trails",[.92,.33,.05,.08]]]);
test("semantic reimagining creates a hollow articulated subject, not silhouette relief",()=>{
 const before=structuredClone(mimic),plan=localGeometryProductionPlan(mimic),scene=localReimaginationPlan(plan,mimic);
 assert.deepEqual(mimic,before);assert.equal(scene.unresolvedGroups.length,0);
 const recipe=compileReimaginationScene(scene,plan,{width:.8}),rest=evaluateFramedJSON(JSON.stringify(recipe)),model=compileAssemblyStudy(JSON.stringify(recipe));
 assert.ok(rest.nodes.length>=20&&rest.nodes.length<=32);assert.ok(rest.nodes.every(n=>n.asset.report.valid));assert.ok(!rest.nodes.some(n=>n.asset.recipe.family.startsWith("artwork-")));
 for(const name of ["semantic-open-box","semantic-vault","semantic-ellipsoid","semantic-icosahedron"])assert.ok(rest.nodes.some(n=>n.asset.recipe.family===name),name);
 const root=rest.nodes.find(n=>n.parent===null),lid=rest.nodes.find(n=>n.label==="Hinged arched lid");
 assert.ok(lid&&lid.parent===root.id&&Math.abs(lid.worldRotation[0])>.25);assert.ok(rest.nodes.find(n=>n.label==="Curled tongue").asset.mesh.positions.some(p=>Math.abs(p[2])>.12));
 assert.ok(model.glb.length>30000);assert.ok(model.asset.mesh.positions.reduce((a,v)=>Math.max(a,v[2]),-Infinity)-model.asset.mesh.positions.reduce((a,v)=>Math.min(a,v[2]),Infinity)>.4);
});
test("unrecognized ambiguous artwork refuses a fabricated local semantic model",()=>{
 const input=source([["shape one",[.1,.1,.3,.3]],["shape two",[.6,.6,.3,.3]]]);assert.throws(()=>localReimaginationPlan(localGeometryProductionPlan(input),input),/structural evidence/i);
});
test("bounded scene contract rejects unaccounted, unknown, cyclic or oversized components",()=>{
 const plan=localGeometryProductionPlan(mimic),scene=localReimaginationPlan(plan,mimic);
 assert.deepEqual(validateReimaginationScene(scene,plan),scene);
 for(const modify of [s=>s.parts[0].groupId="invented",s=>s.parts[0].parent=s.parts[0].id,s=>s.parts[0].dimensions=[999,1,1],s=>s.parts=s.parts.filter(p=>p.groupId!==plan.parts.find(p=>p.name==="Gleaming eye").id),s=>s.parts.push({...s.parts[0]})]){
  const bad=structuredClone(scene);modify(bad);assert.throws(()=>validateReimaginationScene(bad,plan));
 }
});

test("second independent botanical composition has varied true depth and reusable source-bound branch joints",()=>{
 const input=source([["Central stem",[.45,.05,.12,.9]],["Left branch",[.12,.3,.4,.2]],["Crown frond",[.42,.08,.22,.24]],["Right leaves",[.5,.4,.38,.25]]]),plan=localGeometryProductionPlan(input),scene=localReimaginationPlan(plan,input);
 const recipe=compileReimaginationScene(scene,plan,{width:.8}),rest=evaluateFramedJSON(JSON.stringify(recipe));
 assert.equal(recipe.parts.length,4);assert.equal(scene.unresolvedGroups.length,0);assert.ok(rest.nodes.every(x=>x.asset.report.valid));assert.ok(rest.nodes.slice(1).every(x=>x.parent==="stem"));
 const report=reimaginationReport({plan,scene,origin:"local semantic reimagination",visibleLayers:input.layers.length,hiddenRegions:0,recipe});
 assert.deepEqual(validateGeometryProductionReport(report,recipe),report);assert.deepEqual(validateGeometryProductionReport(report,{format:"inklith.geometry-motion",recipe}),report);
 const altered=structuredClone(recipe);altered.parts[1].offset[0]+=.01;assert.throws(()=>validateGeometryProductionReport(report,altered),/mismatched/);
});
test("AI interpretation stays one consent-bound plan, strict response exact source partition",()=>{
 const input={...mimic,metadataConsent:true},plan=localGeometryProductionPlan(input),scene=localReimaginationPlan(plan,input),request=buildReimaginationRequest(input);
 assert.equal(request.store,false);assert.equal(request.input[1].content.length,1);assert.throws(()=>buildReimaginationRequest({...input,metadataConsent:false}),/consent/);
 const response={status:"completed",output:[{type:"message",content:[{type:"output_text",text:JSON.stringify({plan,scene})}]}]};
 assert.deepEqual(readReimaginationResponse(response,input),{plan,scene});assert.throws(()=>readReimaginationResponse({...response,status:"incomplete"},input),/complete/);
});
