import test from "node:test";
import assert from "node:assert/strict";
import {containFit,registeredBounds,fittedBounds,interpolatedBounds,contiguousGroup} from "../motion-transform-render.mjs";
const s={source:{width:200,height:100},objects:[{id:"a",origin:[10,5],asset:{width:20,height:10}},{id:"b",origin:[40,10],asset:{width:50,height:20}},{id:"c",origin:[90,0],asset:{width:10,height:15}}]};
test("registered grouping and fit preserve relative bounds",()=>{assert.deepEqual(registeredBounds(s,["a","b"]),{x:10,y:5,width:80,height:25});assert.equal(contiguousGroup(s,["a","b"]),true);assert.equal(contiguousGroup(s,["a","c"]),false);assert.throws(()=>registeredBounds(s,["missing"]));assert.deepEqual(containFit(s.source,100,100),{scale:.5,x:0,y:25});assert.deepEqual(fittedBounds(registeredBounds(s,["a"]),containFit(s.source,100,100)),{x:5,y:27.5,width:10,height:5});});
test("interpolated dimensions and arc endpoints",()=>{const a={x:0,y:0,width:10,height:20},b={x:20,y:40,width:30,height:40};assert.deepEqual(interpolatedBounds(a,b,0,[0,0]),a);assert.deepEqual(interpolatedBounds(a,b,1,[0,0]),b);assert.deepEqual(interpolatedBounds(a,b,.5,[5,-5]),{x:15,y:15,width:20,height:30});});
