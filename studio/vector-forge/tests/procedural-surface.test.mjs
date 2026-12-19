import test from "node:test";import assert from "node:assert/strict";
import {PROCEDURAL_SURFACES,generateProceduralSurface,proceduralSpec} from "../procedural-surface.mjs";
import {normalizeSurfaceTexture,materialRecipe,parseMaterialRecipe,surfaceSettings} from "../core.mjs";
import {surfaceLighting} from "../asset-core.mjs";
const input={family:"brushed",seed:42,depth:.65,direction:0};
test("procedural maps deterministic and bounded for six families, seed, depth and direction",()=>{
 let count=0;for(const family of Object.keys(PROCEDURAL_SURFACES))for(const seed of [0,42,4294967295])for(const depth of [0,.65,1])for(const direction of [0,45,90,360]){const raw={family,seed,depth,direction},m=generateProceduralSurface(raw);assert.deepEqual(m,generateProceduralSurface(raw));assert.equal(m.normal.length,192);assert.equal(m.roughness.length,64);assert.equal(m.height.length,64);assert.ok([...m.normal,...m.roughness,...m.height].every(v=>Number.isInteger(v)&&v>=0&&v<=255));assert.ok(m.normal.every((v,i)=>i%3!==2||v>=128));count++;}assert.equal(count,216);
 assert.notDeepEqual(generateProceduralSurface(input).height,generateProceduralSurface({...input,seed:43}).height);assert.notDeepEqual(generateProceduralSurface(input).height,generateProceduralSurface({...input,direction:90}).height);
 for(const p of [{...input,seed:-1},{...input,depth:2},{...input,family:"bad"},{...input,direction:Infinity}])assert.throws(()=>proceduralSpec(p));
});
test("surface maps preserve legacy shape and enforce procedural grid and repeat budget",()=>{
 const legacy=normalizeSurfaceTexture({normal:Array(48).fill(128),repeat:4});assert.equal(legacy.size,undefined);assert.equal(legacy.repeat,4);
 const generated=generateProceduralSurface(input),n=normalizeSurfaceTexture({...generated,repeat:4});assert.equal(n.size,8);assert.equal(n.repeat,2);assert.deepEqual(n.procedural,generated.procedural);assert.equal(normalizeSurfaceTexture({...generated,height:[0]}),null);
 const saved=parseMaterialRecipe(materialRecipe("Seeded grain",surfaceSettings({recipe:"metal",texture:n})));assert.deepEqual(saved.effect.texture,n);
});
test("generated surface maps render bounded vector lighting and respond to direction",()=>{
 const m=generateProceduralSurface({...input,depth:1}),normal={kind:"normal",size:8,values:m.normal},roughness={kind:"roughness",size:8,values:m.roughness},metallic={kind:"metallic",size:8,values:Array(64).fill(220)};
 const a=surfaceLighting({normal,roughness,metallic,angle:0,strength:.65}),b=surfaceLighting({normal,roughness,metallic,angle:90,strength:.65});assert.ok(a.length>0&&a.length<=12);assert.ok(a.every(x=>x.opacity>=0&&x.opacity<=.65));assert.notDeepEqual(a,b);
});
