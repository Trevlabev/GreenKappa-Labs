import test from "node:test";import assert from "node:assert/strict";
import {measureTrace,acceptTraceMetrics,acceptRegionMask} from "../hybrid-trace.mjs";
test("hybrid gate compares premultiplied color and alpha",()=>{
 const original=Uint8Array.of(255,0,0,0,0,0,255,128,0,255,0,255),same=Uint8Array.of(0,255,0,0,0,0,255,128,0,255,0,255);
 const base=measureTrace(original,same);assert.equal(base.error,0);assert.equal(base.iou,1);assert.equal(base.partialFraction,1/3);assert.equal(acceptTraceMetrics(base,base,1000,900),true);assert.equal(acceptTraceMetrics(base,base,1000,1000),false);
 const bad=measureTrace(original,Uint8Array.of(0,0,0,255,0,0,128,128,0,255,0,255));assert.equal(bad.falseOpaque,1);assert.equal(acceptTraceMetrics(base,bad,1000,200),false);
 assert.throws(()=>measureTrace(original,new Uint8Array(4)));
});
test("local silhouette gate protects small regions and transparent holes",()=>{
 const a=new Uint8Array(4000).fill(255),b=a.slice();assert.equal(acceptRegionMask(a,b),true);b[3]=0;assert.equal(acceptRegionMask(a,b),true);
 const thin=Uint8Array.of(0,0,0,255,0,0,0,0);assert.equal(acceptRegionMask(thin,Uint8Array.of(0,0,0,0,0,0,0,255)),false);
 const erased=new Uint8Array(a.length);assert.equal(acceptRegionMask(a,erased),false);
});
