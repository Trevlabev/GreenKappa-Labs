// Local project-associated Motion continuity. No network, no document-schema
// migration, no guessed association between edited artwork and an older rig.
import {MOTION_MAX_BYTES} from "./motion-export.mjs";
import {validateGeometryProductionReport} from "./geometry-production-plan.mjs";
import {LIMITS} from "./motion-scene.mjs";
const DB="inklith-studio-project-v1",STORE="scenes",GEOMETRY="geometry";
const validId=id=>typeof id==="string"&&/^vf-[\w-]{1,100}$/.test(id);
const validRevision=r=>typeof r==="string"&&/^[a-f0-9]{64}$/.test(r);
export async function motionProjectIdentity(project){
 if(!validId(project?.id)||typeof project.svg!=="string"||!project.effects||typeof project.effects!=="object")throw Error("Invalid artwork identity.");
 const bytes=new TextEncoder().encode(JSON.stringify({svg:project.svg,effects:project.effects}));
 const hash=await crypto.subtle.digest("SHA-256",bytes);
 return {projectId:project.id,revision:Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,"0")).join("")};
}
export function projectMotionKey(identity){
 if(!validId(identity?.projectId)||!validRevision(identity.revision))throw Error("Invalid project motion identity.");
 return identity.projectId+":"+identity.revision;
}
function openStore(){
 return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>{r.result.createObjectStore(STORE,{keyPath:"key"});r.result.createObjectStore(GEOMETRY,{keyPath:"key"});};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error("Local motion storage is blocked by another tab."));});
}
function validRecord(value,identity){
 if(!value||value.key!==projectMotionKey(identity)||!(value.package instanceof Blob)||value.package.size<22||value.package.size>MOTION_MAX_BYTES||typeof value.scene!=="string"||new TextEncoder().encode(value.scene).byteLength>LIMITS.bytes||typeof value.name!=="string"||value.name.length>240||typeof value.token!=="string"||(value.sourceProjectId!==undefined&&!validId(value.sourceProjectId)))throw Error("Saved Motion data is invalid; the original record was preserved.");
 return value;
}
export async function readProjectMotion(identity){
 const key=projectMotionKey(identity),db=await openStore();
 try{return await new Promise((resolve,reject)=>{const tx=db.transaction(STORE,"readonly"),r=tx.objectStore(STORE).get(key);tx.oncomplete=()=>{try{resolve(r.result?validRecord(r.result,identity):null);}catch(e){reject(e);}};tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error("Motion recovery failed."));});}finally{db.close();}
}
export async function writeProjectMotion(identity,{package:blob,scene,name,sourceProjectId=identity.projectId},expectedToken=null){
 const key=projectMotionKey(identity),token=crypto.randomUUID(),value=validRecord({key,package:blob,scene,name,token,sourceProjectId},identity),db=await openStore();
 try{return await new Promise((resolve,reject)=>{
  const tx=db.transaction(STORE,"readwrite"),store=tx.objectStore(STORE),r=store.get(key);let failure=null;
  r.onsuccess=()=>{try{if((r.result?.token??null)!==expectedToken)throw Error("Another tab saved this Motion project. Reopen it or export your scene before replacing it.");if(r.result)validRecord(r.result,identity);store.put(value);}catch(e){failure=e;tx.abort();}};
  tx.oncomplete=()=>resolve(token);tx.onerror=()=>reject(failure||tx.error);tx.onabort=()=>reject(failure||tx.error||Error("Motion save cancelled; previous record protected."));
 });}finally{db.close();}
}


// Geometry studies share the same exact artwork identity, but are a list rather
// than a single replaceable scene. Saving another study never removes a prior one.
const GEOMETRY_STUDY_LIMIT=12,GEOMETRY_BYTES=1_000_000;
// Same-origin notification only; persisted IndexedDB remains authoritative.
let geometryChanges;
function geometryChannel(){if(typeof window==="undefined"||typeof BroadcastChannel==="undefined")return null;return geometryChanges??=new BroadcastChannel("inklith-geometry-studies-v1");}
export function onProjectGeometryChange(listener){const c=geometryChannel();if(!c)return ()=>{};const handler=e=>{if(typeof e.data==="string")listener(e.data);};c.addEventListener("message",handler);return ()=>c.removeEventListener("message",handler);}

