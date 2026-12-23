import {test} from "node:test";import assert from "node:assert/strict";import {rasterizeGeometryFaces} from "../geometry-render.mjs";
test("smooth geometry rasterizer retains transparent background, interpolates vertex color and resolves depth independently of draw order",()=>{
 const projected=[[1,1,1],[9,1,1],[1,9,1],[1,1,0],[9,1,0],[1,9,0]];
 const points=projected.map(p=>[...p]),mesh={faces:[[0,1,2],[3,4,5]],faceSmooth:[true,true],faceMaterials:[[1,1,1,1],[0,0,0,1]],vertexColors:[[1,0,0],[0,1,0],[0,0,1],[0,0,0],[0,0,0],[0,0,0]]};
 const pixels=rasterizeGeometryFaces(10,10,projected,points,mesh,[1,1,1,1]);
 const sample=(x,y)=>Array.from(pixels.slice(4*(y*10+x),4*(y*10+x)+4));assert.equal(sample(9,9)[3],0);assert.equal(sample(2,2)[3],255);assert.ok(sample(2,2)[0]>sample(5,2)[0]);assert.ok(sample(5,2)[1]>sample(2,2)[1]);
 const reversed={...mesh,faces:[...mesh.faces].reverse(),faceSmooth:[...mesh.faceSmooth].reverse(),faceMaterials:[...mesh.faceMaterials].reverse()};assert.deepEqual(rasterizeGeometryFaces(10,10,projected,points,reversed,[1,1,1,1]),pixels);
});
test("texture colors remain spatially detailed even on a single coarse triangle and reversed winding",()=>{
 const points=[[1,1,1],[13,1,1],[1,13,1]],field={grid:4,rgb:Array.from({length:16},(_,i)=>i%4===1?"ff0000":"0000ff").join("")};
 const mesh={faces:[[2,1,0]],vertexUVs:[[0,0],[1,0],[0,1]],faceTextures:[field]};
 const image=rasterizeGeometryFaces(14,14,points,points,mesh,[1,1,1,1]),at=(x,y)=>Array.from(image.slice((y*14+x)*4,(y*14+x)*4+4));
 assert.ok(at(5,2)[0]>at(5,2)[2]);assert.ok(at(2,2)[2]>at(2,2)[0]);assert.equal(at(5,2)[3],255);
});
