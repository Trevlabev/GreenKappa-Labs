import test from "node:test";
import assert from "node:assert/strict";
import {verifyMergedPSD,writeVerifiedPSD} from "../psd-export.mjs";
const pixel=(...a)=>Uint8ClampedArray.from(a);
test("merged PSD validation ignores invisible RGB, tolerates white-matte rounding and rejects alpha/color errors",()=>{
 const expected=pixel(255,0,0,0,20,80,240,128,70,100,120,255);
 const valid={width:3,height:1,data:pixel(0,0,0,0,18,82,238,128,71,100,120,255)};
 assert.doesNotThrow(()=>verifyMergedPSD(3,1,expected,valid));
 const alpha={...valid,data:valid.data.slice()};alpha.data[7]=127;assert.throws(()=>verifyMergedPSD(3,1,expected,alpha),/alpha mismatch/);
 const dark={...valid,data:valid.data.slice()};dark.data[6]=120;assert.throws(()=>verifyMergedPSD(3,1,expected,dark),/pixel or alpha mismatch/);
 assert.throws(()=>verifyMergedPSD(3,1,expected,{...valid,width:2}),/registration/);
});
test("PSD writer requests and rejects a corrupt merged preview even if every layer matches",async()=>{
 const merged=pixel(0,0,255,128),layers=[{name:"Glass",rgba:merged}];const old=globalThis.agPsd;
 let stored,options;globalThis.agPsd={writePsd(doc){stored=doc;return new Uint8Array(10);},readPsd(bytes,opts){options=opts;return {...stored,imageData:{width:1,height:1,data:pixel(0,0,255,0)}};}};
 try{await assert.rejects(writeVerifiedPSD(1,1,layers,merged),/merged preview pixel or alpha mismatch/);assert.equal(options.skipCompositeImageData,false);await assert.rejects(writeVerifiedPSD(0,1,layers,merged),/Invalid PSD document/);}
 finally{if(old===undefined)delete globalThis.agPsd;else globalThis.agPsd=old;}
});
