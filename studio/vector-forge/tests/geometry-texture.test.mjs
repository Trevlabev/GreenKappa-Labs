import test from "node:test";import assert from "node:assert/strict";import {inflateSync} from "node:zlib";
import {encodeProjectedTexture,decodeProjectedTexture,PROJECTED_TEXTURE_LIMIT} from "../geometry-texture.mjs";
import {sampleProjectedTexture,semanticRasterVolumeProposals,assemblyFromArtwork} from "../procedural-assembly.mjs";
import {evaluateRecipe,exportGLB,artworkOutlineSample} from "../procedural-geometry-core.mjs";
import {evaluateFramedJSON,exportAssembly} from "../frames.mjs";
import {geometryMotionPreview} from "../geometry-motion.mjs";
import {rasterizeGeometryFaces,projectGeometryPoints} from "../geometry-render.mjs";
function textureFromGLB(bytes,i=0){const b=Buffer.from(bytes),len=b.readUInt32LE(12),g=JSON.parse(b.subarray(20,20+len)),v=g.bufferViews[g.images[i].bufferView],png=b.subarray(28+len+v.byteOffset,28+len+v.byteOffset+v.byteLength),w=png.readUInt32BE(16),h=png.readUInt32BE(20),raw=inflateSync(png.subarray(41,41+png.readUInt32BE(33))),rgb=Buffer.concat(Array.from({length:h},(_,y)=>raw.subarray(y*(1+w*3)+1,(y+1)*(1+w*3))));return {w,h,rgb};}
test("rectangular projected textures preserve exact RGB, native GLB width/height, UVs and motion renderer",()=>{
 const w=80,h=12,rgb=Uint8Array.from({length:w*h*3},(_,i)=>(i*13)%256),field=encodeProjectedTexture(w,h,rgb);
 assert.deepEqual(decodeProjectedTexture(field),{width:w,height:h,rgb});
 assert.equal(field.data.length,4*w*h);
 assert.throws(()=>decodeProjectedTexture({...field,data:field.data.slice(2)}),/Invalid/);
 assert.throws(()=>decodeProjectedTexture({...field,width:320,height:320}),/Invalid/);
 const profile=[[-.4,-.1],[.4,-.1],[.4,.1],[-.4,.1]],recipe={version:1,id:"rectangular-sample",family:"artwork-inflated-volume",parameters:{profile,depth:.06,subdivisions:2,projectedField:field},material:[.2,.4,.6,1]},a=evaluateRecipe(recipe);
 const png=textureFromGLB(exportGLB(a));assert.equal(png.w,w);assert.equal(png.h,h);assert.deepEqual(png.rgb,Buffer.from(rgb));assert.ok(a.mesh.vertexUVs.every(v=>v.every(x=>x>=0&&x<=1)));
 const rest=evaluateFramedJSON(JSON.stringify({version:2,id:"texture-assembly",parts:[{id:"rectangular-sample",parent:null,rotation:[0,0,0,1],offset:[0,0,0],recipe}]}));
 assert.deepEqual(textureFromGLB(exportAssembly(rest)).rgb,Buffer.from(rgb));const mesh=geometryMotionPreview(rest).mesh,points=projectGeometryPoints(mesh.positions,0,0,true),pixels=points.map(p=>[80+p[0]*120,40+p[1]*120,p[2]]);
 const actual=rasterizeGeometryFaces(160,80,pixels,points,mesh,[.5,.5,.5,1]);assert.ok(actual.some((v,i)=>i%4===3&&v===255));assert.ok(new Set(actual).size>12);
});
test("elongated visible source keeps its real aspect; no legacy-grid upsampling and bounded aggregate bytes",()=>{
 const w=200,h=100,rgba=new Uint8ClampedArray(w*h*4),mask=new Uint8Array(w*h);for(let y=30;y<42;y++)for(let x=10;x<190;x++){const i=y*w+x;mask[i]=1;rgba.set([x%6<3?240:12,30+y*3,100,255],4*i);}
 const p=[[10,30],[190,30],[190,42],[10,42]],texture=decodeProjectedTexture(sampleProjectedTexture(rgba,w,h,mask,p,2160));
 assert.ok(texture.width>=170&&texture.height>=10);assert.ok(texture.width*texture.height<=2160);assert.ok(texture.width/texture.height>12);
 const input={id:"long",label:"Thin authored band",w,h,rgba},source={w,h,rgba};const draft=semanticRasterVolumeProposals([input],source,{adaptiveTexture:true,preferOutline:true,refineSmall:true});
 assert.equal(draft.proposals.length,1);const f=draft.proposals[0].projectedField;assert.ok(f.width/f.height>10);assert.ok(f.width*f.height<=PROJECTED_TEXTURE_LIMIT);const recipe=assemblyFromArtwork(draft.proposals,{width:.3,depth:.02,rounded:true,inflated:true,preserveColor:true});const a=evaluateFramedJSON(recipe);assert.equal(a.nodes.length,1);
 const p2=textureFromGLB(exportAssembly(a));assert.equal(p2.w,f.width);assert.equal(p2.h,f.height);assert.deepEqual(p2.rgb,Buffer.from(decodeProjectedTexture(f).rgb));
 const legacy=semanticRasterVolumeProposals([input],source,{preferOutline:true,refineSmall:true}).proposals[0],rect=draft.proposals[0];
 function sourceMAE(p){const t=decodeProjectedTexture(p.projectedField),o=artworkOutlineSample(p.outline,{sampleCurves:true});let sum=0,count=0;for(let y=30;y<42;y++)for(let x=10;x<190;x++){
  const u=Math.max(0,Math.min(1,(x+.5-o.ends[0][0])/(o.ends[0][1]-o.ends[0][0])))*(t.width-1),v=Math.max(0,Math.min(1,(y+.5-o.ends[1][0])/(o.ends[1][1]-o.ends[1][0])))*(t.height-1),x0=Math.floor(u),y0=Math.floor(v),x1=Math.min(t.width-1,x0+1),y1=Math.min(t.height-1,y0+1),a=u-x0,b=v-y0;
  for(let c=0;c<3;c++){const px=(x,y)=>t.rgb[(y*t.width+x)*3+c],sample=(1-b)*((1-a)*px(x0,y0)+a*px(x1,y0))+b*((1-a)*px(x0,y1)+a*px(x1,y1));sum+=Math.abs(sample-rgba[4*(y*w+x)+c]);count++;}}return sum/count;}
 assert.ok(sourceMAE(rect)<sourceMAE(legacy)*.6);assert.ok(JSON.stringify(rect.projectedField).length<JSON.stringify(legacy.projectedField).length*.15);
});