function validStudy(s){
 if(!s||typeof s.id!=="string"||typeof s.label!=="string"||s.label.length>100||typeof s.recipe!=="string"||new TextEncoder().encode(s.recipe).byteLength>GEOMETRY_BYTES)throw Error("Invalid saved geometry study.");
 const data=JSON.parse(s.recipe);if(!data||![1,2].includes(data.version))throw Error("Unsupported geometry study.");
 if(s.pose!==null&&(!s.pose||typeof s.pose.partId!=="string"||!["x","y","z"].includes(s.pose.axis)||!Number.isFinite(s.pose.degrees)||Math.abs(s.pose.degrees)>180))throw Error("Invalid saved geometry pose.");
 if(s.production!==undefined)validateGeometryProductionReport(s.production,data);
 return s;
}
function studiesFor(record,key){
 if(!record)return [];
 if(record.key!==key||!Array.isArray(record.studies)||record.studies.length>GEOMETRY_STUDY_LIMIT)throw Error("Invalid saved geometry list. Original data retained.");
 return record.studies.map(validStudy);
}
export async function readProjectGeometry(identity){
 const key=projectMotionKey(identity),db=await openStore();
 try{return await new Promise((resolve,reject)=>{const tx=db.transaction(GEOMETRY,"readonly"),r=tx.objectStore(GEOMETRY).get(key);tx.oncomplete=()=>{try{resolve(studiesFor(r.result,key));}catch(e){reject(e);}};tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}finally{db.close();}
}
export async function saveProjectGeometry(identity,data,pose=null,production=null){
 const key=projectMotionKey(identity),recipe=JSON.stringify(data),label=(data.family||data.id||"Linked assembly").slice(0,100);
 const value=validStudy({id:crypto.randomUUID(),label,recipe,pose:pose?{partId:pose.partId,axis:pose.axis,degrees:pose.degrees}:null,...(production?{production}: {})}),db=await openStore();
 try{return await new Promise((resolve,reject)=>{
  const tx=db.transaction(GEOMETRY,"readwrite"),store=tx.objectStore(GEOMETRY),r=store.get(key);let failure=null,chosen=value.id;
  r.onsuccess=()=>{try{const prior=studiesFor(r.result,key),same=prior.find(x=>x.recipe===recipe&&JSON.stringify(x.pose)===JSON.stringify(value.pose)&&JSON.stringify(x.production??null)===JSON.stringify(value.production??null));if(same){chosen=same.id;return;}if(prior.length>=GEOMETRY_STUDY_LIMIT)throw Error("This artwork already has 12 local geometry studies. Export the editable recipe as a separate file.");store.put({key,studies:[...prior,value]});}catch(e){failure=e;tx.abort();}};
  tx.oncomplete=()=>{try{geometryChannel()?.postMessage(key);}catch{/* Save is authoritative even without notification. */}resolve(chosen);};tx.onerror=()=>reject(failure||tx.error);tx.onabort=()=>reject(failure||tx.error||Error("Local geometry save cancelled."));
 });}finally{db.close();}
}

// Restore a new project copy atomically across the two attachment stores.
// No existing record can be overwritten, even if another tab races the import.
export async function importProjectAttachments(identity,motion,studies){
 const key=projectMotionKey(identity),db=await openStore();
 const record=motion?validRecord({key,package:motion.package,scene:motion.scene,name:motion.name,sourceProjectId:motion.sourceProjectId,token:crypto.randomUUID()},identity):null;
 const validated=studiesFor({key,studies},key);
 try{await new Promise((resolve,reject)=>{
  const tx=db.transaction([STORE,GEOMETRY],"readwrite"),m=tx.objectStore(STORE),g=tx.objectStore(GEOMETRY);
  let failure=null,remaining=2;
  const check=r=>{if(r.result){failure=Error("Portable restore refused to overwrite an existing attachment.");tx.abort();return;}if(--remaining===0){if(record)m.add(record);if(validated.length)g.add({key,studies:validated});}};
  const a=m.get(key),b=g.get(key);a.onsuccess=()=>check(a);b.onsuccess=()=>check(b);
  tx.oncomplete=resolve;tx.onerror=()=>reject(failure||tx.error);tx.onabort=()=>reject(failure||tx.error||Error("Portable restore cancelled."));
 });}finally{db.close();}
}
