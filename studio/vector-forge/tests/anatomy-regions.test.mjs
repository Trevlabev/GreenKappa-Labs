import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {parseAnatomyUV,REGION_NAMES,anatomyLandmarks,anatomyRegions,regionMesh,uvContains,regionAnchor,pickAnatomyUV,drawNativeDecals,validateNativeLayout} from "../anatomy-uv.mjs";
const source=readFileSync(new URL("../../asset-core/vendor/makehuman/base.obj",import.meta.url),"utf8");
const full=parseAnatomyUV(source),joints=anatomyLandmarks(source),buckets=anatomyRegions(full,joints);
test("21 anatomy views partition original triangles without deleting UV seams",()=>{
 assert.equal(Object.keys(REGION_NAMES).length,21);
 assert.equal(Object.values(buckets).reduce((n,b)=>n+b.length,0),full.indices.length);
 assert.equal(full.indices.length/3,26756);
 const uvPairs=new Set(Array.from({length:full.vertices},(_,i)=>full.uv.slice(i*2,i*2+2).join(",")));
 for(const key of Object.keys(REGION_NAMES)){
  const m=regionMesh(full,buckets,key);
  assert.ok(m.indices.length>0&&m.indices.every(i=>i<m.vertices));
  assert.ok(m.positions.every(Number.isFinite)&&m.extent>0);
  assert.ok(Array.from({length:m.vertices},(_,i)=>m.uv.slice(i*2,i*2+2).join(",")).every(v=>uvPairs.has(v)));
  assert.ok(uvContains(m,...regionAnchor(m)),key);
 }
});
test("mirror sides have distinct native UV coordinates and stable region identity",()=>{
 const l=regionMesh(full,buckets,"l-forearm"),r=regionMesh(full,buckets,"r-forearm");
 assert.equal(l.indices.length,r.indices.length);assert.notDeepEqual(l.uv,r.uv);assert.notEqual(l.region,r.region);
 assert.throws(()=>regionMesh(full,buckets,"invalid"),/Unknown/);
});
test("visible surface hit resolves nearer of overlapping triangles and rejects misses",()=>{
 const mesh={extent:2,positions:new Float32Array([-1,-1,0,1,-1,0,0,1,0,-1,-1,1,1,-1,1,0,1,1]),uv:new Float32Array([0,0,.2,0,.1,.2,.5,.5,.9,.5,.7,.9]),indices:new Uint16Array([0,1,2,3,4,5])};
 const hit=pickAnatomyUV(mesh,{yaw:0,pitch:0,aspect:1,x:0,y:0});
 assert.equal(hit.triangle,1);assert.ok(Math.abs(hit.u-.7)<1e-6&&Math.abs(hit.v-.7)<1e-6);
 assert.equal(pickAnatomyUV(mesh,{yaw:0,pitch:0,aspect:1,x:1,y:1}),null);
 const back=pickAnatomyUV(mesh,{yaw:180,pitch:0,aspect:1,x:0,y:0});assert.equal(back.triangle,0);
});

test("native decals compose in order, clear once and skip hidden artwork",()=>{
 const calls=[],ctx={clearRect(){calls.push("clear")},save(){},restore(){},translate(){},rotate(){},drawImage(im){calls.push(im.name)},set globalAlpha(v){}};
 const canvas={width:1024,height:1024,getContext:()=>ctx},p={u:.5,v:.5,width:.1,rotation:0,opacity:.9,visible:true,image:{name:"one",width:100,height:100}};
 drawNativeDecals(canvas,[p,{...p,image:{...p.image,name:"two"}},{...p,visible:false}]);
 assert.deepEqual(calls,["clear","one","two"]);
});
test("native layout validation rejects invalid regions, duplicate IDs and out-of-bounds coordinates",()=>{
 const p={id:"a",name:"Design",region:"l-arm",u:.5,v:.5,width:.1,rotation:0,opacity:.9,visible:true,image:"data:image/png;base64,AAAA"};
 const d={format:"inklith.anatomy-layout",version:1,region:"full",skin:"#abcdef",placements:[p]};
 assert.equal(validateNativeLayout(d),d);
 assert.throws(()=>validateNativeLayout({...d,region:"invalid"}));
 assert.throws(()=>validateNativeLayout({...d,placements:[p,p]}));
 assert.throws(()=>validateNativeLayout({...d,placements:[{...p,u:2}]}));
});
