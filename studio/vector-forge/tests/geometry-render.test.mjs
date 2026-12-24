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

test("studio lighting reveals full axial form with correct reflected-camera normals and neutral clay preserves exact silhouette",async()=>{
 const {artworkAxialMesh}=await import("../procedural-geometry-core.mjs"),{projectGeometryPoints,geometryStudioLight}=await import("../geometry-render.mjs");
 const mesh=artworkAxialMesh([[-.1,-.2],[.1,-.2],[.18,-.1],[.2,0],[.18,.1],[.1,.2],[-.1,.2],[-.18,.1],[-.2,0],[-.18,-.1]],.4,48);
 const field={grid:4,rgb:"346e71".repeat(16)};mesh.faceTextures=mesh.faces.map(()=>field);mesh.vertexUVs=mesh.positions.map(()=>[.5,.5]);
 const points=projectGeometryPoints(mesh.positions,90,0,true),screen=points.map(([x,y,z])=>[80+300*x,80+300*y,z]),render=lighting=>rasterizeGeometryFaces(160,160,screen,points,mesh,[.2,.4,.5,1],{lighting}),art=render("artwork"),studio=render("studio"),clay=render("clay");
 const alpha=a=>a.filter((_,i)=>i%4===3),green=a=>a.filter((_,i)=>i%4===1&&a[i+2]===255),range=a=>Math.max(...green(a))-Math.min(...green(a));
 assert.deepEqual(alpha(art),alpha(studio));assert.deepEqual(alpha(art),alpha(clay));assert.ok(range(studio)>range(art)*2);assert.ok(range(clay)>30);
 assert.ok(geometryStudioLight([0,0,-1])[0]>geometryStudioLight([0,0,1])[0]);assert.notDeepEqual(studio,art);assert.notDeepEqual(clay,studio);
});