test("validated axial source produces true cross-sectional depth, preserves projection and rejects asymmetric interpretation",async()=>{
 const {artworkAxialMesh}=await import("../procedural-geometry-core.mjs");
 const symmetric=[[-.1,-.2],[.1,-.2],[.18,-.1],[.2,0],[.18,.1],[.1,.2],[-.1,.2],[-.18,.1],[-.2,0],[-.18,-.1]],asymmetric=[[-.1,-.2],[.15,-.2],[.3,.05],[.1,.2],[-.1,.2]];
 const mesh=artworkAxialMesh(symmetric,.38,32),span=k=>Math.max(...mesh.positions.map(p=>p[k]))-Math.min(...mesh.positions.map(p=>p[k]));
 assert.ok(span(0)>.39&&span(1)>.37&&span(2)>.39);
 assert.throws(()=>artworkAxialMesh(asymmetric,.3,32),/symmetric|continuous span/);
 const p={id:"bottle",label:"Symmetric bottle",procedure:"axial-volume",depthScale:1,frontShare:.5,outline:{d:"M -0.1 -0.2 L 0.1 -0.2 L 0.18 -0.1 L 0.2 0 L 0.18 0.1 L 0.1 0.2 L -0.1 0.2 L -0.18 0.1 L -0.2 0 L -0.18 -0.1 Z",matrix:[1,0,0,1,0,0]},material:[.2,.4,.6,1],projectedField:encodeProjectedTexture(5,6,new Uint8Array(5*6*3).fill(100))};
 const recipe=assemblyFromArtwork([p],{width:.4,depth:.03,rounded:true,inflated:true,preserveColor:true}),parsed=JSON.parse(recipe);assert.equal(parsed.parts[0].recipe.family,"artwork-axial-volume");assert.ok(parsed.parts[0].recipe.parameters.depth>.39);
 const a=evaluateFramedJSON(recipe);assert.equal(a.nodes[0].asset.report.valid,true);const tex=textureFromGLB(exportAssembly(a));assert.equal(tex.w,5);assert.equal(tex.h,6);
 const fallback=JSON.parse(assemblyFromArtwork([{...p,outline:{d:"M -.1 -.2 L .15 -.2 L .3 .05 L .1 .2 L -.1 .2 Z",matrix:[1,0,0,1,0,0]}}],{width:.4,depth:.03,rounded:true,inflated:true}));assert.equal(fallback.parts[0].recipe.family,"artwork-inflated-volume");
});

test("adaptive contour fitting improves a connected narrow curved source and native projection without changing source bytes",async()=>{
 const {rasterVolumeProposals,projectedAssemblyCoverage}=await import("../procedural-assembly.mjs");const w=100,h=100,rgba=new Uint8ClampedArray(w*h*4),mask=new Uint8Array(w*h);
 for(let y=7;y<93;y++)for(let x=0;x<w;x++){const center=35+3*Math.sin((y-7)/86*Math.PI*2)+.28*y;if(Math.abs(x+.5-center)<1.5){mask[y*w+x]=1;rgba.set([100,160,80,255],(y*w+x)*4);}}
 const original=rgba.slice(),actual=adaptiveContour=>{const r=rasterVolumeProposals({rgba,w,h},{mode:"alpha",limit:1,preferOutline:true,adaptiveContour,minRegionArea:8,adaptiveTexture:true});assert.equal(r.remaining,0);const p=r.proposals[0],a=evaluateFramedJSON(assemblyFromArtwork([p],{width:.3,depth:.02,inflated:true,rounded:true,preserveColor:true}));assert.ok(a.faces<=24000&&a.vertices<=12000);return projectedAssemblyCoverage(a,[p],{width:.3,w,h,sourceMask:mask});};
 const before=actual(false),after=actual(true);assert.ok(after.iou>before.iou+.03&&after.iou>.94);assert.deepEqual(rgba,original);
});
