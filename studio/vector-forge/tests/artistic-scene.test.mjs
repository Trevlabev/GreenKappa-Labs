import test from "node:test";
import assert from "node:assert/strict";
import {validateComponentScope,assertComponentOperations,OBJECT_KINDS,ART_ROLES} from "../artistic-scene.mjs";
test("semantic metadata and bounded scopes",()=>{assert.ok(OBJECT_KINDS.includes("mask"));assert.ok(ART_ROLES.includes("occlusion"));assert.deepEqual(validateComponentScope(["vf-a","vf-b"]),["vf-a","vf-b"]);for(const scope of [[],["vf-a","vf-a"],["bad"],Array.from({length:49},(_,i)=>"vf-"+i),null])assert.throws(()=>validateComponentScope(scope));});
test("component operations allow only explicit paint and material targets",()=>{assert.doesNotThrow(()=>assertComponentOperations([{target:"vf-a",action:"fill"},{target:"vf-b",action:"material"}],["vf-a","vf-b"]));for(const o of [{target:"vf-c",action:"fill"},{target:"vf-a",action:"path"},{target:"vf-a",action:"move"},{target:"vf-a",action:"delete"},{target:"",action:"add_path"}])assert.throws(()=>assertComponentOperations([o],["vf-a","vf-b"]));});

import {decodeLogicalGroups,encodeLogicalGroups,reconcileLogicalGroups,changeLogicalGroup} from "../artistic-scene.mjs";
const empty=()=>decodeLogicalGroups(null),source=["vf-a","vf-b","vf-c","vf-d"];
const create=(s,id,name,members)=>changeLogicalGroup(s,{action:"create",id,name,kind:"anatomy",members},source);
test("logical membership: interleaved IDs, independent candidate, serialization and stable identity",()=>{
 const old=empty(),a=create(old,"soi-face","Face",["vf-a","vf-c"]),b=create(a,"soi-hand","Hand",["vf-b","vf-d"]);
 assert.deepEqual(old,empty());assert.deepEqual(a.groups[0].members,["vf-a","vf-c"]);assert.equal(b.groups.length,2);
 assert.deepEqual(decodeLogicalGroups(encodeLogicalGroups(b)),b);
 const renamed=changeLogicalGroup(b,{action:"update",id:"soi-face",name:"Face 2",kind:"mask",members:["vf-a","vf-c"]},source);
 assert.equal(renamed.groups[0].id,b.groups[0].id);assert.equal(b.groups[0].name,"Face");
 const removed=changeLogicalGroup(renamed,{action:"delete",id:"soi-hand"},source);assert.equal(removed.groups.length,1);assert.deepEqual(source,["vf-a","vf-b","vf-c","vf-d"]);
});
test("logical membership rejects duplicate, overlapping, unknown and protected source IDs",()=>{
 const a=create(empty(),"soi-face","Face",["vf-a","vf-c"]);
 for(const members of [["vf-a"],["vf-b","vf-b"],["vf-missing"],[],["vf-protected"]])assert.throws(()=>create(a,"soi-other","Other",members));
 assert.throws(()=>create(a,"soi-face","Duplicate ID",["vf-b"]));assert.throws(()=>decodeLogicalGroups('{"version":3,"groups":[]}'));
 assert.throws(()=>decodeLogicalGroups('{"version":1,"groups":[],"extra":1}'));assert.throws(()=>decodeLogicalGroups(" ".repeat(180001)));assert.equal(a.groups.length,1);
});
test("logical membership reconciles import IDs and deletion",()=>{
 const a=create(create(empty(),"soi-face","Face",["vf-a","vf-c"]),"soi-hand","Hand",["vf-b"]);
 assert.deepEqual(reconcileLogicalGroups(a,["vf-new"],new Map([["vf-a","vf-new"],["vf-c","vf-gone"]])),{version:1,groups:[{id:"soi-face",name:"Face",kind:"anatomy",members:["vf-new"]}]});
 assert.deepEqual(a.groups[0].members,["vf-a","vf-c"]);
});

