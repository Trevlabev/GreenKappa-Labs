import {documentBudget} from "../quality.mjs";
import {validateAssetPack} from "../asset-core.mjs";
// Private two-artist shared library. Only reachable through the authenticated Worker.
const idOK=id=>typeof id==="string"&&/^vf-[\w-]{1,100}$/.test(id);
const textOK=(v,n)=>typeof v==="string"&&v.length<=n;
const imgOK=v=>typeof v==="string"&&v.length<=400000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(v);
const response=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
export function projectInput(p){
 if(!p||p.version!==1||!idOK(p.id)||!textOK(p.name,100)||!p.name.trim()||!textOK(p.svg,600000)||!p.svg.trim()||!p.effects||typeof p.effects!=="object"||Array.isArray(p.effects)||Object.keys(p.effects).length>1500||JSON.stringify(p.effects).length>70000)throw Error("Project exceeds shared-library limits or is invalid.");
 // Artwork is inert JSON storage; the client must run its strict SVG parser before display.
 const project={version:1,id:p.id,name:p.name,svg:p.svg,effects:p.effects};if(!documentBudget(project).shared)throw Error("Shared project exceeds byte budget.");return project;
}
export function referenceInput(r){
 if(!r||!idOK(r.id)||!textOK(r.name,100)||!r.name.trim()||!textOK(r.tags,240)||!textOK(r.notes,12000)||!["guidance","image"].includes(r.kind)||r.kind==="image"&&!imgOK(r.image)||r.kind==="guidance"&&r.image||!r.notes.trim()&&r.kind==="guidance")throw Error("Invalid reference or image exceeds size limit.");
 return {id:r.id,name:r.name,tags:r.tags,notes:r.notes,kind:r.kind,image:r.kind==="image"?r.image:""};
}
const stopwords=new Set("the and for with from this that into make more less design tattoo art artwork create change use keep preserve new school style portfolio archive reference".split(" "));
const words=s=>new Set((String(s).toLowerCase().match(/[a-z0-9]{3,}/g)||[]).filter(w=>!stopwords.has(w)));
export function chooseReferences(records,prompt){
 const query=words(prompt),score=r=>{const t=words(r.tags),n=words(r.name+" "+r.notes);let hits=0;for(const w of query){if(t.has(w))hits+=3;if(n.has(w))hits++;}return hits;};
 const guidance=records.filter(r=>r.kind==="guidance").sort((a,b)=>score(b)-score(a)||a.id.localeCompare(b.id)).slice(0,4);
 const images=records.filter(r=>r.kind==="image"&&score(r)>0).sort((a,b)=>score(b)-score(a)||a.id.localeCompare(b.id)).slice(0,2);
 return {guidance,images};
}

// Bounded UTF-8-safe chunk storage, backward compatible with older inline project revisions.
export function projectChunks(project){const raw=JSON.stringify(project),parts=[];for(let i=0;i<raw.length;i+=28000)parts.push(raw.slice(i,i+28000));if(parts.length>32)throw Error("Shared project chunk budget exceeded");return parts;}
async function readRevision(tx,key){const item=await tx.get(key);if(!item)throw Error("Project revision missing.");if(item.format!=="inklith.chunked-project")return item;if(!Number.isInteger(item.parts)||item.parts<1||item.parts>32)throw Error("Invalid project chunk index");const parts=[];for(let i=0;i<item.parts;i++){const s=await tx.get(key+":"+i);if(typeof s!=="string")throw Error("Project revision incomplete.");parts.push(s);}return projectInput(JSON.parse(parts.join("")));}
async function writeRevision(tx,key,project){const parts=projectChunks(project);if(parts.length===1){await tx.put(key,project);return;}for(let i=0;i<parts.length;i++)await tx.put(key+":"+i,parts[i]);await tx.put(key,{format:"inklith.chunked-project",parts:parts.length});}
async function deleteRevision(tx,key){const item=await tx.get(key);if(item?.format==="inklith.chunked-project"){if(!Number.isInteger(item.parts)||item.parts<1||item.parts>32)throw Error("Invalid project chunk index");for(let i=0;i<item.parts;i++)await tx.delete(key+":"+i);}await tx.delete(key);}

