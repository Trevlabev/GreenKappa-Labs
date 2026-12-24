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
test("closed constructive serrated leaf and asymmetric dorsal shell have geometric and vertex-material detail",()=>{
 const leaf=build("semantic-leaf",{width:.09,height:.26,depth:.022,edgeColor:[.05,.12,.19]});
 assert.ok(leaf.report.valid);assert.equal(leaf.report.components,1);assert.equal(leaf.report.euler,2);assert.equal(leaf.report.bounds[1][0],0);assert.ok(Math.abs(leaf.report.bounds[1][1]-.26)<1e-8);assert.ok(leaf.mesh.positions.some(p=>p[2]>.022),"blade should bow through depth");assert.ok(leaf.mesh.vertexColors.some(c=>c[0]<.09)&&leaf.mesh.vertexColors.some(c=>c[0]>.11));assert.ok(exportGLB(leaf).byteLength>1000);
 const shell=build("semantic-elytron",{width:.20,height:.53,depth:.19,edgeColor:[.9,.6,.2]});assert.ok(shell.report.valid);assert.equal(shell.report.euler,2);assert.ok(shell.report.bounds[2][1]>Math.abs(shell.report.bounds[2][0])*2);assert.ok(shell.mesh.vertexColors.some(c=>c[0]>.7));assert.ok(exportGLB(shell).byteLength>1000);
});
