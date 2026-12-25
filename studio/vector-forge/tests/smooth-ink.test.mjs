import test from "node:test";import assert from "node:assert/strict";
import {smoothInkPath,smoothInkCompatible,createSmoothInkSession,brushSettings,normalizePersonalBrushes} from "../brush.mjs";
import {editablePath} from "../core.mjs";
import {normalizePathData} from "../svg-path.mjs";
import {normalizeSettings,mergeSettingChanges} from "../document-model.mjs";
test("smooth ink uses bounded cubic geometry, preserves round dots and nested-radius samples",()=>{
 const d=smoothInkPath([{x:10,y:20,diameter:8}]);assert.match(d,/^M14 20C/);assert.equal(editablePath(d).length,6);assert.doesNotThrow(()=>normalizePathData(d));
 const linear=Array.from({length:100},(_,i)=>({x:i,y:10,diameter:4+i*.05}));const path=smoothInkPath(linear);assert.ok(path.length<600);assert.equal((path.match(/M/g)||[]).length,3);
 const cusp=smoothInkPath([{x:0,y:0,diameter:3},{x:0,y:0,diameter:5},{x:10,y:0,diameter:5},{x:0,y:0,diameter:3}]);assert.doesNotThrow(()=>normalizePathData(cusp));assert.match(cusp,/L/);
 assert.throws(()=>smoothInkPath([{x:0,y:0,diameter:0}]),/Invalid/);
 assert.throws(()=>smoothInkPath([{x:0,y:0,diameter:3}],100),/budget/);
});
test("explicit smooth round compatibility, taper and speed use the shared planner; historic presets retain textures",()=>{
 const s=brushSettings({smoothInk:true,flow:1,pressureSize:false,stabilization:0,size:20,taperStart:1.5,taperEnd:2,taperMin:.1});assert.equal(smoothInkCompatible(s),true);assert.equal(smoothInkCompatible({...s,flow:.9}),false);assert.equal(smoothInkCompatible(s,{kind:"brush"}),false);
 const q=createSmoothInkSession(s);q.add({x:20,y:20,p:.5,t:0});q.add({x:160,y:20,p:.5,t:1000});const a=q.finish(180000);assert.equal(a.smooth,true);assert.match(a.d,/^M21 20C/);assert.ok(a.d.length<2000);assert.equal(brushSettings({}).smoothInk,false);
 const normalized=mergeSettingChanges({},normalizeSettings({brush:{smoothInk:true}}),["brush-smooth-ink"]);assert.equal(normalized.brush.smoothInk,true);
 assert.equal(normalizePersonalBrushes([{name:"Ink",tip:"",grain:"",settings:s}])[0].settings.smoothInk,true);
});
test("hold assist accepts only supported high-confidence line and ellipse, not arbitrary curved marks",async()=>{
 const {recognizeHeldInkShape}=await import("../brush.mjs");
 const pts=Array.from({length:20},(_,i)=>({x:10+i*3,y:20+Math.sin(i)*.7}));assert.equal(recognizeHeldInkShape(pts,8).kind,"line");
 const circle=Array.from({length:65},(_,i)=>({x:100+40*Math.cos(i/64*Math.PI*2),y:80+22*Math.sin(i/64*Math.PI*2)}));const fit=recognizeHeldInkShape(circle,8);assert.equal(fit.kind,"ellipse");assert.equal(fit.points.length,81);assert.ok(fit.points.every(p=>p.diameter===8));
 const arc=Array.from({length:25},(_,i)=>({x:20+i*3,y:50+20*Math.sin(i/24*Math.PI)}));assert.equal(recognizeHeldInkShape(arc,8),null);
 const loop=circle.slice(0,35);assert.equal(recognizeHeldInkShape(loop,8),null);
});
