import test from "node:test";
import assert from "node:assert/strict";
import {flipMatrix,apply,multiply,IDENTITY} from "../transform-tools.mjs";
test("raster flips preserve bounds center and are reversible",()=>{const b={x:10,y:20,width:80,height:40};for(const axis of ["x","y"]){const m=flipMatrix(b,axis);assert.deepEqual(apply(m,{x:50,y:40}),{x:50,y:40});assert.deepEqual(multiply(m,m),IDENTITY);assert.deepEqual(apply(m,{x:10,y:20}),axis==="x"?{x:90,y:20}:{x:10,y:60});}assert.throws(()=>flipMatrix(b,"z"));});

import {nativeAlphaBounds,registeredAlphaBounds} from "../raster-paint.mjs";
test("native raster bounds ignore transparent RGB and retain faint edge pixels",()=>{
 const pixels=new Uint8ClampedArray(4*5*4);pixels[0]=255;
 pixels[(1*4+2)*4+3]=1;pixels[(3*4+3)*4+3]=255;
 assert.deepEqual(nativeAlphaBounds(pixels,4,5),{x:2,y:1,width:2,height:3});
 assert.equal(nativeAlphaBounds(new Uint8ClampedArray(4),1,1),null);
 assert.throws(()=>nativeAlphaBounds(pixels,2,2));
});
test("sparse tile opacity extents map to original artboard registration without resampling",()=>{
 const rects=[{x:254,y:8,width:2,height:42},{x:256,y:15,width:9,height:2}];
 assert.deepEqual(registeredAlphaBounds(rects,{width:512,height:256},[10,20,1024,128]),{x:518,y:24,width:22,height:21});
 assert.equal(registeredAlphaBounds([],{width:512,height:256},[10,20,1024,128]),null);
});
