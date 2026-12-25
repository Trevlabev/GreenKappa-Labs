import test from "node:test";import assert from "node:assert/strict";import {combineLayerAlpha} from "../raster-paint.mjs";
test("layer alpha selection respects exact partial coverage, native registration and add/subtract",()=>{
 const alpha=new Uint8ClampedArray([10,20,30,128,0,0,0,255]),out=new Uint8Array(8);combineLayerAlpha(out,alpha,2,1,{stride:4,x:1,y:1});assert.deepEqual([...out],[0,0,0,0,0,128,255,0]);combineLayerAlpha(out,alpha,2,1,{stride:4,x:1,y:1,operation:"subtract"});assert.equal(out[5],64);assert.equal(out[6],0);combineLayerAlpha(out,alpha,2,1,{stride:4,x:1,y:1,operation:"add"});assert.equal(out[5],128);assert.equal(out[6],255);assert.throws(()=>combineLayerAlpha(out,alpha,2,1,{stride:4,x:3,y:1}));
});
