// A bounded local resume journal associated with the exact saved artwork.
// Never exported in project archives, never crosses project identity.
const MAX_BYTES=2_000_000,MAX_ITEMS=8,enc=new TextEncoder();
export function captureEditingHistory(project,undo,redo){
 const history=[],future=[];let budget=MAX_BYTES-256;
 // Alternate nearest undo/redo, never skip across an unavailable entry.
 const lists=[{source:undo,target:history,index:undo.length-1},{source:redo,target:future,index:redo.length-1}];
 for(let n=0;n<MAX_ITEMS&&lists.some(l=>l.index>=0);){
  for(const l of lists){if(n===MAX_ITEMS||l.index<0)continue;const item=l.source[l.index--];if(item?.id!==project.id||typeof item.svg!=="string"||item.svg.length>budget){l.index=-1;continue;}const size=enc.encode(JSON.stringify(item)).length+2;if(size>budget){l.index=-1;continue;}budget-=size;l.target.unshift(item);n++;}
 }
 return {version:1,history:structuredClone(history),future:structuredClone(future)};
}
export function restoreEditingHistory(stored,project,normalize){
 try{
  if(!stored||stored.version!==1||!Array.isArray(stored.history)||!Array.isArray(stored.future)||stored.history.length+stored.future.length>MAX_ITEMS||enc.encode(JSON.stringify(stored)).length>MAX_BYTES)return null;
  function verify(s){if(!s||s.id!==project.id||s.version!==1||typeof s.svg!=="string")throw Error("Wrong history project");const n=normalize(s);if(n.id!==project.id)throw Error("Invalid history identity");return n;}
  return {history:stored.history.map(verify),future:stored.future.map(verify)};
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
