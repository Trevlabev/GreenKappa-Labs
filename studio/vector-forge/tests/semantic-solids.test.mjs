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
test("a swept fish-fin fan has a broad ray-supported trailing edge, thin curved closed surface and distinct color bands",()=>{
 const fin=build("semantic-fin",{width:.16,height:.21,depth:.018,edgeColor:[.86,.68,.35]});
 assert.ok(fin.report.valid);assert.equal(fin.report.components,1);assert.equal(fin.report.euler,2);
 assert.equal(fin.report.bounds[1][0],0);assert.ok(fin.mesh.positions.some(p=>p[2]>.018));
 const trailing=fin.mesh.positions.filter(p=>p[1]>.16);assert.ok(Math.max(...trailing.map(p=>p[0]))-Math.min(...trailing.map(p=>p[0]))>.09);
 assert.ok(fin.mesh.vertexColors.some(c=>c[0]>.6));assert.ok(fin.mesh.vertexColors.some(c=>c[0]<.3));
 assert.ok(exportGLB(fin).byteLength>1000);
});
test("open dome shell has a connected hollow interior and raised front rim",()=>{
 const a=build("semantic-dome",{width:.55,height:.31,depth:.46,wall:.022});
 assert.ok(a.report.valid);assert.equal(a.report.components,1);assert.equal(a.report.euler,2);
 assert.ok(a.mesh.positions.some(v=>v[1]>.30));assert.ok(a.mesh.positions.some(v=>v[1]<.01&&v[2]<-.20));
 assert.ok(a.mesh.positions.filter(v=>v[2]>.18).every(v=>v[1]>.08));
 assert.throws(()=>build("semantic-dome",{width:.55,height:.31,depth:.46,wall:.2}),/parameters/);
});
test("native contour panel keeps the bounded outline and bends through independent depth",()=>{
 const p=build("semantic-panel",{width:.28,height:.16,depth:.012,outline:[[-.5,.1,-.1],[.22,-.5,0],[.5,.08,.25],[-.2,.5,0]],elevations:Array(13).fill(.1)});
 assert.ok(p.report.valid);assert.equal(p.report.components,1);assert.ok(p.report.bounds[2][1]-p.report.bounds[2][0]>.05);
 assert.throws(()=>build("semantic-panel",{width:.28,height:.16,depth:.012,outline:[[-.5,-.5,0],[.5,.5,0],[-.5,.5,0],[.5,-.5,0]],elevations:Array(13).fill(0)}),/profile/i);
});
