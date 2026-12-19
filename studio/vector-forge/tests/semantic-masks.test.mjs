import test from "node:test";import assert from "node:assert/strict";
import {polygonMask,connectedSelection,partitionSemanticRegions,normalizeSemanticRegions} from "../semantic-trace.mjs";
import {traceRaster} from "../trace-core.mjs";
test("even-odd polygon scanline handles concavity and boundaries",()=>{
 const pts=[[0,0],[1,0],[1,.5],[.5,.5],[.5,1],[0,1]],mask=polygonMask(4,4,pts);
 assert.deepEqual([...mask],[1,1,1,1,1,1,1,1,1,1,0,0,1,1,0,0]);
 assert.throws(()=>polygonMask(4,4,[[0,0],[2,1],[0,1]]));
});
test("four-connected seed union excludes disconnected same color; negatives subtract",()=>{
 const pixels=Uint8Array.from({length:5*3*4},(_,i)=>{const p=Math.floor(i/4),x=p%5;return (x===2?[0,0,0,0]:[80,40,180,255])[i%4];});
 const left={point:[.1,.5]},right={point:[.9,.5]};
 assert.equal(connectedSelection(pixels,5,3,[left],0).reduce((a,b)=>a+b,0),6);
 assert.equal(connectedSelection(pixels,5,3,[left,right],0).reduce((a,b)=>a+b,0),12);
 assert.equal(connectedSelection(pixels,5,3,[left,right,{...left,negative:true}],0).reduce((a,b)=>a+b,0),6);
 assert.equal(connectedSelection(pixels,5,3,[{point:[.5,.5]}],255).some(Boolean),false);
});
test("mixed rectangle, polygon and bitmap ownership is exclusive, scaled and protected",()=>{
 const rect={name:"A",x:0,y:0,w:.25,h:1,protect:true},poly={name:"B",kind:"polygon",points:[[0,0],[.75,0],[.75,1],[0,1]]},mask={name:"C",kind:"mask",width:2,height:1,mask:Uint8Array.of(0,1),protect:true};
 const r=partitionSemanticRegions(4,2,[rect,poly,mask]);assert.deepEqual([...r.labels],[1,2,2,3,1,2,2,3]);assert.deepEqual([...r.protectedMask],[1,0,0,1,1,0,0,1]);
 assert.throws(()=>normalizeSemanticRegions([{...mask,mask:Uint8Array.of(0,2)}]));
 assert.throws(()=>normalizeSemanticRegions([{...mask,mask:Uint8Array.of(0,0)}]));
 const rgba=Uint8Array.from({length:8*4},(_,i)=>[20,40,80,255][i%4]);const t=traceRaster(rgba,4,2,{semanticRegions:[rect,poly,mask]});assert.equal(t.colors,1);assert.deepEqual(t.semantic.regionGroups,[1,2,3]);
});
