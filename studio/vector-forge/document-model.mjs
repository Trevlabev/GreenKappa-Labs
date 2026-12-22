// Canonical local project envelope. SVG/remote contracts remain version 1.
import {normalizePigmentProject} from "./pigment-inventory.mjs";
import {validateSurfaceLayout} from "./anatomy-uv.mjs";
export const DOCUMENT_FORMAT="inklith.document",DOCUMENT_VERSION=2,MAX_DOCUMENT_BYTES=21500000;
export const ASSET_FIELDS=["asset-color-palette","asset-pixel-palette","asset-pixel-dither","asset-pen-tip","asset-pen-grain","asset-material-normal","asset-material-roughness"];
export const DEFAULT_SETTINGS=Object.freeze({production:{unit:"in",sizeMM:152.4,overlapMM:10.16,gapMM:.508,strokeMM:.4064,paper:"letter",kind:"color",mirror:false,dark:45,resolution:512,map:"black",color:"#32b9af",tolerance:55,exportEdge:3000},appearance:{background:"white",gray:false,effects:true,material:"skin",detail:45},assets:{},tools:{materialStrength:20,lightAngle:315,ditherStrength:18}});
const obj=x=>x&&typeof x==="object"&&!Array.isArray(x);
const pick=(v,list,d)=>list.includes(v)?v:d;
const num=(v,lo,hi,d)=>typeof v==="number"&&Number.isFinite(v)&&v>=lo-1e-6&&v<=hi+1e-6?Math.max(lo,Math.min(hi,v)):d;
const bool=(v,d)=>typeof v==="boolean"?v:d;
const color=(v,d)=>typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v)?v:d;
export function normalizeSettings(raw){
 const s=obj(raw)?raw:{},p=obj(s.production)?s.production:{},a=obj(s.appearance)?s.appearance:{},t=obj(s.tools)?s.tools:{},d=DEFAULT_SETTINGS.production,refs={};
 for(const key of ASSET_FIELDS){const id=s.assets?.[key];if(typeof id==="string"&&id.length<=160&&/^[a-zA-Z0-9_.:/-]+$/.test(id))refs[key]=id;}
 return {...(s.pigments?{pigments:normalizePigmentProject(s.pigments)}:{}),production:{unit:pick(p.unit,["in","mm"],d.unit),sizeMM:num(p.sizeMM,10,1200,d.sizeMM),overlapMM:num(p.overlapMM,0,30,d.overlapMM),gapMM:num(p.gapMM,.05,20,d.gapMM),strokeMM:num(p.strokeMM,.05,20,d.strokeMM),paper:pick(p.paper,["letter","a4"],d.paper),kind:pick(p.kind,["color","stencil","black","tones","gray"],d.kind),mirror:bool(p.mirror,d.mirror),dark:num(p.dark,0,255,d.dark),resolution:pick(p.resolution,[512,768],d.resolution),map:pick(p.map,["black","tones","gray","color-mask"],d.map),color:color(p.color,d.color),tolerance:num(p.tolerance,0,441,d.tolerance),exportEdge:pick(p.exportEdge,[1500,3000,4500],d.exportEdge)},appearance:{background:pick(a.background,["white","transparent","skin","dark"],"white"),gray:bool(a.gray,false),effects:bool(a.effects,true),material:pick(a.material,["skin","clay"],"skin"),detail:num(a.detail,0,100,45)},assets:refs,tools:{materialStrength:num(t.materialStrength,0,65,20),lightAngle:num(t.lightAngle,0,360,315),ditherStrength:num(t.ditherStrength,0,48,18)}};
}
export function makeDocument(project,extras={}){
 if(!obj(project)||project.version!==1||typeof project.id!=="string"||!/^vf-[\w-]{1,100}$/.test(project.id)||typeof project.svg!=="string"||project.svg.length>3000000||typeof project.name!=="string"||!obj(project.effects))throw Error("Invalid artwork document");
 const anatomy=extras.anatomy==null?null:validateSurfaceLayout(extras.anatomy);
 const document={format:DOCUMENT_FORMAT,version:DOCUMENT_VERSION,id:project.id,artwork:project,anatomy,settings:normalizeSettings(extras.settings)};
 if(new TextEncoder().encode(JSON.stringify(document)).length>MAX_DOCUMENT_BYTES)throw Error("Unified document exceeds 21.5 MB");
 return document;
}
export function readDocument(raw,normalizeArtwork=x=>x){
 if(!obj(raw))throw Error("Invalid project document");
 if(raw.format===DOCUMENT_FORMAT&&raw.version===DOCUMENT_VERSION){
  if(raw.id!==raw.artwork?.id||!Object.hasOwn(raw,"anatomy")||!obj(raw.settings))throw Error("Invalid unified document identity or sections");
  return makeDocument(normalizeArtwork(raw.artwork),{anatomy:raw.anatomy,settings:raw.settings});
 }
 if(raw.format==="inklith.complete-project"&&raw.version===1)return makeDocument(normalizeArtwork(raw.project),{anatomy:raw.anatomy});
 if(raw.version===1&&typeof raw.svg==="string")return makeDocument(normalizeArtwork(raw));
 throw Error("Unsupported project document version");
}
export async function readLocalDocument(db,id){
 return new Promise((resolve,reject)=>{const tx=db.transaction("documents","readonly"),req=tx.objectStore("documents").get(id);tx.oncomplete=()=>resolve(req.result?.document??null);tx.onerror=()=>reject(tx.error||req.error);tx.onabort=()=>reject(tx.error||Error("Document read aborted"));});
}
export async function readLocalEditing(db,artwork){
 return new Promise((resolve,reject)=>{const tx=db.transaction("documents","readonly"),req=tx.objectStore("documents").get(artwork.id);tx.oncomplete=()=>resolve(JSON.stringify(req.result?.document?.artwork)===JSON.stringify(artwork)?req.result.editing??null:null);tx.onerror=()=>reject(tx.error||req.error);tx.onabort=()=>reject(tx.error||Error("Editing journal read aborted"));});
}
export async function writeLocalDocument(db,document,{draft=true,named=false,updated=Date.now(),editing=null}={}){
 // Both the canonical document and legacy artwork index/pointer commit atomically.
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(["documents","projects"],"readwrite");
  let writeError;
  tx.oncomplete=()=>resolve(document);
  tx.onerror=()=>reject(writeError||tx.error||Error("Document save failed"));
  tx.onabort=()=>reject(writeError||tx.error||Error("Document save aborted"));
  try{
   const projects=tx.objectStore("projects");
   tx.objectStore("documents").put({id:document.id,document,updated,...(editing?{editing}:{})});
   if(draft)projects.put({...document.artwork,id:"__draft",draftId:document.id,updated});
   if(named)projects.put({...document.artwork,updated});
  }catch(error){
   // A synchronous request-construction failure does not abort IndexedDB by itself.
   writeError=error;
   try{tx.abort();}catch{reject(error);}
  }
 });
}

