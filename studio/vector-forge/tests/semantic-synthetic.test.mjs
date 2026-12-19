import test from "node:test";
import assert from "node:assert/strict";
import {manifest,validatePartition,scorePartition,metrics,evaluateCase,aggregate} from "../build/semantic-synthetic-benchmark.mjs";
test("synthetic fixture inventory is versioned and family-separated with complete oracle partitions",()=>{
 assert.equal(manifest.version,1);assert.equal(manifest.cases.length,9);
 assert.equal(new Set(manifest.cases.map(c=>c.family)).size,9);
 assert.deepEqual(manifest.cases.reduce((n,c)=>(n[c.split]++,n),{development:0,evaluation:0}),{development:3,evaluation:6});
 for(const c of manifest.cases){validatePartition(c.truth,c.shapes.map((_,i)=>i));const owner=new Map(c.truth.flatMap((g,i)=>g.map(x=>[x,i])));for(const [a,b] of c.critical)assert.notEqual(owner.get(a),owner.get(b));}
});
test("pairwise metrics preserve micro denominator, null conventions and reject invalid partitions",()=>{
 assert.deepEqual(metrics(scorePartition([[0,1],[2,3]],[[0,1,2],[3]])),{tp:1,fp:1,fn:2,precision:.5,recall:1/3,f1:.4});
 assert.deepEqual(metrics({tp:0,fp:0,fn:0}),{tp:0,fp:0,fn:0,precision:null,recall:null,f1:null});
 assert.throws(()=>validatePartition([[0,1],[1]], [0,1,2]));
 assert.throws(()=>validatePartition([[0]], [0,1]));
});
test("excluded and protected sources count as singletons; supported-only metric and critical false pairs remain separate",()=>{
 const fixture={shapes:[[],[],[],[],[]],truth:[[0,1,2],[3],[4]],critical:[[0,3]],subtrees:[[0,1]]};
 const records=[{id:"vf-0",owner:null,bounds:{width:1,height:1}},{id:"vf-1",owner:null,bounds:{width:1,height:1}},{id:"vf-3",owner:null,bounds:{width:1,height:1}},{id:"vf-4",owner:"soi-protected",bounds:{width:1,height:1}}];
 const row=evaluateCase(fixture,{records,excluded:[{id:"vf-2"}],outputs:{"complete-link":{eligibleCount:3,protectedCount:1,degenerateCount:0,omittedGroups:0,proposals:[{members:["vf-0","vf-1","vf-3"],ambiguous:true}]}}},"complete-link");
 assert.deepEqual(row.all,{tp:1,fp:2,fn:2});assert.deepEqual(row.supported,{tp:1,fp:2,fn:0});assert.equal(row.criticalFalsePairs,1);assert.equal(row.exactGroups,0);assert.equal(row.hierarchyEdges,null);
 assert.equal(aggregate([row,row]).all.tp,2);
});
