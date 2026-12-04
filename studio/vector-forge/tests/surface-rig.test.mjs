import test from "node:test";
import assert from "node:assert/strict";
import {surfaceSettings,surfacePaint,surfaceRig,snapshotSurfaceMaps,normalizeSurfaceTexture,relightSurfaceEffects,materialSettings} from "../core.mjs";
test("advanced rig is opt-in; old records retain identical legacy normalization",()=>{
 const old=surfaceSettings({recipe:"porcelain"});
 assert.equal(old.rig,undefined);
 assert.deepEqual(materialSettings(JSON.parse(JSON.stringify(old))),old);
 const rig=surfaceRig({elevation:10,key:1.3,fill:.5,rim:.3,temperature:3400});
 const next=surfaceSettings({...old,rig});
 assert.deepEqual(next.rig,rig);
 assert.deepEqual(materialSettings(JSON.parse(JSON.stringify(next))),next);
 assert.notDeepEqual(surfacePaint(old),surfacePaint(next));
 for(const patch of [{temperature:8000},{elevation:80},{key:.2},{fill:0},{rim:.9}])assert.notDeepEqual(surfacePaint(next),surfacePaint({...next,rig:{...rig,...patch}}));
});
test("rig controls are bounded and zero illumination returns the base color",()=>{
 assert.deepEqual(surfaceRig({elevation:999,key:-2,fill:3,rim:-1,temperature:1}),{elevation:90,key:0,fill:1,rim:0,temperature:2500});
 const s=surfaceSettings({recipe:"metal",rig:{key:0,rim:0}});
 assert.ok(surfacePaint(s).stops.every(p=>p.color===s.color));
});
test("existing maps reduce to portable deterministic validated 4x4 samples",()=>{
 const normal={kind:"normal",size:8,values:Array.from({length:192},(_,i)=>i%3===2?255:i%3===0?32:128)},roughness={kind:"roughness",size:8,values:Array(64).fill(70)};
 const sample=snapshotSurfaceMaps(normal,roughness);
 assert.equal(sample.normal.length,48);assert.equal(sample.roughness.length,16);assert.deepEqual(sample.normal.slice(0,3),[32,128,255]);assert.equal(sample.roughness[0],70);
 const texture=normalizeSurfaceTexture({...sample,strength:3,repeat:12});
 assert.equal(texture.strength,.65);assert.equal(texture.repeat,4);
 assert.deepEqual(materialSettings(JSON.parse(JSON.stringify(surfaceSettings({recipe:"matte",texture})))).texture,texture);
 assert.equal(normalizeSurfaceTexture({normal:Array(48).fill(300)}),null);
 assert.throws(()=>snapshotSurfaceMaps(null,roughness));
});
test("relighting changes only the rig and light, retains map and orientation, can disable rig",()=>{
 const texture={normal:Array(48).fill(128),strength:.3,repeat:2};
 const old={a:surfaceSettings({recipe:"glass",orientation:-30,texture}),b:surfaceSettings({recipe:"metal",rig:{temperature:7500}}),c:materialSettings({type:"satin"})};
 const rig=surfaceRig({temperature:3000}),next=relightSurfaceEffects(old,{lightAngle:120,intensity:.75,rig});
 assert.deepEqual(next.a.rig,rig);assert.deepEqual(next.b.rig,rig);assert.deepEqual(next.a.texture,old.a.texture);assert.equal(next.a.orientation,-30);assert.deepEqual(next.c,old.c);
 assert.equal(relightSurfaceEffects(next,{lightAngle:90,intensity:.8,rig:null}).a.rig,undefined);
});
