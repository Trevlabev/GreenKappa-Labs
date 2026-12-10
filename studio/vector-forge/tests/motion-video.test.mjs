import test from "node:test";
import assert from "node:assert/strict";
import {videoFormat,videoDimensions} from "../motion-video.mjs";
import {retimeMotion,presetScene} from "../motion-presets.mjs";
import {sceneFromManifest} from "../motion-scene.mjs";
test("video codec and even dimension contract",()=>{assert.equal(videoFormat(null),null);assert.deepEqual(videoFormat({isTypeSupported:m=>m==="video/webm;codecs=vp8"}),{mime:"video/webm;codecs=vp8",extension:"webm"});assert.deepEqual(videoDimensions(1500,1000),[1080,720]);assert.deepEqual(videoDimensions(1001,499),[1000,498]);});
test("retime preserves artwork identity and scales keys",()=>{const s=sceneFromManifest({format:"inklith.motion-package",version:1,layerOrder:"back-to-front",artboard:{width:100,height:100,units:"pixels",origin:"top-left"},layers:[{index:0,name:"One",png:"layers/one.png",x:0,y:0,width:20,height:20}],range:{start:1,end:1},totalComponents:1},{artworkSHA256:"a".repeat(64),manifestSHA256:"b".repeat(64)});const a=presetScene(s,{id:"logo-reveal",target:"whole"}),b=retimeMotion(a,2000);assert.equal(b.durationMs,2000);assert.deepEqual(b.source,a.source);assert.deepEqual(b.tracks[0].keys.map(k=>k.ms),[0,400,1600,2000]);assert.equal(a.durationMs,4000);assert.throws(()=>retimeMotion(a,500));});
