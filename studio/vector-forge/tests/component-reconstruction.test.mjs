import test from "node:test";import assert from "node:assert/strict";
import {partitionSemanticRegions} from "../semantic-trace.mjs";
import {ownedComponentMask,extractComponentRGBA,extractionSize,componentFrame,serializeSegmentationPlan,parseSegmentationPlan} from "../component-reconstruction.mjs";
const regions=[{name:"First",x:0,y:0,w:.3,h:1},{name:"Polygon",kind:"polygon",points:[[.2,.1],[.9,.2],[.8,.9],[.1,.7]],protect:true},{name:"Paint",kind:"mask",width:3,height:2,mask:Uint8Array.of(1,0,1,0,1,1)}];
test("scanline ownership matches existing preview partition for mixed masks and overlaps",()=>{
 for(const [w,h] of [[13,17],[32,32],[1,1],[320,113]]){const labels=partitionSemanticRegions(w,h,regions).labels;for(let i=0;i<regions.length;i++)assert.deepEqual(ownedComponentMask(w,h,regions,i),Uint8Array.from(labels,n=>+(n===i+1)));}
});
test("high-resolution extraction is bounded, registered and preserves source pixels",()=>{
 assert.deepEqual(extractionSize(4000,2000,"source"),{width:4000,height:2000});assert.deepEqual(extractionSize(4000,2000,"2048"),{width:2048,height:1024});assert.throws(()=>extractionSize(4000,4000,"source"));
 const rs=[{name:"Left",x:0,y:0,w:.5,h:1},{name:"Rest",x:0,y:0,w:1,h:1}];const p=Uint8Array.from({length:640*400*4},(_,i)=>i%251);const r=extractComponentRGBA(p,640,400,rs,1);assert.equal(r.samples,128000);assert.deepEqual([...r.rgba.slice(0,4)],[0,0,0,0]);assert.deepEqual([...r.rgba.slice(1280,1284)],[...p.slice(1280,1284)]);
});
test("independent crop retains source registration and uses local sampling budget",()=>{
 const rs=[{name:"Eye",x:.25,y:.25,w:.125,h:.125}],f=componentFrame(rs,0,4096,2048,320);assert.equal(f.sx,1024);assert.equal(f.sy,512);assert.equal(f.sw,512);assert.equal(f.sh,256);assert.equal(f.width,320);assert.equal(f.height,160);assert.ok(ownedComponentMask(f.width,f.height,rs,0,f.frame).every(Boolean));
});
test("portable segmentation plan round-trips masks and per-component profiles and rejects wrong source",()=>{
 const source={width:1024,height:768,previewSHA256:"a".repeat(64)},profile={detail:320,colors:24,minArea:4,removeWhite:false,smoothing:true},r=regions.map((x,i)=>i===2?{...x,profile}:x);
 const json=serializeSegmentationPlan(source,r,profile),out=parseSegmentationPlan(json,source);assert.deepEqual(out.regions[2].mask,r[2].mask);assert.deepEqual(out.regions[2].profile,profile);assert.deepEqual(out.settings,profile);assert.throws(()=>parseSegmentationPlan(json,{...source,previewSHA256:"b".repeat(64)}));const bad=JSON.parse(json);bad.regions[2].bits="////";assert.throws(()=>parseSegmentationPlan(JSON.stringify(bad),source));
});
