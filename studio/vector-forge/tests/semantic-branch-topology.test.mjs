import test from "node:test";
import assert from "node:assert/strict";
import {localGeometryProductionPlan} from "../geometry-production-plan.mjs";
import {localReimaginationPlan,compileReimaginationScene,localReimaginationMaterial} from "../semantic-reimagination.mjs";
import {evaluateFramedJSON} from "../frames.mjs";
function fixture(mode="branch"){
 const w=160,h=160,paths=[[[76,141],[79,116],[80,82],[69,53],[35,18]],[[80,82],[100,65],[126,25]]];
 if(mode==="crossing")paths.push([[80,82],[40,95],[17,125]]);
 if(mode==="two-junctions")paths.push([[79,116],[45,108],[21,83]]);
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
 for(const mode of ["loop","disjoint","two-junctions","crossing"]){const {input,plan,sample}=fixture(mode);assert.throws(()=>localReimaginationPlan(plan,input,sample),/structural evidence/i);}
});
test("a single source shape can request bounded contour evidence",()=>{
 const {input,plan}=fixture();assert.throws(()=>localReimaginationPlan(plan,input),e=>e.code==="CONTOUR_EVIDENCE_REQUIRED");
});
