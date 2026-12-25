// Logical layer folders preserve top-level paint order, source pixels and
// compositing. v1 flat registries remain unchanged; v2 adds parent identity.
export const LAYER_FOLDERS_ATTR="data-vf-layer-folders";
export const LAYER_FOLDER_MAX_DEPTH=8;
export const FOLDER_DISPLAY_ATTR="data-vf-folder-display";
const NON_PAINT=new Set(["defs","title","desc","metadata"]);
function ancestors(f,byId){
 const path=[],seen=new Set();let current=f;
 while(current){if(seen.has(current.id))throw Error("Layer folder cycle.");seen.add(current.id);path.unshift(current);if(path.length>LAYER_FOLDER_MAX_DEPTH)throw Error("Layer folder nesting exceeds eight levels.");if(!current.parentId)break;current=byId.get(current.parentId);if(!current)throw Error("Missing parent layer folder.");}
 return path;
}
export function decodeLayerFolders(raw){
 if(raw==null||raw==="")return [];
 if(typeof raw!=="string"||raw.length>30000)throw Error("Layer folder metadata exceeds the budget.");
 let data;try{data=JSON.parse(raw);}catch{throw Error("Invalid layer folder metadata.");}
 if(![1,2,3].includes(data?.version)||!Array.isArray(data.folders)||data.folders.length>32||Object.keys(data).some(k=>!["version","folders"].includes(k)))throw Error("Invalid layer folder registry.");
 const ids=new Set();const folders=data.folders.map(f=>{
  if(!f||Object.keys(f).some(k=>!["id","name","members",...(data.version>=2?["parentId"]:[]),...(data.version===3?["hidden"]:[])].includes(k))||typeof f.id!=="string"||!/^folder-[a-z0-9-]{1,80}$/.test(f.id)||ids.has(f.id)||typeof f.name!=="string"||!f.name.trim()||f.name.length>100||!Array.isArray(f.members)||f.members.length<1||f.members.length>64||f.parentId!==undefined&&(typeof f.parentId!=="string"||!/^folder-[a-z0-9-]{1,80}$/.test(f.parentId))||f.hidden!==undefined&&f.hidden!==true)throw Error("Invalid layer folder.");
  ids.add(f.id);const seen=new Set();for(const m of f.members){if(typeof m!=="string"||!/^vf-[A-Za-z0-9_.:-]{1,100}$/.test(m)||seen.has(m))throw Error("A layer may belong to only one folder at the same level.");seen.add(m);}
  return {id:f.id,name:f.name,members:[...f.members],...(f.parentId?{parentId:f.parentId}:{}),...(f.hidden?{hidden:true}:{})};
 });
 const byId=new Map(folders.map(f=>[f.id,f])),paths=new Map();
 for(const f of folders){const path=ancestors(f,byId);paths.set(f.id,new Set(path.map(q=>q.id)));if(f.parentId){const parent=byId.get(f.parentId);if(f.members.some(m=>!parent.members.includes(m)))throw Error("Nested folder members must be contained by the parent.");}}
 for(let i=0;i<folders.length;i++)for(let j=i+1;j<folders.length;j++){const a=folders[i],b=folders[j];if(a.members.some(m=>b.members.includes(m))&&!paths.get(a.id).has(b.id)&&!paths.get(b.id).has(a.id))throw Error("A layer may belong to only one folder at the same level; overlapping folders are invalid.");}
 return folders;
}
// Effective display remains an ordinary SVG attribute for every renderer and
// editing guard. A bounded source marker preserves the independent display
// override only while at least one ancestor is hidden.
export function validFolderDisplay(v){return typeof v==="string"&&(v==="absent"||/^value:[a-z-]{1,32}$/.test(v));}
export function layerOwnHidden(el){const marker=el?.getAttribute?.(FOLDER_DISPLAY_ATTR);return marker?marker==="value:none":el?.getAttribute?.("display")==="none";}
function syncFolderVisibility(svg,folders){const hidden=new Set(folders.filter(f=>f.hidden).flatMap(f=>f.members));for(const el of svg.children||[]){if(typeof el.getAttribute!=="function")continue;const marker=el.getAttribute(FOLDER_DISPLAY_ATTR);if(marker!==null&&!validFolderDisplay(marker))throw Error("Invalid saved layer visibility.");if(hidden.has(el.id)){if(marker===null){const value=el.getAttribute("display"),saved=value===null?"absent":"value:"+value;if(!validFolderDisplay(saved))throw Error("Unsupported independent layer display value.");el.setAttribute(FOLDER_DISPLAY_ATTR,saved);}el.setAttribute("display","none");}else if(marker!==null){if(marker==="absent")el.removeAttribute("display");else el.setAttribute("display",marker.slice(6));el.removeAttribute(FOLDER_DISPLAY_ATTR);}}}
export function writeLayerFolders(svg,folders){if(!folders.length)svg.removeAttribute(LAYER_FOLDERS_ATTR);else{const raw=JSON.stringify({version:folders.some(f=>f.hidden)?3:folders.some(f=>f.parentId)?2:1,folders});decodeLayerFolders(raw);svg.setAttribute(LAYER_FOLDERS_ATTR,raw);}syncFolderVisibility(svg,folders);}
export function setFolderHidden(svg,id,hidden){const folders=readLayerFolders(svg),f=folders.find(q=>q.id===id);if(!f)throw Error("Layer folder no longer exists.");if(hidden)f.hidden=true;else delete f.hidden;writeLayerFolders(svg,folders);}
export function setLayerOwnVisibility(svg,el,show){if(el.getAttribute(FOLDER_DISPLAY_ATTR)!==null){el.setAttribute(FOLDER_DISPLAY_ATTR,show?"absent":"value:none");el.setAttribute("display","none");}else if(show)el.removeAttribute("display");else el.setAttribute("display","none");}
export function readLayerFolders(svg){return decodeLayerFolders(svg.getAttribute(LAYER_FOLDERS_ATTR));}
export function validateLayerFolders(svg,isLayer){
 const stack=[...svg.children].filter(e=>!NON_PAINT.has(e.localName)),folders=readLayerFolders(svg);
 for(const folder of folders){const positions=folder.members.map(id=>stack.findIndex(el=>el.id===id&&isLayer(el)));const sorted=[...positions].sort((a,b)=>a-b);if(positions.some(i=>i<0)||sorted.some((pos,i)=>i&&pos!==sorted[i-1]+1))throw Error("Folder layers must be contiguous in paint order. Dissolve the folder before moving a member across another layer.");folder.members=sorted.map(i=>stack[i].id);}writeLayerFolders(svg,folders);
 return folders;
}
const pathCache=new WeakMap();
export function folderPathForLayer(svg,id){
 const raw=svg.getAttribute(LAYER_FOLDERS_ATTR);let cached=pathCache.get(svg);
 if(!cached||cached.raw!==raw){const folders=decodeLayerFolders(raw),byId=new Map(folders.map(f=>[f.id,f])),paths=new Map();for(const f of folders){const path=ancestors(f,byId);for(const member of f.members){if((paths.get(member)?.length??0)<path.length)paths.set(member,path);}}for(const f of folders){Object.freeze(f.members);Object.freeze(f);}cached={raw,paths};pathCache.set(svg,cached);}
 return [...(cached.paths.get(id)||[])];
}
export function folderForLayer(svg,id){return folderPathForLayer(svg,id).at(-1)||null;}
export function createLayerFolder(svg,{id,name,members}){
 const folders=readLayerFolders(svg),byId=new Map(folders.map(f=>[f.id,f])),chosen=new Set(members),stack=[...svg.children].filter(e=>!NON_PAINT.has(e.localName));const positions=members.map(m=>stack.findIndex(e=>e.id===m)).sort((a,b)=>a-b);
 if(chosen.size!==members.length||members.length<2||positions.some((p,i)=>p<0||i&&p!==positions[i-1]+1))throw Error("Choose at least two adjacent whole layers in paint order.");
 const containers=folders.filter(f=>members.every(m=>f.members.includes(m)));if(containers.some(f=>f.members.length===members.length))throw Error("These layers already form a whole folder.");
 const parent=containers.sort((a,b)=>ancestors(b,byId).length-ancestors(a,byId).length)[0];const parentPath=new Set(parent?ancestors(parent,byId).map(f=>f.id):[]);
 for(const f of folders){if(!f.members.some(m=>chosen.has(m))||parentPath.has(f.id))continue;if(!f.members.every(m=>chosen.has(m)))throw Error("Selection partially overlaps a folder. Select its whole membership or a contiguous subset within it.");}
 for(const f of folders){if((f.parentId??null)===(parent?.id??null)&&f.members.every(m=>chosen.has(m)))f.parentId=id;}
 folders.push({id,name,members:positions.map(p=>stack[p].id),...(parent?{parentId:parent.id}:{})});writeLayerFolders(svg,folders);
}
export function dissolveLayerFolder(svg,id){const folders=readLayerFolders(svg),f=folders.find(q=>q.id===id);if(!f)throw Error("Layer folder no longer exists.");for(const q of folders)if(q.parentId===id){if(f.parentId)q.parentId=f.parentId;else delete q.parentId;}writeLayerFolders(svg,folders.filter(q=>q.id!==id));}
export function remapLayerFolders(svg,mapping){const folders=readLayerFolders(svg);if(!folders.length)return;for(const f of folders)f.members=f.members.map(id=>{if(!mapping.has(id))throw Error("Layer folder member missing: "+id);return mapping.get(id);});writeLayerFolders(svg,folders);}
export function removeFolderMember(svg,id){const folders=readLayerFolders(svg).map(f=>({...f,members:f.members.filter(m=>m!==id)})).filter(f=>f.members.length);writeLayerFolders(svg,folders);}
export function insertFolderSibling(svg,id,newId){const folders=readLayerFolders(svg);for(const f of folders){const i=f.members.indexOf(id);if(i>=0)f.members.splice(i+1,0,newId);}writeLayerFolders(svg,folders);}
