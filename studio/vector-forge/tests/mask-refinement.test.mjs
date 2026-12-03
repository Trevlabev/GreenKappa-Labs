import test from "node:test";import assert from "node:assert/strict";
import {paintMask,offsetBinaryMask,decodeMaskPixels,maskPNGDimensions,connectedSelection,partitionSemanticRegions,extractOwnedRegion} from "../semantic-trace.mjs";
test("brush capsule paints contiguous samples and erase restores empty mask",()=>{
 const m=new Uint8Array(100);paintMask(m,10,10,[.15,.55],[.85,.55],1,true);assert.equal(m[55],1);assert.equal(m[0],0);paintMask(m,10,10,[.15,.55],[.85,.55],1,false);assert.equal(m.some(Boolean),false);
});
test("disk expansion and contraction use zero outside source bounds",()=>{
 const m=new Uint8Array(25);m[12]=1;const grown=offsetBinaryMask(m,5,5,1);assert.equal(grown.reduce((a,b)=>a+b,0),5);assert.deepEqual(offsetBinaryMask(grown,5,5,-1),m);
 const full=new Uint8Array(25).fill(1);assert.equal(offsetBinaryMask(full,5,5,-1).reduce((a,b)=>a+b,0),9);assert.throws(()=>offsetBinaryMask(full,5,5,13));
});
test("mask alpha and luminance threshold modes and invert remain binary",()=>{
 const p=Uint8Array.of(255,255,255,255,0,0,0,255,255,255,255,0,180,180,180,128);
 assert.deepEqual([...decodeMaskPixels(p,4,1,"luma")],[1,0,0,1]);assert.deepEqual([...decodeMaskPixels(p,4,1,"alpha")],[1,1,0,1]);assert.deepEqual([...decodeMaskPixels(p,4,1,"luma",128,true)],[0,1,1,0]);
 const r=partitionSemanticRegions(4,1,[{name:"external",kind:"mask",width:4,height:1,mask:decodeMaskPixels(p,4,1),protect:true}]);assert.deepEqual([...r.labels],[1,0,0,1]);
});
test("PNG dimensions checked before browser decode",()=>{
 const p=new Uint8Array(33);p.set([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82]);const d=new DataView(p.buffer);d.setUint32(16,100);d.setUint32(20,50);assert.deepEqual(maskPNGDimensions(p),{width:100,height:50});d.setUint32(16,10000);assert.throws(()=>maskPNGDimensions(p));assert.throws(()=>maskPNGDimensions(new Uint8Array(33)));
});
test("edge-aware seed selection stops at a local color discontinuity",()=>{
 const pixels=Uint8Array.from({length:4*4},(_,i)=>i%4===3?255:[10,12,80,82][Math.floor(i/4)]);
 assert.deepEqual([...connectedSelection(pixels,4,1,[{point:[.1,.5]}],255,15)],[1,1,0,0]);assert.deepEqual([...connectedSelection(pixels,4,1,[{point:[.1,.5]}],255,255)],[1,1,1,1]);
});

test("registered extraction follows committed overlap ownership, preserves selected RGBA and clears outside",()=>{
 const p=Uint8Array.of(1,2,3,255,10,20,30,128,40,50,60,255,70,80,90,0);
 const regions=[{name:"First",x:0,y:0,w:.5,h:1},{name:"Second",x:.25,y:0,w:.75,h:1}];
 const result=extractOwnedRegion(p,4,1,regions,1);assert.equal(result.samples,2);assert.equal(result.width,4);
 assert.deepEqual([...result.rgba],[0,0,0,0,0,0,0,0,40,50,60,255,70,80,90,0]);
 const mask=extractOwnedRegion(p,4,1,regions,1,"mask");assert.deepEqual([...mask.rgba],[0,0,0,255,0,0,0,255,255,255,255,255,255,255,255,255]);
 assert.throws(()=>extractOwnedRegion(p,4,1,[regions[0],{...regions[0],name:"Covered"}],1));
});
