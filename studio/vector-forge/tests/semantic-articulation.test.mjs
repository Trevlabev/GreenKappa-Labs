import {test} from "node:test";
import assert from "node:assert/strict";
import {sceneFromManifest,compileMotion} from "../motion-scene.mjs";
import {sourceFamilies} from "../artwork-intelligence.mjs";
import {proposeSemanticArticulation,applySemanticArticulation} from "../semantic-articulation.mjs";
const records=["wing","detail","vein"].map((n,i)=>({index:i,name:n,png:"layers/"+n+".png",x:i*10,y:0,width:20,height:20,logicalSource:{objectId:"soi-"+n,name:n,count:1,region:"vf-"+n,...(i?{parentObjectId:"soi-wing"}:{})}}));
test("authored hierarchy produces independent editable attachments without taking over existing or ambiguous relationships",()=>{
 const families=sourceFamilies(records),raw=sceneFromManifest({format:"inklith.motion-package",version:1,layerOrder:"back-to-front",artboard:{width:100,height:100,units:"pixels",origin:"top-left"},range:{start:1,end:3},totalComponents:3,layers:records},{artworkSHA256:"a".repeat(64),manifestSHA256:"b".repeat(64)});
 assert.equal(families[1].parentObjectId,"soi-wing");const p=proposeSemanticArticulation(raw,families);assert.equal(p.candidates.length,2);
 const next=applySemanticArticulation(raw,families,[p.candidates[0]]);assert.equal(next.links.items.length,1);assert.equal(raw.links,undefined);
 assert.equal(proposeSemanticArticulation(next,families).candidates.length,1);assert.throws(()=>applySemanticArticulation(next,families,[p.candidates[0]]));
 assert.equal(proposeSemanticArticulation(raw,families.slice(1)).candidates.length,0);
 assert.equal(compileMotion(next).evaluate(0).length,3);
});
