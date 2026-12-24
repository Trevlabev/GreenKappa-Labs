import test from "node:test";
import assert from "node:assert/strict";
import {evaluateRecipe,exportGLB} from "../procedural-geometry-core.mjs";
const build=(family,parameters)=>evaluateRecipe({version:1,id:"semantic-part",family,parameters,material:[.12,.22,.4,1]});
test("volumetric primitives construct real depth and watertight editable surfaces",()=>{
 const parts=[
  ["semantic-ellipsoid",{width:.8,height:.6,depth:.5}],
  ["semantic-open-box",{width:.8,height:.32,depth:.55,wall:.045,roundness:.18}],
  ["semantic-box-band",{width:.82,height:.045,depth:.57,wall:.04,roundness:.18}],
  ["semantic-vault",{width:.8,height:.28,depth:.55,wall:.035}],
  ["semantic-icosahedron",{radius:.16,edgeColor:[.92,.65,.15]}]
 ];
 for(const [name,args] of parts){
  const a=build(name,args);assert.ok(a.report.valid,name);assert.equal(a.report.components,1);assert.ok(a.report.bounds[2][1]-a.report.bounds[2][0]>(name==="semantic-icosahedron"?.2:.4));assert.ok(exportGLB(a).byteLength>1000);
 }
 const box=build("semantic-open-box",parts[1][1]);assert.ok(box.mesh.positions.some(v=>Math.abs(v[1]-(.32*.5))<1e-6));assert.ok(box.mesh.positions.some(v=>Math.abs(v[0]-(.8/2-.045))<.01&&Math.abs(v[1]-(.32*.5))<1e-6));
 const band=build("semantic-box-band",parts[2][1]);assert.equal(band.report.euler,0);
 const die=build("semantic-icosahedron",parts[4][1]);assert.ok(die.mesh.vertexColors?.some(v=>v[0]>.9));assert.ok(die.mesh.vertexColors?.some(v=>v[0]<.2));
});
test("semantic solids validate wall fit, dimensions and color",()=>{
 assert.throws(()=>build("semantic-open-box",{width:.8,height:.32,depth:.55,wall:.31,roundness:.18}),/wall|parameters/);
 assert.throws(()=>build("semantic-ellipsoid",{width:.8,height:0,depth:.5}),/parameters/);
 assert.throws(()=>build("semantic-icosahedron",{radius:.16,edgeColor:[2,.65,.15]}),/parameters/);
});