import {validateLogicalGroups,reparentLogicalGroup,wrapLogicalGroup,logicalGroupRows,logicalDescendantMembers} from "../artistic-scene.mjs";
test("semantic hierarchy wraps, re-parents, traverses and preserves direct ownership",()=>{
 const a=create(create(empty(),"soi-face","Face",["vf-a","vf-c"]),"soi-hand","Hand",["vf-b","vf-d"]);
 const b=wrapLogicalGroup(a,"soi-face",{id:"soi-character",name:"Character",kind:"character"});
 assert.equal(a.version,1);assert.equal(b.version,2);
 const c=reparentLogicalGroup(b,"soi-hand","soi-character");
 assert.deepEqual(logicalGroupRows(c).map(g=>[g.id,g.depth]),[["soi-character",0],["soi-face",1],["soi-hand",1]]);
 assert.deepEqual(new Set(logicalDescendantMembers(c,"soi-character")),new Set(source));
 assert.deepEqual(c.groups.find(g=>g.id==="soi-character").members,[]);
 assert.deepEqual(decodeLogicalGroups(encodeLogicalGroups(c)),c);
 assert.deepEqual(reconcileLogicalGroups(c,source),c);
 const d=changeLogicalGroup(c,{action:"update",id:"soi-face",name:"Head",kind:"anatomy",members:["vf-a","vf-c"]},source);
 assert.equal(d.groups.find(g=>g.id==="soi-face").parentId,"soi-character");
});
test("semantic hierarchy rejects cycles, unknown parents, duplicate direct membership, empty leaves and unknown fields",()=>{
 const a=create(empty(),"soi-face","Face",["vf-a"]);
 const b=wrapLogicalGroup(a,"soi-face",{id:"soi-head",name:"Head",kind:"anatomy"});
 for(const [id,parent] of [["soi-head","soi-face"],["soi-face","soi-face"],["soi-face","soi-missing"]])assert.throws(()=>reparentLogicalGroup(b,id,parent));
 for(const change of [g=>g[0].parentId="soi-missing",g=>g[1].members=["vf-a"],g=>g[0].members=[],g=>g[0].extra=true]){const c=structuredClone(b);change(c.groups);assert.throws(()=>validateLogicalGroups(c));}
 assert.throws(()=>wrapLogicalGroup(b,"soi-face",{id:"soi-head",name:"Duplicate",kind:"anatomy"}));
 assert.equal(b.groups.length,2);
});
test("semantic hierarchy detaches, promotes children on removal and prunes empty ancestors on source deletion",()=>{
 const a=create(create(empty(),"soi-face","Face",["vf-a","vf-c"]),"soi-hand","Hand",["vf-b"]);
 const b=reparentLogicalGroup(wrapLogicalGroup(a,"soi-face",{id:"soi-head",name:"Head",kind:"anatomy"}),"soi-hand","soi-head");
 const detached=reparentLogicalGroup(b,"soi-face",null);
 assert.equal(detached.groups.find(g=>g.id==="soi-face").parentId,null);
 assert.deepEqual(logicalDescendantMembers(detached,"soi-head"),["vf-b"]);
 const removed=changeLogicalGroup(b,{action:"delete",id:"soi-head"},source);
 assert.equal(removed.groups.length,2);assert.ok(removed.groups.every(g=>g.parentId===null));
 const reconciled=reconcileLogicalGroups(b,["vf-new"],new Map([["vf-a","vf-new"]]));
 assert.deepEqual(logicalDescendantMembers(reconciled,"soi-head"),["vf-new"]);
 assert.equal(reconciled.groups.length,2);
 assert.deepEqual(reconcileLogicalGroups(b,[]),{version:2,groups:[]});
});
test("semantic hierarchy enforces depth and identity budgets",()=>{
 let a=create(empty(),"soi-face","Face",["vf-a"]);
 for(let i=0;i<31;i++)a=wrapLogicalGroup(a,i===0?"soi-face":"soi-p"+(i-1),{id:"soi-p"+i,name:"Parent "+i,kind:"other"});
 assert.equal(Math.max(...logicalGroupRows(a).map(g=>g.depth)),31);
 assert.throws(()=>wrapLogicalGroup(a,"soi-p30",{id:"soi-over",name:"Too deep",kind:"other"}));
});
