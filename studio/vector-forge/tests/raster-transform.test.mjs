import test from "node:test";
import assert from "node:assert/strict";
import {flipMatrix,apply,multiply,IDENTITY} from "../transform-tools.mjs";
test("raster flips preserve bounds center and are reversible",()=>{const b={x:10,y:20,width:80,height:40};for(const axis of ["x","y"]){const m=flipMatrix(b,axis);assert.deepEqual(apply(m,{x:50,y:40}),{x:50,y:40});assert.deepEqual(multiply(m,m),IDENTITY);assert.deepEqual(apply(m,{x:10,y:20}),axis==="x"?{x:90,y:20}:{x:10,y:60});}assert.throws(()=>flipMatrix(b,"z"));});
