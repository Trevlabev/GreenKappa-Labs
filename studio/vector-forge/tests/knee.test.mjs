import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {parseAnatomyUV,anatomyLandmarks,anatomyRegions,previewKnee} from "../anatomy-uv.mjs";
const src=readFileSync(new URL("../../asset-core/vendor/makehuman/base.obj",import.meta.url),"utf8"),mesh=parseAnatomyUV(src),j=anatomyLandmarks(src),b=anatomyRegions(mesh,j);
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const point=(m,i)=>Array.from(m.positions.subarray(3*i,3*i+3));
test("both knee preview hinges preserve UV, seams, opposite limb, rigid distal foot and face orientation",()=>{
 const backup=mesh.positions.slice();
 for(const side of ["l","r"]){
  const opposite=side==="l"?"r":"l";assert.equal(previewKnee(mesh,j,0,b,side),mesh);
  for(const a of [5,10,15,20,25,30]){
   const p=previewKnee(mesh,j,a,b,side),seams=new Map();let moved=0;
   assert.equal(p.uv,mesh.uv);assert.equal(p.indices,mesh.indices);
   for(let i=0;i<mesh.vertices;i++){const old=point(mesh,i).join(),now=point(p,i).join();if(seams.has(old))assert.equal(now,seams.get(old));seams.set(old,now);if(old!==now)moved++;}
   assert.ok(moved>0);
   for(const id of ["thigh","calf","foot"].flatMap(k=>b[opposite+"-"+k]))assert.deepEqual(point(p,id),point(mesh,id));
   for(let i=0;i<p.indices.length;i+=3){const normal=m=>{const [u,v,w]=Array.from(m.indices.slice(i,i+3),id=>point(m,id));return cross(sub(v,u),sub(w,u));};const u=normal(mesh),v=normal(p);if(Math.hypot(...u)>1e-10)assert.ok(dot(u,v)>0,side+" "+a+" face "+i);}
   const ids=b[side+"-foot"],distance=m=>Math.hypot(...sub(point(m,ids[0]),point(m,ids.at(-1))));assert.ok(Math.abs(distance(mesh)-distance(p))<1e-5);
  }
 }
 assert.deepEqual(mesh.positions,backup);
});
