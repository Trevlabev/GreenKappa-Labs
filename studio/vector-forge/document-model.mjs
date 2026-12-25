// Canonical local project envelope. SVG/remote contracts remain version 1.
import {localSourceWithinBudget,pngDimensions} from "./raster-paint.mjs";
import {normalizePigmentProject} from "./pigment-inventory.mjs";
import {DOCUMENT_ASSET_STORE,packDocumentAssets,unpackDocumentAssets,manifestKeys} from "./document-assets.mjs";
import {validateSurfaceLayout} from "./anatomy-uv.mjs";
import {brushSettings} from "./brush.mjs";
export const DOCUMENT_FORMAT="inklith.document",DOCUMENT_VERSION=2,MAX_DOCUMENT_BYTES=21500000;
export const ASSET_FIELDS=["asset-color-palette","asset-pixel-palette","asset-pixel-dither","asset-pen-tip","asset-pen-grain","asset-material-normal","asset-material-roughness"];
export const DEFAULT_BRUSH=Object.freeze({...brushSettings({flow:1,spacing:.08}),hardness:85,tilt:false});
export const DEFAULT_SETTINGS=Object.freeze({brush:DEFAULT_BRUSH,production:{unit:"in",sizeMM:152.4,overlapMM:10.16,gapMM:.508,strokeMM:.4064,paper:"letter",kind:"color",mirror:false,dark:45,resolution:512,map:"black",color:"#32b9af",tolerance:55,exportEdge:3000,rasterQuality:"standard",rasterStorage:"embedded"},appearance:{background:"white",gray:false,effects:true,material:"skin",detail:45},assets:{},tools:{materialStrength:20,lightAngle:315,ditherStrength:18,rasterSymmetry:"off",brushColor:"#16151d",penColor:"#16151d"}});
const obj=x=>x&&typeof x==="object"&&!Array.isArray(x);
const pick=(v,list,d)=>list.includes(v)?v:d;
const num=(v,lo,hi,d)=>typeof v==="number"&&Number.isFinite(v)&&v>=lo-1e-6&&v<=hi+1e-6?Math.max(lo,Math.min(hi,v)):d;
const bool=(v,d)=>typeof v==="boolean"?v:d;
const color=(v,d)=>typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v)?v:d;
export function normalizeProjectBrush(raw){
 const b=obj(raw)?raw:{};
 // The existing engine provides bounded dynamics. Treat a malformed optional
 // curve as unavailable instead of invalidating the entire legacy document.
 let dynamics;try{dynamics=brushSettings({...DEFAULT_BRUSH,...b});}catch{dynamics=brushSettings({...DEFAULT_BRUSH,...b,pressureCurve:null});}
 return {...dynamics,hardness:num(b.hardness,0,100,85),tilt:bool(b.tilt,false)};
}
// Editing protection belongs to the portable project's settings, not pixels
// or render geometry. Absence distinguishes pre-lock documents from an
// explicitly unlocked project, for one-way migration of old device locks.
export function normalizeEditingLocks(raw){
 if(!raw||typeof raw!=="object"||Array.isArray(raw))return null;
 const ids=(v,re,limit)=>Array.isArray(v)?[...new Set(v.filter(x=>typeof x==="string"&&re.test(x)))].slice(0,limit):[];
 return {layers:ids(raw.layers,/^vf-[A-Za-z0-9_.:-]{1,100}$/,512),folders:ids(raw.folders,/^folder-[a-z0-9-]{1,80}$/,32)};
}
export function normalizeSettings(raw){
 const s=obj(raw)?raw:{},p=obj(s.production)?s.production:{},a=obj(s.appearance)?s.appearance:{},t=obj(s.tools)?s.tools:{},d=DEFAULT_SETTINGS.production,refs={};
 for(const key of ASSET_FIELDS){const id=s.assets?.[key];if(typeof id==="string"&&id.length<=160&&/^[a-zA-Z0-9_.:/-]+$/.test(id))refs[key]=id;}
 let reference=null;
 if(obj(s.reference)&&typeof s.reference.uri==="string"&&s.reference.uri.length<=4_500_000){try{const dim=pngDimensions(s.reference.uri,true);if(Math.max(dim.width,dim.height)<=1536)reference={uri:s.reference.uri,name:typeof s.reference.name==="string"?s.reference.name.slice(0,100):"Reference",opacity:num(s.reference.opacity,0,100,40)};}catch{}}
 if(s.reference!=null&&!reference)throw Error("Saved project reference is invalid or exceeds its local preview budget.");
 const notes=typeof s.notes==="string"?s.notes.slice(0,4000):"";
 const target=s.paintTarget,paintTarget=obj(target)&&target.kind==="none"?{kind:"none"}:obj(target)&&["raster","vector"].includes(target.kind)&&typeof target.id==="string"&&/^[A-Za-z_][\w:.-]{0,127}$/.test(target.id)?{kind:target.kind,id:target.id}:null;
 const fillReferenceId=typeof s.fillReferenceId==="string"&&/^vf-[A-Za-z0-9_.:-]{1,100}$/.test(s.fillReferenceId)?s.fillReferenceId:null;
 return {brush:normalizeProjectBrush(s.brush),...(normalizeEditingLocks(s.editingLocks)?{editingLocks:normalizeEditingLocks(s.editingLocks)}:{}),...(paintTarget?{paintTarget}:{}),...(fillReferenceId?{fillReferenceId}:{}),...(s.pigments?{pigments:normalizePigmentProject(s.pigments)}:{}),...(reference?{reference}:{}),...(notes?{notes}:{}),production:{unit:pick(p.unit,["in","mm"],d.unit),sizeMM:num(p.sizeMM,10,1200,d.sizeMM),overlapMM:num(p.overlapMM,0,30,d.overlapMM),gapMM:num(p.gapMM,.05,20,d.gapMM),strokeMM:num(p.strokeMM,.05,20,d.strokeMM),paper:pick(p.paper,["letter","a4"],d.paper),kind:pick(p.kind,["color","stencil","black","tones","gray"],d.kind),mirror:bool(p.mirror,d.mirror),dark:num(p.dark,0,255,d.dark),resolution:pick(p.resolution,[512,768],d.resolution),map:pick(p.map,["black","tones","gray","color-mask"],d.map),color:color(p.color,d.color),tolerance:num(p.tolerance,0,441,d.tolerance),exportEdge:pick(p.exportEdge,[1500,3000,4500],d.exportEdge),rasterQuality:pick(p.rasterQuality,["standard","print"],d.rasterQuality),rasterStorage:pick(p.rasterStorage,["embedded","tiles"],d.rasterStorage)},appearance:{background:pick(a.background,["white","transparent","skin","dark"],"white"),gray:bool(a.gray,false),effects:bool(a.effects,true),material:pick(a.material,["skin","clay"],"skin"),detail:num(a.detail,0,100,45)},assets:refs,tools:{materialStrength:num(t.materialStrength,0,65,20),lightAngle:num(t.lightAngle,0,360,315),ditherStrength:num(t.ditherStrength,0,48,18),rasterSymmetry:pick(t.rasterSymmetry,["off","vertical","horizontal","quad","radial-4","radial-6","radial-8"],"off"),brushColor:color(t.brushColor,"#16151d"),penColor:color(t.penColor,"#16151d")}};
}
export function makeDocument(project,extras={}){
 if(!obj(project)||project.version!==1||typeof project.id!=="string"||!/^vf-[\w-]{1,100}$/.test(project.id)||!localSourceWithinBudget(project.svg)||typeof project.name!=="string"||!obj(project.effects))throw Error("Invalid artwork document");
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
function supportsAssets(db){return !!db.objectStoreNames?.contains(DOCUMENT_ASSET_STORE);}
async function readLocalRecord(db,id){
 if(!supportsAssets(db))return new Promise((resolve,reject)=>{const tx=db.transaction("documents","readonly"),req=tx.objectStore("documents").get(id);tx.oncomplete=()=>resolve(req.result??null);tx.onerror=()=>reject(tx.error||req.error);tx.onabort=()=>reject(tx.error||Error("Document read aborted"));});
 // Fetch manifest and all referenced bytes in one consistent read transaction.
 // Cryptographic verification follows completion; no partial record is returned.
 const {record,assets}=await new Promise((resolve,reject)=>{
  const tx=db.transaction(["documents",DOCUMENT_ASSET_STORE],"readonly"),req=tx.objectStore("documents").get(id),assets=new Map();let failure;
  req.onsuccess=()=>{try{if(req.result?.packed)for(const key of manifestKeys(id,req.result.packed)){const r=tx.objectStore(DOCUMENT_ASSET_STORE).get(key);r.onsuccess=()=>assets.set(key,r.result);}}catch(e){failure=e;tx.abort();}};
  tx.oncomplete=()=>resolve({record:req.result??null,assets});tx.onerror=()=>reject(failure||tx.error);tx.onabort=()=>reject(failure||tx.error||Error("Document asset read aborted"));
 });
 if(!record?.packed)return record;
 const value=await unpackDocumentAssets(id,record.packed,assets);return {...value,id,updated:record.updated};
}
export async function readLocalDocument(db,id){return (await readLocalRecord(db,id))?.document??null;}
export async function readLocalEditing(db,artwork){
 const record=await readLocalRecord(db,artwork.id);return JSON.stringify(record?.document?.artwork)===JSON.stringify(artwork)?record.editing??null:null;
}
export async function writeLocalDocument(db,document,{draft=true,named=false,updated=Date.now(),editing=null,preview=null}={}){
 if(preview!=null){try{const size=pngDimensions(preview);if(preview.length>140000||Math.max(size.width,size.height)>160)preview=null;}catch{preview=null;}}
 const assetStore=supportsAssets(db),value={document,...(editing?{editing}:{})},packed=assetStore?await packDocumentAssets(document.id,value):null;
 // All asset changes, canonical metadata and library/recovery pointers commit together.
 // A failed quota/write/abort never removes the previous usable revision.
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(assetStore?["documents","projects",DOCUMENT_ASSET_STORE]:["documents","projects"],"readwrite");let writeError;
  tx.oncomplete=()=>resolve(document);tx.onerror=()=>reject(writeError||tx.error||Error("Document save failed"));tx.onabort=()=>reject(writeError||tx.error||Error("Document save aborted"));
  function abort(error){writeError=error;try{tx.abort();}catch{reject(error);}}
  function write(previous){
   try{
    if(assetStore){
     const asset=tx.objectStore(DOCUMENT_ASSET_STORE),old=previous?.packed?manifestKeys(document.id,previous.packed):new Set(),next=packed?.chunks??new Map();
     for(const [key,record] of next)if(!old.has(key))asset.put(record);
     for(const key of old)if(!next.has(key))asset.delete(key);
    }
    const projects=tx.objectStore("projects");
    tx.objectStore("documents").put({id:document.id,updated,...(packed?{packed:packed.manifest}:value)});
    // Raster indexes are small pointers, never duplicate the source or history.
    const artwork=packed?{id:document.id,name:document.artwork.name,version:document.artwork.version,assetBacked:true}:document.artwork;
    if(draft)projects.put({...artwork,id:"__draft",draftId:document.id,updated});
    if(named)projects.put({...artwork,updated,...(preview?{preview}:{})});
    else if(packed){const index=projects.get(document.id);index.onsuccess=()=>{try{const saved=index.result;if(saved&&!saved.assetBacked)projects.put({...artwork,name:saved.name,updated:saved.updated,...(saved.preview?{preview:saved.preview}:{})});}catch(e){abort(e);}};}
   }catch(error){abort(error);}
  }
  if(assetStore){const req=tx.objectStore("documents").get(document.id);req.onsuccess=()=>write(req.result);}else write(null);
 });
}

