import test from "node:test";
import assert from "node:assert/strict";
import {exampleAssemblyRecipe} from "../procedural-assembly.mjs";
import {validateGeometryMotion,geometryMotionPose,exportGeometryMotion,geometryMotionEnvelope} from "../geometry-motion.mjs";
import {rotate} from "../frames.mjs";
import * as motionCore from "../geometry-motion.mjs";
const reviseGeometryMotion=(...args)=>motionCore.reviseGeometryMotion(...args);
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

test("retime and replace dimensional track without altering the original assembly or unrelated tracks",()=>{
 const original=structuredClone(animation),edit=geometryMotionEnvelope(recipe,animation);
 const next=reviseGeometryMotion(edit,{duration:3,track:{partId:"stem",axis:"y",keys:[{time:0,degrees:0},{time:.5,degrees:32},{time:1.75,degrees:-30},{time:3,degrees:0}]}});
 assert.deepEqual(edit.animation,original);
 assert.deepEqual(next.recipe,recipe);
 assert.deepEqual(next.animation.tracks.find(t=>t.partId==="head").keys.map(k=>k.time),[0,1.5,3]);
 assert.deepEqual(next.animation.tracks.find(t=>t.partId==="stem").keys.map(k=>k.time),[0,.5,1.75,3]);
 assert.notDeepEqual(exportGeometryMotion(next.recipe,next.animation),exportGeometryMotion(recipe,animation));
 assert.throws(()=>reviseGeometryMotion(edit,{duration:3,track:{partId:"stem",axis:"x",keys:[{time:0,degrees:0},{time:0,degrees:12},{time:3,degrees:0}]}}),/animation key/);
 assert.throws(()=>reviseGeometryMotion(edit,{duration:3,track:{partId:"missing",axis:"x",keys:[{time:0,degrees:0},{time:3,degrees:0}]}}),/track identity/);
});
test("remove a track without mutation and refuse removing the last track",()=>{
 const edit=geometryMotionEnvelope(recipe,animation),next=reviseGeometryMotion(edit,{remove:"head"});
 assert.equal(next.animation.tracks.length,1);assert.equal(edit.animation.tracks.length,2);
 assert.throws(()=>reviseGeometryMotion(next,{remove:"stem"}),/1–12 tracks/);
});
test("start Motion from a saved linked assembly using an explicit zero-angle track",()=>{
 const source=structuredClone(recipe),draft=motionCore.openGeometryMotionDraft(source);
 assert.deepEqual(draft.recipe,source);assert.equal(draft.animation.tracks.length,1);
 assert.deepEqual(draft.animation.tracks[0].keys,[{time:0,degrees:0},{time:2,degrees:0}]);
 assert.deepEqual(motionCore.openGeometryMotionDraft(geometryMotionEnvelope(recipe,animation)),geometryMotionEnvelope(recipe,animation));
 assert.throws(()=>motionCore.openGeometryMotionDraft({version:1,family:"plate"}),/linked assembly/i);
});

