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

import {assertSourceFamilyBindings} from "../artwork-intelligence.mjs";
import {linkFamily,familyFollowers} from "../motion-links.mjs";
test("approved source identities survive save and never cross-link two objects named Hand",()=>{
 const layer=(index,objectId,count)=>({index,name:"Hand detail",png:"layers/"+index+".png",x:index*8,y:20,width:30,height:40,logicalSource:{objectId,name:"Hand",region:"vf-part-"+index,count}});
 const layers=[layer(0,"soi-left",2),layer(1,"soi-right",2),layer(2,"soi-left",2),layer(3,"soi-right",2),layer(4,"soi-solo",1)];
 const a=sceneFromManifest({format:"inklith.motion-package",version:1,layerOrder:"back-to-front",artboard:{width:400,height:300,units:"pixels",origin:"top-left"},layers,range:{start:1,end:5},totalComponents:5},{artworkSHA256:"a".repeat(64),manifestSHA256:"b".repeat(64)});
 const families=sourceFamilies(layers);
 assert.deepEqual(families.map(x=>x.objectId),["soi-left","soi-right","soi-solo"]);
 const b=families.reduce((scene,group)=>approveSourceFamily(scene,group),a);
 assert.deepEqual(b.objects,a.objects);
 assert.deepEqual(b.artwork.layers.map(x=>[x.sourceObjectId,x.sourceRegionId]),[["soi-left","vf-part-0"],["soi-right","vf-part-1"],["soi-left","vf-part-2"],["soi-right","vf-part-3"],["soi-solo","vf-part-4"]]);
 const restored=validateMotionScene(JSON.parse(JSON.stringify(b)));
 assert.deepEqual(restored,b);
 assert.doesNotThrow(()=>assertSourceFamilyBindings(restored,families));
 const forged=structuredClone(restored);forged.artwork.layers[0].sourceObjectId="soi-right";
 assert.throws(()=>assertSourceFamilyBindings(forged,families),/registration/);
 const swapped=structuredClone(restored);swapped.artwork.layers[0].sourceRegionId="vf-part-2";
 assert.throws(()=>assertSourceFamilyBindings(swapped,families),/registration/);
 const annotated=setArtworkAnnotation(restored,{id:"layer-00001",role:"accent",policy:"free",family:"Hand"});
 assert.equal(annotated.artwork.layers[0].sourceObjectId,"soi-left");
 assert.throws(()=>setArtworkAnnotation(restored,{id:"layer-00001",role:"accent",policy:"free",family:"Other"}),/source family/i);
 assert.deepEqual(familyFollowers(annotated,"layer-00001").map(x=>x.id),["layer-00003"]);
 assert.deepEqual(familyFollowers(annotated,"layer-00005"),[]);
 const linked=linkFamily(annotated,"layer-00001","Hand",{mode:"attach",delayMs:0,direction:"right"});
 assert.deepEqual(linked.links.items.map(x=>x.follower),["layer-00003"]);
});
