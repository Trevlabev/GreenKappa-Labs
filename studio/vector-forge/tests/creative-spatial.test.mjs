import test from "node:test";
import assert from "node:assert/strict";
import {transformedBounds,boundsOverlapFraction,preflightCreativeTargets} from "../transform-tools.mjs";
import {identityWarp,compileWarp,forwardWarp,inverseWarp,validateWarp,moveWarpPoint,proposeWarpOperation,WARP_OPERATION_REGISTRY} from "../surface-warp.mjs";
import {sceneFromManifest,compileMotion,evaluateMotionAnchor,validateMotionScene} from "../motion-scene.mjs";
const near=(a,b)=>assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-8);
test("affine bounds and overlap are rectangle estimates",()=>{
 const b={x:0,y:0,width:10,height:20};
 assert.deepEqual(transformedBounds(b,[0,1,-1,0,30,5]),{x:10,y:5,width:20,height:10});
 assert.equal(boundsOverlapFraction(b,{x:5,y:0,width:10,height:20}),.5);
 assert.equal(boundsOverlapFraction(b,{x:10,y:0,width:10,height:20}),0);
 assert.equal(boundsOverlapFraction(b,{x:0,y:0,width:0,height:20}),0);
 assert.throws(()=>transformedBounds(b,[1,0,0,1,NaN,0]));
});
test("exact illustration scope rejects protected, invented and deleted targets",()=>{
 const ids=new Set(["a","b"]),op=(action,target)=>({action,target});
 assert.doesNotThrow(()=>preflightCreativeTargets([op("fill","a")],ids,"a"));
 assert.throws(()=>preflightCreativeTargets([op("fill","b")],ids,"a"),/protected/);
 assert.throws(()=>preflightCreativeTargets([op("add_path","")],ids,"a"),/protected/);
 assert.throws(()=>preflightCreativeTargets([op("delete","a"),op("fill","a")],ids,""),/unknown/);
 assert.throws(()=>preflightCreativeTargets([op("fill","invented")],ids,""),/unknown/);
 assert.deepEqual([...ids],["a","b"]);
});
test("typed pin candidate is isolated, deterministic, fold-checked and reversible",()=>{
 const base=identityWarp(),snapshot=structuredClone(base),op={id:"spatial.move-pin",version:1,pin:4,x:.65,y:.55};
 assert.equal(WARP_OPERATION_REGISTRY[op.id].version,1);
 const c=proposeWarpOperation(base,op,[4]);
 assert.deepEqual(c,moveWarpPoint(base,4,.65,.55));assert.deepEqual(c,proposeWarpOperation(base,op,[4]));
 assert.deepEqual(base,snapshot);for(let i=0;i<9;i++)if(i!==4)assert.deepEqual(c[i],base[i]);
 near(forwardWarp(compileWarp(c),.5,.5),c[4]);near(inverseWarp(compileWarp(c),...c[4]),[.5,.5]);
 assert.throws(()=>proposeWarpOperation(base,op,[3]),/Protected/);
 assert.throws(()=>proposeWarpOperation(base,{...op,version:2},[4]),/Invalid/);
 assert.throws(()=>proposeWarpOperation(base,{...op,x:Infinity},[4]),/Invalid/);
 assert.doesNotThrow(()=>validateWarp(proposeWarpOperation(base,{...op,x:1.35,y:-.35},[4])));
});
test("attachment point follows evaluated parent transform at arbitrary time",()=>{
 const s=sceneFromManifest({format:"inklith.motion-package",version:1,layerOrder:"back-to-front",artboard:{width:400,height:300,units:"pixels",origin:"top-left"},layers:[{index:0,name:"Synthetic limb",png:"layers/a.png",x:10,y:20,width:100,height:100}],range:{start:1,end:1},totalComponents:1},{artworkSHA256:"a".repeat(64),manifestSHA256:"b".repeat(64)});
 const layer=s.objects[0];layer.parentId="group";s.objects.push({id:"group",name:"Synthetic body",kind:"group",parentId:null,origin:[0,0],pivot:[0,0],asset:null,pose:{x:0,y:0,rotation:90,scaleX:1,scaleY:1,opacity:.5},visible:true});
 s.tracks.push({objectId:"group",channel:"x",keys:[{ms:0,value:0,ease:"linear"},{ms:1000,value:100,ease:"linear"}]});
 const snapshot=structuredClone(s),compiled=compileMotion(s),anchor={version:1,objectId:layer.id,point:[5,5]};
 const a=evaluateMotionAnchor(compiled,375,anchor);near(a.point,[12.5,15]);assert.equal(a.opacity,.5);
 evaluateMotionAnchor(compiled,900,anchor);assert.deepEqual(evaluateMotionAnchor(compiled,375,anchor),a);
 assert.deepEqual(s,snapshot);assert.equal(validateMotionScene(s).version,1);
 assert.throws(()=>evaluateMotionAnchor(compiled,375,{...anchor,objectId:"unknown"}),/Unknown/);
 assert.throws(()=>evaluateMotionAnchor(compiled,375,{...anchor,point:[Infinity,0]}),/Invalid/);
});
