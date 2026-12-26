import {test} from "node:test";
import assert from "node:assert/strict";
import {captureEditingHistory,restoreEditingHistory,rememberSelection,recoverSelection} from "../editing-history.mjs";
const p=(id,n)=>({id,version:1,svg:"<svg>"+n+"</svg>",effects:{},name:"Fixture"});
test("local history keeps only nearest same-project contiguous undo/redo, bounded and validated",()=>{
 const a=p("vf-a",0),b=p("vf-b",2),u=[p("vf-a",1),b,p("vf-a",2),p("vf-a",3)],f=[p("vf-a",4)];
 const h=captureEditingHistory(a,u,f);assert.deepEqual(h.history,u.slice(2));assert.deepEqual(h.future,f);
 assert.equal(restoreEditingHistory(h,b,x=>x),null);assert.deepEqual(restoreEditingHistory(h,a,x=>x),{history:u.slice(2),future:f});
 assert.equal(captureEditingHistory(a,Array.from({length:20},(_,i)=>p(a.id,i)),[]).history.length,8);
 assert.equal(captureEditingHistory(a,[p(a.id,"x".repeat(2_100_000))],[]).history.length,0);
});

test("project-local working selection restores known IDs only and never crosses identity",()=>{
 const m=new Map(),storage={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};
 rememberSelection(storage,"vf-proj","vf-one",["vf-one","vf-two","vf-deleted"]);
 assert.deepEqual(recoverSelection(storage,"vf-proj",new Set(["vf-one","vf-two"])),{selected:"vf-one",batch:["vf-one","vf-two"]});
 assert.equal(recoverSelection(storage,"vf-other",new Set(["vf-one"])),null);
 assert.equal(recoverSelection(storage,"vf-proj",new Set(["vf-two"])),null);
 rememberSelection(storage,"vf-proj",null,[]);assert.equal(recoverSelection(storage,"vf-proj",new Set(["vf-one"])),null);
});

test("large unchanged raster payloads survive compact journal round trip with exact snapshot identity",()=>{
 const unchanged="A".repeat(700_000),tail="B".repeat(550_000),make=n=>({version:1,id:"vf-ink",name:"Layered",effects:{},svg:'<svg><image href="data:image/png;base64,'+unchanged+'"/><path d="M '+n+' 0"/><image href="data:image/png;base64,'+tail+'"/></svg>'});
 const a=make(8),u=Array.from({length:8},(_,i)=>make(i)),f=[make(9)],h=captureEditingHistory(a,u,f);
 assert.equal(h.version,2);assert.equal(h.history.length+h.future.length,8);assert.ok(JSON.stringify(h).length<5000);
 const restored=restoreEditingHistory(h,a,x=>x);assert.equal(restored.history.length,7);assert.deepEqual(restored.history,u.slice(1));assert.deepEqual(restored.future,f);
 assert.equal(restoreEditingHistory(h,make(6),x=>x),null);
 const bad=structuredClone(h);bad.history[0].insert+="x";assert.equal(restoreEditingHistory(bad,a,x=>x),null);
});