export const BRUSH_SETTING_KEYS=Object.freeze({
 "brush-smooth-ink":"smoothInk","brush-shape-assist":"shapeAssist","brush-size":"size","brush-spacing":"spacing","brush-flow":"flow","brush-opacity":"opacity","brush-rotation":"rotation","brush-angle":"angle","brush-grain-strength":"grainStrength","brush-scatter":"scatter","brush-spin-jitter":"rotationJitter","brush-stabilization":"stabilization","brush-taper-start":"taperStart","brush-taper-end":"taperEnd","brush-taper-min":"taperMin","brush-speed-size":"speedSize","brush-speed-flow":"speedFlow","brush-pressure-size":"pressureSize","brush-pressure-flow":"pressureFlow","raster-hardness":"hardness","raster-tilt-shape":"tilt","core-pressure-active":"pressureCurve"
});
export const SETTING_KEYS=Object.freeze({
 "production-units":["production","unit"],"print-size":["production","sizeMM"],"print-overlap":["production","overlapMM"],"preflight-gap":["production","gapMM"],"preflight-stroke":["production","strokeMM"],"print-paper":["production","paper"],"print-kind":["production","kind"],"print-mirror":["production","mirror"],"preflight-black":["production","dark"],"preflight-resolution":["production","resolution"],"preflight-kind":["production","map"],"preflight-color":["production","color"],"preflight-tolerance":["production","tolerance"],"resolution":["production","exportEdge"],"raster-quality":["production","rasterQuality"],"raster-storage":["production","rasterStorage"],"background":["appearance","background"],"gray":["appearance","gray"],"show-effects":["appearance","effects"],"native-material":["appearance","material"],"native-detail":["appearance","detail"],"asset-material-strength":["tools","materialStrength"],"asset-light-angle":["tools","lightAngle"],"asset-dither-strength":["tools","ditherStrength"],"raster-symmetry":["tools","rasterSymmetry"],"brush-color":["tools","brushColor"],"pen-color":["tools","penColor"],...Object.fromEntries(ASSET_FIELDS.map(id=>[id,["assets",id]]))
});
export function mergeSettingChanges(saved,pending,changed){
 const result=normalizeSettings(saved),next=normalizeSettings(pending);
 for(const id of changed){if(id==="editing-locks"){result.editingLocks=normalizeEditingLocks(next.editingLocks)||{layers:[],folders:[]};continue;}if(id==="layer-fill-reference"){if(next.fillReferenceId)result.fillReferenceId=next.fillReferenceId;else delete result.fillReferenceId;continue;}if(id==="paint-target-state"){if(next.paintTarget)result.paintTarget=next.paintTarget;else delete result.paintTarget;continue;}if(id==="brush-instrument-state"){result.brush=next.brush;for(const k of ["asset-pen-tip","asset-pen-grain"])if(Object.hasOwn(next.assets,k))result.assets[k]=next.assets[k];else delete result.assets[k];continue;}if(Object.hasOwn(BRUSH_SETTING_KEYS,id)){const k=BRUSH_SETTING_KEYS[id];result.brush[k]=next.brush[k];continue;}if(id==="reference-project-state"){if(next.reference)result.reference=next.reference;else delete result.reference;continue;}if(id==="project-notes"){if(next.notes)result.notes=next.notes;else delete result.notes;continue;}if(id==="pigment-project-state"){if(next.pigments)result.pigments=next.pigments;else delete result.pigments;continue;}const key=SETTING_KEYS[id];if(!key)continue;const [group,field]=key;if(Object.hasOwn(next[group],field))result[group][field]=next[group][field];else delete result[group][field];}return normalizeSettings(result);
}
