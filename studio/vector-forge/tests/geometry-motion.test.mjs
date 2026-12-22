import test from "node:test";
import assert from "node:assert/strict";
import {exampleAssemblyRecipe} from "../procedural-assembly.mjs";
import {validateGeometryMotion,geometryMotionPose,exportGeometryMotion,geometryMotionEnvelope} from "../geometry-motion.mjs";
import {rotate} from "../frames.mjs";
const recipe=JSON.parse(exampleAssemblyRecipe()),animation={duration:2,tracks:[{partId:"stem",axis:"z",keys:[{time:0,degrees:0},{time:1,degrees:45},{time:2,degrees:0}]},{partId:"head",axis:"x",keys:[{time:0,degrees:0},{time:1,degrees:-25},{time:2,degrees:0}]}]};
test("native multi-track GLB data, pivot continuity, inherited transforms and deterministic export",()=>{
 const {rest}=validateGeometryMotion(recipe,animation),mid=geometryMotionPose(rest,animation,1),end=geometryMotionPose(rest,animation,2);
 assert.notDeepEqual(mid.nodes[2].worldTranslation,rest.nodes[2].worldTranslation);assert.deepEqual(end.nodes.map(n=>n.worldTranslation),rest.nodes.map(n=>n.worldTranslation));
 const bytes=exportGeometryMotion(recipe,animation);assert.deepEqual(bytes,exportGeometryMotion(recipe,animation));
 const dv=new DataView(bytes.buffer),len=dv.getUint32(12,true),json=JSON.parse(new TextDecoder().decode(bytes.slice(20,20+len))),bin=28+len;assert.equal(json.animations[0].channels.length,4);assert.equal(json.nodes[1].children[0],2);
 function values(idx){const a=json.accessors[idx],v=json.bufferViews[a.bufferView],n={SCALAR:1,VEC3:3,VEC4:4}[a.type];return Array.from({length:a.count},(_,i)=>Array.from({length:n},(_,k)=>dv.getFloat32(bin+v.byteOffset+(i*n+k)*4,true)));}
 const clip=json.animations[0];assert.deepEqual(values(clip.samplers[0].input)[24],[1]);for(const ch of clip.channels){const arr=values(clip.samplers[ch.sampler].output),n=mid.nodes[ch.target.node],expected=n[ch.target.path];assert.ok(arr[24].every((v,i)=>Math.abs(v-expected[i])<1e-6));if(ch.target.path==="rotation")assert.ok(arr.every(q=>Math.abs(Math.hypot(...q)-1)<1e-6));}
 assert.equal(geometryMotionEnvelope(recipe,animation).format,"inklith.geometry-motion");
});
test("refuse malformed, duplicate and unknown part tracks and out-of-contract times",()=>{
 assert.throws(()=>validateGeometryMotion(recipe,{...animation,tracks:[animation.tracks[0],animation.tracks[0]]}),/track identity/);
 assert.throws(()=>validateGeometryMotion(recipe,{...animation,tracks:[{...animation.tracks[0],keys:[{time:0,degrees:0},{time:3,degrees:10}]}]}),/clip duration/);
 assert.throws(()=>validateGeometryMotion(recipe,{...animation,tracks:[{...animation.tracks[0],partId:"absent"}]}),/track identity/);
});
