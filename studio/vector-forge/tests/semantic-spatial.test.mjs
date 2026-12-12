import test from "node:test";
import assert from "node:assert/strict";
import {semanticSpatialRelation,analyzeSemanticNeighborhood} from "../transform-tools.mjs";
const r=(id,paintIndex,x,y,width,height,extra={})=>({id:"vf-"+id,paintIndex,type:"rect",owner:null,bounds:{x,y,width,height},fill:"#ff0000",material:null,...extra});
test("semantic spatial relation records containment, paint order, coverage and color without inferring occlusion",()=>{
 const a=r("a",0,0,0,10,10),b=r("b",2,2,2,4,4,{fill:"#f00",owner:"soi-detail"});
 const p=semanticSpatialRelation(a,b);assert.equal(p.envelopeContainment,"anchor-contains");assert.equal(p.envelopeOverlap,1);assert.equal(p.anchorCoverage,.16);assert.equal(p.otherCoverage,1);assert.equal(p.relativePaintOrder,"above");assert.equal(p.solidColorSimilarity,1);assert.equal(p.owner,"soi-detail");assert.equal(p.gap,0);assert.equal(p.sameMaterial,null);
 assert.equal(semanticSpatialRelation(b,a).relativePaintOrder,"below");
});
test("spatial evidence distinguishes touching, disjoint, degenerate and unknown paint",()=>{
 const a=r("a",0,0,0,10,10),b=r("b",1,10,2,3,4,{fill:"url(#gradient)"}),c=r("c",2,13,14,2,2),d=r("d",3,0,0,0,10);
 assert.equal(semanticSpatialRelation(a,b).gap,0);assert.equal(semanticSpatialRelation(a,b).envelopeOverlap,0);assert.equal(semanticSpatialRelation(a,b).solidColorSimilarity,null);
 assert.equal(semanticSpatialRelation(a,c).gap,5);assert.equal(semanticSpatialRelation(a,d).otherCoverage,null);
});
test("neighborhood ordering is deterministic, bounded, read-only and explicit about truncation",()=>{
 const a=r("a",0,0,0,10,10),b=r("b",1,15,0,5,5),c=r("c",2,1,1,2,2),d=r("d",3,100,100,2,2);
 const records=[d,b,a,c],snapshot=structuredClone(records),p=analyzeSemanticNeighborhood(records,"vf-a",{limit:2});
 assert.deepEqual(p.neighbors.map(x=>x.id),["vf-c","vf-b"]);assert.equal(p.complete,false);assert.equal(p.relationshipCount,3);
 assert.deepEqual(analyzeSemanticNeighborhood([...records].reverse(),"vf-a",{limit:2}),p);assert.deepEqual(records,snapshot);
});
test("spatial neighborhood rejects invalid IDs, duplicate paint indices, nonfinite bounds and limits",()=>{
 const a=r("a",0,0,0,10,10);
 for(const input of [[a,a],[a,r("b",0,0,0,1,1)],[a,r("b",1,Infinity,0,1,1)],[a,r("b",1,0,0,-1,1)]])assert.throws(()=>analyzeSemanticNeighborhood(input,"vf-a"));
 assert.throws(()=>analyzeSemanticNeighborhood([a],"vf-unknown"));assert.throws(()=>analyzeSemanticNeighborhood([a],"vf-a",{limit:65}));assert.throws(()=>analyzeSemanticNeighborhood(Array(4097).fill(a),"vf-a"));
});
test("4096 source regions produce at most 64 ranked neighbors",()=>{
 const rows=Array.from({length:4096},(_,i)=>r(String(i),i,i*3,0,2,2));
 const p=analyzeSemanticNeighborhood(rows,"vf-0",{limit:64});assert.equal(p.neighbors.length,64);assert.equal(p.relationshipCount,4095);assert.equal(p.neighbors[0].id,"vf-1");
});
