import test from "node:test";
import assert from "node:assert/strict";
import {materialRecipe,parseMaterialRecipe,materialRecipeLibrary,upsertMaterialRecipe,builtinMaterialRecipes,materialSettings,surfacePaint} from "../core.mjs";
test("built-in component recipes round-trip exactly and are distinct",()=>{
 const list=builtinMaterialRecipes();assert.equal(list.length,12);assert.equal(new Set(list.map(p=>p.name)).size,list.length);
 for(const p of list){assert.deepEqual(parseMaterialRecipe(JSON.parse(JSON.stringify(p))),p);assert.deepEqual(materialSettings(p.effect),p.effect);}
});
test("portable recipes retain lighting, optics and sampled maps without source artwork",()=>{
 const effect={type:"surface",recipe:"glass",rig:{temperature:3200},optics:{profile:"holographic",phase:127},texture:{normal:Array(48).fill(128),roughness:Array(16).fill(70),repeat:3},projectId:"private",svg:"<svg/>"};
 const p=materialRecipe("Portable glass",effect),restored=parseMaterialRecipe(JSON.parse(JSON.stringify(p)));
 assert.deepEqual(p,restored);assert.equal(restored.effect.texture.normal.length,48);assert.equal(restored.effect.optics.phase,127);
 assert.deepEqual(surfacePaint(restored.effect),surfacePaint(materialSettings(effect)));assert.ok(!JSON.stringify(p).includes("private")&&!JSON.stringify(p).includes("<svg"));
});
test("unknown versions, unsupported types and invalid maps are rejected",()=>{
 for(const raw of [null,{}, {format:"inklith-material-recipe",version:2,name:"Test",effect:{type:"surface"}}])assert.throws(()=>parseMaterialRecipe(raw));
 assert.throws(()=>materialRecipe("Bad",{type:"script"}));assert.throws(()=>materialRecipe("Bad",{type:"surface",version:2}));assert.throws(()=>materialRecipe("Bad",{type:"surface",texture:{normal:[1]}}));assert.throws(()=>materialRecipe("Bad",{type:"surface",optics:{profile:"__proto__"}}));assert.throws(()=>materialRecipe(" ",{type:"satin"}));assert.throws(()=>materialRecipe("x".repeat(81),{type:"satin"}));
});
test("named library is bounded and explicit replacement avoids silent loss",()=>{
 const a=materialRecipe("Bone",{type:"surface"}),b=materialRecipe("bone",{type:"fabricated"}),list=upsertMaterialRecipe([],a);
 assert.throws(()=>upsertMaterialRecipe(list,b));assert.deepEqual(upsertMaterialRecipe(list,b,true),[b]);assert.deepEqual(list,[a]);assert.throws(()=>materialRecipeLibrary([a,b]));
 const full=Array.from({length:32},(_,i)=>materialRecipe("Recipe "+i,{type:"satin"}));assert.throws(()=>upsertMaterialRecipe(full,a));assert.equal(upsertMaterialRecipe(full,full[0],true).length,32);
});
