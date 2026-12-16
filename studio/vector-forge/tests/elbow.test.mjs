import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {parseAnatomyUV,anatomyLandmarks,anatomyRegions,previewLeftElbow} from "../anatomy-uv.mjs";
const src=readFileSync(new URL("../../asset-core/vendor/makehuman/base.obj",import.meta.url),"utf8");
const mesh=parseAnatomyUV(src),j=anatomyLandmarks(src),b=anatomyRegions(mesh,j);
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const point=(m,i)=>Array.from(m.positions.subarray(3*i,3*i+3));
const pose=a=>previewLeftElbow(mesh,j,a,b);
test("native left elbow preserves rest, seams, UV, orientation and rigid hand",()=>{
 const backup=mesh.positions.slice();
 for(const a of [-1,31,NaN,Infinity])assert.throws(()=>pose(a));
 assert.equal(pose(0),mesh);
 for(const a of [5,10,15,20,25,30]){
  const m=pose(a),seen=new Map();
  assert.equal(m.uv,mesh.uv);assert.equal(m.indices,mesh.indices);
  let min=1,moved=0;
  for(let i=0;i<mesh.vertices;i++){
   const k=point(mesh,i).join(),p=point(m,i);
   if(seen.has(k))assert.deepEqual(p,seen.get(k));
   seen.set(k,p);
   if(p.join()!==k)moved++;
  }
  for(const i of b["r-hand"])assert.deepEqual(point(m,i),point(mesh,i));
  for(let i=0;i<m.indices.length;i+=3){
   const normal=model=>{
    const [p,q,r]=Array.from(m.indices.slice(i,i+3),id=>point(model,id));
    return cross(sub(q,p),sub(r,p));
   };
   const u=normal(mesh),v=normal(m);
   if(Math.hypot(...u)>1e-10)min=Math.min(min,dot(u,v)/(Math.hypot(...u)*Math.hypot(...v)));
  }
  const ids=b["l-hand"],distance=model=>Math.hypot(...sub(point(model,ids[0]),point(model,ids.at(-1))));
  assert.ok(Math.abs(distance(m)-distance(mesh))<1e-5);
  console.log({a,min,moved});assert.ok(min>0&&moved>0);
 }
 assert.deepEqual(mesh.positions,backup);
});
