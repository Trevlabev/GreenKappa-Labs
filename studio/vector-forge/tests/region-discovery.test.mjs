import {test} from "node:test";
import assert from "node:assert/strict";
import {discoverConnectedRegions} from "../semantic-trace.mjs";
test("same color disconnected objects stay separate; adjacent colors separate; owned pixels excluded",()=>{
 const w=20,h=12,px=new Uint8ClampedArray(w*h*4),occupied=new Uint8Array(w*h);
 const rect=(x,y,ww,hh,color)=>{for(let j=y;j<y+hh;j++)for(let i=x;i<x+ww;i++)px.set([...color,255],(j*w+i)*4)};
 rect(1,1,4,5,[160,20,50]);rect(13,1,4,5,[160,20,50]);rect(5,1,5,5,[20,130,100]);rect(3,9,1,1,[90,90,90]);
 occupied[1*w+1]=1;
 const a=discoverConnectedRegions(px,w,h,{mode:"color",tolerance:18,edgeTolerance:18,minArea:4,occupied});
 assert.equal(a.candidates.length,3);assert.deepEqual(a.candidates.map(c=>c.samples),[25,20,19]);assert.equal(a.excluded,1);assert.equal(a.remaining,1);
 assert.equal(a.candidates[1].mask[1*w+13],1);assert.equal(a.candidates[1].mask[2*w+2],0);
 const alpha=discoverConnectedRegions(px,w,h,{mode:"alpha",minArea:4,occupied});assert.deepEqual(alpha.candidates.map(c=>c.samples),[44,20]);
 assert.deepEqual(discoverConnectedRegions(px,w,h,{mode:"color",tolerance:18,edgeTolerance:18,minArea:4,occupied}),a);
});
