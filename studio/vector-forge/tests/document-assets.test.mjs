import test from "node:test";
import assert from "node:assert/strict";
import {packDocumentAssets,unpackDocumentAssets,manifestKeys,ASSET_CHUNK_BYTES} from "../document-assets.mjs";
import {captureEditingHistory,restoreEditingHistory} from "../editing-history.mjs";
import {motionProjectIdentity} from "../motion-project-store.mjs";
const id="vf-assets-test";
const payload=Uint8Array.from({length:ASSET_CHUNK_BYTES*2+17},(_,i)=>(i*31+i%7)%256);
const uri=bytes=>"data:image/png;base64,"+Buffer.from(bytes).toString("base64");
const art=(u,name="Test")=>({id,version:1,name,svg:'<svg><image href="'+u+'"/><title>é🐸</title></svg>',effects:{}});
const doc=(artwork,editing)=>({document:{id,artwork},editing});
test("raster manifests preserve exact JSON, Unicode and Motion identity, deduplicate unchanged chunks and keep source portable",async()=>{
 const a=art(uri(payload)),v=doc(a,{history:[a,a]});const packed=await packDocumentAssets(id,v);
 assert.ok(packed);assert.ok(packed.chunks.size<=3);assert.ok(JSON.stringify(packed.manifest).length<2500);
 const restored=await unpackDocumentAssets(id,packed.manifest,packed.chunks);
 assert.deepEqual(restored,v);assert.deepEqual(await motionProjectIdentity(restored.document.artwork),await motionProjectIdentity(a));
 const changed=payload.slice();changed[ASSET_CHUNK_BYTES+3]^=4;const q=await packDocumentAssets(id,doc(art(uri(changed)),{history:[a]}));
 assert.equal([...q.chunks.keys()].filter(k=>!packed.chunks.has(k)).length,1);
 assert.deepEqual(await unpackDocumentAssets(id,q.manifest,q.chunks),doc(art(uri(changed)),{history:[a]}));
});
test("missing, tampered and cross-owner assets fail closed instead of returning partial artwork",async()=>{
 const p=await packDocumentAssets(id,doc(art(uri(payload)))),key=[...p.chunks.keys()][0];
 const missing=new Map(p.chunks);missing.delete(key);await assert.rejects(unpackDocumentAssets(id,p.manifest,missing),/missing or corrupt/);
 const corrupt=new Map(p.chunks);const bytes=p.chunks.get(key).bytes.slice();bytes[0]^=1;corrupt.set(key,{id:key,bytes});await assert.rejects(unpackDocumentAssets(id,p.manifest,corrupt),/missing or corrupt/);
 assert.throws(()=>manifestKeys("vf-different",p.manifest),/belong/);
 const skeleton=structuredClone(p.manifest);skeleton.segments[0]=skeleton.segments[0].replace("Test","Lost");await assert.rejects(unpackDocumentAssets(id,skeleton,p.chunks),/checksum/);
});
test("dense raster history uses full asset-shareable snapshots when delta budget would lose undo",async()=>{
 const past=Array.from({length:4},(_,i)=>art(uri(new Uint8Array(1_300_000).fill(i+10))));
 const current=art(uri(new Uint8Array(1_300_000).fill(50)));
 const h=captureEditingHistory(current,past,[]);assert.equal(h.version,3);assert.equal(h.history.length,4);
 const p=await packDocumentAssets(id,doc(current,h));assert.deepEqual(restoreEditingHistory((await unpackDocumentAssets(id,p.manifest,p.chunks)).editing,current,x=>x).history,past);
 assert.equal(restoreEditingHistory(h,past[0],x=>x),null);
});
