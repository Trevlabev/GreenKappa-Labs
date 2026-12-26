import test from "node:test";import assert from "node:assert/strict";
import {semanticMaterialState,editSemanticMaterial} from "../semantic-material.mjs";
import {evaluateFramedJSON,exportAssembly} from "../frames.mjs";
const base=[.123456,.432198,.76234,1],field=Array.from({length:8},(_,i)=>[.1+i*.06,.2,.4]),body={id:"body",parent:null,rotation:[0,0,0,1],offset:[0,0,0],sweep:{profile:[[-.1,-.1],[.1,-.1],[.1,.1],[-.1,.1]],path:[[0,0,0],[0,.5,0]],scales:[1,.7],smooth:true,vertexColors:field},material:base};
const fin={id:"fin",parent:null,rotation:[0,0,0,1],offset:[0,0,0],recipe:{version:1,id:"fin",family:"semantic-fin",parameters:{width:.16,height:.21,depth:.018,edgeColor:[.9,.6,.2]},material:base}};
const model=part=>evaluateFramedJSON(JSON.stringify({version:2,id:"semantic-reimagined-subject",parts:[part]}));
const gltf=part=>{const b=Buffer.from(exportAssembly(model(part)));return JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))};
test("geometry-only material preserve retains exact high-precision base and vertex field",()=>{
 const snapshot=structuredClone(body);assert.equal(semanticMaterialState(body).kind,"field");
 const r=editSemanticMaterial(body,{mode:"preserve"});assert.deepEqual(r,body);assert.deepEqual(body,snapshot);assert.notEqual(r.sweep.vertexColors,body.sweep.vertexColors);
 assert.deepEqual(model(r).nodes[0].asset.mesh.vertexColors,field);
 assert.match(gltf(r).nodes[0].extras.colorProvenance,/native vertex material/i);
});
test("bounded tint preserves distinct native colors, source, and actual geometry; solid override is deliberate",()=>{
 const tint=editSemanticMaterial(body,{mode:"tint",color:[.7,.1,.8],amount:40});
 assert.deepEqual(tint.sweep.profile,body.sweep.profile);assert.deepEqual(tint.sweep.path,body.sweep.path);assert.equal(tint.sweep.vertexColors.length,field.length);assert.equal(new Set(tint.sweep.vertexColors.map(x=>x.join(","))).size,field.length);
 assert.ok(Math.abs(tint.sweep.vertexColors[0][0]-.34)<1e-12);assert.deepEqual(body.sweep.vertexColors,field);
 assert.deepEqual(editSemanticMaterial(body,{mode:"tint",color:[1,0,0],amount:0}),body);
 assert.throws(()=>editSemanticMaterial(body,{mode:"preserve",color:[.2,.2,.2]}),/explicit/);
 assert.throws(()=>editSemanticMaterial(body,{mode:"tint",color:[.2,.2,.2],amount:100}),/tint/i);
 const solid=editSemanticMaterial(tint,{mode:"solid",color:[.8,.1,.4]});
 assert.equal(solid.sweep.vertexColors,undefined);assert.deepEqual(solid.material,[.8,.1,.4,1]);assert.ok(gltf(tint).meshes[0].primitives[0].attributes.COLOR_0!==undefined);assert.equal(gltf(solid).meshes[0].primitives[0].attributes.COLOR_0,undefined);
});
test("native accent editing changes fin rays independently and retains dimensions; uniform material merges palette explicitly",()=>{
 assert.equal(semanticMaterialState(fin).kind,"accent");
 const edited=editSemanticMaterial(fin,{mode:"preserve",accent:[0,.9,.5]});
 assert.deepEqual(edited.recipe.material,base);assert.deepEqual(edited.recipe.parameters.edgeColor,[0,.9,.5]);assert.deepEqual({...edited.recipe.parameters,edgeColor:fin.recipe.parameters.edgeColor},fin.recipe.parameters);
 const original=model(fin).nodes[0].asset,modified=model(edited).nodes[0].asset;assert.deepEqual(original.mesh.positions,modified.mesh.positions);assert.notDeepEqual(original.mesh.vertexColors,modified.mesh.vertexColors);
 assert.match(gltf(edited).nodes[0].extras.colorProvenance,/procedural.*palette/i);
 const solid=editSemanticMaterial(edited,{mode:"solid",color:[.2,.5,.8]});
 assert.deepEqual(solid.recipe.parameters.edgeColor,[.2,.5,.8]);assert.ok(model(solid).nodes[0].asset.mesh.vertexColors.every(c=>c.every((v,i)=>Math.abs(v-solid.recipe.material[i])<1e-12)));
});