test("artist-facing geometry labels retain stable identity and survive validated motion editing",()=>{
 const labeled=structuredClone(recipe);labeled.parts[1].label="Ornamental stem";labeled.parts[2].label="Flower crown";
 const draft=motionCore.openGeometryMotionDraft(labeled),checked=validateGeometryMotion(labeled,draft.animation);
 assert.equal(checked.rest.nodes.find(n=>n.id==="stem").label,"Ornamental stem");
 assert.deepEqual(checked.rest.nodes.map(n=>n.id),["base","stem","head"]);
 const revised=reviseGeometryMotion(draft,{track:{partId:"stem",axis:"z",keys:[{time:0,degrees:0},{time:2,degrees:35}]}});
 assert.equal(revised.recipe.parts[1].label,"Ornamental stem");
 assert.throws(()=>validateGeometryMotion({...labeled,parts:labeled.parts.map((p,i)=>i===1?{...p,label:"x".repeat(101)}:p)},draft.animation),/part label/);
});
test("rename only the display label of an existing exact part without changing its mesh or tracks",()=>{
 const original=geometryMotionEnvelope(recipe,animation),after=reviseGeometryMotion(original,{rename:{partId:"stem",label:"Stem hinge"}});
 assert.equal(after.recipe.parts[1].label,"Stem hinge");assert.deepEqual(after.animation,original.animation);assert.equal(after.recipe.parts[1].id,"stem");assert.equal(original.recipe.parts[1].label,undefined);
 assert.deepEqual(exportGeometryMotion(after.recipe,after.animation),exportGeometryMotion(original.recipe,original.animation));
 assert.throws(()=>reviseGeometryMotion(original,{rename:{partId:"absent",label:"Wrong"}}),/part/);
});
test("selected-part preview highlighting preserves mesh topology and native export source",()=>{
 const {rest}=validateGeometryMotion(recipe,animation),pose=geometryMotionPose(rest,animation,1),base=motionCore.geometryMotionPreview(pose),highlight=motionCore.geometryMotionPreview(pose,{highlight:"stem"});
 assert.deepEqual(highlight.mesh.positions,base.mesh.positions);assert.deepEqual(highlight.mesh.faces,base.mesh.faces);
 assert.notDeepEqual(highlight.mesh.vertexColors,base.mesh.vertexColors);assert.ok(highlight.mesh.faceMaterials.every(c=>c.every(Number.isFinite)&&c[3]===1));assert.deepEqual(motionCore.geometryMotionPreview(pose),base);
});
test("native timing curves are bounded, monotone, preserve exact keys and keep legacy linear bytes",()=>{
 const {rest}=validateGeometryMotion(recipe,animation);
 for(const curve of motionCore.GEOMETRY_TIMING){const values=Array.from({length:101},(_,i)=>motionCore.geometryTimingFraction(curve,i/100));assert.equal(values[0],0);assert.equal(values.at(-1),1);assert.ok(values.every((v,i)=>v>=0&&v<=1&&(!i||v>=values[i-1])));}
 const eased=structuredClone(animation);eased.tracks[0].interpolation="smooth";assert.notDeepEqual(geometryMotionPose(rest,eased,.25),geometryMotionPose(rest,animation,.25));for(const t of [0,1,2])assert.deepEqual(geometryMotionPose(rest,eased,t),geometryMotionPose(rest,animation,t));
 const explicitlyLinear=structuredClone(animation);explicitlyLinear.tracks[0].interpolation="linear";assert.deepEqual(exportGeometryMotion(recipe,explicitlyLinear),exportGeometryMotion(recipe,animation));
 assert.throws(()=>validateGeometryMotion(recipe,{...animation,tracks:[{...animation.tracks[0],interpolation:"unbounded"}]}),/timing curve/);
});
test("organic and mechanical cascades preserve authored pivots, exact neutral endpoints, order and existing tracks",()=>{
 const source=motionCore.openGeometryMotionDraft(recipe),before=structuredClone(source);
 const gesture={partIds:["stem","head"],axis:"z",amplitude:32,overlap:.35,style:"organic"};
 const next=reviseGeometryMotion(source,{gesture}),mechanical=reviseGeometryMotion(source,{gesture:{...gesture,style:"mechanical"}});
 assert.deepEqual(source,before);assert.deepEqual(next.recipe,recipe);assert.deepEqual(mechanical.recipe,recipe);
 const a=next.animation,rest=validateGeometryMotion(recipe,a).rest;assert.ok(a.tracks.find(t=>t.partId==="head").keys[1].time>0);assert.equal(a.tracks.find(t=>t.partId==="stem").keys[1].time,.3);
 assert.equal(a.tracks.find(t=>t.partId==="stem").interpolation,"smooth");assert.notDeepEqual(a,mechanical.animation);
 for(const t of [0,a.duration])assert.deepEqual(geometryMotionPose(rest,a,t).nodes.map(n=>[n.worldRotation,n.worldTranslation]),rest.nodes.map(n=>[n.worldRotation,n.worldTranslation]));
 assert.throws(()=>reviseGeometryMotion(next,{gesture}),/already contain motion/);assert.doesNotThrow(()=>reviseGeometryMotion(next,{gesture:{...gesture,replace:true}}));
 assert.throws(()=>reviseGeometryMotion(source,{gesture:{...gesture,partIds:["head","head"]}}),/distinct/);assert.throws(()=>reviseGeometryMotion(source,{gesture:{...gesture,amplitude:NaN}}),/range/);
 assert.deepEqual(openAndExport(next),openAndExport(motionCore.openGeometryMotionDraft(next)));
 function openAndExport(x){return exportGeometryMotion(x.recipe,x.animation)}
 const bytes=openAndExport(next),v=new DataView(bytes.buffer),n=v.getUint32(12,true),json=JSON.parse(new TextDecoder().decode(bytes.slice(20,20+n))),bin=28+n,clip=json.animations[0],acc=json.accessors[clip.samplers[0].input],offset=json.bufferViews[acc.bufferView].byteOffset;
 const times=Array.from({length:acc.count},(_,i)=>v.getFloat32(bin+offset+i*4,true));assert.equal(times[0],0);assert.equal(times.at(-1),2);assert.ok(times.every((x,i)=>!i||x>times[i-1]));for(const t of a.tracks.flatMap(t=>t.keys.map(k=>k.time)))assert.ok(times.some(x=>Math.abs(x-t)<1e-6));
});

test("hierarchical wind attenuates selected descendants, preserves exact native hierarchy and closed motion",()=>{
 const source=motionCore.openGeometryMotionDraft(recipe),before=structuredClone(source),gesture={partIds:["base","stem","head"],axis:"y",amplitude:25,overlap:.25,style:"hierarchical-sway"};
 const next=reviseGeometryMotion(source,{gesture});assert.deepEqual(source,before);assert.deepEqual(next.recipe,recipe);
 const {rest}=validateGeometryMotion(next.recipe,next.animation),tracks=next.animation.tracks,peak=id=>Math.max(...tracks.find(t=>t.partId===id).keys.map(k=>Math.abs(k.degrees)));
 assert.ok(peak("base")>peak("stem")&&peak("stem")>peak("head"));assert.ok(tracks.every(t=>t.keys.length===13&&t.interpolation==="smooth"));
 assert.deepEqual(geometryMotionPose(rest,next.animation,0),geometryMotionPose(rest,next.animation,next.animation.duration));assert.notDeepEqual(geometryMotionPose(rest,next.animation,.7),geometryMotionPose(rest,next.animation,0));
 assert.deepEqual(exportGeometryMotion(next.recipe,next.animation),exportGeometryMotion(motionCore.openGeometryMotionDraft(next).recipe,next.animation));
});
