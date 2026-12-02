import test from "node:test";
import assert from "node:assert/strict";
import {normalizeViewAngle,viewPair,rotatedViewBounds,viewGesture} from "../transform-tools.mjs";
test("view rotation uses shortest angular difference",()=>{assert.equal(normalizeViewAngle(358),-2);assert.equal(normalizeViewAngle(-181),179);assert.equal(normalizeViewAngle(720),0);});
test("rotated bounding box contains non-square paper",()=>{assert.deepEqual(rotatedViewBounds(200,100,90),{width:100,height:200});assert.deepEqual(rotatedViewBounds(200,100,0),{width:200,height:100});assert.deepEqual(rotatedViewBounds(100,100,45),{width:142,height:142});});
test("pinch and rotation can be independently disabled",()=>{const a={...viewPair({x:0,y:0},{x:100,y:0}),rotation:10,zoom:100},b=viewPair({x:0,y:0},{x:0,y:200});assert.deepEqual(viewGesture(a,b),{angle:100,zoom:200});assert.deepEqual(viewGesture(a,b,{rotate:false}),{angle:10,zoom:200});assert.deepEqual(viewGesture(a,b,{zoom:false}),{angle:100,zoom:100});});
