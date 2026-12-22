import test from "node:test";
import assert from "node:assert/strict";
import {sampleSkinReference} from "../skin-reference.mjs";
test("screen-reference samples retain known tile colors without predicting actual skin",()=>{
 const rgba=new Uint8ClampedArray(9*9*4);
 for(let y=0;y<9;y++)for(let x=0;x<9;x++){
  const i=(y*9+x)*4;rgba.set([Math.floor(x/3)*90+10,Math.floor(y/3)*80+20,40,255],i);
 }
 const result=sampleSkinReference(rgba,9,9);
 assert.equal(result[0],"#0a1428");
 assert.equal(result[4],"#646428");
 assert.equal(result[8],"#beb428");
 rgba.fill(0);assert.throws(()=>sampleSkinReference(rgba,9,9),/visible/);
});
