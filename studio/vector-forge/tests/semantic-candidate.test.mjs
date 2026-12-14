import test from "node:test";
import assert from "node:assert/strict";
import {analyzeSemanticCandidate,analyzeSemanticNeighborhood} from "../transform-tools.mjs";
const row=(i,overrides={})=>({id:"vf-"+i,paintIndex:i,type:"rect",owner:null,bounds:{x:i,y:0,width:12,height:12},fill:"#aa4444",material:null,...overrides});
test("candidate analysis preserves exact global paint order and excludes unchecked neighbors",()=>{
 const records=Array.from({length:8},(_,i)=>row(i)),before=JSON.stringify(records);
 const ids=["vf-7","vf-0","vf-4"],scope=analyzeSemanticCandidate(records,ids,"vf-4");
 assert.deepEqual(scope,analyzeSemanticNeighborhood(records.filter(r=>ids.includes(r.id)),"vf-4",{limit:16}));
 assert.equal(scope.sourceCount,3);assert.equal(scope.relationshipCount,2);assert.equal(scope.complete,true);
 assert.equal(JSON.stringify(records),before);
});
test("candidate analysis rejects duplicate, missing and out-of-scope identities",()=>{
 const records=[row(0),row(1),row(2)];
 for(const [ids,anchor] of [[["vf-0","vf-0"],"vf-0"],[["vf-0","vf-9"],"vf-0"],[["vf-0","vf-1"],"vf-2"],[["vf-0"],"vf-0"],[["bad","vf-1"],"bad"]])assert.throws(()=>analyzeSemanticCandidate(records,ids,anchor));
 assert.throws(()=>analyzeSemanticCandidate([row(0),row(0),row(1)],["vf-0","vf-1"],"vf-0"));
});
test("candidate analysis refuses already-owned, degenerate and duplicate paint-index sources",()=>{
 const ids=["vf-0","vf-1"];
 for(const r of [row(1,{owner:"soi-existing"}),row(1,{bounds:{x:0,y:0,width:0,height:1}}),row(1,{paintIndex:0})])assert.throws(()=>analyzeSemanticCandidate([row(0),r],ids,"vf-0"));
});
test("candidate analysis retains sixteen-neighbor limit and declares omissions",()=>{
 const records=Array.from({length:32},(_,i)=>row(i)),ids=records.map(r=>r.id),result=analyzeSemanticCandidate(records,ids,"vf-0");
 assert.equal(result.neighbors.length,16);assert.equal(result.relationshipCount,31);assert.equal(result.complete,false);
 assert.throws(()=>analyzeSemanticCandidate([...records,row(32)],[...ids,"vf-32"],"vf-0"));
 assert.throws(()=>analyzeSemanticCandidate(Array.from({length:513},(_,i)=>row(i)),["vf-0","vf-1"],"vf-0"));
});
