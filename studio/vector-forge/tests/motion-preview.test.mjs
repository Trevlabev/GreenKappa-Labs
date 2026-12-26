import test from "node:test";
import assert from "node:assert/strict";
import {createMotionZip} from "../motion-export.mjs";
import {readMotionZip,pngDimensions} from "../motion-preview.mjs";
const archive=async()=>{const z=createMotionZip();z.add("manifest.json","{}");z.add("layers/00001_Test.png",new Uint8Array([1,2,3]));return new Uint8Array(await z.finish().arrayBuffer());};
test("strict STORE archive reader roundtrips exporter and isolates returned bytes",async()=>{const bytes=await archive(),z=readMotionZip(bytes);assert.deepEqual(z.names,["manifest.json","layers/00001_Test.png"]);const copy=z.read("layers/00001_Test.png");copy[0]=9;assert.equal(z.read("layers/00001_Test.png")[0],1);assert.throws(()=>z.read("missing"),/Missing/);});
test("CRC mismatch, truncated trailer and malformed local headers are rejected",async()=>{let b=await archive();b[30+"manifest.json".length]^=1;assert.throws(()=>readMotionZip(b),/CRC/);b=await archive();assert.throws(()=>readMotionZip(b.subarray(0,b.length-1)),/trailer/);b[8]=8;assert.throws(()=>readMotionZip(b),/header/);});
test("PNG dimensions checked before decoder allocation",()=>{const b=new Uint8Array(33);b.set([137,80,78,71,13,10,26,10]);const v=new DataView(b.buffer);v.setUint32(8,13);v.setUint32(12,0x49484452);v.setUint32(16,96);v.setUint32(20,72);assert.deepEqual(pngDimensions(b),[96,72]);b[0]=0;assert.throws(()=>pngDimensions(b),/signature/);});
