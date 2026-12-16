import test from "node:test";
import assert from "node:assert/strict";
import {videoFormat,videoDimensions} from "../motion-video.mjs";
import {retimeMotion,presetScene} from "../motion-presets.mjs";
import {sceneFromManifest} from "../motion-scene.mjs";
test("video codec and even dimension contract",()=>{assert.equal(videoFormat(null),null);assert.deepEqual(videoFormat({isTypeSupported:m=>m==="video/webm;codecs=vp8"}),{mime:"video/webm;codecs=vp8",extension:"webm"});assert.deepEqual(videoDimensions(1500,1000),[1080,720]);assert.deepEqual(videoDimensions(1001,499),[1000,498]);});
test("retime preserves artwork identity and scales keys",()=>{const s=sceneFromManifest({format:"inklith.motion-package",version:1,layerOrder:"back-to-front",artboard:{width:100,height:100,units:"pixels",origin:"top-left"},layers:[{index:0,name:"One",png:"layers/one.png",x:0,y:0,width:20,height:20}],range:{start:1,end:1},totalComponents:1},{artworkSHA256:"a".repeat(64),manifestSHA256:"b".repeat(64)});const a=presetScene(s,{id:"logo-reveal",target:"whole"}),b=retimeMotion(a,2000);assert.equal(b.durationMs,2000);assert.deepEqual(b.source,a.source);assert.deepEqual(b.tracks[0].keys.map(k=>k.ms),[0,400,1600,2000]);assert.equal(a.durationMs,4000);assert.throws(()=>retimeMotion(a,500));});

import {frameSchedule} from "../motion-frame-export.mjs";
import {muxAvc} from "../motion-mp4.mjs";
import {createGif} from "../motion-gif.mjs";
test("fixed frame schedule has exact duration and monotonic timestamps",()=>{for(const ms of [1000,1234,4000,30000])for(const fps of [12,15,24,30]){const s=frameSchedule(ms,fps);assert.equal(s.length,Math.ceil(ms*fps/1000));assert.equal(s[0].timestamp,0);assert.equal(s.at(-1).timestamp+s.at(-1).duration,ms*1000);assert.ok(s.every((f,i)=>f.duration>0&&(!i||s[i-1].timestamp+s[i-1].duration===f.timestamp)));}});
test("AVC container offsets and missing configuration protection",async()=>{const description=Uint8Array.of(1,66,0,40,255,225,0),samples=[{timestamp:0,key:true,data:Uint8Array.of(0,0,0,1,0x65)},{timestamp:500000,key:false,data:Uint8Array.of(0,0,0,1,0x41)}];const b=Buffer.from(await muxAvc({width:100,height:100,samples,description,durationUs:1000000}).arrayBuffer());assert.equal(b.toString("ascii",4,8),"ftyp");const start=b.readUInt32BE(0);assert.equal(b.toString("ascii",start+4,start+8),"mdat");assert.equal(b.readUInt32BE(start),18);const stco=b.indexOf("stco");assert.equal(b.readUInt32BE(stco+12),start+8);assert.throws(()=>muxAvc({width:100,height:100,samples,description:null,durationUs:1000000}));assert.throws(()=>muxAvc({width:100,height:100,samples:[samples[1],samples[0]],description,durationUs:1000000}));});
test("GIF89a contains frame delays and looping extension",async()=>{const g=createGif(2,2),p=new Uint8Array(16).fill(255);g.add(p,8);g.add(p,9);const b=Buffer.from(await g.finish().arrayBuffer());assert.equal(b.subarray(0,6).toString(),"GIF89a");assert.equal(b.readUInt16LE(6),2);assert.equal(b.at(-1),0x3b);assert.ok(b.includes(Buffer.from("NETSCAPE2.0")));});
test("transparent GIF reserves one slot and clears previous frames without changing opaque defaults",async()=>{
 for(const transparent of [false,true]){
  const g=createGif(2,2,transparent),p=new Uint8Array(16).fill(255);
  p[3]=0;g.add(p,8);g.add(p,9);
  const a=new Uint8Array(await g.finish().arrayBuffer());
  assert.equal(a[11],transparent?1:0);
  const offsets=[...a.keys()].filter(i=>a[i]===33&&a[i+1]===249&&a[i+2]===4);
  assert.equal(offsets.length,2);
  for(const i of offsets){assert.equal(a[i+3],transparent?9:4);assert.equal(a[i+6],transparent?1:0);}
 }
});
