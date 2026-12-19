import test from "node:test";
import assert from "node:assert/strict";
let adapter={};
try{adapter=await import("../procedural-assembly.mjs");}catch(e){if(e.code!=="ERR_MODULE_NOT_FOUND"||!e.url?.endsWith("/procedural-assembly.mjs"))throw e;}
test("one reusable recipe previews and exports the actual assembled hierarchy",()=>{
 assert.equal(typeof adapter.compileAssemblyStudy,"function","assembly recipes need a packaged adapter");
 const source=adapter.exampleAssemblyRecipe();
 const study=adapter.compileAssemblyStudy(source);
 assert.equal(study.asset.recipe.id,"linked-study");
 assert.equal(study.asset.report.partCount,3);
 assert.equal(study.asset.mesh.faces.length,study.asset.mesh.faceMaterials.length);
 assert.ok(Math.max(...study.asset.mesh.positions.map(v=>v[1]))>1);
 const d=new DataView(study.glb.buffer);
 const gltf=JSON.parse(new TextDecoder().decode(study.glb.slice(20,20+d.getUint32(12,true))));
 assert.deepEqual(gltf.nodes.map(n=>[n.name,n.children??[]]),[["base",[1]],["stem",[2]],["head",[]]]);
 assert.equal(gltf.nodes[1].extras.constructionFamily,"sweep");
 assert.deepEqual(study.source,JSON.parse(source));
 assert.deepEqual(study.glb,adapter.compileAssemblyStudy(JSON.stringify(study.source)).glb);
});
test("reject invalid or oversized recipes without a preview or GLB",()=>{
 assert.equal(typeof adapter.compileAssemblyStudy,"function");
 const recipe=JSON.parse(adapter.exampleAssemblyRecipe());
 const cyclic=structuredClone(recipe);cyclic.parts[0].parent="head";cyclic.parts[0].parentAnchor="top";cyclic.parts[0].childAnchor="base";
 const external=structuredClone(recipe);external.parts[2].externalUrl="https://example.invalid";
 for(const input of ["{"," ".repeat(200001),JSON.stringify(cyclic),JSON.stringify(external)])assert.throws(()=>adapter.compileAssemblyStudy(input));
});
test("pose rotates only the selected branch and exports the original rest recipe",()=>{
 const recipe=adapter.exampleAssemblyRecipe(),rest=adapter.compileAssemblyStudy(recipe);
 const source=JSON.parse(recipe);
 source.parts[1].pivot=[.12,.23,0];
 const configured=JSON.stringify(source);
 const neutral=adapter.compileAssemblyStudy(configured);
 const pose=adapter.compileAssemblyStudy(configured,{partId:"stem",axis:"z",degrees:90});
 const nodes=s=>{const glb=s.glb;return JSON.parse(new TextDecoder().decode(glb.slice(20,20+new DataView(glb.buffer).getUint32(12,true)))).nodes;};
 const baseline=nodes(neutral),changed=nodes(pose);
 assert.deepEqual(pose.source,source);
 assert.ok(rest.glb.byteLength>0);
 assert.deepEqual(changed[0],baseline[0]);
 assert.notDeepEqual(changed[1].rotation,baseline[1].rotation);
 assert.notDeepEqual(changed[1].translation,baseline[1].translation);
 assert.deepEqual(changed[2],baseline[2]); // Child keeps local transform; its world points follow the parent.
 const offset=pose.asset.mesh.positions.length-1;
 assert.notDeepEqual(pose.asset.mesh.positions[offset],neutral.asset.mesh.positions[offset]);
 const pivot=[.12,.23,0];const rotated=[-.23,.12,0];
 assert.ok(pivot.every((p,i)=>Math.abs(changed[1].translation[i]+rotated[i]-baseline[1].translation[i]-p)<1e-10));
 assert.deepEqual(adapter.compileAssemblyStudy(configured).glb,neutral.glb);
 for(const bad of [{partId:"missing",axis:"z",degrees:20},{partId:"stem",axis:"q",degrees:90},{partId:"stem",axis:"x",degrees:181}])assert.throws(()=>adapter.compileAssemblyStudy(configured,bad),RangeError);
});
test("the example can use a selected outline as the base without changing any other part",()=>{
 assert.equal(typeof adapter.assemblyFromOutline,"function");
 const operand={d:"M0 0 H20 V40 H0 Z",matrix:[2,0,0,1,3,4]};
 const source=JSON.parse(adapter.assemblyFromOutline(operand,{width:.55,depth:.06}));
 const example=JSON.parse(adapter.exampleAssemblyRecipe());
 assert.deepEqual(source.parts.slice(1),example.parts.slice(1));
 assert.equal(source.parts[0].recipe.family,"artwork-extrusion");
 assert.equal(source.parts[0].recipe.parameters.depth,.06);
 const made=adapter.compileAssemblyStudy(JSON.stringify(source));
 const glb=made.glb, d=new DataView(glb.buffer), gltf=JSON.parse(new TextDecoder().decode(glb.slice(20,20+d.getUint32(12,true))));
 assert.deepEqual(gltf.nodes[0].children,[1]);
 assert.equal(gltf.nodes[0].extras.provenance,"extruded-from-planar-outline");
 assert.equal(gltf.nodes[1].translation[1],.03);
 assert.deepEqual(operand,{d:"M0 0 H20 V40 H0 Z",matrix:[2,0,0,1,3,4]});
 assert.throws(()=>adapter.assemblyFromOutline({...operand,d:"M0 0 C2 2 4 4 4 0 L0 4 Z"},{width:.55,depth:.06}),RangeError);
});
