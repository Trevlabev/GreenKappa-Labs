import test from "node:test";
import assert from "node:assert/strict";
import {localGeometryProductionPlan,validateGeometryProductionReport} from "../geometry-production-plan.mjs";
import {localReimaginationPlan,localReimaginationMaterial,compileReimaginationScene,validateReimaginationScene,reimaginationReport,buildReimaginationRequest,readReimaginationResponse} from "../semantic-reimagination.mjs";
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

test("actual authored fern branch evidence constructs a connected trunk, multiple rachises and paired spatial leaflets",()=>{
 const input={layers:[
 {name:"Curving ornamental root",bounds:[.48,.74,.04,.23],owner:"root",ownerName:"Curving ornamental root",parentOwner:null},
 ...["Left","Right","Crown"].flatMap((side,i)=>{
 const bounds=[[.15,.24,.36,.52],[.5,.27,.36,.49],[.43,.1,.13,.67]][i],owner="branch-"+i,ownerName=side+" frond rachis";
 return [{name:ownerName,bounds,owner,ownerName,parentOwner:"root"},...Array.from({length:6},(_,j)=>({name:side+" frond pinna "+(j+1)+" "+(j%2?"left":"right"),bounds:[bounds[0]+bounds[2]*(j/7),bounds[1]+bounds[3]*(j/7),.085,.12],owner,ownerName,parentOwner:"root"}))]})
 ].map((l,i)=>({...l,id:"a"+i,kind:"vector",role:"base",locked:false})),proposals:[],metadataConsent:false,includePreview:false,image:null};
 const plan=localGeometryProductionPlan(input),scene=localReimaginationPlan(plan,input);
 assert.equal(scene.unresolvedGroups.length,0);const root=scene.parts.find(x=>x.parent===null),branches=scene.parts.filter(x=>x.parent===root.id&&/rachis/i.test(x.label));
 assert.equal(branches.length,3);assert.ok(scene.parts.length>=20);const tip=root.path.at(-1).map((p,i)=>p+root.position[i]);for(const b of branches){assert.deepEqual(b.position,tip);assert.ok(b.path.some(p=>Math.abs(p[2])>.04));const leaves=scene.parts.filter(x=>x.parent===b.id);assert.ok(leaves.length>=5);for(const leaf of leaves){const closest=Math.min(...b.path.map(p=>Math.hypot(...p.map((v,i)=>v+b.position[i]-leaf.position[i]))));assert.ok(closest<1e-8,"every leaf must root on its rachis path");}}
 const recipe=compileReimaginationScene(scene,plan),native=evaluateFramedJSON(JSON.stringify(recipe));assert.equal(native.nodes.length,scene.parts.length);assert.ok(native.nodes.every(x=>x.asset.report.valid));
});

const beetle=source([["Scarab abdomen",[.35,.28,.3,.64]],["Embossed shield",[.32,.16,.36,.2]],["Scarab head",[.40,.07,.2,.14]],["left sculpted wing case",[.35,.33,.145,.55]],["right sculpted wing case",[.505,.33,.145,.55]],...["left","right"].flatMap((s,i)=>[0,1,2].map(j=>[s+" articulated femur "+(j+1),[i?.61:.12,.35+j*.17,.25,.15]])),["left curved antenna",[.28,.01,.17,.14]],["right curved antenna",[.55,.01,.17,.14]]]);
test("named beetle evidence creates dimensional shell and separate six articulated limbs without invented ownership",()=>{
 const plan=localGeometryProductionPlan(beetle),scene=localReimaginationPlan(plan,beetle);assert.equal(scene.unresolvedGroups.length,0);const native=evaluateFramedJSON(JSON.stringify(compileReimaginationScene(scene,plan)));assert.equal(scene.parts.filter(x=>/femur/i.test(x.label)).length,6);assert.equal(scene.parts.filter(x=>/tibia/i.test(x.label)).length,6);assert.equal(scene.parts.filter(x=>/wing case/i.test(x.label)).length,2);assert.ok(native.nodes.every(x=>x.asset.report.valid));assert.ok(native.nodes.find(x=>x.id==="abdomen").asset.mesh.positions.some(p=>Math.abs(p[2])>.09));
 for(const leg of scene.parts.filter(x=>/tibia/i.test(x.label))){const femur=scene.parts.find(x=>x.id===leg.parent);assert.ok(femur);assert.deepEqual(leg.position,femur.path.at(-1).map((x,i)=>x+femur.position[i]));}
});

