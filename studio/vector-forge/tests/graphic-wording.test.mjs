import test from "node:test";
import assert from "node:assert/strict";
import {planGraphicCard,planCardWording,CARD_WORDING_SLOTS} from "../quality.mjs";
import {validateLogicalGroups,reviseCardMembership,logicalReferenceIndex} from "../artistic-scene.mjs";
const measure=(s,n)=>s.length*n*.54;
const value=()=>validateLogicalGroups({version:2,groups:[{id:"soi-card",parentId:null,name:"Graphic card",kind:"other",members:[]},{id:"soi-body",parentId:"soi-card",name:"Section 1 body",kind:"other",members:["vf-one","vf-two"]},{id:"soi-panel",parentId:"soi-card",name:"Panel",kind:"background",members:["vf-panel"]}]});
const scope=()=>({target:"soi-body",slot:"Section 1 body",oldIds:["vf-one","vf-two"],lineCount:1,available:["vf-one","vf-two","vf-panel"],allIds:["vf-one","vf-two","vf-panel","vf-group"],protectedIds:[]});
test("all eight wording slots retain original composition geometry and typography",()=>{
 const p=planGraphicCard({brand:"HEADER",title:"TITLE",ink:"#111111",paper:"#ffffff",accent:"#aa77bb",sections:Array.from({length:3},()=>({heading:"HEADING",body:"BODY"}))},measure);
 assert.equal(CARD_WORDING_SLOTS.length,8);for(const b of p.blocks)assert.deepEqual(planCardWording(b.label,b.wording,b.fill,measure),b);
 assert.throws(()=>planCardWording("Other","Text","#111111",measure));
 assert.throws(()=>planCardWording("Section 1 body","x".repeat(200),"#111111",measure),/does not fit/);
});
test("membership revision retains exact IDs and unrelated registry entries while reflowing",()=>{
 const v=value(),before=JSON.stringify(v),s=scope();
 const a=reviseCardMembership(v,s,()=>{throw Error("Unexpected allocation");});
 assert.deepEqual(a.ids,["vf-one"]);assert.deepEqual(a.retired,["vf-two"]);assert.deepEqual(a.created,[]);
 assert.equal(logicalReferenceIndex(a.registry).owner("vf-one").object.id,"soi-body");assert.equal(logicalReferenceIndex(a.registry).owner("vf-two"),null);
 let n=0;const b=reviseCardMembership(v,{...s,lineCount:4},()=> "vf-new-"+(++n));
 assert.deepEqual(b.ids,["vf-one","vf-two","vf-new-1","vf-new-2"]);assert.deepEqual(b.created,["vf-new-1","vf-new-2"]);assert.deepEqual(b.retired,[]);
 assert.deepEqual(b.registry.groups.filter(g=>g.id!=="soi-body"),v.groups.filter(g=>g.id!=="soi-body"));assert.equal(JSON.stringify(v),before);
});
test("protected, wrong, missing, duplicate and colliding wording scopes reject",()=>{
 const v=value(),s=scope();for(const patch of [{target:"soi-panel"},{slot:"Card title"},{oldIds:["vf-two","vf-one"]},{available:["vf-one"]},{protectedIds:["vf-two"]},{allIds:["vf-one","vf-two","vf-two"]},{lineCount:0},{lineCount:17}])assert.throws(()=>reviseCardMembership(v,{...s,...patch},()=> "vf-new"));
 assert.throws(()=>reviseCardMembership(v,{...s,lineCount:3},()=> "vf-group"),/identity conflict/);assert.throws(()=>reviseCardMembership(v,{...s,lineCount:4},()=> "vf-new"),/identity conflict/);
});
