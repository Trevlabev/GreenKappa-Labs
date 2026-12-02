import test from "node:test";
import assert from "node:assert/strict";
import {FABRICATION_FAMILIES,fabricationSettings,fabricationGeometry,materialSettings,componentTextileSettings} from "../core.mjs";
test("manufacturing records preserve legacy effects and round trip",()=>{
 for(const family of Object.keys(FABRICATION_FAMILIES)){
  const e=fabricationSettings({family,width:5,depth:.4,strength:.7,metalFinish:"gold",lightAngle:90});
  assert.deepEqual(materialSettings(JSON.parse(JSON.stringify(e))),e);
 }
 assert.equal(materialSettings({type:"enamel"}).type,"enamel");
 assert.deepEqual(fabricationSettings({family:"__proto__",metalFinish:"invalid",width:100,depth:-5,strength:100,lightAngle:999}),{type:"fabricated",version:1,family:"enamel",metalFinish:"nickel",width:12,depth:0,strength:1,lightAngle:360});
});
test("manufacturing bevel widths follow component scale and stay bounded",()=>{
 const seen=new Set();
 for(const family of Object.keys(FABRICATION_FAMILIES)){
  const e={family,width:3,depth:.6,strength:.75},a=fabricationGeometry(e,{width:100,height:40}),b=fabricationGeometry(e,{width:200,height:80});
  assert.equal(a.width,1.2);assert.equal(b.width,a.width*2);assert.equal(b.shadowWidth,a.shadowWidth*2);assert.ok(a.shadowWidth>=a.edgeWidth&&a.edgeWidth>=a.shineWidth);
  assert.ok([a.shadowOpacity,a.edgeOpacity,a.shineOpacity].every(v=>v>=0&&v<=1));seen.add(JSON.stringify(a));
 }
 assert.equal(seen.size,3);assert.equal(fabricationGeometry({}, {width:0,height:10}),null);
});
test("thread variants reuse the existing normalized textile representation",()=>{
 const base={angle:35,spacing:4,length:12,width:8,strength:.8,variant:"auto",autoDirection:true,density:1.6,curvature:.7,sheen:.3,lightAngle:90};
 const satin=componentTextileSettings(base,{stitch:"satin",angle:77});assert.equal(satin.type,"satin");assert.equal(satin.textile,"satin");assert.equal(satin.angle,77);assert.equal(satin.density,1.6);
 for(const variant of ["tatami","woven","chenille"]){const e=componentTextileSettings({...base,variant,autoDirection:false});assert.equal(e.type,"tatami");assert.equal(e.textile,variant);assert.equal(e.angle,35);assert.deepEqual(materialSettings(e),e);}
});
