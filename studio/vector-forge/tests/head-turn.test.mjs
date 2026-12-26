import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {parseAnatomyUV,anatomyLandmarks,anatomyRegions,previewHeadTurn} from "../anatomy-uv.mjs";
const src=readFileSync(new URL("../../asset-core/vendor/makehuman/base.obj",import.meta.url),"utf8"),mesh=parseAnatomyUV(src),j=anatomyLandmarks(src),b=anatomyRegions(mesh,j);
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const point=(m,i)=>Array.from(m.positions.subarray(3*i,3*i+3));
test("native cervical rotation keeps full mesh, seam identities, UV and positive face orientation",()=>{
 const backup=mesh.positions.slice();assert.equal(previewHeadTurn(mesh,j,0),mesh);
 for(const degrees of [-30,-15,15,30]){
  const p=previewHeadTurn(mesh,j,degrees),seams=new Map();let moved=0;
  assert.equal(p.uv,mesh.uv);assert.equal(p.indices,mesh.indices);
  for(let i=0;i<mesh.vertices;i++){const old=point(mesh,i).join(),now=point(p,i).join();if(seams.has(old))assert.equal(now,seams.get(old));seams.set(old,now);if(old!==now)moved++;}
  assert.ok(moved>200);
  for(const id of [...b["l-hand"],...b["r-hand"],...b["l-foot"],...b["r-foot"]])assert.deepEqual(point(mesh,id),point(p,id));
  for(let i=0;i<p.indices.length;i+=3){const normal=m=>{const [u,v,w]=Array.from(m.indices.slice(i,i+3),id=>point(m,id));return cross(sub(v,u),sub(w,u));};const u=normal(mesh),v=normal(p);if(Math.hypot(...u)>1e-10)assert.ok(dot(u,v)>0,degrees+" face "+i);}
 }
 assert.deepEqual(mesh.positions,backup);
});
