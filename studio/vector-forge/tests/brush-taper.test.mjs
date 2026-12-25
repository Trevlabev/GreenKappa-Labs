import test from "node:test";import assert from "node:assert/strict";import {dabPlanner,brushSettings} from "../brush.mjs";import {createRasterStrokePlanner} from "../raster-paint.mjs";
test("independent start/end taper has a responsive preview and deterministic final replay",()=>{
 const settings={size:20,spacing:.08,pressureSize:false,stabilization:0,taperStart:1,taperEnd:2,taperMin:.1};const preview=[],p=dabPlanner(settings,d=>preview.push(d));p.add({x:0,y:0,p:1});for(let x=5;x<=150;x+=5)p.add({x,y:0,p:1});const final=p.finish();assert.ok(preview.length>40);assert.equal(preview[0].diameter,2);assert.equal(preview.at(-1).diameter,20);assert.equal(final[0].diameter,2);assert.ok(final.some(d=>d.diameter===20));assert.equal(final.at(-1).diameter,2);assert.equal(final.length,preview.length);
 const br=[];const r=createRasterStrokePlanner(settings,[0,0,200,100],2000,1000,d=>br.push(d));r.add({x:0,y:0,p:1});for(let x=5;x<=150;x+=5)r.add({x,y:0,p:1});const native=r.finish();assert.equal(native[0].diameter,20);assert.equal(native.at(-1).diameter,20);assert.equal(native.length,final.length);
});
test("legacy strokes and smudge defaults require no replay; no invalid taper settings",()=>{
 const p=dabPlanner({},()=>{});p.add({x:2,y:3,p:.5});assert.equal(p.finish(),null);assert.equal(brushSettings({taperStart:100,taperEnd:-50,taperMin:0}).taperStart,4);assert.equal(brushSettings({taperEnd:-50}).taperEnd,0);
});
test("time-based brush speed dynamics are deterministic, bounded and independent of sample cadence",()=>{
 const sample=(duration,speedSize,speedFlow)=>{const out=[],p=dabPlanner({size:20,spacing:.06,pressureSize:false,stabilization:0,speedSize,speedFlow},d=>out.push(d));for(let i=0;i<=30;i++)p.add({x:i*5,y:0,p:1,t:i*duration/30});const final=p.finish()||out;return final[Math.floor(final.length*.7)];};
 const fast=sample(200,-.8,-.6),slow=sample(2500,-.8,-.6);assert.ok(fast.diameter<slow.diameter*.5);assert.ok(fast.alpha<slow.alpha);const neutral=sample(200,0,0);assert.equal(neutral.diameter,20);assert.ok(fast.diameter>=1.6);assert.ok(fast.alpha>=0);
});

test("final speed replay avoids a broad initial stamp for a fast uniform stroke",()=>{const seen=[],p=dabPlanner({size:20,spacing:.06,pressureSize:false,stabilization:0,speedSize:-.85},d=>seen.push(d));p.add({x:0,y:0,p:1,t:0});p.add({x:100,y:0,p:1,t:100});const final=p.finish();assert.equal(seen[0].diameter,20);assert.ok(final[0].diameter<4);assert.ok(final.every(d=>d.diameter<4));});
