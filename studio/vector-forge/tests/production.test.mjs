import test from "node:test";
import assert from "node:assert/strict";
import {physicalSize,printTiles,pixelMetrics,referencePixels,makePrintPDF,gapMetrics,colorMask} from "../production.mjs";
test("artboard physical dimensions preserve aspect ratio",()=>{const s=physicalSize([0,0,400,540],270);assert.equal(s.width,200);assert.equal(s.height,270);assert.throws(()=>physicalSize([0,0,0,5],150));});
test("tiling covers requested dimensions with exact overlaps",()=>{for(const paper of ["letter","a4"]){const l=printTiles(400,600,paper,10);assert.ok(l.tiles.some(t=>t.x+t.w===400&&t.y+t.h===600));assert.equal(l.tiles[1].x,l.tiles[0].w-10);assert.ok(l.tiles.every(t=>t.w<=l.pw-24&&t.h<=l.ph-32));}});
test("transparent samples are excluded from coverage and black maps",()=>{const p=new Uint8ClampedArray([0,0,0,255,255,255,255,255,80,80,80,0]);assert.equal(pixelMetrics(p,3,1).darkFraction,.5);assert.equal(referencePixels(p,"black")[7],0);assert.equal(referencePixels(p,"black")[11],0);});
test("PDF page size and all cross-reference offsets",()=>{const l=printTiles(200,300,"letter",10),bytes=new Uint8Array([255,216,255,217]);const p=makePrintPDF(l,l.tiles.map(()=>({w:1,h:1,bytes})),true),s=Buffer.from(p).toString("latin1");const x=Number(s.match(/startxref\n(\d+)/)[1]);assert.equal(s.slice(x,x+4),"xref");const rows=s.slice(x).split("\n");for(let i=1;i<Number(rows[1].split(" ")[1]);i++){const offset=Number(rows[i+2].slice(0,10));assert.ok(s.slice(offset).startsWith(i+" 0 obj"));}assert.ok(s.includes("/MediaBox [0 0 612.0000 792.0000]"));assert.ok(s.includes("50 mm check"));assert.ok(s.includes("mirrored"));});
test("sampled gaps and color separation",()=>{const p=new Uint8ClampedArray([255,0,0,255,0,0,0,0,0,0,255,255]);assert.deepEqual(gapMetrics(p,3,1,.2,.2,.3),{total:1,narrow:1,min:.2});assert.equal(colorMask(p,"#ff0000",0)[3],255);assert.equal(colorMask(p,"#ff0000",0)[11],0);});
test("lossless dark stencil PDF frame preserves exact opaque grayscale samples",async()=>{
 const {darkStencilPixels,stencilGrayBytes,losslessStencilPage}=await import("../production.mjs");
 const {inflateSync}=await import("node:zlib");
 const rgba=new Uint8ClampedArray([20,20,20,255,144,144,144,255,0,0,0,0,20,20,20,128]);
 const mask=darkStencilPixels(rgba,4,1,45);assert.equal(mask.ink,2);assert.equal(mask.coverage,.5);assert.deepEqual([...mask.pixels].filter((_,i)=>i%4===3),[255,0,0,128]);
 // White-composited antialias samples remain byte-exact in PDF.
 const gray=new Uint8ClampedArray([0,0,0,255,255,255,255,255,127,127,127,255]);
 assert.deepEqual([...stencilGrayBytes(gray,3,1)],[0,255,127]);
 assert.throws(()=>stencilGrayBytes(new Uint8ClampedArray([10,20,30,255]),1,1),/grayscale/);
 const page=await losslessStencilPage(gray,3,1);assert.deepEqual([...inflateSync(page.bytes)],[0,255,127]);
 const pdf=makePrintPDF(printTiles(20,10),[page]);const text=Buffer.from(pdf).toString("latin1");
 assert.match(text,/\/ColorSpace \/DeviceGray \/BitsPerComponent 8 \/Filter \/FlateDecode/);
 assert.doesNotMatch(text,/DCTDecode/);
 assert.throws(()=>darkStencilPixels(rgba,4,1,256));
});
