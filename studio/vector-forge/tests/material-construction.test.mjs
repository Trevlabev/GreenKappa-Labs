import test from "node:test";
import assert from "node:assert/strict";
import {materialBevel,vinylCorner} from "../finish-presets.mjs";
test("metal and rubber bevels have distinct optical recipes",()=>{const a=materialBevel("enamel",0,1,"gold"),b=materialBevel("rubber",0);assert.notDeepEqual(a.stops,b.stops);assert.ok(a.shine>b.shine);assert.deepEqual(a.axis,["100%","50%","0%","50%"]);assert.deepEqual(materialBevel("enamel",180).axis,["0%","50%","100%","50%"]);assert.equal(materialBevel("enamel",0,100).width,2);assert.throws(()=>materialBevel("invalid"));});
test("peel chooses existing visible pixels in every requested corner",()=>{const w=6,h=6,mask=new Uint8Array(w*h*4);for(const [x,y] of [[1,1],[4,1],[1,4],[4,4],[3,3]])mask[(y*w+x)*4+3]=255;for(const [c,p] of [["tl",[1.5,1.5]],["tr",[4.5,1.5]],["bl",[1.5,4.5]],["br",[4.5,4.5]]])assert.deepEqual(vinylCorner(mask,w,h,c).point,p);assert.throws(()=>vinylCorner(new Uint8Array(w*h*4),w,h));});
