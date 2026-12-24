import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {pngDimensions,rasterSize,rasterPoint,paintDabs,brushDab,hasEmbeddedRaster,centerlineFrame,paintRasterDab,createRasterStrokePlanner,rasterStampMask,rasterStampGeometry,drawRasterStamp} from "../raster-paint.mjs";
import {makeDocument,readDocument} from "../document-model.mjs";
const png="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==";
test("embedded PNG dimensions are bounded; external and malformed URLs rejected",()=>{assert.deepEqual(pngDimensions(png),{width:1,height:1});for(const s of ["https://example.com/image.png","data:image/svg+xml;base64,AAAA","data:image/png;base64,AAAA",png+"!"])assert.throws(()=>pngDimensions(s));const bytes=Buffer.from(png.slice(22),"base64");bytes.writeUInt32BE(1025,16);assert.throws(()=>pngDimensions("data:image/png;base64,"+bytes.toString("base64")));});
test("raster resolution preserves artboard aspect; coordinate conversion uses registration",()=>{assert.deepEqual(rasterSize([10,20,400,800]),[512,1024]);assert.deepEqual(rasterPoint({x:210,y:420,p:.8},[10,20,400,800],512,1024),{x:256,y:512,p:.8});assert.throws(()=>rasterSize([0,0,0,1]));});
test("paint interpolation covers stroke endpoints and pressure",()=>{const from={x:0,y:0,p:.2},to={x:100,y:0,p:1},samples=paintDabs(from,to,20,.1);assert.equal(samples.length,50);assert.deepEqual(samples.at(-1),to);assert.ok(samples.every((p,i)=>Math.abs(p.x-(i+1)*2)<1e-8));assert.ok(brushDab(.2,20,.5,true,true).radius<brushDab(1,20,.5,true,true).radius);assert.equal(brushDab(1,20,.5,true,true).alpha,.5);assert.equal(brushDab(.2,20,.5,false,false).radius,10);});
test("dab renders using bounded gradient and explicit compositing mode",()=>{const calls=[],ctx={createRadialGradient(...a){calls.push(a);return {addColorStop(){}};},beginPath(){},arc(...a){calls.push(a);},fill(){calls.push(this.globalCompositeOperation,this.globalAlpha);}};paintRasterDab(ctx,{x:5,y:6,p:1},{size:10,flow:.4,pressureSize:true,pressureFlow:false,hardness:.6,color:"#123456",erase:true});assert.equal(calls[2],"destination-out");assert.equal(calls[3],.4);assert.equal(ctx.globalCompositeOperation,"source-over");});
test("contour handles follow local centerline arc length",()=>{assert.deepEqual(centerlineFrame([[0,0],[10,0],[10,30]],.625),{x:10,y:15,nx:-1,ny:0});const f=centerlineFrame([[0,0],[10,0]],.5);assert.equal(f.x,5);assert.equal(f.ny,1);});
test("hybrid SVG remains intact through unified document serialization",()=>{const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M0 0L100 100"/><image data-vf-raster="paint" href="'+png+'" x="0" y="0" width="100" height="100"/></svg>',project={version:1,id:"vf-hybrid",name:"Hybrid",svg,effects:{}},doc=makeDocument(project);assert.equal(readDocument(JSON.parse(JSON.stringify(doc))).artwork.svg,svg);assert.ok(hasEmbeddedRaster(svg));assert.ok(!hasEmbeddedRaster("<svg><path/></svg>"));});
test("runtime wiring includes raster handlers, local-only guards and unified SVG exports",()=>{const app=readFileSync(new URL("../app.mjs",import.meta.url),"utf8"),html=readFileSync(new URL("../index.html",import.meta.url),"utf8");for(const id of ["raster-paint-mode","raster-erase-mode","raster-layer-list","raster-mask-add","sculpt-canvas"])assert.ok(html.includes('id="'+id+'"'));assert.ok(app.includes("hasEmbeddedRaster(base.svg)"));assert.ok(app.includes("hasEmbeddedRaster(snapshot.svg)"));assert.ok(app.includes("commitRasterStroke"));assert.ok(app.includes("Raster masks require exactly one raster layer owner"));});

test("raster planner preserves spacing across pointer event boundaries",()=>{const run=xs=>{const d=[],p=createRasterStrokePlanner({size:20,spacing:.2,pressureSize:false,stabilization:0},[0,0,100,100],100,100,x=>d.push(x));for(const x of xs)p.add({x,y:10,p:1});p.finish();return d;};const a=run([0,100]),b=run([0,7,13,28,53,73,100]);assert.equal(a.length,b.length);for(let i=0;i<a.length;i++)assert.ok(Math.abs(a[i].x-b[i].x)<1e-8);});
test("raster planner scales brush diameter and uses pressure dynamics",()=>{const out=[],p=createRasterStrokePlanner({size:20,spacing:.2,pressureSize:true,pressureFlow:true,stabilization:0},[0,0,100,100],200,200,d=>out.push(d));p.add({x:10,y:10,p:.1});p.add({x:50,y:10,p:1});p.finish();assert.equal(out[0].x,20);assert.ok(out[0].diameter<out.at(-1).diameter);assert.ok(out[0].alpha<out.at(-1).alpha);assert.ok(out.at(-1).diameter>39&&out.at(-1).diameter<=40);const full=[],q=createRasterStrokePlanner({size:20,pressureSize:true},[0,0,100,100],200,200,d=>full.push(d));q.add({x:10,y:10,p:1});assert.equal(full[0].diameter,40);});
test("raster stabilization retains endpoint and rejects invalid registration",()=>{const out=[],p=createRasterStrokePlanner({size:10,spacing:.1,pressureSize:false,stabilization:.8},[0,0,100,100],100,100,d=>out.push(d));p.add({x:0,y:10,p:1});p.add({x:50,y:20,p:1});p.finish();assert.ok(Math.hypot(out.at(-1).x-50,out.at(-1).y-20)<1);assert.throws(()=>createRasterStrokePlanner({},[0,0,0,100],100,100,()=>{}));});

test("raster stamp alpha respects selected tip and grain",()=>{const tip={kind:"brush",size:2,values:[255,0,128,255]},grain={kind:"grain",size:2,values:[255,255,0,128]};assert.deepEqual([...rasterStampMask(tip,null).alpha],tip.values);assert.deepEqual([...rasterStampMask(tip,grain,.8,1).alpha],[255,0,0,128]);const soft=rasterStampMask(null,null,0),hard=rasterStampMask(null,null,.9);assert.equal(soft.size,128);assert.ok(soft.alpha[64*128+100]<hard.alpha[64*128+100]);assert.equal(hard.alpha[0],0);});
test("tilt shaping is optional, bounded and respects nib rotation",()=>{const d={diameter:40,tiltX:90,tiltY:0,angle:Math.PI/3};assert.deepEqual(rasterStampGeometry(d,false),{width:40,height:40,angle:Math.PI/3});const g=rasterStampGeometry(d,true);assert.equal(g.width,40);assert.ok(Math.abs(g.height-14)<1e-10);assert.equal(g.angle,d.angle);});
test("textured stamp restores canvas drawing state",()=>{const calls=[],stamp={},ctx={save(){calls.push("save");},translate(...a){calls.push(a);},rotate(a){calls.push(a);},drawImage(...a){calls.push(a);},restore(){calls.push("restore");}};drawRasterStamp(ctx,stamp,{x:4,y:5,diameter:20,angle:0,alpha:.4},false);assert.deepEqual(calls,["save",[4,5],0,[stamp,-10,-10,20,20],"restore"]);assert.equal(ctx.globalAlpha,.4);});

test("explicit print-size mode preserves physical 300 PPI and refuses unsafe allocation",async()=>{
 const {printRasterSize,checkRasterCapacity}=await import("../raster-paint.mjs");
 assert.deepEqual(printRasterSize([0,0,850,1100],279.4),[2550,3300]);
 assert.throws(()=>printRasterSize([0,0,1,1],500),/exceeds/);
 const bytes=Buffer.from(png.slice(22),"base64");bytes.writeUInt32BE(2550,16);bytes.writeUInt32BE(3300,20);
 const header="data:image/png;base64,"+bytes.toString("base64");assert.throws(()=>pngDimensions(header));assert.deepEqual(pngDimensions(header,true),{width:2550,height:3300});
 assert.equal(checkRasterCapacity(Array.from({length:12},()=>({width:1024,height:1024,type:"paint"}))).layers,12);
 assert.throws(()=>checkRasterCapacity(Array.from({length:3},()=>({width:2550,height:3300,type:"paint"}))),/budget/);
});

test("contiguous fill respects disconnected regions, threshold, transparent pixels and alpha lock",async()=>{
 const {fillRasterPixels}=await import("../raster-paint.mjs"),r=[220,20,20,255],black=[0,0,0,255],blue=[20,30,240,255];
 const data=new Uint8ClampedArray([...r,...r,...black,...r,...r,...r,...black,...r,...r,...r,...black,...r]);
 assert.equal(fillRasterPixels(data,4,3,0,0,blue),6);assert.deepEqual([...data.slice(3*4,4*4)],r);
 const translucent=new Uint8ClampedArray([0,0,0,0,255,0,0,127,250,0,0,127,0,0,0,0]);
 assert.equal(fillRasterPixels(translucent,4,1,0,0,blue,100,true),0);
 assert.equal(fillRasterPixels(translucent,4,1,1,0,blue,3,true),2);
 assert.deepEqual([...translucent],[0,0,0,0,20,30,240,127,20,30,240,127,0,0,0,0]);
});

test("four-way native symmetry mirrors angle and tilt without duplicating axis dabs",async()=>{
 const {mirroredRasterDabs}=await import("../raster-paint.mjs"),d={x:20,y:30,diameter:8,angle:.7,tiltX:13,tiltY:4};
 const four=mirroredRasterDabs(d,100,80,"quad");assert.deepEqual(four.map(q=>[q.x,q.y]),[[20,30],[80,30],[20,50],[80,50]]);assert.equal(four[1].angle,-.7);assert.equal(four[1].tiltX,-13);assert.equal(four[3].angle,.7);assert.equal(four[3].flipY,true);assert.equal(mirroredRasterDabs({...d,x:50},100,80,"quad").length,2);
});

test("spatial tile grids enforce bounds and allocate capacity by actual persisted tile pixels",async()=>{
 const {checkRasterCapacity,rasterTileGrid,rasterTileRegistration}=await import("../raster-paint.mjs"),grid=rasterTileGrid(2550,3300,true),last=rasterTileRegistration(grid,[0,0,850,1100],grid.cols-1,grid.rows-1);assert.equal(last.w,246);assert.equal(last.h,228);assert.throws(()=>rasterTileRegistration(grid,[0,0,850,1100],grid.cols,0));
 const layers=Array.from({length:20},()=>({width:2550,height:3300,type:"paint",tiled:true,allocatedPixels:0}));layers[0].allocatedPixels=3*256*256;assert.equal(checkRasterCapacity(layers).pixels,196608);assert.throws(()=>checkRasterCapacity([{...layers[0],allocatedPixels:2550*3300+1}]));assert.throws(()=>checkRasterCapacity(Array.from({length:3},()=>({width:2550,height:3300,type:"paint"}))));
});
test("native selected pixels preserve straight color, exact binary partition and bounded masked alpha",async()=>{const {splitRasterSelectionPixels}=await import("../raster-paint.mjs");const src=new Uint8ClampedArray([255,10,20,180,200,55,70,255,20,50,80,110,100,20,30,240]);const keep=src.slice(),selection=new Uint8Array([128,255,0,70]),mask=new Uint8Array([110,170,255,240]);const split=splitRasterSelectionPixels(src,selection,{lift:true,maskAlpha:mask});assert.deepEqual(src,keep);assert.deepEqual([...split.remaining.slice(4,8)],[0,0,0,0]);assert.deepEqual([...split.remaining.slice(8,12)],[20,50,80,110]);for(let i=0;i<4;i++){const a=src[4*i+3],m=mask[i]/255,b=split.copied[4*i+3]*m,c=split.remaining[4*i+3]*m;assert.ok(Math.abs(b+c*(1-b/255)-a*m)<=1);}
const copy=splitRasterSelectionPixels(src,selection);assert.equal(copy.remaining,null);assert.deepEqual(copy.copied,split.copied);assert.deepEqual(src,keep);});

test("matching visible pigment selects disconnected tiled pixels without allocating or altering source paint",async()=>{
 const {selectMatchingRasterColor}=await import("../raster-paint.mjs"),red=[230,0,0,255],blue=[0,0,230,255],clear=[230,0,0,0],left=new Uint8ClampedArray([...red,...blue,...clear,...red]),right=new Uint8ClampedArray([...red,...blue,...red,...clear]),mask=new Uint8Array(8),before=left.slice();
 assert.equal(selectMatchingRasterColor(left,2,2,red,0,mask,{stride:4,x:0}),2);assert.equal(selectMatchingRasterColor(right,2,2,red,0,mask,{stride:4,x:2}),2);
 assert.deepEqual([...mask],[255,0,255,0,0,255,255,0]);assert.deepEqual(left,before);
 selectMatchingRasterColor(right,2,2,blue,0,mask,{stride:4,x:2,operation:"add"});assert.equal(mask[3],255);
 selectMatchingRasterColor(left,2,2,red,0,mask,{stride:4,x:0,operation:"subtract"});assert.equal(mask[0],0);assert.equal(mask[5],0);assert.equal(mask[2],255);
 assert.throws(()=>selectMatchingRasterColor(left,2,2,clear,10,mask),/Invalid visible pigment/);
});
