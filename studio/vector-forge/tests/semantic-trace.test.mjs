import test from "node:test";import assert from "node:assert/strict";
import {normalizeSemanticRegions,partitionSemanticRegions,protectedPixelsUnchanged} from "../semantic-trace.mjs";
import {traceRaster} from "../trace-core.mjs";
const box={name:"Face",x:0,y:0,w:.5,h:1,protect:true};
test("semantic partitions are deterministic, first-listed region wins and protection is explicit",()=>{
 const r=partitionSemanticRegions(4,2,[box,{name:"Body",x:.25,y:0,w:.75,h:1,protect:false}]);
 assert.deepEqual([...r.labels],[1,1,2,2,1,1,2,2]);assert.deepEqual([...r.protectedMask],[1,1,0,0,1,1,0,0]);
 for(const bad of [[{...box,w:2}],[box,{...box,name:" face "}],[{...box,name:"Unassigned"}],Array(13).fill(box)])assert.throws(()=>normalizeSemanticRegions(bad));
});
test("same-color adjacent components separate without inventing a color or losing unassigned regions",()=>{
 const rgba=Uint8Array.from({length:8*4*4},(_,i)=>[20,40,80,255][i%4]);
 const native=traceRaster(rgba,8,4),guided=traceRaster(rgba,8,4,{semanticRegions:[box],minArea:40});
 assert.equal(native.regions,1);assert.equal(guided.regions,2);assert.equal(guided.colors,1);assert.deepEqual(guided.semantic.regionGroups,[0,1]);assert.equal(guided.semantic.groups[1].name,"Face");
});
test("protected tiny color islands survive region merging and guide does not paint transparent pixels",()=>{
 const rgba=Uint8Array.from({length:8*4*4},(_,i)=>[20,40,80,255][i%4]);rgba.set([255,0,0,255],4*(1*8+1));rgba.set([0,0,0,0],0);
 const protectedTrace=traceRaster(rgba,8,4,{semanticRegions:[box],colors:4,minArea:40,smoothing:true}),ordinary=traceRaster(rgba,8,4,{semanticRegions:[{...box,protect:false}],colors:4,minArea:40,smoothing:true});
 assert.ok(protectedTrace.regions>ordinary.regions);assert.ok(protectedTrace.svg.includes("#ff0000"));assert.ok(!ordinary.svg.includes("#ff0000"));
});
test("whole-image guard can enforce exact protected pixel invariance",()=>{const a=Uint8Array.of(1,2,3,255,4,5,6,255),b=a.slice();b[0]=2;assert.equal(protectedPixelsUnchanged(a,b,Uint8Array.of(1,0)),false);assert.equal(protectedPixelsUnchanged(a,b,Uint8Array.of(0,1)),true);});
