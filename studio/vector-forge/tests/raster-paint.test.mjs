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

test("native tonal adjustment preserves alpha, unselected and transparent samples; fractional selections work in tile coordinates",async()=>{
 const {adjustRasterTone}=await import("../raster-paint.mjs");
 const src=new Uint8ClampedArray([200,50,20,255,200,50,20,128,200,50,20,0,200,50,20,255]),same=src.slice();
 assert.equal(adjustRasterTone(src,2,2,{}),0);assert.deepEqual(src,same);
 const sel=new Uint8Array(16);sel[5]=255;sel[6]=128;sel[9]=255;sel[10]=0;
 assert.equal(adjustRasterTone(src,2,2,{saturation:-100},sel,{stride:4,x:1,y:1}),2);
 assert.equal(src[0],src[1]);assert.equal(src[1],src[2]);assert.equal(src[3],255);
 assert.ok(src[4]>src[5]&&src[4]<same[4]);assert.equal(src[7],128);assert.deepEqual(src.slice(8),same.slice(8));
 assert.throws(()=>adjustRasterTone(src,2,2,{contrast:101}),/Invalid/);assert.throws(()=>adjustRasterTone(src,2,2,{contrast:10},new Uint8Array(1)),/Invalid/);
});

test("levels use native input endpoints and midtone gamma with exact neutral identity",async()=>{
 const {adjustRasterTone}=await import("../raster-paint.mjs");
 const a=new Uint8ClampedArray([32,128,224,255,64,128,192,127]),base=a.slice();
 assert.equal(adjustRasterTone(a,2,1,{curves:{rgb:[64,128,192]},gradient:{dark:[0,0,0],light:[255,255,255],mix:0}}),0);assert.deepEqual(a,base);
 adjustRasterTone(a,2,1,{black:32,white:224,gamma:2});assert.deepEqual([...a.slice(0,4)],[0,180,255,255]);assert.equal(a[7],127);
 assert.throws(()=>adjustRasterTone(a,2,1,{black:200,white:100}),/Invalid levels/);
});
test("channel curves have bounded smooth interpolation, exact anchors, preserve alpha and selection",async()=>{
 const {adjustRasterTone,toneCurveTable}=await import("../raster-paint.mjs");
 const points=[30,160,230],lut=toneCurveTable(points);assert.deepEqual([lut[0],lut[64],lut[128],lut[192],lut[255]],[0,...points,255]);
 for(let i=1;i<256;i++)assert.ok(lut[i]>=lut[i-1]);
 const reversed=toneCurveTable([180,60,200]);for(let i=65;i<128;i++)assert.ok(reversed[i]>=60&&reversed[i]<=180);
 const a=new Uint8ClampedArray([64,128,192,180,64,128,192,255,64,128,192,0]);const mask=new Uint8Array([255,128,255]);
 assert.equal(adjustRasterTone(a,3,1,{curves:{r:points,b:[64,128,224]}},mask),2);
 assert.deepEqual([...a],[30,128,224,180,47,128,208,255,64,128,192,0]);
 assert.throws(()=>adjustRasterTone(a,3,1,{curves:{rgb:[-1,50,240]}}),/Invalid curve/);
});
test("gradient map uses post-curve luminance, controlled mix, preserves original alpha and unselected bytes",async()=>{
 const {adjustRasterTone}=await import("../raster-paint.mjs");
 const a=new Uint8ClampedArray([0,0,0,120,255,255,255,255,128,128,128,255,32,64,128,255]),selection=new Uint8Array([255,255,128,0]);
 adjustRasterTone(a,4,1,{gradient:{dark:[10,20,30],light:[210,220,230],mix:100}},selection);
 assert.deepEqual([...a],[10,20,30,120,210,220,230,255,119,124,129,255,32,64,128,255]);
 assert.throws(()=>adjustRasterTone(a,4,1,{gradient:{dark:[0,0,0],light:[255,255,300],mix:100}}),/Invalid gradient/);
});

test("native Gaussian detail reads genuine neighboring halo without tile seams and avoids transparent-edge darkening",async()=>{
 const {filterRasterPigment,blendRasterAdjustment}=await import("../raster-paint.mjs"),w=24,h=8,radius=4;
 const original=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=(y*w+x)*4;original.set(x<12?[40,90,150,180]:[220,170,70,255],k);}
 original[3]=0;
 const filter=(x0,ww,amount)=>{const core=new Uint8ClampedArray(ww*h*4),halo=new Uint8ClampedArray((ww+2*radius)*(h+2*radius)*4),pw=ww+2*radius;
 for(let y=-radius;y<h+radius;y++)for(let x=-radius;x<ww+radius;x++){const sx=x+x0;if(sx<0||sx>=w||y<0||y>=h)continue;const src=(y*w+sx)*4;halo.set(original.subarray(src,src+4),((y+radius)*pw+x+radius)*4);if(x>=0&&x<ww)core.set(original.subarray(src,src+4),(y*ww+x)*4);}
 filterRasterPigment(core,ww,h,halo,{radius,amount});return core;};
 const full=filter(0,w,100),left=filter(0,12,100),right=filter(12,12,100);
 for(let y=0;y<h;y++){assert.deepEqual(left.slice(y*48,(y+1)*48),full.slice(y*w*4,y*w*4+48));assert.deepEqual(right.slice(y*48,(y+1)*48),full.slice(y*w*4+48,(y+1)*w*4));}
 assert.deepEqual([...full.slice(4,8)],[40,90,150,180]);assert.ok(full[(4*w+11)*4]>40&&full[(4*w+12)*4]<220);
 const sharp=filter(0,w,-100);assert.ok(sharp[(4*w+11)*4]<40&&sharp[(4*w+12)*4]>220);
 const mask=new Uint8Array(w*h);mask[4*w+11]=128;const candidate=full.slice();assert.equal(blendRasterAdjustment(candidate,original,w,h,mask),1);assert.equal(candidate[(4*w+11)*4],Math.round((full[(4*w+11)*4]-40)*128/255+40));
 assert.deepEqual(candidate.slice((4*w+12)*4,(4*w+12)*4+4),original.slice((4*w+12)*4,(4*w+12)*4+4));for(let i=3;i<full.length;i+=4)assert.equal(full[i],original[i]);
});

test("radial symmetry rotates native center, nib and tilt without repeated center dabs",async()=>{
 const {mirroredRasterDabs}=await import("../raster-paint.mjs"),d={x:70,y:40,diameter:10,angle:0,tiltX:18,tiltY:0,alpha:.75};
 const a=mirroredRasterDabs(d,100,80,"radial-4"),round=v=>Math.round(v*1e6)/1e6;
 assert.deepEqual(a.map(q=>[round(q.x),round(q.y)]),[[70,40],[50,60],[30,40],[50,20]]);assert.equal(a[1].angle,Math.PI/2);assert.deepEqual([round(a[1].tiltX),round(a[1].tiltY)],[0,18]);assert.equal(a[3].alpha,.75);
 assert.equal(mirroredRasterDabs({...d,x:50},100,80,"radial-8").length,1);assert.equal(mirroredRasterDabs(d,100,80,"radial-6").length,6);
});
