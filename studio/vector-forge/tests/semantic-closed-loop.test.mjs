import test from "node:test";
import assert from "node:assert/strict";
import {localGeometryProductionPlan} from "../geometry-production-plan.mjs";
import {localReimaginationPlan,compileReimaginationScene,localReimaginationMaterial} from "../semantic-reimagination.mjs";
import {evaluateFramedJSON,framedRecipeText,scaleFramedSweep,exportAssembly} from "../frames.mjs";
function fixture(mode="pendant"){
 const w=180,h=180,rgba=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let dx=x+.5-90,dy=y+.5-90;if(mode==="rotated")[dx,dy]=[dy,-dx];
  const r=Math.hypot(dx,dy),a=Math.atan2(dy,dx),axis=1/Math.hypot(Math.cos(a)/59,Math.sin(a)/69),radius=axis*(1+.075*Math.cos(3*a)),half=7+1.6*Math.sin(a)+1.2*Math.cos(2*a);
  let on=Math.abs(r-radius)<half;
  if(mode==="open"&&Math.abs(a)<.32)on=false;
  if(mode==="spur"&&Math.abs(dx)<6&&dy>0&&dy<170)on=true;
  if(mode==="solid")on=r<radius+half;
  if(mode==="disjoint"&&Math.hypot(dx-3,dy-6)<5)on=true;
  if(on)rgba.set([170+Math.floor(35*Math.cos(a)),105+Math.floor(26*Math.sin(a)),65+Math.floor(25*Math.cos(2*a)),255],4*(y*w+x));
 }
 const input={layers:[{id:"shape",name:"Shape 1",kind:"vector",bounds:[.10,.06,.80,.88],role:"base",owner:null,ownerName:null,parentOwner:null,locked:false}],proposals:[],metadataConsent:false,includePreview:false,image:null};
 const plan=localGeometryProductionPlan(input),sample={w,h,contourMasks:new Map([[plan.parts[0].id,{w,h,rgba}]])};return {input,plan,sample};
}
for(const mode of ["pendant","rotated"])test("measured closed ornamental loop "+mode+" conserves negative space and editable volume",()=>{
 const {input,plan,sample}=fixture(mode),before=structuredClone(input),scene=localReimaginationPlan(plan,input,sample);
 assert.match(scene.summary,/closed.*loop/i);assert.equal(scene.parts.length,1);assert.equal(scene.unresolvedGroups.length,0);
 assert.equal(scene.parts[0].kind,"loop");assert.ok(scene.parts[0].path.some(v=>Math.abs(v[2])>.02));
 const recipe=compileReimaginationScene(scene,plan,{surfaceColors:localReimaginationMaterial(scene,plan,input,sample)});
 const part=recipe.parts[0];assert.equal(part.sweep.closed,true);
 const native=evaluateFramedJSON(framedRecipeText(recipe)),mesh=native.nodes[0].asset.mesh;
 assert.ok(native.nodes[0].asset.report.valid);assert.ok(mesh.vertexColors.length===mesh.positions.length);
 const edges=new Set(mesh.faces.flatMap(f=>f.map((v,i)=>[v,f[(i+1)%3]].sort((a,b)=>a-b).join(":"))));
 assert.equal(mesh.positions.length-edges.size+mesh.faces.length,0,"closed single-hole tube has Euler characteristic zero");
 assert.ok(new Set(mesh.vertexColors.map(v=>v.join(','))).size>20);assert.deepEqual(input,before);
 const glb=exportAssembly(native);assert.equal(glb[0],0x67);
 scaleFramedSweep(recipe,part.id,90,110,130);const changed=evaluateFramedJSON(framedRecipeText(recipe));
 assert.ok(changed.nodes[0].asset.report.valid);assert.notDeepEqual(exportAssembly(changed),glb);assert.equal(recipe.parts[0].sweep.closed,true);
 assert.deepEqual(changed.nodes[0].asset.mesh.vertexColors,mesh.vertexColors);
});
test("open, solid, spur and disconnected shapes do not gain an invented loop",()=>{
 for(const mode of ["open","solid","spur","disjoint"]){const {input,plan,sample}=fixture(mode);assert.throws(()=>localReimaginationPlan(plan,input,sample),/structural evidence/i);}
});
test("closed source refuses a duplicated seam, crossed order, collapsed hole, or extreme depth",()=>{
 const {input,plan,sample}=fixture(),scene=localReimaginationPlan(plan,input,sample),base=compileReimaginationScene(scene,plan);
 for(const change of [
  s=>{s.path.push(s.path[0].slice());s.scales.push(s.scales[0]);},
  s=>{[s.path[4],s.path[18]]=[s.path[18],s.path[4]];},
  s=>{s.profile=s.profile.map(p=>p.map(v=>v*15));},
  s=>{s.path[3][2]+=1;},
  s=>{s.closed="true";}
 ]){
  const recipe=structuredClone(base);change(recipe.parts[0].sweep);assert.throws(()=>evaluateFramedJSON(framedRecipeText(recipe)),/closed|clearance|direction|profile|winding|sweep|budget/i);
 }
});
