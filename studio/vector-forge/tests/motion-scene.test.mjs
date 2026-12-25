import test from "node:test";
import assert from "node:assert/strict";
import {apply} from "../transform-tools.mjs";
import {sceneFromManifest,validateMotionScene,assertSource,compileMotion,editMotion,createMotionHistory,createPlaybackClock,kappaPackageCompatibility,sourceDigest} from "../motion-scene.mjs";
const source={artworkSHA256:"a".repeat(64),manifestSHA256:"b".repeat(64)};
const manifest={format:"inklith.motion-package",version:1,artboard:{width:400,height:300,origin:"top-left",units:"pixels"},layerOrder:"back-to-front",range:{start:1,end:2},totalComponents:2,layers:[{index:0,name:"Base",png:"layers/00001_Base.png",x:10,y:20,width:100,height:80,pivot:[60,60]},{index:1,name:"Accent",png:"layers/00002_Accent.png",x:70,y:40,width:20,height:40,pivot:[80,60]}]};
const fresh=()=>sceneFromManifest(manifest,source),key=(objectId,channel,ms,value,ease="linear")=>({type:"set-key",objectId,channel,key:{ms,value,ease}});
test("registered assets preserve crop placement and local pivot",()=>{
 const s=fresh(),frame=compileMotion(s).evaluate(0);
 assert.deepEqual(s.objects[0].pivot,[50,40]);assert.deepEqual(apply(frame[0].matrix,{x:0,y:0}),{x:10,y:20});
 assert.equal(s.objects[1].id,"layer-00002");assert.deepEqual(validateMotionScene(JSON.parse(JSON.stringify(s))),s);
 assert.throws(()=>assertSource(s,{...source,manifestSHA256:"c".repeat(64)}),/source changed/);assertSource(s,source);
});
test("reject malformed hierarchy, duplicate tracks, invalid paths and inconsistent ranges",()=>{
 const s=fresh();assert.throws(()=>validateMotionScene({...s,version:2}),/version/);
 assert.throws(()=>sceneFromManifest({...manifest,range:{start:2,end:2}},source),/range/i);
 const bad=structuredClone(s);bad.objects[0].asset.png="layers/../bad.png";assert.throws(()=>validateMotionScene(bad),/asset/);
 bad.objects[0].asset.png=s.objects[0].asset.png;bad.objects[0].parentId=bad.objects[0].id;assert.throws(()=>validateMotionScene(bad),/Cyclic/);
 const t=editMotion(s,key(s.objects[0].id,"x",0,0));t.tracks.push(structuredClone(t.tracks[0]));assert.throws(()=>validateMotionScene(t),/Duplicate/);
});
test("interpolation, hold, rotation and group composition are deterministic",()=>{
 let s=fresh(),id=s.objects[0].id;
 s=editMotion(s,key(id,"x",0,0,"ease-in"));s=editMotion(s,key(id,"x",1000,100));
 s=editMotion(s,key(id,"opacity",0,1,"hold"));s=editMotion(s,key(id,"opacity",1000,.2));
 s=editMotion(s,key(id,"rotation",0,90));
 let f=compileMotion(s).evaluate(500)[0];assert.equal(f.pose.x,25);assert.equal(f.opacity,1);
 let p=apply(f.matrix,{x:50,y:40});assert.ok(Math.abs(p.x-85)<1e-8&&Math.abs(p.y-60)<1e-8);
 assert.equal(compileMotion(s).evaluate(1000)[0].opacity,.2);
 s=editMotion(s,{type:"add-group",id:"group-1",name:"Group"});
 s=editMotion(s,{type:"reparent",objectId:id,parentId:"group-1"});
 s=editMotion(s,{type:"set-pose",objectId:"group-1",pose:{x:12,opacity:.5}});
 f=compileMotion(s).evaluate(500)[0];assert.equal(f.opacity,.5);assert.equal(f.pose.x,25);
 assert.ok(Math.abs(apply(f.matrix,{x:50,y:40}).x-97)<1e-8);
 assert.throws(()=>editMotion(s,{type:"reparent",objectId:s.objects[1].id,parentId:"group-1"}),/identity group/);
});
test("history is transactional, bounded and independent of original scene",()=>{
 const s=fresh(),id=s.objects[0].id,h=createMotionHistory(s);
 h.execute(key(id,"x",100,5));assert.equal(h.snapshot().tracks.length,1);assert.equal(s.tracks.length,0);
 assert.throws(()=>h.execute(key(id,"scaleX",100,0)),/Invalid/);
 assert.equal(h.snapshot().tracks.length,1);h.undo();assert.equal(h.snapshot().tracks.length,0);h.redo();
 h.undo();h.execute(key(id,"y",100,6));assert.equal(h.canRedo,false);
 for(let i=0;i<30;i++)h.execute(key(id,"x",100,i));let n=0;while(h.canUndo){h.undo();n++;}assert.equal(n,24);
});
test("clock supports deterministic seek, pause, looping and monotonic time",()=>{
 const c=createPlaybackClock(1000);c.play(10);assert.equal(c.tick(510),500);c.pause(610);assert.equal(c.tick(700),600);c.seek(200,800);c.play(900);assert.equal(c.tick(1700),1000);assert.equal(c.playing,false);assert.throws(()=>c.tick(1699),/Non-monotonic/);
 const l=createPlaybackClock(1000,{loop:true});l.play(0);assert.equal(l.tick(2250),250);l.seek(800,2300);assert.equal(l.tick(2600),100);
});
test("KappaMotion candidate compatibility is a limit check, not an import claim",()=>{
 assert.equal(kappaPackageCompatibility(manifest,1024).withinKnownLimits,true);assert.equal(kappaPackageCompatibility(manifest,26*1024*1024).withinKnownLimits,false);assert.equal(kappaPackageCompatibility(manifest,1024).verifiedImport,false);
});
test("SHA256 binds exact bytes",async()=>{
 assert.equal(await sourceDigest(new TextEncoder().encode("abc")),"ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
});
test("a registered subset keeps the selected original geometry and refuses incomplete ranges",()=>{
 const m={...manifest,totalComponents:300,range:{start:270,end:270},layers:[{...manifest.layers[1],index:269}]};
 const scene=sceneFromManifest(m,source);
 assert.equal(scene.objects.length,1);
 assert.deepEqual(scene.objects[0].origin,[70,40]);
 assert.equal(scene.objects[0].id,"layer-00001");
 assert.throws(()=>sceneFromManifest({...m,range:{start:269,end:270}},source),/range/i);
 assert.throws(()=>sceneFromManifest({...m,layers:[{...m.layers[0],index:268}]},source),/registration/i);
});

test("retiming a key preserves easing, source, and atomic history; collisions fail closed",()=>{
 const s=fresh(),id=s.objects[0].id,h=createMotionHistory(s);
 h.execute(key(id,"rotation",100,12,"ease-in"));h.execute(key(id,"rotation",900,0));const before=h.snapshot();
 const move=toMs=>({type:"move-key",objectId:id,channel:"rotation",fromMs:100,toMs});
 assert.throws(()=>h.execute(move(900)),/already exists/);assert.throws(()=>h.execute(move(-1)),/Invalid/);assert.deepEqual(h.snapshot(),before);
 const after=h.execute(move(400));assert.deepEqual(after.tracks[0].keys[0],{ms:400,value:12,ease:"ease-in"});assert.deepEqual(after.objects,before.objects);assert.deepEqual(after.source,before.source);
 assert.deepEqual(h.undo(),before);assert.deepEqual(h.redo(),after);
});
test("registered clipping is bound to a prior contiguous unclipped source and not silently claimed KappaMotion-compatible",()=>{
 const m=structuredClone(manifest);m.layers[1].clipBaseIndex=0;
 assert.equal(sceneFromManifest(m,source).objects.length,2);assert.equal(kappaPackageCompatibility(m,1024).withinKnownLimits,false);
 for(const invalid of [1,2,-1,"0"]){const q=structuredClone(m);q.layers[1].clipBaseIndex=invalid;assert.throws(()=>sceneFromManifest(q,source),/clipping base/i);}
 const q=structuredClone(m);q.layers[1].clipBaked=true;assert.throws(()=>sceneFromManifest(q,source),/baked clip/i);
 const three=structuredClone(m);three.totalComponents=3;three.range.end=3;three.layers[1].clipBaseIndex=undefined;three.layers.push({...three.layers[1],index:2,name:"Third",png:"layers/00003_Third.png",clipBaseIndex:0});assert.throws(()=>sceneFromManifest(three,source),/contiguous/);
});

test("nested package folders preserve both parent and child transform scopes and reject malformed paths",()=>{
 const m=structuredClone(manifest),root={id:"folder-root",name:"Composition"},child={id:"folder-child",name:"Ink"};
 m.layers[0].layerFolder=child;m.layers[0].layerFolderPath=[root,child];m.layers[1].layerFolder=root;
 let s=sceneFromManifest(m,source),a=s.objects.find(o=>o.id===child.id),r=s.objects.find(o=>o.id===root.id);assert.equal(a.parentId,r.id);assert.equal(s.objects[0].parentId,a.id);assert.equal(s.objects[1].parentId,r.id);
 a.pose.x=100;let f=compileMotion(s).evaluate(0);assert.deepEqual(apply(f[0].matrix,{x:0,y:0}),{x:110,y:20});assert.deepEqual(apply(f[1].matrix,{x:0,y:0}),{x:70,y:40});
 r.pose.y=50;f=compileMotion(s).evaluate(0);assert.deepEqual(apply(f[0].matrix,{x:0,y:0}),{x:110,y:70});assert.deepEqual(apply(f[1].matrix,{x:0,y:0}),{x:70,y:90});
 m.layers[0].layerFolderPath=[root,root];assert.throws(()=>sceneFromManifest(m,source),/folder/i);
});