test("ordered repeated anatomical landmarks produce an independent dimensional body and articulated fins",()=>{
 const body={name:"Koi body",bounds:[.32,.12,.42,.65],owner:"body",ownerName:"Koi body",parentOwner:null};
 const rows=Array.from({length:7},(_,j)=>[-1,0,1].map((k)=>({name:"Scale plate "+(j+1)+"."+(k+2),bounds:[.35+.12*Math.sin(j*.66)+k*.04,.20+j*.075,.035,.035],owner:"body",ownerName:"Koi body",parentOwner:null}))).flat();
 const other=[["left eye",[.32,.13,.03,.04],"body","Koi body"],["right eye",[.44,.13,.03,.04],"body","Koi body"],["Flowing tail fin",[.28,.72,.22,.19],"tail","Flowing tail fin"],["left pectoral fin",[.15,.27,.24,.15],"left-fin","left pectoral fin"],["right pectoral fin",[.52,.30,.23,.17],"right-fin","right pectoral fin"],["Curling water ribbon",[.08,.30,.1,.35],"ribbon","Curling water ribbon"]].map(([name,bounds,owner,ownerName])=>({name,bounds,owner,ownerName,parentOwner:owner==="body"||owner==="ribbon"?null:"body"}));
 const input={layers:[body,...rows,...other].map((l,i)=>({...l,id:"ax-"+i,kind:"vector",role:"base",locked:false})),proposals:[],metadataConsent:false,includePreview:false,image:null};
 const copy=structuredClone(input),plan=localGeometryProductionPlan(input),scene=localReimaginationPlan(plan,input);
 const root=scene.parts.find(x=>x.id==="axial-body");
 assert.ok(scene.parts.filter(x=>x.id.startsWith("axial-fin-")).every(x=>x.kind==="fin"));
 assert.ok(root&&root.kind==="sweep"&&root.path.length>=6);assert.ok(root.path.some(p=>Math.abs(p[2])>.04));assert.ok(root.scales.at(-1)<root.scales[3]);assert.ok(scene.parts.some(p=>p.label.includes("pectoral fin")));
 const recipe=compileReimaginationScene(scene,plan),native=evaluateFramedJSON(JSON.stringify(recipe));assert.ok(native.nodes.every(n=>n.asset.report.valid));assert.deepEqual(input,copy);
 for(const fin of scene.parts.filter(p=>p.id.startsWith("axial-fin-")))assert.ok(root.path.some(q=>Math.hypot(...q.map((x,i)=>x+root.position[i]-fin.position[i]))<1e-8));
 const rgba=new Uint8ClampedArray(100*100*4);for(let j=0;j<rgba.length;j+=4){rgba[j]=80;rgba[j+1]=120;rgba[j+2]=190;rgba[j+3]=255;}
 const field=localReimaginationMaterial(scene,plan,input,{rgba,w:100,h:100}),painted=compileReimaginationScene(scene,plan,{surfaceColors:field}),colored=evaluateFramedJSON(JSON.stringify(painted)).nodes.find(n=>n.id==="axial-body");
 assert.deepEqual(colored.asset.mesh.vertexColors,field["axial-body"]);assert.ok(new Set(colored.asset.mesh.vertexColors.map(c=>c.join(","))).size>1);
 const broken=structuredClone(painted);broken.parts.find(p=>p.id==="axial-body").sweep.vertexColors.pop();assert.throws(()=>evaluateFramedJSON(JSON.stringify(broken)),/vertex colors/);
 assert.equal(scene.unresolvedGroups.length,0);
});
