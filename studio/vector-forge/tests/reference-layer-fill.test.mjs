import {test} from "node:test";import assert from "node:assert/strict";import {fillRasterPixels} from "../raster-paint.mjs";
test("reference fill colors only one enclosed region on an independent layer",()=>{
 const w=9,h=9,reference=new Uint8ClampedArray(w*h*4),target=new Uint8ClampedArray(w*h*4);
 for(let y=2;y<=6;y++)for(let x=2;x<=6;x++)if(x===2||x===6||y===2||y===6)reference.set([25,30,34,255],(y*w+x)*4);
 const before=reference.slice();assert.equal(fillRasterPixels(target,w,h,4,4,[255,82,31,255],0,false,null,reference),9);
 assert.deepEqual(reference,before);assert.deepEqual([...target.slice((4*w+4)*4,(4*w+4)*4+4)],[255,82,31,255]);assert.equal(target[(1*w+1)*4+3],0);assert.equal(target[(4*w+2)*4+3],0);
});
test("reference fill honors destination alpha lock and selection and rejects invalid reference",()=>{
 const ref=new Uint8ClampedArray(16),target=new Uint8ClampedArray(16),coverage=Uint8Array.of(255,0,0,0);
 assert.equal(fillRasterPixels(target,2,2,0,0,[250,5,0,255],0,true,null,ref),0);assert.equal(fillRasterPixels(target,2,2,0,0,[250,5,0,255],0,false,coverage,ref),1);
 assert.throws(()=>fillRasterPixels(target,2,2,0,0,[1,2,3,255],0,false,null,new Uint8ClampedArray(4)));
});
