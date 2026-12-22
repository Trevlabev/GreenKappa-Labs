import {test} from "node:test";
import assert from "node:assert/strict";
import {ornamentDesign} from "../ornament-design.mjs";
import {planOwnedPalette,rankPigments,readPigmentCatalog} from "../pigment-inventory.mjs";
import {assemblyFromArtwork,compileAssemblyStudy} from "../procedural-assembly.mjs";
import {evaluateFramedJSON} from "../frames.mjs";
test("ornament generator creates independently named structured contours for all control ranges",()=>{
 for(const petals of [6,8,10])for(const spread of [.45,.72,.9])for(const rotation of [-180,0,37,180]){
  const a=ornamentDesign({petals,spread,rotation});assert.equal(a.elements.filter(e=>e.type==="path").length,petals*2);assert.ok(a.elements.length<=32);
  assert.equal(new Set(a.elements.map(e=>e.key)).size,a.elements.length);assert.ok(a.elements.filter(e=>e.key.startsWith("inset")).every(e=>e.parent.startsWith("petal-")));
 }
 assert.throws(()=>ornamentDesign({petals:12}));
});
test("owned palette minimizes distinct perceptual assignment; independent nearest matches can collapse",()=>{
 const rows=readPigmentCatalog({version:1,inks:[{brand:"Test",name:"Gray",hex:"#a1a1a1",owned:true},{brand:"Test",name:"Darker",hex:"#777777",owned:true},{brand:"Test",name:"Not owned",hex:"#a2a2a2",owned:false},{brand:"Test",name:"Duplicate",hex:"#a1a1a1",owned:true}]});
 const palette=["#a0a0a0","#a2a2a2"],nearest=rankPigments(palette,rows);
 assert.equal(nearest[0].matches[0].hex,nearest[1].matches[0].hex);
 const plan=planOwnedPalette(palette,rows);assert.equal(new Set(plan.map(r=>r.pigment.hex)).size,2);assert.ok(plan.every(r=>r.pigment.owned));
 const cost=plan.reduce((s,r)=>s+r.distance,0),alternatives=nearest.map(r=>Object.fromEntries(r.matches.map(x=>[x.hex,x.distance])));
 assert.ok(cost<=alternatives[0]["#a1a1a1"]+alternatives[1]["#777777"]+1e-9||alternatives[1]["#777777"]===undefined);
 assert.throws(()=>planOwnedPalette([...palette,"#ff0000"],rows));
});
test("artwork relief assembly retains part identity, shared relative position, color and editable tapered mesh",()=>{
 const outline=(x,y)=>({d:"M0 0 C20 -10 30 10 40 20 C25 45 10 30 0 20 Z",matrix:[1,0,0,1,x,y]});
 const parts=[{id:"vf-petal-left",outline:outline(0,0),material:[.7,.2,.3,1]},{id:"vf-petal-right",outline:outline(50,10),material:[.2,.6,.4,1],parentId:"vf-petal-left"}];
 const text=assemblyFromArtwork(parts,{width:.4,depth:.035,taper:.7}),plan=JSON.parse(text),a=evaluateFramedJSON(text);
 assert.deepEqual(a.nodes.map(n=>n.id),["vf-petal-left","vf-petal-right"]);
 assert.equal(a.nodes[1].parent,"vf-petal-left");assert.ok(a.nodes[1].worldTranslation[0]>a.nodes[0].worldTranslation[0]);
 assert.ok(a.nodes.every(n=>n.asset.report.valid&&n.asset.recipe.family==="artwork-relief"&&n.asset.recipe.parameters.taper===.7));
 assert.deepEqual(a.nodes[0].asset.recipe.material,parts[0].material);
 const result=compileAssemblyStudy(text,{partId:"vf-petal-right",axis:"x",degrees:25});assert.equal(result.glb.subarray(0,4).join(","),"103,108,84,70");
 assert.equal(result.asset.report.partCount,2);assert.equal(plan.parts.length,2);
});
