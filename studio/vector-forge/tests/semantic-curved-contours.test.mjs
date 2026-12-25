import test from "node:test";
import assert from "node:assert/strict";
import {localGeometryProductionPlan} from "../geometry-production-plan.mjs";
import {localReimaginationPlan,compileReimaginationScene,localReimaginationMaterial} from "../semantic-reimagination.mjs";
import {evaluateFramedJSON} from "../frames.mjs";
function fixture(disconnected=false){
 const w=200,h=200,paths=[[[30,170],[48,138],[60,108],[54,79],[73,50],[104,28]],[[54,79],[37,61],[22,32]],[[60,108],[90,107],[120,92],[140,65]],[[155,152],[176,168]]],radii=[8,3.5,4,3],colors=[[34,104,89],[210,149,73],[70,157,147],[180,80,70]];
 const masks=paths.map((path,k)=>{const rgba=new Uint8ClampedArray(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let d=Infinity;for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x+.5-a[0])*dx+(y+.5-a[1])*dy)/(dx*dx+dy*dy)));d=Math.min(d,Math.hypot(x+.5-a[0]-t*dx,y+.5-a[1]-t*dy));}if(d<=radii[k]&&!(disconnected&&k===1&&y>60))rgba.set([...colors[k],255],(y*w+x)*4);}
  return {w,h,rgba};
 });
 const layers=masks.map((m,i)=>{let x0=w,y0=h,x1=0,y1=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(m.rgba[(y*w+x)*4+3]){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}return {id:"a"+i,name:"Shape "+i,kind:"vector",bounds:[x0/w,y0/h,(x1-x0+1)/w,(y1-y0+1)/h],role:"base",owner:null,ownerName:null,parentOwner:null,locked:false};});
 const input={layers,proposals:[],metadataConsent:false,includePreview:false,image:null},plan=localGeometryProductionPlan(input),sample={w,h,contourMasks:new Map(plan.parts.map(p=>[p.id,masks[Number(p.members[0].slice(1))]]))};
 return {input,plan,sample};
}
test("unnamed curved source with two independent attached branches forms a native articulated assembly",()=>{
 const {input,plan,sample}=fixture(),before=structuredClone(input),scene=localReimaginationPlan(plan,input,sample);
 assert.match(scene.summary,/curved structural interpretation/);
 assert.equal(scene.parts.length,3);assert.equal(scene.unresolvedGroups.length,1);
 assert.ok(scene.parts.every(p=>p.kind==="sweep"&&p.path.length>=6));
 const root=scene.parts.find(p=>!p.parent);assert.equal(root.groupId,plan.parts.find(p=>p.members.includes("a0")).id);
 assert.ok(scene.parts.filter(p=>p.parent).every(p=>p.parent===root.id&&p.pivot.every(x=>x===0)));
 assert.ok(new Set(root.path.map(p=>p[0].toFixed(2))).size>4);
 const recipe=compileReimaginationScene(scene,plan),model=evaluateFramedJSON(JSON.stringify(recipe));
 assert.ok(recipe.parts.find(p=>p.id===root.id).sweep.path.length>root.path.length,"Native curved sweep should smooth ordered source joints, not retain a visible polygonal backbone");
 assert.ok(model.nodes.every(n=>n.asset.report.valid));assert.deepEqual(input,before);
});
test("disconnected or undercorroborated branches cannot certify an automatic curved subject",()=>{
 const {input,plan,sample}=fixture(true);
 assert.throws(()=>localReimaginationPlan(plan,input,sample),/structural evidence/i);
});

test("curved native front material follows the exact isolated source rather than flattening it to the dominant pigment",()=>{
 const {input,plan,sample}=fixture(),root=plan.parts.find(g=>g.members.includes("a0")),mask=sample.contourMasks.get(root.id);
 for(let y=0;y<mask.h;y++)for(let x=0;x<mask.w;x++){const k=(y*mask.w+x)*4;if(mask.rgba[k+3]&&y<90)mask.rgba.set([180,165,80],k);}
 const scene=localReimaginationPlan(plan,input,sample),p=scene.parts.find(p=>p.groupId===root.id),colors=localReimaginationMaterial(scene,plan,input,sample);
 assert.ok(colors?.[p.id]?.length>100);
 assert.ok(colors[p.id].some(c=>c[0]>.60));assert.ok(colors[p.id].some(c=>c[0]<.22));
 const native=evaluateFramedJSON(JSON.stringify(compileReimaginationScene(scene,plan,{surfaceColors:colors})));
 assert.equal(native.nodes.find(n=>n.id===p.id).asset.mesh.vertexColors.length,colors[p.id].length);
});
