import test from "node:test";
import assert from "node:assert/strict";
import {hueFromPoint,hsvToHex} from "../experience.mjs";
test("hue wheel uses clockwise red-at-top coordinates",()=>{
 for(const [dx,dy,h] of [[0,-1,0],[1,0,90],[0,1,180],[-1,0,270],[1,-1,45],[-1,-1,315]])assert.equal(hueFromPoint(dx,dy),h);
 assert.equal(hueFromPoint(0,0),null);
 assert.equal(hueFromPoint(NaN,1),null);
 assert.equal(hsvToHex(hueFromPoint(1,0),1,1),"#80ff00");
 assert.equal(hsvToHex(hueFromPoint(0,1),1,1),"#00ffff");
});
