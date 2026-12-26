import test from "node:test";
import assert from "node:assert/strict";
import {SURFACE_RECIPES,surfaceSettings,surfacePaint,materialSettings,relightSurfaceEffects} from "../core.mjs";

test("surface records round-trip through the existing effect normalizer without modifying legacy effects",()=>{
 for(const recipe of Object.keys(SURFACE_RECIPES)){
  const s=surfaceSettings({recipe,orientation:-22,lightAngle:90,roughness:.31,translucency:.41});
  assert.deepEqual(materialSettings(JSON.parse(JSON.stringify(s))),s);
 }
 const legacy=materialSettings({type:"satin",angle:36,spacing:5,length:9,strength:.7,width:8});
 assert.deepEqual(materialSettings(legacy),legacy);
});
test("surface paints are bounded editable gradients and respond distinctly to recipe, light, and material parameters",()=>{
 const seen=new Set();
 for(const recipe of Object.keys(SURFACE_RECIPES)){
  const p=surfacePaint({recipe});
  assert.ok(p.stops.length>=2&&p.stops.length<=8);
  assert.ok(p.stops.every((s,i)=>s.at>=0&&s.at<=1&&s.alpha>=0&&s.alpha<=1&&/^#[0-9a-f]{6}$/.test(s.color)&&(i===0||s.at>=p.stops[i-1].at)));
  seen.add(JSON.stringify(p.stops));
 }
 assert.equal(seen.size,Object.keys(SURFACE_RECIPES).length);
 assert.notDeepEqual(surfacePaint({recipe:"metal",roughness:.05}),surfacePaint({recipe:"metal",roughness:.95}));
 assert.notDeepEqual(surfacePaint({recipe:"glass",lightAngle:45}).axis,surfacePaint({recipe:"glass",lightAngle:180}).axis);
 assert.notDeepEqual(surfacePaint({recipe:"glass",orientation:25}).axis,surfacePaint({recipe:"glass",orientation:0}).axis);
 assert.ok(surfacePaint({recipe:"glass",translucency:.6}).stops.some(x=>x.alpha<1));
 assert.ok(surfacePaint({recipe:"porcelain",translucency:0}).stops.every(x=>x.alpha===1));
 assert.ok(surfacePaint({recipe:"metal",intensity:0}).stops.every(x=>x.color===SURFACE_RECIPES.metal.color));
});
test("extreme and invalid surface controls cannot generate invalid SVG values",()=>{
 const x=surfaceSettings({recipe:"__proto__",color:"url(https://invalid.example)",roughness:8,metallic:-3,relief:Infinity,translucency:1,orientation:900,lightAngle:-1,intensity:"bad"});
 assert.equal(x.recipe,"matte");assert.equal(x.roughness,1);assert.equal(x.metallic,0);assert.equal(x.translucency,.85);assert.equal(x.orientation,180);assert.equal(x.lightAngle,0);assert.equal(x.color,SURFACE_RECIPES.matte.color);
 for(const roughness of [0,.1,.5,1])for(const metallic of [0,.5,.51,1])for(const translucency of [0,.85]){
  const p=surfacePaint({recipe:"custom",roughness,metallic,translucency});
  assert.ok(p.stops.every((s,i)=>s.at>=0&&s.at<=1&&(i===0||s.at>=p.stops[i-1].at)));
 }
});
test("relighting preserves individual surface properties and legacy materials",()=>{
 const old={bone:surfaceSettings({recipe:"matte",orientation:30}),card:surfaceSettings({recipe:"glass",orientation:-20}),thread:materialSettings({type:"tatami"})};
 const snapshot=JSON.stringify(old),next=relightSurfaceEffects(old,{lightAngle:90,intensity:.45});
 assert.equal(JSON.stringify(old),snapshot);
 assert.equal(next.bone.lightAngle,90);assert.equal(next.card.intensity,.45);
 assert.equal(next.bone.orientation,30);assert.equal(next.card.translucency,old.card.translucency);
 assert.deepEqual(next.thread,old.thread);
});
