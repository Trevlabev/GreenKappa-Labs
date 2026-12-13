import test from "node:test";
import assert from "node:assert/strict";
import {writeLocalDocument} from "../document-model.mjs";

const doc=name=>({id:"vf-atomic",artwork:{id:"vf-atomic",name}});
// Model queued IndexedDB writes: synchronous put errors do not themselves abort
// the transaction. Commit only at completion, or discard all writes on abort.
function fixture(){
 const data={documents:new Map(),projects:new Map()};
 let failAt=0,asyncFailure=false,failure;
 return {data,fail(at,error){failAt=at;failure=error;},failAsync(error){asyncFailure=true;failure=error;},transaction(names,mode){
  assert.deepEqual(names,["documents","projects"]);assert.equal(mode,"readwrite");
  const changes=[];let count=0,aborted=false;
  const tx={error:null,objectStore(name){assert.ok(names.includes(name));return {put(value){
   if(++count===failAt){failAt=0;throw failure;}
   changes.push([name,structuredClone(value)]);return {};
  }};},abort(){aborted=true;}};
  queueMicrotask(()=>{
   if(asyncFailure){asyncFailure=false;aborted=true;tx.error=failure;}
   if(aborted){tx.onabort?.();return;}
   for(const [name,value] of changes)data[name].set(value.id,value);
   tx.oncomplete?.();
  });return tx;
 }};
}
const snapshot=db=>[...db.data.documents.values(),...db.data.projects.values()].map(x=>structuredClone(x));
for(const [label,options,failAt] of [
 ["draft pointer",{named:true},2],
 ["named index after draft pointer",{named:true},3],
 ["draft-only save",{},2],
 ["named-only copy",{draft:false,named:true},2],
 ["first canonical write",{named:true},1]
])test(`synchronous failure in ${label} leaves all prior records unchanged`,async()=>{
 const db=fixture(),original=doc("Original"),changed=doc("Changed"),err=new Error("injected synchronous put failure");
 await writeLocalDocument(db,original,{named:true,updated:1});const prior=snapshot(db);
 db.fail(failAt,err);await assert.rejects(writeLocalDocument(db,changed,{...options,updated:2}),e=>e===err);
 // Let any accidentally un-aborted transaction finish before checking persistence.
 await new Promise(resolve=>setImmediate(resolve));assert.deepEqual(snapshot(db),prior);
 await writeLocalDocument(db,changed,{named:true,updated:3});
 assert.equal(db.data.documents.get(changed.id).document.artwork.name,"Changed");
 assert.equal(db.data.projects.get("__draft").name,"Changed");
 assert.equal(db.data.projects.get(changed.id).name,"Changed");
});
test("asynchronous abort still rejects and retains the original document and indexes",async()=>{
 const db=fixture(),err=new Error("injected asynchronous abort");await writeLocalDocument(db,doc("Original"),{named:true,updated:1});const prior=snapshot(db);
 db.failAsync(err);await assert.rejects(writeLocalDocument(db,doc("Changed"),{named:true,updated:2}),e=>e===err);assert.deepEqual(snapshot(db),prior);
});
