// Private two-artist shared library. Only reachable through the authenticated Worker.
const idOK=id=>typeof id==="string"&&/^vf-[\w-]{1,100}$/.test(id);
const textOK=(v,n)=>typeof v==="string"&&v.length<=n;
const imgOK=v=>typeof v==="string"&&v.length<=400000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(v);
const response=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
export function projectInput(p){
 if(!p||p.version!==1||!idOK(p.id)||!textOK(p.name,100)||!p.name.trim()||!textOK(p.svg,180000)||!p.svg.trim()||!p.effects||typeof p.effects!=="object"||Array.isArray(p.effects)||Object.keys(p.effects).length>1500||JSON.stringify(p.effects).length>70000)throw Error("Project exceeds shared-library limits or is invalid.");
 // Artwork is inert JSON storage; the client must run its strict SVG parser before display.
 return {version:1,id:p.id,name:p.name,svg:p.svg,effects:p.effects};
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
export class StudioLibrary{
 constructor(state,env){this.state=state;this.env=env;}
 async fetch(request){
  if(request.method!=="POST")return response({error:"Method not allowed."},405);
  try{
   const b=await request.json(),action=b.action,store=this.state.storage;
   if(action==="list"){const [projects,references]=await Promise.all([store.get("projects"),store.get("references")]);return response({projects:projects||[],references:references||[]});}
   if(action==="get"){if(!idOK(b.id))throw Error("Invalid project ID.");const meta=(await store.get("projects")||[]).find(p=>p.id===b.id);if(!meta)return response({error:"Project not found."},404);const version=Number(b.revision??meta.revision);if(!Number.isInteger(version)||!meta.versions.includes(version))return response({error:"Revision not found."},404);return response({project:await store.get("p:"+b.id+":"+version),revision:version,latest:meta.revision});}
   if(action==="save"){
    const project=projectInput(b.project),expected=Number(b.expectedRevision);if(!Number.isInteger(expected)||expected<0)throw Error("Invalid expected revision.");
    const result=await store.transaction(async tx=>{const all=await tx.get("projects")||[],old=all.find(p=>p.id===project.id);
     if((old?.revision||0)!==expected)return {conflict:true,latest:old?.revision||0};
     if(!old&&all.length>=40)return {full:true};
     const revision=expected+1,versions=[...(old?.versions||[]),revision],meta={id:project.id,name:project.name,revision,versions:versions.slice(-8),updated:new Date().toISOString(),editor:String(b.editor||"").slice(0,120)};
     await tx.put("p:"+project.id+":"+revision,project);for(const v of versions.slice(0,-8))await tx.delete("p:"+project.id+":"+v);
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