export const SETTING_KEYS=Object.freeze({
 "production-units":["production","unit"],"print-size":["production","sizeMM"],"print-overlap":["production","overlapMM"],"preflight-gap":["production","gapMM"],"preflight-stroke":["production","strokeMM"],"print-paper":["production","paper"],"print-kind":["production","kind"],"print-mirror":["production","mirror"],"preflight-black":["production","dark"],"preflight-resolution":["production","resolution"],"preflight-kind":["production","map"],"preflight-color":["production","color"],"preflight-tolerance":["production","tolerance"],"resolution":["production","exportEdge"],"background":["appearance","background"],"gray":["appearance","gray"],"show-effects":["appearance","effects"],"native-material":["appearance","material"],"native-detail":["appearance","detail"],"asset-material-strength":["tools","materialStrength"],"asset-light-angle":["tools","lightAngle"],"asset-dither-strength":["tools","ditherStrength"],...Object.fromEntries(ASSET_FIELDS.map(id=>[id,["assets",id]]))
});
export function mergeSettingChanges(saved,pending,changed){
 const result=normalizeSettings(saved),next=normalizeSettings(pending);
 for(const id of changed){if(id==="pigment-project-state"){if(next.pigments)result.pigments=next.pigments;else delete result.pigments;continue;}const key=SETTING_KEYS[id];if(!key)continue;const [group,field]=key;if(Object.hasOwn(next[group],field))result[group][field]=next[group][field];else delete result[group][field];}return normalizeSettings(result);
}
