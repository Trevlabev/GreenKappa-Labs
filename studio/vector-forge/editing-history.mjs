// A bounded local resume journal associated with the exact saved artwork.
// Never exported in project archives, never crosses project identity.
const MAX_BYTES=2_000_000,MAX_ITEMS=8,enc=new TextEncoder();
function captureSnapshots(project,undo,redo){
 const history=[],future=[];let budget=MAX_BYTES-256;
 // Alternate nearest undo/redo, never skip across an unavailable entry.
 const lists=[{source:undo,target:history,index:undo.length-1},{source:redo,target:future,index:redo.length-1}];
 for(let n=0;n<MAX_ITEMS&&lists.some(l=>l.index>=0);){
  for(const l of lists){if(n===MAX_ITEMS||l.index<0)continue;const item=l.source[l.index--];if(item?.id!==project.id||typeof item.svg!=="string"||item.svg.length>budget){l.index=-1;continue;}const size=enc.encode(JSON.stringify(item)).length+2;if(size>budget){l.index=-1;continue;}budget-=size;l.target.unshift(item);n++;}
 }
 return {version:1,history:structuredClone(history),future:structuredClone(future)};
}
// A compact, backward-readable resume journal. The canonical project remains
// the exact saved SVG; each direction is a contiguous delta chain from it.
// This removes duplicated unchanged raster data and does not change exports.
const MAX_REBUILT=28_000_000,MAX_SVG=12_000_000;
function fingerprint(s){let a=2166136261,b=0x9e3779b9;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^c,2246822519);}return s.length+":"+(a>>>0).toString(16)+":"+(b>>>0).toString(16);}
function svgDelta(base,next){let prefix=0,suffix=0,lo=Math.min(base.length,next.length);while(prefix<lo&&base.charCodeAt(prefix)===next.charCodeAt(prefix))prefix++;while(suffix<lo-prefix&&base.charCodeAt(base.length-1-suffix)===next.charCodeAt(next.length-1-suffix))suffix++;return {prefix,suffix,insert:next.slice(prefix,next.length-suffix),result:fingerprint(next)};}
function captureDeltas(project,undo,redo){
 const result={version:2,project:project.id,base:fingerprint(project.svg),history:[],future:[]};let budget=MAX_BYTES-256,rebuilt=0,n=0;
 const lists=[{source:undo,target:result.history,index:undo.length-1,base:project.svg},{source:redo,target:result.future,index:redo.length-1,base:project.svg}];
 for(;n<MAX_ITEMS&&lists.some(l=>l.index>=0);)for(const l of lists){
  if(n===MAX_ITEMS||l.index<0)continue;const item=l.source[l.index--];if(item?.id!==project.id||item.version!==1||typeof item.svg!=="string"||item.svg.length>MAX_SVG||rebuilt+item.svg.length>MAX_REBUILT){l.index=-1;continue;}
  const {svg,...meta}=item,entry={...svgDelta(l.base,svg),meta},size=enc.encode(JSON.stringify(entry)).length+2;if(size>budget){l.index=-1;continue;}
  l.target.push(entry);l.base=svg;budget-=size;rebuilt+=svg.length;n++;
 }
 return result;
}
// Full raster snapshots use the local content-addressed asset store; unchanged
// compressed PNGs are referenced once. Limit aggregate hydration independent
// of available browser quota. Vector-only documents retain the legacy journal.
function captureRasterSnapshots(project,undo,redo){
 const lists=[{source:undo,target:[],index:undo.length-1},{source:redo,target:[],index:redo.length-1}];let bytes=256,n=0;
 for(;n<MAX_ITEMS&&lists.some(l=>l.index>=0);)for(const l of lists){
  if(n===MAX_ITEMS||l.index<0)continue;const item=l.source[l.index--];
  if(item?.id!==project.id||item.version!==1||typeof item.svg!=="string"||item.svg.length>MAX_SVG){l.index=-1;continue;}
  const size=enc.encode(JSON.stringify(item)).length+2;if(bytes+size>MAX_REBUILT){l.index=-1;continue;}bytes+=size;l.target.unshift(item);n++;
 }
 return {version:3,project:project.id,base:fingerprint(project.svg),history:lists[0].target,future:lists[1].target};
}
export function captureEditingHistory(project,undo,redo){
 const snapshots=captureSnapshots(project,undo,redo);
 // Keep the established format for small documents. Use deltas only when
 // they retain more history or demonstrably reduce journal size.
 if(project.svg.length<200_000&&[...undo.slice(-8),...redo.slice(-8)].every(x=>typeof x?.svg==="string"&&x.svg.length<200_000))return snapshots;
 const delta=captureDeltas(project,undo,redo),count=x=>x.history.length+x.future.length;
 if(project.svg.includes("data:image/png;base64,")||[...undo.slice(-8),...redo.slice(-8)].some(x=>x?.svg?.includes("data:image/png;base64,"))){
  const raster=captureRasterSnapshots(project,undo,redo);
  if(count(raster)>Math.max(count(delta),count(snapshots)))return raster;
 }
 return count(delta)>count(snapshots)||(count(delta)===count(snapshots)&&count(delta)>0&&enc.encode(JSON.stringify(delta)).length<enc.encode(JSON.stringify(snapshots)).length*.8)?delta:snapshots;
}
export function restoreEditingHistory(stored,project,normalize){
 try{
  if(!stored||![1,2,3].includes(stored.version)||!Array.isArray(stored.history)||!Array.isArray(stored.future)||stored.history.length+stored.future.length>MAX_ITEMS||enc.encode(JSON.stringify(stored)).length>(stored.version===3?MAX_REBUILT:MAX_BYTES))return null;
  function verify(s){if(!s||s.id!==project.id||s.version!==1||typeof s.svg!=="string")throw Error("Wrong history project");const n=normalize(s);if(n.id!==project.id)throw Error("Invalid history identity");return n;}
  if(stored.version===1)return {history:stored.history.map(verify),future:stored.future.map(verify)};
  if(stored.version===3){if(stored.project!==project.id||stored.base!==fingerprint(project.svg)||[...stored.history,...stored.future].some(s=>typeof s?.svg!=="string"||s.svg.length>MAX_SVG))return null;return {history:stored.history.map(verify),future:stored.future.map(verify)};}
  if(stored.project!==project.id||stored.base!==fingerprint(project.svg))return null;
  let rebuilt=0;function chain(entries){let base=project.svg;const out=[];for(const e of entries){
   if(!e||!Number.isInteger(e.prefix)||!Number.isInteger(e.suffix)||e.prefix<0||e.suffix<0||e.prefix+e.suffix>base.length||typeof e.insert!=="string"||!e.meta||Object.hasOwn(e.meta,"svg"))throw Error("Invalid history delta");
   const size=e.prefix+e.insert.length+e.suffix;if(size>MAX_SVG||rebuilt+size>MAX_REBUILT)throw Error("History reconstruction exceeds budget");
   const svg=base.slice(0,e.prefix)+e.insert+base.slice(base.length-e.suffix);if(fingerprint(svg)!==e.result)throw Error("Corrupt history delta");rebuilt+=svg.length;out.unshift(verify({...e.meta,svg}));base=svg;
  }return out;}
  return {history:chain(stored.history),future:chain(stored.future)};
 }catch{return null}
}

// Local, bounded working selection. Stores IDs only, no artwork or names.
const SELECTION_KEY="inklith.local-selection.v1";
const id=x=>typeof x==="string"&&/^vf-[\w-]{1,150}$/.test(x);
function selectionRecords(storage){try{const raw=storage.getItem(SELECTION_KEY);if(!raw||raw.length>100000)return [];const data=JSON.parse(raw);return Array.isArray(data)?data.filter(r=>id(r?.project)&&id(r.selected)&&Array.isArray(r.batch)&&r.batch.length<=64&&r.batch.every(id)).slice(0,16):[];}catch{return [];}}
export function rememberSelection(storage,project,selected,batch){
 if(!id(project))return;
 try{const old=selectionRecords(storage).filter(r=>r.project!==project),next=id(selected)?[{project,selected,batch:[...new Set(batch)].filter(id).slice(0,64)},...old].slice(0,16):old;storage.setItem(SELECTION_KEY,JSON.stringify(next));}catch{}
}
export function recoverSelection(storage,project,available){
 const row=selectionRecords(storage).find(r=>r.project===project);
 if(!row||!available.has(row.selected))return null;
 return {selected:row.selected,batch:row.batch.filter(id=>available.has(id))};
}
