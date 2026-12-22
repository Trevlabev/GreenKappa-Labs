import {transformedBounds,boundsOverlapFraction,translation} from "./transform-tools.mjs";
// Source-bound, artist-approved annotations and deterministic registration analysis.
// Bounds describe original cropped assets, not semantic silhouettes or deformed geometry.
export const ART_ROLES=Object.freeze(["unknown","focal","accent","structural","typography","background"]);
export const ART_POLICIES=Object.freeze(["free","translate","static"]);
export const ART_PIVOTS=Object.freeze([["center",.5,.5],["top",.5,0],["bottom",.5,1],["left",0,.5],["right",1,.5]].map(Object.freeze));
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
const exact=(v,keys)=>v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const str=(s,n)=>typeof s==="string"&&s.length<=n;
const sourceObject=id=>typeof id==="string"&&/^soi-[\w-]{1,100}$/.test(id);
const sourceRegion=id=>typeof id==="string"&&/^vf-[\w-]{1,150}$/.test(id);
export function validateArtworkAnalysis(raw,objects){
 check(exact(raw,["version","layers"])&&raw.version===1&&Array.isArray(raw.layers)&&raw.layers.length<=256,"Invalid artwork analysis.");
 const ids=new Set(objects.filter(o=>o.kind==="layer").map(o=>o.id)),seen=new Set();
 const layers=raw.layers.map(a=>{
  const fields=["id","role","policy","family"],bound=!!a&&(Object.hasOwn(a,"sourceObjectId")||Object.hasOwn(a,"sourceRegionId"));
  if(bound)fields.push("sourceObjectId","sourceRegionId");
  check(exact(a,fields)&&ids.has(a.id)&&!seen.has(a.id)&&ART_ROLES.includes(a.role)&&ART_POLICIES.includes(a.policy)&&str(a.family,60),"Invalid artwork annotation.");
  if(bound)check(sourceObject(a.sourceObjectId)&&sourceRegion(a.sourceRegionId)&&a.family.trim(),"Invalid artwork source binding.");
  seen.add(a.id);
  return {id:a.id,role:a.role,policy:a.policy,family:a.family.trim(),...(bound?{sourceObjectId:a.sourceObjectId,sourceRegionId:a.sourceRegionId}:{})};
 });
 return {version:1,layers:layers.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0)};
}
export function artworkAnnotation(scene,id){return scene.artwork?.layers.find(a=>a.id===id)||{id,role:"unknown",policy:"free",family:""};}
function suggestedRole(o,white){
 if(white)return ["background","Possible solid-white field; review before hiding."];
 const n=o.name.toLowerCase();
 if(/\b(text|type|typography|lettering|wordmark|caption|title)\b/.test(n))return ["typography","Layer name suggests lettering."];
 if(/\b(background|backdrop|reference field)\b/.test(n))return ["background","Layer name suggests background."];
 if(/\b(highlight|spark|accent|ornament|detail)\b/.test(n))return ["accent","Layer name suggests a secondary detail."];
 if(/\b(emblem|logo|subject|character|focal)\b/.test(n))return ["focal","Layer name suggests a primary subject."];
 if(/\b(border|frame|base|outline)\b/.test(n))return ["structural","Layer name suggests a supporting structure."];
 return ["unknown","No reliable semantic inference from the layer name."];
}
function cropBounds(o){return transformedBounds({x:0,y:0,width:o.asset.width,height:o.asset.height},translation(...o.origin));}
function intersection(a,b){return boundsOverlapFraction(cropBounds(a),cropBounds(b));}
export function analyzeArtwork(scene,whiteFields=[]){
 const layers=scene.objects.filter(o=>o.kind==="layer"),area=scene.source.width*scene.source.height;
 return layers.map((o,index)=>{
  const a=artworkAnnotation(scene,o.id),[suggestion,evidence]=suggestedRole(o,whiteFields.includes(o.id)),x=o.origin[0]+o.asset.width/2,y=o.origin[1]+o.asset.height/2;
  const overlap=layers.filter(b=>b.id!==o.id).map(b=>({id:b.id,fraction:intersection(o,b)})).filter(b=>b.fraction>0).sort((a,b)=>b.fraction-a.fraction).slice(0,5).map(b=>({id:b.id,percent:Math.round(b.fraction*100)}));
  return {id:o.id,name:o.name,...a,suggestion,evidence,coverage:Math.round(100*o.asset.width*o.asset.height/area),position:(y<scene.source.height/3?"upper":y>scene.source.height*2/3?"lower":"middle")+" "+(x<scene.source.width/3?"left":x>scene.source.width*2/3?"right":"center"),stackIndex:index+1,stackCount:layers.length,overlap,suggestedPivot:o.asset.height>o.asset.width*1.8?"bottom":"center",suggestedFamily:o.name.includes("/")?o.name.split("/")[0].trim().slice(0,60):""};
 });
}
// A protected child cannot be moved indirectly by an AI-generated ancestor transform.
export function effectiveArtPolicy(scene,target){
 const byId=new Map(scene.objects.map(o=>[o.id,o])),o=byId.get(target);
 if(!o)return "static";
 // Follow all dependent hierarchy and relationship edges. A protected
 // follower also protects its leader and any ancestor capable of moving it.
 const reachable=new Set([target]),queue=[target];
 for(let i=0;i<queue.length;i++){const next=queue[i];for(const id of [...scene.objects.filter(n=>n.parentId===next).map(n=>n.id),...(scene.links?.items||[]).filter(l=>l.leader===next).map(l=>l.follower)])if(!reachable.has(id)){reachable.add(id);queue.push(id);}}
 const related=scene.objects.filter(n=>n.kind==="layer"&&reachable.has(n.id)).map(n=>artworkAnnotation(scene,n.id).policy);
 return related.includes("static")?"static":related.includes("translate")?"translate":"free";
}
export function artPolicyAllows(policy,channels){return policy==="free"||policy==="translate"&&channels.every(ch=>["x","y","opacity"].includes(ch));}
export function setArtworkAnnotation(raw,annotation){
 const scene=structuredClone(raw),old=scene.artwork?.layers||[],prior=artworkAnnotation(raw,annotation?.id);
 check(exact(annotation,["id","role","policy","family"]),"Invalid artwork annotation.");
 const binding=prior.sourceObjectId?{sourceObjectId:prior.sourceObjectId,sourceRegionId:prior.sourceRegionId}:{};
 check(!prior.sourceObjectId||typeof annotation.family==="string"&&annotation.family.trim()===prior.family,"The approved source family name comes from Illustration.");
 scene.artwork=validateArtworkAnalysis({version:1,layers:old.filter(a=>a.id!==annotation.id).concat({...annotation,...binding})},scene.objects);
 scene.version=scene.links?5:scene.camera?4:3;return scene;
}
export function setLayerPivot(raw,target,anchor){
 const s=structuredClone(raw),o=s.objects.find(o=>o.id===target),p=Array.isArray(anchor)&&anchor.length===2&&[anchor[0],anchor[1]].every(v=>Number.isFinite(v)&&v>=0&&v<=1)
  ?["custom",...anchor]:ART_PIVOTS.find(a=>a[0]===anchor);
 check(o?.kind==="layer"&&p,"Choose an artwork layer and a valid pivot.");
 check(effectiveArtPolicy(s,target)==="free","Protected artwork or dependent layer. Review movement permissions first.");
 check(!(s.links?.items||[]).some(l=>l.leader===target||l.follower===target),"Remove motion relationships before changing this pivot.");
 check(o.pose.rotation===0&&o.pose.scaleX===1&&o.pose.scaleY===1&&!s.tracks.some(t=>t.objectId===target&&["rotation","scaleX","scaleY"].includes(t.channel)),"Remove this layer's rotation or scale animation before changing its pivot, to preserve its existing motion.");
 o.pivot=[o.asset.width*p[1],o.asset.height*p[2]];return s;
}

