import test from "node:test";
import assert from "node:assert/strict";
import {localGeometryProductionPlan} from "../geometry-production-plan.mjs";
import {localReimaginationPlan,compileReimaginationScene,localReimaginationMaterial} from "../semantic-reimagination.mjs";
import {evaluateFramedJSON,framedRecipeText,scaleFramedSweep} from "../frames.mjs";
function fixture(mode="branch"){
 const w=160,h=160,paths=[[[76,141],[79,116],[80,82],[69,53],[35,18]],[[80,82],[100,65],[126,25]]];
 if(mode==="crossing")paths.push([[80,82],[40,95],[17,125]]);
 if(mode==="two-junctions"||mode==="three-junctions")paths.push([[79,116],[45,108],[21,83]]);
 if(mode==="three-junctions")paths.push([[69,53],[70,32],[72,8]]);
 if(mode==="loop")paths.push([[35,18],[80,8],[126,25]]);
 if(mode==="disjoint")paths[1]=[[104,55],[126,25]];
 const rgba=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let d=Infinity;for(const [idx,path] of paths.entries())for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x+.5-a[0])*dx+(y+.5-a[1])*dy)/(dx*dx+dy*dy)));d=Math.min(d,Math.hypot(x+.5-a[0]-t*dx,y+.5-a[1]-t*dy)/(idx===0?1:.78));}if(d<6)rgba.set([60+Math.floor(y/2),125,86,255],(y*w+x)*4);}
 const input={layers:[{id:"a0",name:"Shape 1",kind:"vector",bounds:[.15,.01,.72,.94],role:"base",owner:null,ownerName:null,parentOwner:null,locked:false}],proposals:[],metadataConsent:false,includePreview:false,image:null},plan=localGeometryProductionPlan(input),sample={w,h,contourMasks:new Map([[plan.parts[0].id,{w,h,rgba}]])};return {input,plan,sample};
}
test("one observed fork becomes an editable primary sweep with independent attached branches",()=>{
 const {input,plan,sample}=fixture(),before=structuredClone(input);
 const scene=localReimaginationPlan(plan,input,sample);
 assert.match(scene.summary,/branch junction/);
 assert.equal(scene.parts.length,3);
 assert.equal(scene.unresolvedGroups.length,0);
 assert.ok(scene.parts.every(p=>p.groupId===plan.parts[0].id&&p.kind==="sweep"));
 const [root,child]=scene.parts;assert.equal(root.parent,null);assert.equal(child.parent,root.id);
 assert.ok(root.path.length>=5&&child.path.length>=3);
 assert.ok(root.scales[0]<.4&&scene.parts.slice(1).every(p=>p.scales.at(-1)<.4), "keep measured distal tips rounded instead of leaving cut caps");
 const native=evaluateFramedJSON(JSON.stringify(compileReimaginationScene(scene,plan,{surfaceColors:localReimaginationMaterial(scene,plan,input,sample)})));
 assert.ok(native.nodes.every(n=>n.asset.report.valid&&n.asset.mesh.vertexColors?.length>80));
 assert.deepEqual(input,before);
});
test("unobserved connections and loops never become an invented branch",()=>{
 for(const mode of ["loop","disjoint","crossing"]){const {input,plan,sample}=fixture(mode);assert.throws(()=>localReimaginationPlan(plan,input,sample),/structural evidence/i);}
});
test("a single source shape can request bounded contour evidence",()=>{
 const {input,plan}=fixture();assert.throws(()=>localReimaginationPlan(plan,input),e=>e.code==="CONTOUR_EVIDENCE_REQUIRED");
});

test("two measured three-way junctions become a noncoplanar hierarchy of five editable sweeps",()=>{
 const {input,plan,sample}=fixture("two-junctions"),before=structuredClone(input);
 const scene=localReimaginationPlan(plan,input,sample);
 assert.match(scene.summary,/2 measured branch junctions/);
 assert.equal(scene.parts.length,5);assert.equal(scene.unresolvedGroups.length,0);
 assert.ok(scene.parts.every(p=>p.groupId===plan.parts[0].id&&p.kind==="sweep"));
 const parents=new Map(scene.parts.map(p=>[p.id,p]));
 assert.ok(scene.parts.some(p=>p.path.some(q=>Math.abs(q[2])>.025)),"creative depth must be real, not only tube thickness");
 assert.ok(scene.parts.some(p=>p.parent&&parents.get(p.parent)?.parent),"at least one branch belongs to an attached parent");
 for(const p of scene.parts.filter(p=>p.parent)){
  const parent=parents.get(p.parent),endpoint=parent.path.at(-1).map((x,k)=>x+parent.position[k]);
  assert.ok(Math.hypot(...p.position.map((x,k)=>x-endpoint[k]))<1e-8,"child pivot is exactly at observed parent junction");
 }
 const native=evaluateFramedJSON(JSON.stringify(compileReimaginationScene(scene,plan,{surfaceColors:localReimaginationMaterial(scene,plan,input,sample)})));
 assert.ok(native.nodes.every(n=>n.asset.report.valid&&n.asset.mesh.vertexColors?.length>80));
 assert.deepEqual(input,before);
});

