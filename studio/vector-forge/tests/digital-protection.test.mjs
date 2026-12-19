import test from "node:test";
import assert from "node:assert/strict";
import {conceptualPixelStudy,expandPixelProtection} from "../advanced.mjs";
const w=32,h=32,rgba=new Uint8ClampedArray(w*h*4);
for(let y=4;y<28;y++)for(let x=4;x<28;x++)rgba.set([x<16?50:200,y<16?150:70,120,255],4*(y*w+x));
const contains=(d,x,y)=>[...d.matchAll(/M(-?[\d.]+) (-?[\d.]+)L(-?[\d.]+) (-?[\d.]+)L(-?[\d.]+) (-?[\d.]+)L(-?[\d.]+) (-?[\d.]+)Z/g)].some(m=>x>=+m[1]&&x<+m[3]&&y>=+m[2]&&y<+m[6]);
test("padding expands protection without row wrapping or out-of-bounds writes",()=>{
 const m=new Uint8Array(16);m[3]=1;
 assert.deepEqual([...expandPixelProtection(m,4,4,1)],[0,0,1,1,0,0,1,1,0,0,0,0,0,0,0,0]);
 assert.throws(()=>expandPixelProtection(m,3,3));assert.deepEqual(expandPixelProtection(m,4,4,0),m);
});
for(const mode of ["disintegration","glitch","voxel"])test(mode+" preserves explicit keep-outs in both source and projected geometry",()=>{
 const mask=new Uint8Array(w*h);for(let y=10;y<22;y++)for(let x=20;x<24;x++)mask[y*w+x]=1;
 const guard=expandPixelProtection(mask,w,h,2);
 for(const scoped of [false,true]){
  const scopeMask=scoped?new Uint8Array(w*h).fill(1):undefined;
  const p=conceptualPixelStudy(rgba,w,h,{mode,coverage:.55,protect:0,protectionMask:mask,protectionPadding:2,scopeMask,fullScope:scoped});
  assert.equal(p.protectedCells,guard.reduce((a,b)=>a+b,0));
  for(let i=0;i<guard.length;i++)if(guard[i]){const x=i%w+.5,y=Math.floor(i/w)+.5;assert.ok(contains(p.smoothClip,x,y));assert.ok(!contains(p.pixelClip,x,y));assert.ok(!contains(p.overlayClip,x,y));}
  assert.ok(p.cells>0);
 }
});
test("full selected scope ignores directional coverage while legacy scope remains directional",()=>{
 const scopeMask=new Uint8Array(w*h);for(let y=4;y<28;y++)for(let x=4;x<28;x++)scopeMask[y*w+x]=1;
 const opts={mode:"disintegration",protect:0,coverage:.15,scopeMask};
 const legacy=conceptualPixelStudy(rgba,w,h,opts),full=conceptualPixelStudy(rgba,w,h,{...opts,fullScope:true});
 assert.equal(full.cells,576);assert.ok(full.cells>legacy.cells);assert.ok(!contains(full.overlayClip,1.5,1.5));
 assert.throws(()=>conceptualPixelStudy(rgba,w,h,{...opts,fullScope:true,protectionMask:scopeMask}));
 assert.throws(()=>conceptualPixelStudy(rgba,w,h,{...opts,protectionMask:new Uint8Array(1)}));
});