// Optional manifest hints. Never infer ownership from a name or physical adjacency.
export function sourceFamilies(layers){
 const groups=new Map(),seen=new Set();
 for(const [index,l] of layers.entries()){
  if(!Object.hasOwn(l,"logicalSource"))continue;
  const h=l.logicalSource;
  check(exact(h,["objectId","name","region","count",...(Object.hasOwn(h??{},"parentObjectId")?["parentObjectId"]:[])])&&(!Object.hasOwn(h,"parentObjectId")||sourceObject(h.parentObjectId)&&h.parentObjectId!==h.objectId)&&/^soi-[\w-]{1,100}$/.test(h.objectId)&&typeof h.objectId==="string"&&typeof h.region==="string"&&/^vf-[\w-]{1,150}$/.test(h.region)&&!seen.has(h.region)&&str(h.name,80)&&h.name.trim()&&!/[\x00-\x1f\x7f]/.test(h.name)&&Number.isInteger(h.count)&&h.count>=1&&h.count<=256,"Invalid source family hint.");
  seen.add(h.region);
  const group=groups.get(h.objectId)||{objectId:h.objectId,name:h.name,count:h.count,members:[],...(h.parentObjectId?{parentObjectId:h.parentObjectId}:{})};
  check(group.count===h.count&&group.name===h.name&&group.parentObjectId===h.parentObjectId,"Conflicting source family hints.");
  if(!l.empty)group.members.push({id:"layer-"+String(index+1).padStart(5,"0"),region:h.region});
  groups.set(h.objectId,group);
 }
 return [...groups.values()].filter(g=>g.members.length===g.count);
}
export function assertSourceFamilyBindings(scene,families){
 const registered=new Map(families.flatMap(group=>group.members.map(m=>[m.id,{objectId:group.objectId,region:m.region,name:group.name.trim().slice(0,60)}])));
 for(const layer of scene.artwork?.layers||[]){
  if(!layer.sourceObjectId)continue; // Legacy sidecars keep manual display-name families.
  const expected=registered.get(layer.id);
  check(expected&&expected.objectId===layer.sourceObjectId&&expected.region===layer.sourceRegionId&&expected.name===layer.family,
   "Approved source object does not match the artwork package registration.");
 }
}
export function approveSourceFamily(raw,group){
 const byId=new Map(group.members.map(m=>[m.id,m.region])),family=group.name.trim().slice(0,60);
 check(sourceObject(group.objectId)&&byId.size===group.members.length&&byId.size>=1&&byId.size===group.count&&family&&[...byId.values()].every(sourceRegion),"Choose a complete registered source object.");
 const old=raw.artwork?.layers||[];
 const members=raw.objects.filter(o=>o.kind==="layer"&&byId.has(o.id));
 check(members.length===byId.size&&members.every(o=>o.parentId===members[0].parentId),"Source layers must still share one parent.");
 const updates=members.map(o=>{
  const a=artworkAnnotation(raw,o.id);
  check(!a.family||a.family===family&&(!a.sourceObjectId||a.sourceObjectId===group.objectId&&a.sourceRegionId===byId.get(o.id)),"An existing family would be replaced.");
  check(effectiveArtPolicy(raw,o.id)==="free","Review protected movement policies first.");
  return {id:o.id,role:a.role,policy:a.policy,family,sourceObjectId:group.objectId,sourceRegionId:byId.get(o.id)};
 });
 const next=structuredClone(raw);
 next.artwork=validateArtworkAnalysis({version:1,layers:[...old.filter(a=>!byId.has(a.id)),...updates]},next.objects);
 next.version=next.links?5:next.camera?4:3;
 return next;
}
