import assert from "node:assert/strict";

// A separate synthetic database, using the real packaged document module and
// browser IndexedDB. Never inject faults into the application's own database.
export async function verifyDocumentAtomicity(page){
 const result=await page.evaluate(async()=>{
  const {makeDocument,writeLocalDocument}=await import("./document-model.mjs");
  const databaseName="inklith-ci01-"+crypto.randomUUID();
  const db=await new Promise((resolve,reject)=>{
   const request=indexedDB.open(databaseName,1);
   request.onupgradeneeded=()=>{for(const name of ["documents","projects"])request.result.createObjectStore(name,{keyPath:"id"});};
   request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
  });
  const artwork={version:1,id:"vf-atomic-browser",name:"Original",svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#ff0000"/></svg>',effects:{}};
  const original=makeDocument(artwork),changed=makeDocument({...artwork,name:"Changed"});
  const read=()=>new Promise((resolve,reject)=>{
   const tx=db.transaction(["documents","projects"],"readonly"),d=tx.objectStore("documents").get(artwork.id),p=tx.objectStore("projects").get(artwork.id),draft=tx.objectStore("projects").get("__draft");
   tx.oncomplete=()=>resolve([d.result,p.result,draft.result]);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error("Fixture read aborted"));
  });
  try{
   await writeLocalDocument(db,original,{named:true,updated:1});const prior=await read(),failures=[];
   for(const failAt of [1,2]){
    let count=0,rejected=false;const put=IDBObjectStore.prototype.put,error=new DOMException("Synthetic synchronous put failure","DataError");
    IDBObjectStore.prototype.put=function(...args){if(this.transaction.db.name===databaseName&&this.name==="projects"&&++count===failAt)throw error;return put.apply(this,args);};
    try{await writeLocalDocument(db,changed,{named:true,updated:2});}catch(e){rejected=e===error;}finally{IDBObjectStore.prototype.put=put;}
    failures.push({failAt,rejected,records:await read()});
   }
   await writeLocalDocument(db,changed,{named:true,updated:3});const recovered=await read();
   return {prior,failures,recovered};
  }finally{
   db.close();await new Promise((resolve,reject)=>{const request=indexedDB.deleteDatabase(databaseName);request.onsuccess=()=>resolve();request.onerror=()=>reject(request.error);request.onblocked=()=>reject(Error("Synthetic database cleanup blocked"));});
  }
 });
 for(const failure of result.failures){assert.equal(failure.rejected,true,`original error at legacy write ${failure.failAt}`);assert.deepEqual(failure.records,result.prior,`all records retained at legacy write ${failure.failAt}`);}
 assert.deepEqual(result.recovered.map(x=>x.updated),[3,3,3]);
 assert.deepEqual([result.recovered[0].document.artwork.name,result.recovered[1].name,result.recovered[2].name],["Changed","Changed","Changed"]);
 console.log("CI-01A IndexedDB atomicity: both synchronous legacy write failures preserve all records; retry succeeds.");
}
