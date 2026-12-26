// Optional structured composition extensions, shared by browser and Worker.
// Existing scene contracts are reused; no executable content or new scene schema.
import {LINK_MODES,validateLinks,setLinks} from "./motion-links.mjs";
import {CAMERA_MOVES,CAMERA_FRAMES,defaultCamera,editCamera} from "./motion-camera.mjs";
import {effectiveArtPolicy,artPolicyAllows} from "./artwork-intelligence.mjs";
import {BLOCK_EFFECTS} from "./motion-language.mjs";
import {applyRoute,routeSamples} from "./motion-path.mjs";
import {validateMotionScene} from "./motion-scene.mjs";
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
const exact=(o,keys)=>o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
const num=(v,a,b)=>typeof v==="number"&&Number.isFinite(v)&&v>=a&&v<=b;
export const BEHAVIOR_LIMITS=Object.freeze({links:12,paths:8,points:12});
const cameraFields=["frame","move","strength","direction","focus","depth"];
const linkFields=["leader","follower","mode","delayMs","direction","weight","damping"];
const xy=ch=>ch==="x"||ch==="y";
const policy=o=>o.analysis?.policy||"free";
export function behaviorContext(scene,objects,permissions){
 const ids=new Set(objects.map(o=>o.id)),groups=new Map(),incoming=new Set((scene.links?.items||[]).map(l=>l.follower));
 for(const o of scene.objects.filter(o=>o.kind==="layer"&&ids.has(o.id))){if(!groups.has(o.parentId))groups.set(o.parentId,[]);groups.get(o.parentId).push(o.id);}
 const c=scene.camera||defaultCamera();
 return {links:!!permissions.links,camera:!!permissions.camera,paths:!!permissions.paths,siblings:permissions.links?[...groups.values()]:[],occupied:permissions.links||permissions.paths?[...incoming].filter(id=>ids.has(id)):[],currentCamera:permissions.camera?{frame:c.frame,move:c.move,strength:c.strength,direction:c.direction}:null};
}
export function validateBehaviorContext(raw,objects){
 const ids=new Set(objects.filter(o=>o.kind==="layer").map(o=>o.id)),seen=new Set();
 check(exact(raw,["links","camera","paths","siblings","occupied","currentCamera"])&&["links","camera","paths"].every(k=>typeof raw[k]==="boolean"),"Invalid behavioral permissions.");
 check(Array.isArray(raw.siblings)&&raw.siblings.length<=64&&(raw.links||raw.siblings.length===0),"Invalid sibling groups.");
 for(const group of raw.siblings){check(Array.isArray(group)&&group.length>0&&group.length<=64,"Invalid sibling group.");for(const id of group){check(ids.has(id)&&!seen.has(id),"Invalid sibling target.");seen.add(id);}}
 check(Array.isArray(raw.occupied)&&raw.occupied.length<=64&&new Set(raw.occupied).size===raw.occupied.length&&raw.occupied.every(id=>ids.has(id))&&(raw.links||raw.paths||raw.occupied.length===0),"Invalid occupied followers.");
 const c=raw.currentCamera;
 check(raw.camera?exact(c,["frame","move","strength","direction"])&&CAMERA_FRAMES.some(f=>f[0]===c.frame)&&CAMERA_MOVES.some(m=>m[0]===c.move)&&int(c.strength,0,100)&&["left","right"].includes(c.direction):c===null,"Invalid camera context.");
 return structuredClone(raw);
}
export function behaviorSchema(){
 const integer={type:"integer"},string={type:"string"},direction={type:"string",enum:["left","right"]};
 const object=(required,properties)=>({type:"object",additionalProperties:false,required,properties});
 const link=object(linkFields,{leader:string,follower:string,mode:{type:"string",enum:LINK_MODES.map(x=>x[0])},delayMs:integer,direction,weight:integer,damping:integer});
 const point=object(["x","y"],{x:{type:"number"},y:{type:"number"}});
 const path=object(["target","closed","points"],{target:string,closed:{type:"boolean"},points:{type:"array",items:point}});
 const camera=object(cameraFields,{frame:{type:"string",enum:CAMERA_FRAMES.map(x=>x[0])},move:{type:"string",enum:CAMERA_MOVES.map(x=>x[0])},strength:integer,direction,focus:string,depth:{type:"array",items:object(["id","value"],{id:string,value:{type:"integer",enum:[-1,0,1]}})}});
 return {links:{type:"array",items:link},camera:{anyOf:[camera,{type:"null"}]},paths:{type:"array",items:path}};
}
function routePoints(path,object,width,height){return path.points.map(p=>({x:object.pose.x+p.x*width,y:object.pose.y+p.y*height}));}
function normalizedLink(l){return {leader:l.leader,follower:l.follower,mode:l.mode,delayMs:l.delayMs,direction:l.direction,...(l.mode==="spring"?{weight:l.weight,damping:l.damping}:{})};}
export function validateBehaviorProposal(raw,input,blocks){
 const b=input.behavior,objects=new Map(input.objects.map(o=>[o.id,o]));
 check(b&&Array.isArray(raw.links)&&raw.links.length<=BEHAVIOR_LIMITS.links&&Array.isArray(raw.paths)&&raw.paths.length<=BEHAVIOR_LIMITS.paths,"Invalid or oversized behavioral composition.");
 check((b.links||raw.links.length===0)&&(b.paths||raw.paths.length===0)&&(b.camera||raw.camera===null),"Proposal exceeds your enabled behavior permissions.");
 const followers=new Set(b.occupied),links=raw.links.map(l=>{
  check(exact(l,linkFields)&&int(l.weight,0,100)&&int(l.damping,0,100)&&LINK_MODES.some(x=>x[0]===l.mode),"Invalid proposed relationship.");
  const a=objects.get(l.leader),f=objects.get(l.follower);
  check(a?.kind==="layer"&&f?.kind==="layer"&&a.id!==f.id&&b.siblings.some(g=>g.includes(a.id)&&g.includes(f.id))&&!followers.has(f.id),"Proposed relationship requires available sibling layers; existing relationships are preserved.");
  check(l.mode!=="attach"||policy(f)==="free","Attachment would violate follower protection.");
  followers.add(f.id);return {...l};
 });
 const all=(input.relationships||[]).concat(links.map(normalizedLink));
 if(all.length)validateLinks({version:1,items:all},input.objects.map(o=>({...o,parentId:null})));
 const pathIds=new Set(),paths=raw.paths.map(p=>{
  check(exact(p,["target","closed","points"])&&objects.get(p.target)?.kind==="layer"&&!followers.has(p.target)&&!pathIds.has(p.target)&&typeof p.closed==="boolean"&&Array.isArray(p.points)&&p.points.length>=2&&p.points.length<=BEHAVIOR_LIMITS.points,"Invalid route target or waypoint count.");
  check(p.points.every(v=>exact(v,["x","y"])&&num(v.x,-.5,.5)&&num(v.y,-.5,.5))&&p.points[0].x===0&&p.points[0].y===0,"Route offsets must begin at zero and stay within half an artboard per axis.");
  check(!blocks.some(v=>v.target===p.target&&BLOCK_EFFECTS.find(e=>e.id===v.effect).channels.some(xy)),"Proposed path overlaps a proposed position block.");
  const o=objects.get(p.target);check(artPolicyAllows(policy(o),["x","y"]),"Route violates motion protection.");
  routeSamples(routePoints(p,o,input.width,input.height),input.durationMs,p.closed);pathIds.add(p.target);return structuredClone(p);
 });
 let camera=null;
 if(raw.camera!==null){const c=raw.camera;
  check(exact(c,cameraFields)&&CAMERA_FRAMES.some(f=>f[0]===c.frame)&&CAMERA_MOVES.some(m=>m[0]===c.move)&&int(c.strength,0,100)&&["left","right"].includes(c.direction)&&(c.focus==="center"||objects.has(c.focus))&&Array.isArray(c.depth)&&c.depth.length<=64,"Invalid proposed camera.");
  const seen=new Set();for(const v of c.depth){check(exact(v,["id","value"])&&objects.get(v.id)?.kind==="layer"&&!seen.has(v.id)&&[-1,0,1].includes(v.value),"Invalid proposed depth assignment.");seen.add(v.id);}
  camera=structuredClone(c);
 }
 return {links,camera,paths};
}
// Validate against the complete local graph, not just the disclosed subset.
// Additions only: existing links (including undisclosed edges) remain unchanged.
export function stageBehaviorLinks(raw,proposal,input){
 const s=validateMotionScene(raw),ids=new Set(input.objects.map(o=>o.id)),old=s.links?.items||[];
 for(const l of proposal.links||[]){
  check(ids.has(l.leader)&&ids.has(l.follower)&&!old.some(x=>x.follower===l.follower),"Existing relationship cannot be replaced by AI.");
  check(effectiveArtPolicy(s,l.follower)!=="static"&&(l.mode!=="attach"||effectiveArtPolicy(s,l.follower)==="free"),"Proposed relationship violates current artwork protection.");
 }
 if(!proposal.links?.length)return s;
 const result=validateMotionScene(setLinks(s,old.concat(proposal.links.map(normalizedLink))));
 // A new relationship must not indirectly alter an out-of-scope follower.
 for(const l of proposal.links){const reach=new Set([l.follower]),q=[l.follower];for(let i=0;i<q.length;i++)for(const edge of result.links.items)if(edge.leader===q[i]&&!reach.has(edge.follower)){reach.add(edge.follower);q.push(edge.follower);}
  check([...reach].every(id=>ids.has(id)),"New relationship would move an out-of-scope dependent.");
  check(effectiveArtPolicy(result,l.follower)!=="static"&&(l.mode!=="attach"||effectiveArtPolicy(result,l.follower)==="free"),"Proposed relationship violates dependent artwork protection.");
 }
 return result;
}
export function finishBehavior(raw,proposal,input){
 let s=validateMotionScene(raw),replacedPositionTracks=0,replacedPositionBlocks=0;
 for(const p of proposal.paths||[]){
  check(artPolicyAllows(effectiveArtPolicy(s,p.target),["x","y"]),"Route violates current artwork protection.");
  const o=s.objects.find(o=>o.id===p.target);check(o?.kind==="layer","Unknown route layer.");
  const prior=(s.program?.blocks||[]).filter(b=>b.target===p.target&&BLOCK_EFFECTS.find(e=>e.id===b.effect).channels.some(xy));
  const owned=new Set(prior.flatMap(b=>BLOCK_EFFECTS.find(e=>e.id===b.effect).channels));
  replacedPositionBlocks+=prior.length;replacedPositionTracks+=s.tracks.filter(t=>t.objectId===p.target&&xy(t.channel)&&!owned.has(t.channel)).length;
  s=applyRoute(s,p.target,routePoints(p,o,s.source.width,s.source.height),{closed:p.closed,replace:true});
 }
 if(proposal.camera){const c=proposal.camera,o=s.objects.find(o=>o.id===c.focus),focus=o?.asset?[(o.origin[0]+o.asset.width/2)/s.source.width,(o.origin[1]+o.asset.height/2)/s.source.height]:[.5,.5],changed=new Set(c.depth.map(v=>v.id)),depth=(s.camera?.depth||[]).filter(v=>!changed.has(v.id)).concat(c.depth);
  s=editCamera(s,{frame:c.frame,move:c.move,strength:c.strength,direction:c.direction,focus:focus.map(v=>Math.max(0,Math.min(1,v))),depth});
 }
 return {scene:validateMotionScene(s),replacedPositionTracks,replacedPositionBlocks};
}
