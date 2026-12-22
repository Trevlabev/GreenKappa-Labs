import {test} from "node:test";
import assert from "node:assert/strict";
import {sceneFromManifest,validateMotionScene,compileMotion} from "../motion-scene.mjs";
import {makeMotionRig,applyMotionRig} from "../motion-rig.mjs";
const src=(w=100,reverse=false)=>{
 const layer=(i,name,x)=>({index:i,name,png:"layers/"+name+".png",x,y:10,width:w*.3,height:w*.4});
 const layers=reverse?[layer(0,"b",w*.5),layer(1,"a",10)]:[layer(0,"a",10),layer(1,"b",w*.5)];
 const scene=sceneFromManifest({format:"inklith.motion-package",version:1,layerOrder:"back-to-front",artboard:{width:w,height:w,units:"pixels",origin:"top-left"},range:{start:1,end:2},totalComponents:2,layers},{artworkSHA256:(reverse?"b":"a").repeat(64),manifestSHA256:"a".repeat(64)});
 const sourceFamily=id=>{const o=scene.objects.find(o=>o.id===id);return o&&{objectId:"soi-"+o.name,members:[{id,region:"vf-"+o.name}],count:1,name:o.name}};
 return {scene,sourceFamily};
};
test("reuse a rig by exact semantic identity after layer reorder and scale change; retain destination assets and source",()=>{
 const a=src(),b=src(200,true),first=a.scene.objects[0],second=a.scene.objects[1];
 a.scene.tracks=[{objectId:first.id,channel:"x",keys:[{ms:0,value:0,ease:"linear"},{ms:1000,value:20,ease:"linear"}]}];
 a.scene.version=5;a.scene.links={version:1,items:[{leader:first.id,follower:second.id,mode:"attach",delayMs:0,direction:"right"}]};
 const rig=makeMotionRig(a.scene,a.sourceFamily),before=JSON.stringify(b.scene),out=applyMotionRig(b.scene,rig,b.sourceFamily);
 assert.equal(JSON.stringify(b.scene),before);assert.deepEqual(out.source,b.scene.source);
 assert.equal(out.tracks[0].objectId,b.scene.objects[1].id);assert.equal(out.tracks[0].keys[1].value,40);assert.equal(out.links.items[0].follower,b.scene.objects[0].id);
 assert.ok(compileMotion(out).evaluate(1000).length===2);assert.throws(()=>applyMotionRig(out,rig,b.sourceFamily),/fresh/);
 assert.throws(()=>applyMotionRig(b.scene,rig,()=>null),/missing/);
 const bad=structuredClone(rig);bad.links[0].follower=bad.links[0].leader;assert.throws(()=>applyMotionRig(b.scene,bad,b.sourceFamily));
});
