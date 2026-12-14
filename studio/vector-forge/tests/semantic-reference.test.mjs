import test from "node:test";
import assert from "node:assert/strict";
import {logicalReferenceIndex,changeLogicalGroup,reparentLogicalGroup,reconcileLogicalGroups,encodeLogicalGroups,decodeLogicalGroups} from "../artistic-scene.mjs";
const source=["vf-a","vf-b","vf-c"];
const fixture=()=>({version:2,groups:[{id:"soi-root",name:"Character",kind:"character",members:["vf-c"],parentId:null},{id:"soi-left",name:"Mask",kind:"mask",members:["vf-a"],parentId:"soi-root"},{id:"soi-right",name:"Mask",kind:"mask",members:["vf-b"],parentId:"soi-root"}]});
test("exact owner and ancestry separate duplicate names and direct versus descendant membership",()=>{
 const value=fixture(),before=JSON.stringify(value),r=logicalReferenceIndex(value);
 assert.equal(r.owner("vf-a").object.id,"soi-left");assert.equal(r.owner("vf-b").object.id,"soi-right");
 assert.deepEqual(r.owner("vf-a").path.map(p=>p.id),["soi-root","soi-left"]);
 assert.deepEqual(r.object("soi-root").directMembers,["vf-c"]);assert.deepEqual(r.object("soi-root").descendantMembers,["vf-c","vf-a","vf-b"]);
 assert.deepEqual(r.object("soi-root").children.map(g=>g.id),["soi-left","soi-right"]);
 assert.equal(r.owner("vf-missing"),null);assert.equal(r.owner(null),null);assert.throws(()=>r.object("soi-absent"));assert.equal(JSON.stringify(value),before);
});
test("renaming and reopening preserve reference identity; returned arrays cannot mutate the registry",()=>{
 const v=changeLogicalGroup(fixture(),{action:"update",id:"soi-left",name:"Renamed",kind:"mask",members:["vf-a"]},source);
 const r=logicalReferenceIndex(decodeLogicalGroups(encodeLogicalGroups(v)));
 assert.equal(r.owner("vf-a").object.id,"soi-left");assert.equal(r.owner("vf-a").object.name,"Renamed");
 r.object("soi-root").directMembers.push("vf-other");r.owner("vf-a").path[0].name="Not original";
 assert.deepEqual(r.object("soi-root").directMembers,["vf-c"]);assert.equal(r.owner("vf-a").path[0].name,"Character");
});
test("reparent, delete, and source remap resolve actual current owners without stale paths",()=>{
 const v=reparentLogicalGroup(fixture(),"soi-left","soi-right");
 assert.deepEqual(logicalReferenceIndex(v).owner("vf-a").path.map(p=>p.id),["soi-root","soi-right","soi-left"]);
 const removed=changeLogicalGroup(v,{action:"delete",id:"soi-right"},source),r=logicalReferenceIndex(removed);
 assert.equal(r.owner("vf-b"),null);assert.deepEqual(r.owner("vf-a").path.map(p=>p.id),["soi-root","soi-left"]);
 const remapped=reconcileLogicalGroups(removed,["vf-new","vf-c"],new Map([["vf-a","vf-new"]])),next=logicalReferenceIndex(remapped);
 assert.equal(next.owner("vf-a"),null);assert.equal(next.owner("vf-new").object.id,"soi-left");
 const pruned=reconcileLogicalGroups(remapped,["vf-c"]);assert.throws(()=>logicalReferenceIndex(pruned).object("soi-left"));
});
test("legacy flat objects remain flat and invalid cyclic or dangling hierarchies reject",()=>{
 const flat={version:1,groups:[{id:"soi-flat",name:"Flat",kind:"other",members:["vf-a"]}]};
 assert.deepEqual(logicalReferenceIndex(flat).owner("vf-a").path.map(g=>g.id),["soi-flat"]);
 const cycle=fixture();cycle.groups[0].parentId="soi-left";assert.throws(()=>logicalReferenceIndex(cycle));
 const dangling=fixture();dangling.groups[1].parentId="soi-absent";assert.throws(()=>logicalReferenceIndex(dangling));
});