test("three separated junctions yield seven linked branches rather than disconnected slabs",()=>{
 const {input,plan,sample}=fixture("three-junctions");
 const scene=localReimaginationPlan(plan,input,sample);
 assert.match(scene.summary,/3 measured branch junctions/);assert.equal(scene.parts.length,7);
 const groups=new Set(scene.parts.map(p=>p.groupId));assert.equal(groups.size,1);
 const recipe=compileReimaginationScene(scene,plan,{surfaceColors:localReimaginationMaterial(scene,plan,input,sample)});
 const formatted=framedRecipeText(recipe),native=evaluateFramedJSON(formatted);
 assert.ok(native.nodes.every(n=>n.asset.report.valid));
 assert.equal(scene.parts.filter(p=>p.parent===null).length,1);
 assert.ok(formatted.length<=200000);
 assert.deepEqual(JSON.parse(formatted),recipe);
 // Dense native color arrays can cross the pretty-only limit even when
 // the compact source is valid. Reuse actual validated sweep parts.
 const dense=structuredClone(recipe),leaf=dense.parts.find(p=>!dense.parts.some(c=>c.parent===p.id));
 for(let i=0;JSON.stringify(dense,null,2).length<=200000&&i<8;i++){
  const extra=structuredClone(leaf);extra.id="extra-"+i;extra.offset[0]+=.01*(i+1);dense.parts.push(extra);
 }
 assert.ok(JSON.stringify(dense,null,2).length>200000,"fixture crosses the pretty whitespace budget");
 const denseText=framedRecipeText(dense);
 assert.equal(denseText,JSON.stringify(dense),"valid compact recipe is used without enlarging the validation budget");
 assert.equal(evaluateFramedJSON(denseText).nodes.length,dense.parts.length);
});

test("an exact linked station follows a sweep resize, but explicit off-axis offsets remain unchanged",()=>{
 const {input,plan,sample}=fixture("two-junctions"),scene=localReimaginationPlan(plan,input,sample);
 const recipe=compileReimaginationScene(scene,plan,{surfaceColors:localReimaginationMaterial(scene,plan,input,sample)}),before=structuredClone(recipe);
 const parent=recipe.parts.find(p=>p.parent&&recipe.parts.some(c=>c.parent===p.id)),children=recipe.parts.filter(p=>p.parent===parent.id);
 const originalChild=structuredClone(children[1]);children[1].offset[0]+=.012;const offAxis=children[1].offset.slice();
 // Re-open parent/child world positions from actual evaluated geometry.
 const old=evaluateFramedJSON(framedRecipeText(recipe));scaleFramedSweep(recipe,parent.id,100,115,130);
 assert.deepEqual(children[1].offset,offAxis);
 const next=evaluateFramedJSON(framedRecipeText(recipe)),newParent=next.nodes.find(n=>n.id===parent.id),newChild=next.nodes.find(n=>n.id===children[0].id);
 const endpoint=parent.sweep.path.at(-1).map((v,i)=>v+newParent.worldTranslation[i]);
 assert.ok(Math.hypot(...newChild.worldTranslation.map((v,i)=>v-endpoint[i]))<1e-8);
 assert.notDeepEqual(newChild.worldTranslation,old.nodes.find(n=>n.id===children[0].id).worldTranslation);
 assert.deepEqual(parent.sweep.vertexColors,before.parts.find(p=>p.id===parent.id).sweep.vertexColors);
 assert.deepEqual(recipe.parts.find(p=>p.parent===null),before.parts.find(p=>p.parent===null));
 assert.deepEqual(children[1].sweep,originalChild.sweep);
 assert.throws(()=>framedRecipeText({x:"x".repeat(200000)}),/recipe byte budget/);
});