export class StudioLibrary{
 constructor(state,env){this.state=state;this.env=env;}
 async fetch(request){
  if(request.method!=="POST")return response({error:"Method not allowed."},405);
  try{
   const b=await request.json(),action=b.action,store=this.state.storage;
   // Keep a single owner-managed shared pack separate from projects and AI references.
   // Chunk values conservatively below the storage per-value limit; publish atomically.
   if(action==="getAssets"){
    const pack=await store.transaction(async tx=>{
     const meta=await tx.get("asset-pack:meta");if(!meta)return null;
     if(!Number.isInteger(meta.parts)||meta.parts<1||meta.parts>80)throw Error("Shared asset index is invalid.");
     const keys=Array.from({length:meta.parts},(_,i)=>"asset-pack:"+i),values=await tx.get(keys);
     const chunks=keys.map(k=>values.get(k));if(chunks.some(v=>typeof v!=="string"))throw Error("Shared asset pack is incomplete.");
     return {pack:JSON.parse(chunks.join("")),revision:meta.revision,updated:meta.updated};
    });return response(pack||{pack:null,revision:0});
   }
   if(action==="saveAssets"){
    if(b.role!=="owner")return response({error:"Only the studio owner can publish shared assets."},403);
    const expected=Number(b.expectedRevision);if(!Number.isInteger(expected)||expected<0)throw Error("Invalid asset revision.");
    const assets=validateAssetPack(b.pack);if(!assets.length)throw Error("The shared asset pack must not be empty.");
    const canonical=JSON.stringify({format:"vector-forge-assets",version:1,assets});
    if(new TextEncoder().encode(canonical).length>2000000)throw Error("Shared asset pack exceeds 2 MB.");
    const chunks=[];for(let i=0;i<canonical.length;i+=28000)chunks.push(canonical.slice(i,i+28000));
    const result=await store.transaction(async tx=>{
     const old=await tx.get("asset-pack:meta");if((old?.revision||0)!==expected)return {conflict:true,latest:old?.revision||0};
     for(let i=0;i<chunks.length;i++)await tx.put("asset-pack:"+i,chunks[i]);
     for(let i=chunks.length;i<(old?.parts||0);i++)await tx.delete("asset-pack:"+i);
     const meta={revision:expected+1,parts:chunks.length,count:assets.length,updated:new Date().toISOString()};
     await tx.put("asset-pack:meta",meta);return {revision:meta.revision,count:meta.count,updated:meta.updated};
    });return response(result,result.conflict?409:200);
   }
   if(action==="list"){const [projects,references]=await Promise.all([store.get("projects"),store.get("references")]);return response({projects:projects||[],references:references||[]});}
   if(action==="get"){if(!idOK(b.id))throw Error("Invalid project ID.");const result=await store.transaction(async tx=>{const meta=(await tx.get("projects")||[]).find(p=>p.id===b.id);if(!meta)return {error:"Project not found."};const version=Number(b.revision??meta.revision);if(!Number.isInteger(version)||!meta.versions.includes(version))return {error:"Revision not found."};return {project:await readRevision(tx,"p:"+b.id+":"+version),revision:version,latest:meta.revision};});return response(result,result.error?404:200);}
   if(action==="save"){
    const project=projectInput(b.project),expected=Number(b.expectedRevision);if(!Number.isInteger(expected)||expected<0)throw Error("Invalid expected revision.");
    const result=await store.transaction(async tx=>{const all=await tx.get("projects")||[],old=all.find(p=>p.id===project.id);
     if((old?.revision||0)!==expected)return {conflict:true,latest:old?.revision||0};
     if(!old&&all.length>=40)return {full:true};
     const revision=expected+1,versions=[...(old?.versions||[]),revision],meta={id:project.id,name:project.name,revision,versions:versions.slice(-8),updated:new Date().toISOString(),editor:String(b.editor||"").slice(0,120)};
     await writeRevision(tx,"p:"+project.id+":"+revision,project);for(const v of versions.slice(0,-8))await deleteRevision(tx,"p:"+project.id+":"+v);
     await tx.put("projects",[...all.filter(p=>p.id!==project.id),meta]);return {meta};
    });return response(result,result.conflict?409:result.full?507:200);
   }
   if(action==="saveReference"){
    const r=referenceInput(b.reference);const result=await store.transaction(async tx=>{const all=await tx.get("references")||[];if(!all.some(p=>p.id===r.id)&&all.length>=120)return {full:true};
     const {image,notes,...meta}=r;const item={...meta,hasImage:!!image,updated:new Date().toISOString()};await tx.put("r:"+r.id,r);await tx.put("references",[...all.filter(x=>x.id!==r.id),item]);return {reference:item};
    });return response(result,result.full?507:200);
   }
   if(action==="getReference"){if(!idOK(b.id))throw Error("Invalid reference ID.");const ref=await store.get("r:"+b.id);return ref?response({reference:ref}):response({error:"Reference not found."},404);}
   if(action==="deleteReference"){if(!idOK(b.id))throw Error("Invalid reference ID.");await store.transaction(async tx=>{const all=await tx.get("references")||[];await tx.delete("r:"+b.id);await tx.put("references",all.filter(r=>r.id!==b.id));});return response({deleted:true});}
   if(action==="retrieve"){
    const metadata=await store.get("references")||[];
    // Only load a bounded shortlist, never read all portfolio image blobs for every request.
    const pick=chooseReferences(metadata.map(r=>({...r,notes:""})),String(b.prompt||""));
    const guidance=[],images=[];
    for(const m of pick.guidance){const r=await store.get("r:"+m.id);if(r)guidance.push({id:r.id,name:r.name,notes:r.notes.slice(0,4000)});}
    for(const m of pick.images){const r=await store.get("r:"+m.id);if(r)images.push({id:r.id,name:r.name,notes:r.notes.slice(0,1000),image:r.image});}
    return response({guidance,images});
   }
   return response({error:"Unknown library action."},400);
  }catch(e){return response({error:String(e.message||"Library operation failed.").slice(0,300)},400);}
 }
}
