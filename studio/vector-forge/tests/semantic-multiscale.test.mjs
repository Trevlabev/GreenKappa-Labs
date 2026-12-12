import test from "node:test";
import assert from "node:assert/strict";
import {proposeSemanticGroups} from "../transform-tools.mjs";
import {applyReviewedLogicalGroups} from "../artistic-scene.mjs";
const r=(id,i,x,y,w=10,h=10,owner=null,type="path")=>({id:"vf-"+id,paintIndex:i,type,owner,bounds:{x,y,width:w,height:h},fill:"#aa4444",material:null});
const assemble=rows=>proposeSemanticGroups(rows,{method:"multi-scale"});
test("multi-scale joins compatible fragments, preserving default and source records",()=>{
 const rows=[r("a",0,0,0),r("b",1,4,0),r("c",2,7,0),r("remote",3,100,100),r("owned",4,0,0,10,10,"soi-existing")];
 const snapshot=structuredClone(rows),prior=proposeSemanticGroups(rows),next=assemble(rows);
 assert.deepEqual(prior,proposeSemanticGroups(rows,{method:"complete-link"}));assert.equal(prior.proposals[0].members.length,2);
 assert.deepEqual(next.proposals[0].members,["vf-a","vf-b","vf-c"]);assert.ok(next.proposals[0].minimumAffinity<next.threshold);assert.equal(next.protectedCount,1);assert.deepEqual(next.unassigned,["vf-remote"]);
 assert.deepEqual(assemble([...rows].reverse()),next);assert.deepEqual(rows,snapshot);
 const reviewed=applyReviewedLogicalGroups({version:1,groups:[]},[{proposalIndex:0,id:"soi-accepted",name:"Reviewed",kind:"other",members:next.proposals[0].members}],rows.map(x=>x.id),next.proposals);
 assert.deepEqual(reviewed.groups[0].members,next.proposals[0].members);
});
test("multi-scale resists long single-link chains and preserves caps",()=>{
 const rows=Array.from({length:20},(_,i)=>r(String(i),i,i*4,0));const p=assemble(rows);assert.ok(p.proposals.every(g=>g.members.length<20&&g.minimumAffinity>=.18));assert.equal(new Set(p.proposals.flatMap(g=>g.members)).size,p.proposals.reduce((n,g)=>n+g.members.length,0));
 const large=Array.from({length:512},(_,i)=>r(String(i),i,Math.floor(i/2)*30,0));const q=assemble(large);assert.equal(q.proposals.length,64);assert.equal(q.omittedGroups,192);assert.equal(q.unassigned.length,384);
});
test("broad first-painted rectangle cannot expand a seed in the second pass",()=>{
 const rows=[r("backdrop",0,0,0,18,10,null,"rect"),r("a",1,0,0),r("b",2,4,0),r("c",3,8,0)];
 const before=proposeSemanticGroups(rows).proposals.find(g=>g.members.includes("vf-backdrop"));const after=assemble(rows).proposals.find(g=>g.members.includes("vf-backdrop"));assert.deepEqual(after?.members,before?.members);
});
test("rejects unknown methods, duplicate identities, and over-budget source",()=>{
 assert.throws(()=>proposeSemanticGroups([],{method:"invalid"}));const a=r("a",0,0,0);assert.throws(()=>assemble([a,a]));assert.throws(()=>assemble(Array(513).fill(a)));assert.deepEqual(assemble([]).proposals,[]);
});
