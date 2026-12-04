import test from "node:test";
import assert from "node:assert/strict";
import {combineMasks,offsetMask,maskRGBA,taperedContour} from "../geometry-study.mjs";
test("Boolean truth tables and subtraction order",()=>{const a=Uint8Array.from([1,1,0,0]),b=Uint8Array.from([0,1,1,0]);for(const [op,v] of Object.entries({union:[1,1,1,0],intersect:[0,1,0,0],subtract:[1,0,0,0],xor:[1,0,1,0]}))assert.deepEqual([...combineMasks([a,b],2,2,op)],v);assert.deepEqual([...combineMasks([b,a],2,2,"subtract")],[0,0,1,0]);});
test("offset disk and boundary erosion",()=>{const c=new Uint8Array(25);c[12]=1;const grown=offsetMask(c,5,5,1);assert.equal(grown.reduce((a,b)=>a+b),5);assert.deepEqual(offsetMask(grown,5,5,-1),c);assert.equal(offsetMask(new Uint8Array(9).fill(1),3,3,-1).reduce((a,b)=>a+b),1);});
test("RGBA mask preserves transparent pixels",()=>{assert.deepEqual([...maskRGBA([1,0],2,1,"#f26c48")],[242,108,72,255,0,0,0,0]);});
test("open contour uses three width controls",()=>{assert.equal(taperedContour([[0,0],[10,0],[20,0]],2,8,4),"M0 1 L10 4 L20 2 L20 -2 L10 -4 L0 -1 Z");assert.throws(()=>taperedContour([[0,0],[0,0]],1,2,1));});
test("bounds and invalid requests",()=>{assert.throws(()=>combineMasks([],1,1,"union"));assert.throws(()=>combineMasks([[1]],1,1,"invalid"));assert.throws(()=>offsetMask([1],1,1,25));assert.throws(()=>maskRGBA([1],1,1,"red"));});
