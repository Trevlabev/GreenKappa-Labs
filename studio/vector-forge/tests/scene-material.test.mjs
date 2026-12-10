import test from "node:test";
import assert from "node:assert/strict";
import {planSceneMaterial,SCENE_MATERIALS} from "../scene-material.mjs";
import {surfacePaint} from "../core.mjs";
const m=(id,role,color="#486abc",eligible=true)=>({id:"vf-"+id,role,color,eligible});
const options={material:"ceramic",strength:.75,angle:315};
test("role-aware ceramic uses existing color, restrained planes, and protects authored detail",()=>{
 const members=[m("base","base"),m("plane","plane","#28569c"),...["shadow","occlusion","highlight","contour","detail","texture","other",""].map((r,i)=>m("protected"+i,r))];
 const existing={"vf-protected0":{type:"satin"},"vf-other-object":{type:"surface"}};
 const q=planSceneMaterial(members,existing,options);
 assert.equal(q.changed,2);assert.equal(q.effects["vf-base"].optics.profile,"ceramic");assert.equal(q.effects["vf-base"].color,"#486abc");assert.equal(q.effects["vf-plane"].optics,undefined);assert.equal(q.effects["vf-plane"].color,"#28569c");assert.ok(q.effects["vf-plane"].intensity<q.effects["vf-base"].intensity);assert.equal(q.effects["vf-protected0"],existing["vf-protected0"]);assert.equal(q.effects["vf-other-object"],existing["vf-other-object"]);assert.equal(Object.keys(existing).length,2);assert.equal(q.rows.filter(r=>r.status==="protected role").length,8);
});
test("existing effects are opt-in replacement, unsupported inputs remain unchanged",()=>{
 const effects={"vf-existing":{type:"satin"}},members=[m("existing","base"),m("gradient","base","url(#a)"),m("mask","plane","#123456",false)];
 assert.equal(planSceneMaterial(members,effects,options).changed,0);
 const r=planSceneMaterial(members,effects,{...options,replaceExisting:true});assert.equal(r.changed,1);assert.equal(r.effects["vf-existing"].type,"surface");assert.equal(effects["vf-existing"].type,"satin");assert.throws(()=>planSceneMaterial([m("a","base"),m("a","plane")],{},options));assert.throws(()=>planSceneMaterial([m("a","base")],{},{...options,strength:0}));
});
test("all five material presets render deterministic opaque gradients at the shared angle",()=>{
 for(const material of Object.keys(SCENE_MATERIALS)){const e=planSceneMaterial([m("base","base"),m("plane","plane")],{},{...options,material,angle:45}).effects;for(const v of Object.values(e)){assert.equal(v.lightAngle,45);assert.equal(v.translucency,0);const p=surfacePaint(v);assert.deepEqual(p,surfacePaint(v));assert.ok(p.stops.length>=2);assert.ok(p.stops.every(s=>s.alpha===1));}}
});

test("surface form is explicit and near-black ink protection is opt-in for callers",()=>{
 const members=[m("base","base"),m("ink","base","#211827"),m("shadow","shadow","#101010")];
 const directional=planSceneMaterial(members,{}, {...options,form:"directional",protectInk:true});
 assert.equal(directional.changed,1);assert.equal(directional.effects["vf-base"].optics.profile,"ceramic");assert.equal(directional.effects["vf-base"].optics.form,undefined);assert.equal(directional.rows[1].status,"protected dark ink");
 const diffuse=planSceneMaterial(members,{}, {...options,form:"diffuse",protectInk:false});assert.equal(diffuse.changed,2);assert.equal(diffuse.effects["vf-base"].optics,undefined);assert.ok(!diffuse.effects["vf-shadow"]);
 assert.throws(()=>planSceneMaterial(members,{}, {...options,form:"unknown"}),/Invalid/);
});
