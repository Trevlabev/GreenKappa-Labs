// Local project-associated composition storage; deliberately separate from the remote SVG contract.
export function createCompositionHistory(limit=24,budget=48000000){
 let past=[],future=[],current=null;
 const size=x=>x?.length||0;
 const trim=()=>{while(past.length>limit||past.length>0&&past.reduce((n,x)=>n+size(x),size(current))>budget)past.shift();};
 return {reset(snapshot=null){past=[];future=[];current=snapshot;},record(snapshot){if(typeof snapshot!=="string")throw Error("Invalid composition snapshot");if(snapshot===current)return false;if(current!==null)past.push(current);current=snapshot;future=[];trim();return true;},undo(){if(!past.length)return null;future.push(current);current=past.pop();return current;},redo(){if(!future.length)return null;past.push(current);current=future.pop();trim();return current;},get current(){return current;},get canUndo(){return past.length>0;},get canRedo(){return future.length>0;}};
}
export function createCompositionStore(factory=globalThis.indexedDB){
 let promise;
 function open(){if(!promise)promise=new Promise((resolve,reject)=>{if(!factory)return reject(Error("IndexedDB unavailable"));const req=factory.open("inklith-compositions-v1",1);req.onupgradeneeded=()=>req.result.createObjectStore("layouts");req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error("Composition storage blocked"));});return promise;}
 async function operation(mode,fn){const db=await open();return new Promise((resolve,reject)=>{const tx=db.transaction("layouts",mode),req=fn(tx.objectStore("layouts"));tx.oncomplete=()=>resolve(req.result);tx.onerror=()=>reject(tx.error||req.error);tx.onabort=()=>reject(tx.error||Error("Composition storage aborted"));});}
 return {get:id=>operation("readonly",s=>s.get(id)),put:(id,snapshot)=>operation("readwrite",s=>s.put(snapshot,id))};
}
export function toMillimeters(value,unit){const n=Number(value);if(!Number.isFinite(n)||!["in","mm"].includes(unit))throw Error("Invalid physical measurement");return n*(unit==="in"?25.4:1);}
export function fromMillimeters(value,unit){return toMillimeters(value,"mm")/(unit==="in"?25.4:unit==="mm"?1:NaN);}
