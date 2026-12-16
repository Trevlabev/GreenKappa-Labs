import test from "node:test";
import assert from "node:assert/strict";
import {sceneFromManifest,validateMotionScene,compileMotion,createMotionHistory,detachProgram} from "../motion-scene.mjs";
import {programEdit,retimeProgram} from "../motion-program.mjs";
import {analyzeArtwork,setArtworkAnnotation,setLayerPivot,effectiveArtPolicy,artPolicyAllows} from "../artwork-intelligence.mjs";
import {prepareDirectorScene,validateDirectorInput,validateDirectorProposal,candidateFromDirector} from "../motion-director.mjs";
const fresh=()=>sceneFromManifest({format:"inklith.motion-package",version:1,layerOrder:"back-to-front",artboard:{width:400,height:300,units:"pixels",origin:"top-left"},layers:[{index:0,name:"Typography / Wordmark",png:"layers/a.png",x:10,y:20,width:100,height:100},{index:1,name:"Accent",png:"layers/b.png",x:60,y:20,width:100,height:100}],range:{start:1,end:2},totalComponents:2},{artworkSHA256:"a".repeat(64),manifestSHA256:"b".repeat(64)});
const annotation=(policy="static")=>({id:"layer-00001",role:"typography",policy,family:"Brand"});
const block=(effect="float",target="layer-00001")=>({id:"b1",target,effect,startMs:0,durationMs:1000,strength:50,direction:"right",repeats:1});
test("local analysis reports original crop relationships, no automatic labels or edits",()=>{const a=fresh(),r=analyzeArtwork(a);assert.equal(r[0].suggestion,"typography");assert.equal(r[0].role,"unknown");assert.equal(r[0].suggestedFamily,"Typography");assert.equal(r[0].overlap[0].percent,50);assert.equal(a.version,1);});
test("version three annotations survive program edit, retime, detach, history and roundtrip",()=>{const a=fresh(),b=setArtworkAnnotation(a,annotation()),c=programEdit(b,[block()]);assert.equal(c.version,3);assert.deepEqual(validateMotionScene(JSON.parse(JSON.stringify(c))),c);assert.deepEqual(retimeProgram(c,2000).artwork,b.artwork);assert.deepEqual(detachProgram(c).artwork,b.artwork);assert.equal(programEdit(c,[]).version,3);assert.throws(()=>setArtworkAnnotation(a,{...annotation(),id:"unknown"}),/annotation/);const h=createMotionHistory(a);h.replace(b);assert.deepEqual(h.undo(),a);});
test("protection excludes stationary layers and their ancestor group, translation is enforced",()=>{const a=setArtworkAnnotation(fresh(),annotation());const p=prepareDirectorScene(a,"layers","whole");assert.deepEqual(p.metadata.objects.map(o=>o.id),["layer-00002"]);assert.throws(()=>prepareDirectorScene(a,"whole","whole"),/protected/);const b=setArtworkAnnotation(fresh(),annotation("translate")),q=prepareDirectorScene(b,"whole","whole");assert.equal(effectiveArtPolicy(q.base,"artwork-motion-root"),"translate");assert.equal(artPolicyAllows("translate",["x","opacity"]),true);const input=validateDirectorInput({...q.metadata,prompt:"Rotate",style:"minimal",includePreview:false,image:null});const {id,...bad}=block("spin","artwork-motion-root");assert.throws(()=>validateDirectorProposal({summary:"Spin",roles:[],blocks:[{...bad,personality:"original"}]},input),/protected/);});
test("pivot change preserves neutral and translated frames, refuses rotation/scale animation",()=>{const a=fresh(),b=setLayerPivot(a,"layer-00001","bottom");assert.deepEqual(b.objects[0].pivot,[50,100]);assert.deepEqual(compileMotion(a).evaluate(0)[0].matrix,compileMotion(b).evaluate(0)[0].matrix);const c=programEdit(a,[block("float")]),d=setLayerPivot(c,"layer-00001","left");assert.deepEqual(compileMotion(c).evaluate(500)[0].matrix,compileMotion(d).evaluate(500)[0].matrix);assert.throws(()=>setLayerPivot(programEdit(a,[block("pulse")]),"layer-00001","bottom"),/Remove/);});

test("custom registered pivot uses local fractions and respects protection",()=>{
 const a=fresh(),id="layer-00001",original=structuredClone(a);
 for(const bad of [[],[.5],[-1,0],[0,1.01],[NaN,1],["0",0],Array(2)])assert.throws(()=>setLayerPivot(a,id,bad));
 const b=setLayerPivot(a,id,[.25,.875]);
 assert.deepEqual(b.objects[0].pivot,[25,87.5]);
 assert.deepEqual(a,original);
 assert.deepEqual(compileMotion(a).evaluate(0)[0].matrix,compileMotion(b).evaluate(0)[0].matrix);
 assert.throws(()=>setLayerPivot(setArtworkAnnotation(a,{id,role:"unknown",policy:"static",family:""}),id,[0,1]),/Protected/);
});

import {sourceFamilies,approveSourceFamily} from "../artwork-intelligence.mjs";
test("source family hints require complete direct membership and artist corrections survive",()=>{
 const layer=region=>({logicalSource:{objectId:"soi-original",name:"Dial",region,count:2}});
 const x=layer("vf-needle"),y=layer("vf-face"),a=fresh();
 assert.deepEqual(sourceFamilies([{},{}]),[]);
 assert.deepEqual(sourceFamilies([x]),[]);
 assert.deepEqual(sourceFamilies([x,{...y,empty:true}]),[]);
 assert.throws(()=>sourceFamilies([x,x]));
 const [group]=sourceFamilies([x,y]),b=approveSourceFamily(a,group);
 assert.deepEqual(b.objects,a.objects);
 assert.deepEqual(b.artwork.layers.map(l=>l.family),["Dial","Dial"]);
 assert.equal(a.artwork,undefined);
 for(const [family,policy] of [["Existing","free"],["","static"]]){
  const protectedScene=setArtworkAnnotation(a,{id:"layer-00002",role:"unknown",policy,family});
  assert.throws(()=>approveSourceFamily(protectedScene,group));
 }
});
