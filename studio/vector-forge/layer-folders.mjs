// Logical layer folders retain top-level paint order and independent raster
// storage. They are organization/transform scopes, not isolated blend groups.
export const LAYER_FOLDERS_ATTR="data-vf-layer-folders";
const NON_PAINT=new Set(["defs","title","desc","metadata"]);
export function decodeLayerFolders(raw){
 if(raw==null||raw==="")return [];
 if(typeof raw!=="string"||raw.length>30000)throw Error("Layer folder metadata exceeds the budget.");
 let data;try{data=JSON.parse(raw);}catch{throw Error("Invalid layer folder metadata.");}
 if(data?.version!==1||!Array.isArray(data.folders)||data.folders.length>32||Object.keys(data).some(k=>!["version","folders"].includes(k)))throw Error("Invalid layer folder registry.");
 const ids=new Set(),members=new Set();
 return data.folders.map(f=>{if(!f||Object.keys(f).some(k=>!["id","name","members"].includes(k))||typeof f.id!=="string"||!/^folder-[a-z0-9-]{1,80}$/.test(f.id)||ids.has(f.id)||typeof f.name!=="string"||!f.name.trim()||f.name.length>100||!Array.isArray(f.members)||f.members.length<1||f.members.length>64)throw Error("Invalid layer folder.");ids.add(f.id);for(const m of f.members){if(typeof m!=="string"||!/^vf-[A-Za-z0-9_.:-]{1,100}$/.test(m)||members.has(m))throw Error("A layer may belong to only one folder.");members.add(m);}return {id:f.id,name:f.name,members:[...f.members]};});
}
export function writeLayerFolders(svg,folders){if(!folders.length)svg.removeAttribute(LAYER_FOLDERS_ATTR);else{const raw=JSON.stringify({version:1,folders});decodeLayerFolders(raw);svg.setAttribute(LAYER_FOLDERS_ATTR,raw);}}
export function readLayerFolders(svg){return decodeLayerFolders(svg.getAttribute(LAYER_FOLDERS_ATTR));}
export function validateLayerFolders(svg,isLayer){
 const stack=[...svg.children].filter(e=>!NON_PAINT.has(e.localName)),folders=readLayerFolders(svg);
 for(const folder of folders){const positions=folder.members.map(id=>stack.findIndex(el=>el.id===id&&isLayer(el)));const sorted=[...positions].sort((a,b)=>a-b);if(positions.some(i=>i<0)||sorted.some((pos,i)=>i&&pos!==sorted[i-1]+1))throw Error("Folder layers must be contiguous in paint order. Dissolve the folder before moving a member across another layer.");folder.members=sorted.map(i=>stack[i].id);}writeLayerFolders(svg,folders);
 return folders;
}
export function folderForLayer(svg,id){return readLayerFolders(svg).find(f=>f.members.includes(id))||null;}
export function remapLayerFolders(svg,mapping){const folders=readLayerFolders(svg);if(!folders.length)return;for(const f of folders)f.members=f.members.map(id=>{if(!mapping.has(id))throw Error("Layer folder member missing: "+id);return mapping.get(id);});writeLayerFolders(svg,folders);}
export function removeFolderMember(svg,id){const folders=readLayerFolders(svg).map(f=>({...f,members:f.members.filter(m=>m!==id)})).filter(f=>f.members.length);writeLayerFolders(svg,folders);}
export function insertFolderSibling(svg,id,newId){const folders=readLayerFolders(svg);for(const f of folders){const i=f.members.indexOf(id);if(i>=0)f.members.splice(i+1,0,newId);}writeLayerFolders(svg,folders);}
