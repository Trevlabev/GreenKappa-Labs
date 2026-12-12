import test from "node:test";
import assert from "node:assert/strict";
import {proposeSemanticGroups,semanticAffinity} from "../transform-tools.mjs";
import {applyReviewedLogicalGroups,changeLogicalGroup} from "../artistic-scene.mjs";
const r=(id,i,x,y,w,h,owner=null)=>({id:"vf-"+id,paintIndex:i,type:"rect",owner,bounds:{x,y,width:w,height:h},fill:"#aa4444",material:null});
const fixture=[r("a",0,0,0,10,10),r("b",1,1,1,8,8),r("c",2,100,100,10,10),r("d",3,101,101,8,8),r("e",4,0,0,10,10,"soi-existing")];
test("groups disjoint nearby regions and protects existing ownership",()=>{
 const snapshot=structuredClone(fixture),p=proposeSemanticGroups(fixture);
 assert.deepEqual(p.proposals.map(g=>g.members),[["vf-a","vf-b"],["vf-c","vf-d"]]);assert.equal(p.protectedCount,1);assert.equal(p.unassigned.length,0);assert.deepEqual(fixture,snapshot);
 assert.deepEqual(proposeSemanticGroups([...fixture].reverse()),p);
});
test("complete linkage prevents bridge chaining and flags competing memberships",()=>{
 const rows=[r("a",0,0,0,10,10),r("b",1,4,0,10,10),r("c",2,8,0,10,10)];
 const p=proposeSemanticGroups(rows,{threshold:.70});
 assert.equal(p.proposals.length,1);assert.equal(p.proposals[0].members.length,2);assert.equal(p.proposals[0].ambiguous,true);assert.equal(p.unassigned.length,1);
 assert.ok(semanticAffinity(rows[0],rows[2]).score<.70);
});
test("validates source identities, thresholds and group budgets; excludes degenerate regions",()=>{
 assert.throws(()=>proposeSemanticGroups([fixture[0],fixture[0]]));assert.throws(()=>proposeSemanticGroups(fixture,{threshold:NaN}));assert.throws(()=>proposeSemanticGroups(Array(513).fill(fixture[0])));
 const p=proposeSemanticGroups([...fixture,r("line",5,0,0,0,3)],{maxGroups:1});assert.equal(p.degenerateCount,1);assert.equal(p.omittedGroups,1);assert.equal(p.unassigned.length,2);
});
test("review application validates source scope, subset, ownership and is atomic",()=>{
 const available=fixture.map(x=>x.id),empty={version:1,groups:[]},base=changeLogicalGroup(empty,{action:"create",id:"soi-existing",name:"Existing",kind:"other",members:["vf-e"]},available);
 const p=proposeSemanticGroups(fixture).proposals;
 const g={proposalIndex:0,id:"soi-new",name:"Reviewed",kind:"other",members:p[0].members};
 const next=applyReviewedLogicalGroups(base,[g],available,p);
 assert.equal(next.groups.length,2);assert.deepEqual(next.groups[0],base.groups[0]);assert.equal(base.groups.length,1);
 assert.throws(()=>applyReviewedLogicalGroups(base,[g,{...g,proposalIndex:1,members:["vf-e","vf-c"]}],available,p));
 assert.throws(()=>applyReviewedLogicalGroups(base,[{...g,members:["vf-a"]}],available,p));
 assert.throws(()=>applyReviewedLogicalGroups(base,[g],["vf-a"],p));
 assert.throws(()=>applyReviewedLogicalGroups(base,[g,g],available,p));
 assert.equal(base.groups.length,1);
});
test("bounded 512-region fixture and stable output budget",()=>{
 const rows=Array.from({length:512},(_,i)=>r(String(i),i,Math.floor(i/2)*30,0,10,10));
 const p=proposeSemanticGroups(rows);assert.equal(p.proposals.length,64);assert.equal(p.omittedGroups,192);assert.equal(p.unassigned.length,384);
});
