import test from "node:test";import assert from "node:assert/strict";
import {refineRasterSelection,fillRasterPixels,SELECTION_REFINE_MAX_RADIUS} from "../raster-paint.mjs";
const bytes=v=>Uint8Array.from(v);
test("fractional native selection fill now preserves actual coverage and alpha-locked edges",()=>{
 const data=new Uint8ClampedArray(12);assert.equal(fillRasterPixels(data,3,1,0,0,[200,30,60,255],0,false,bytes([255,128,64])),3);
 assert.deepEqual([...data],[200,30,60,255,200,30,60,128,200,30,60,64]);
 const locked=new Uint8ClampedArray([20,40,60,100,20,40,60,100]);fillRasterPixels(locked,2,1,0,0,[220,140,10,255],0,true,bytes([128,0]));assert.deepEqual([...locked],[120,90,35,100,20,40,60,100]);
 const mixed=new Uint8ClampedArray([0,0,255,64]);fillRasterPixels(mixed,1,1,0,0,[255,0,0,255],0,false,bytes([128]));assert.deepEqual([...mixed],[204,0,51,160]);
});
test("binary selections keep exact old fill and disjoint islands cannot bridge zero coverage",()=>{
 const img=new Uint8ClampedArray(16);fillRasterPixels(img,4,1,0,0,[1,2,3,255],0,false,bytes([255,64,0,255]));assert.deepEqual([img[3],img[7],img[11],img[15]],[255,64,0,0]);
});
test("refinements match independent naive neighborhood for grades, boundaries and oversized radii",()=>{
 const w=7,h=5,m=bytes(Array.from({length:w*h},(_,i)=>(i*37+11)%256)),prior=m.slice();
 const naive=(src,vertical,op,r)=>{const dst=new Uint8Array(src.length);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=[];for(let d=-r;d<=r;d++)v.push(src[Math.max(0,Math.min(h-1,y+(vertical?d:0)))*w+Math.max(0,Math.min(w-1,x+(vertical?0:d)))]);dst[y*w+x]=op==="grow"?Math.max(...v):op==="shrink"?Math.min(...v):Math.round(v.reduce((a,b)=>a+b,0)/v.length)}return dst};
 for(const op of ["grow","shrink","feather"])for(const r of [1,3,128])assert.deepEqual(refineRasterSelection(m,w,h,op,r).mask,naive(naive(m,false,op,r),true,op,r));
 assert.deepEqual(m,prior);assert.deepEqual(refineRasterSelection(refineRasterSelection(m,w,h,"invert").mask,w,h,"invert").mask,m);
 assert.ok(refineRasterSelection(null,w,h,"all").mask.every(a=>a===255));assert.ok(refineRasterSelection(new Uint8Array(w*h).fill(255),w,h,"feather",3).mask.every(a=>a===255));
});
test("native 2550 × 3300 mask refine has bounded 8-bit allocation and graded transitions",()=>{
 const w=2550,h=3300,m=new Uint8Array(w*h);for(let y=1000;y<2000;y++)m.fill(255,y*w+800,y*w+1500);
 const q=refineRasterSelection(m,w,h,"feather",32);assert.ok(q.scratchBytes<2*w*h+20000);assert.ok(q.partial>0);assert.equal(q.mask[1500*w+1000],255);assert.equal(q.mask[1500*w+500],0);
 assert.equal(m[999*w+1000],0);assert.ok(q.mask[999*w+1000]>0);
});
test("refinement refuses invalid mask/dimensions/radius and no selection except select all",()=>{assert.throws(()=>refineRasterSelection(null,3,3,"invert"),/Invalid/);assert.throws(()=>refineRasterSelection(bytes([0]),2,2,"grow"),/Invalid/);assert.throws(()=>refineRasterSelection(null,3,3,"all",SELECTION_REFINE_MAX_RADIUS+1),/Invalid/);assert.throws(()=>refineRasterSelection(null,4501,2,"all"),/Invalid/);assert.throws(()=>refineRasterSelection(bytes([0]),1,1,"unknown"),/Invalid/)});
