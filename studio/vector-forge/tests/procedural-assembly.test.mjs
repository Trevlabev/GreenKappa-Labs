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
