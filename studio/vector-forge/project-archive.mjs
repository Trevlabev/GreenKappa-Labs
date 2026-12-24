// One bounded, local portable archive. Artwork is authoritative; Motion's exact
// registered source bytes and validated scene are never silently regenerated.
import {createMotionZip,MOTION_MAX_BYTES} from "./motion-export.mjs";
import {readMotionZip,openMotionPackage,readMotionSidecar} from "./motion-preview.mjs";
import {readDocument,MAX_DOCUMENT_BYTES} from "./document-model.mjs";
import {motionProjectIdentity,projectMotionKey,readProjectMotion,readProjectGeometry} from "./motion-project-store.mjs";
import {evaluateRecipe} from "./procedural-geometry-core.mjs";
import {validateGeometryMotion} from "./geometry-motion.mjs";
import {validateGeometryProductionReport} from "./geometry-production-plan.mjs";
import {compileAssemblyStudy} from "./procedural-assembly.mjs";
const enc=new TextEncoder(),dec=new TextDecoder("utf-8",{fatal:true});
const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",b)),x=>x.toString(16).padStart(2,"0")).join("");
const fail=m=>{throw Error(m)};
const equal=(a,b)=>projectMotionKey(a)===projectMotionKey(b);
async function verifyMotion(bytes,scene,identity,sourceProjectId){
 const z=readMotionZip(bytes),source=JSON.parse(dec.decode(z.read("artwork.json"))),actual=await motionProjectIdentity(source);
 if(actual.projectId!==sourceProjectId||actual.revision!==identity.revision)fail("Motion source is not the exact registered artwork revision.");
 const session=await openMotionPackage(bytes);
 try{readMotionSidecar(enc.encode(scene),session);}finally{session.dispose();}
}
async function verifyStudies(studies){
 if(!Array.isArray(studies)||studies.length>12||new Set(studies.map(s=>s.id)).size!==studies.length)fail("Invalid portable geometry list.");
 for(const s of studies){
  if(!s||typeof s.id!=="string"||s.id.length>100||typeof s.label!=="string"||s.label.length>100||typeof s.recipe!=="string"||enc.encode(s.recipe).length>1_000_000)fail("Invalid portable geometry study.");
  const recipe=JSON.parse(s.recipe);
  if(s.production!==undefined)validateGeometryProductionReport(s.production,recipe);
  if(recipe.format==="inklith.geometry-motion"&&recipe.version===1){if(s.pose!==null)fail("Motion study cannot contain a separate pose.");validateGeometryMotion(recipe.recipe,recipe.animation);}
  else if(recipe.version===2&&Array.isArray(recipe.parts))compileAssemblyStudy(s.recipe,s.pose??null);
  else{if(s.pose!==null)fail("Single geometry recipe cannot include an assembly pose.");evaluateRecipe(recipe);}
  await new Promise(r=>setTimeout(r,0));
 }
 return studies;
}
export async function createProjectArchive(doc){
 const identity=await motionProjectIdentity(doc.artwork),[motion,studies]=await Promise.all([readProjectMotion(identity),readProjectGeometry(identity)]);
 await verifyStudies(studies);
 const zip=createMotionZip(),entries=new Map([["project.json",enc.encode(JSON.stringify(doc))],["geometry/studies.json",enc.encode(JSON.stringify(studies))]]);
 let sourceProjectId=null;
 if(motion){const bytes=new Uint8Array(await motion.package.arrayBuffer());sourceProjectId=motion.sourceProjectId??identity.projectId;await verifyMotion(bytes,motion.scene,identity,sourceProjectId);entries.set("motion/source.zip",bytes);entries.set("motion/scene.json",enc.encode(motion.scene));}
 const hashes={};for(const [name,bytes] of entries){hashes[name]=await digest(bytes);try{zip.add(name,bytes);}catch{fail("Portable project exceeds 64 MiB. Export the unified JSON and editable sidecars separately.");}}
 zip.add("manifest.json",JSON.stringify({format:"inklith.portable-studio",version:1,identity,motion:motion?{sourceProjectId,name:motion.name}:null,hashes}));
 return zip.finish();
}
export async function readProjectArchive(bytes,normalizeArtwork){
 const zip=readMotionZip(bytes),manifest=JSON.parse(dec.decode(zip.read("manifest.json")));
 if(manifest?.format!=="inklith.portable-studio"||manifest.version!==1||typeof manifest.hashes!=="object")fail("Unsupported portable project format.");
 const names=["project.json","geometry/studies.json",...(manifest.motion?["motion/source.zip","motion/scene.json"]:[])];
 if(zip.names.length!==names.length+1||Object.keys(manifest.hashes).length!==names.length||names.some(n=>!zip.names.includes(n)))fail("Unexpected or missing project archive entry.");
 const entries={};for(const name of names){const content=zip.read(name);if(await digest(content)!==manifest.hashes[name])fail("Project entry checksum mismatch: "+name);entries[name]=content;}
 if(entries["project.json"].length>MAX_DOCUMENT_BYTES)fail("Project document exceeds its import budget.");
 const doc=readDocument(JSON.parse(dec.decode(entries["project.json"])),normalizeArtwork),identity=await motionProjectIdentity(doc.artwork);
 if(!equal(identity,manifest.identity))fail("Portable project identity or artwork revision mismatch.");
 const studies=await verifyStudies(JSON.parse(dec.decode(entries["geometry/studies.json"])));
 let motion=null;
 if(manifest.motion){const raw=entries["motion/source.zip"],scene=dec.decode(entries["motion/scene.json"]),sourceProjectId=manifest.motion.sourceProjectId;
  if(typeof manifest.motion.name!=="string"||manifest.motion.name.length>240)fail("Invalid Motion package name.");
  await verifyMotion(raw,scene,identity,sourceProjectId);motion={package:new Blob([raw],{type:"application/zip"}),scene,name:manifest.motion.name,sourceProjectId};}
 return {doc,identity,motion,studies};
}
export {MOTION_MAX_BYTES as PROJECT_ARCHIVE_LIMIT};
