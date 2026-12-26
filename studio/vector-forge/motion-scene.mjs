import {layerBlend} from "./layer-blend.mjs";
// Independent, local-only 2D motion contract. No DOM, network, or artwork mutations.
import {IDENTITY,multiply,translation,about,apply} from "./transform-tools.mjs";
import {validateProgram,verifyProgramTracks} from "./motion-language.mjs";
import {validateArtworkAnalysis} from "./artwork-intelligence.mjs";
import {validateCamera,sceneVersion} from "./motion-camera.mjs";
import {validateLinks,linkedMatrix,springTable} from "./motion-links.mjs";
export const MOTION_FORMAT="inklith.motion-scene",MOTION_VERSION=1;
export const LIMITS=Object.freeze({objects:256,tracks:1536,keys:12000,durationMs:600000,history:24,bytes:2000000});
export const CHANNELS=Object.freeze({x:[-100000,100000,0],y:[-100000,100000,0],rotation:[-36000,36000,0],scaleX:[.01,100,1],scaleY:[.01,100,1],opacity:[0,1,1]});
export const EASINGS=Object.freeze(["linear","hold","ease-in","ease-out","ease-in-out"]);
const object=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
const finite=(v,min,max)=>typeof v==="number"&&Number.isFinite(v)&&v>=min&&v<=max;
const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const id=v=>typeof v==="string"&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,95}$/.test(v);
const text=(v,max)=>typeof v==="string"&&v.length>0&&v.length<=max;
const digest=v=>typeof v==="string"&&/^[a-f0-9]{64}$/.test(v);
const path=v=>typeof v==="string"&&v.length<=240&&/^layers\/[A-Za-z0-9_.-]+\.png$/.test(v)&&!v.includes("..");
const pair=(v,min,max)=>Array.isArray(v)&&v.length===2&&v.every(x=>finite(x,min,max));
const clone=x=>structuredClone(x);
function fields(v,allowed){check(object(v)&&Object.keys(v).every(k=>allowed.includes(k)),"Unknown or invalid motion field");}
function pose(raw={}){
 fields(raw,Object.keys(CHANNELS));const result={};
 for(const [k,[lo,hi,d]] of Object.entries(CHANNELS)){const v=Object.hasOwn(raw,k)?raw[k]:d;check(finite(v,lo,hi),"Invalid motion channel "+k);result[k]=v;}return result;
}
export async function sourceDigest(bytes){
 check(bytes instanceof Uint8Array&&bytes.byteLength<=3000000*4+2000000,"Invalid source snapshot");
 check(globalThis.crypto?.subtle,"SHA-256 unavailable in this runtime");
 return [...new Uint8Array(await crypto.subtle.digest("SHA-256",bytes))].map(n=>n.toString(16).padStart(2,"0")).join("");
}
// Source hashes bind the exact artwork.json bytes AND manifest.json bytes, not a display name.
export function validateMotionScene(raw){
 fields(raw,["format","version","source","durationMs","fps","objects","tracks","program","artwork","camera","links"]);
 check(raw.format===MOTION_FORMAT&&raw.version===sceneVersion(raw)&&["program","artwork","camera","links"].every(k=>!Object.hasOwn(raw,k)||!!raw[k]),"Unsupported motion scene version");
 fields(raw.source,["artworkSHA256","manifestSHA256","width","height"]);
 const source=raw.source;
 check(digest(source.artworkSHA256)&&digest(source.manifestSHA256)&&integer(source.width,1,16384)&&integer(source.height,1,16384)&&source.width*source.height<=16000000,"Invalid source snapshot identity or dimensions");
 check(integer(raw.durationMs,1,LIMITS.durationMs)&&integer(raw.fps,1,60),"Invalid duration or frame rate");
 check(Array.isArray(raw.objects)&&raw.objects.length<=LIMITS.objects,"Object budget exceeded");
 check(Array.isArray(raw.tracks)&&raw.tracks.length<=LIMITS.tracks,"Track budget exceeded");
 const ids=new Map(),assetPaths=new Set();
 const objects=raw.objects.map(o=>{
  fields(o,["id","name","kind","parentId","origin","pivot","asset","pose","visible"]);
  check(id(o.id)&&!ids.has(o.id)&&text(o.name,150)&&["group","layer"].includes(o.kind),"Invalid or duplicate object");
  check(o.parentId===null||id(o.parentId),"Invalid parent");
  check(pair(o.origin,-100000,100000)&&pair(o.pivot,-100000,100000)&&typeof o.visible==="boolean","Invalid object coordinates or visibility");
  let asset=null;
  if(o.kind==="layer"){
   fields(o.asset,["png","index","width","height"]);
   check(path(o.asset.png)&&!assetPaths.has(o.asset.png)&&integer(o.asset.index,0,255)&&integer(o.asset.width,1,source.width)&&integer(o.asset.height,1,source.height),"Invalid or duplicate layer asset");
   assetPaths.add(o.asset.png);asset={...o.asset};
  }else check(o.asset===null,"Group cannot reference an image");
  const next={id:o.id,name:o.name,kind:o.kind,parentId:o.parentId,origin:[...o.origin],pivot:[...o.pivot],asset,pose:pose(o.pose),visible:o.visible};ids.set(o.id,next);return next;
 });
 for(const o of objects){
  const seen=new Set([o.id]);let p=o.parentId;
  while(p!==null){check(!seen.has(p),"Cyclic scene hierarchy");seen.add(p);const parent=ids.get(p);check(parent?.kind==="group","Missing or non-group parent");p=parent.parentId;}
 }
 let keyCount=0;const trackIds=new Set();
 const tracks=raw.tracks.map(t=>{
  fields(t,["objectId","channel","keys"]);
  check(ids.has(t.objectId)&&Object.hasOwn(CHANNELS,t.channel),"Unknown animation target or channel");
  const key=t.objectId+":"+t.channel;check(!trackIds.has(key),"Duplicate channel track");trackIds.add(key);
  check(Array.isArray(t.keys)&&t.keys.length>0&&(keyCount+=t.keys.length)<=LIMITS.keys,"Keyframe budget exceeded");
  const [lo,hi]=CHANNELS[t.channel];let prev=-1;
  const keys=t.keys.map(k=>{fields(k,["ms","value","ease"]);check(integer(k.ms,0,raw.durationMs)&&k.ms>prev&&finite(k.value,lo,hi)&&EASINGS.includes(k.ease),"Invalid or unsorted keyframe");prev=k.ms;return {...k};});
  return {objectId:t.objectId,channel:t.channel,keys};
 });
 const scene={format:MOTION_FORMAT,version:raw.version,source:{...source},durationMs:raw.durationMs,fps:raw.fps,objects,tracks};
 if(raw.artwork)scene.artwork=validateArtworkAnalysis(raw.artwork,objects);
 if(raw.camera)scene.camera=validateCamera(raw.camera,objects);
 if(raw.links){scene.links=validateLinks(raw.links,objects);check(!scene.links.items.some(l=>l.mode==="spring")||scene.durationMs<=30000,"Spring follow supports clips up to 30 seconds.");}
 if(raw.program){scene.program=validateProgram(raw.program,scene);verifyProgramTracks(scene,CHANNELS);}
 check(new TextEncoder().encode(JSON.stringify(scene)).length<=LIMITS.bytes,"Motion document byte budget exceeded");return scene;
}
// Validates registration metadata only. ZIP integrity and pixel recomposition must be verified by the importer.
export function sceneFromManifest(m,{artworkSHA256,manifestSHA256,durationMs=4000,fps=30}={}){
 check(m?.format==="inklith.motion-package"&&m.version===1&&m.layerOrder==="back-to-front","Unsupported INKLITH motion manifest");
 const {width:W,height:H}=m.artboard||{};
 check(integer(W,1,16384)&&integer(H,1,16384)&&W*H<=16000000&&m.artboard.units==="pixels"&&m.artboard.origin==="top-left","Invalid registered artboard");
 const {start,end}=m.range||{},total=m.totalComponents;
 check(Number.isSafeInteger(total)&&total>0&&integer(start,1,total)&&integer(end,start,total)&&Array.isArray(m.layers)&&m.layers.length>0&&m.layers.length<=LIMITS.objects&&m.layers.length===end-start+1,"Invalid registered layer range");
 // IDs remain package-local, including batches with source ordinals above the scene budget.
 // The exact manifest bytes bind the batch to its saved scene sidecar.
 const objects=[],paths=new Set(),folders=new Map();
 for(const [i,l] of m.layers.entries()){
  check(l?.index===start-1+i&&text(l.name,1000)&&path(l.png)&&!paths.has(l.png)&&integer(l.x,0,W-1)&&integer(l.y,0,H-1)&&integer(l.width,1,W-l.x)&&integer(l.height,1,H-l.y),"Invalid layer registration");paths.add(l.png);layerBlend(l.blend??"normal");
  if(l.clipBaseIndex!==undefined){check(integer(l.clipBaseIndex,start-1,l.index-1),"Invalid clipping base index");const base=m.layers[l.clipBaseIndex-(start-1)];check(base&&base.clipBaseIndex===undefined,"A clipping base must be a distinct unclipped source");for(let j=l.clipBaseIndex+1;j<l.index;j++)check(m.layers[j-(start-1)].clipBaseIndex===l.clipBaseIndex,"Clipped layers must be contiguous with their base");}
  if(l.clipBaked!==undefined)check(l.clipBaked===true&&l.clipBaseIndex===undefined,"Invalid baked clip metadata");
  if(l.layerFolder!==undefined)fields(l.layerFolder,["id","name"]);const folderPath=l.layerFolderPath??(l.layerFolder?[l.layerFolder]:[]);check(Array.isArray(folderPath)&&folderPath.length<=8,"Invalid layer folder nesting");
  if(l.layerFolderPath!==undefined){check(folderPath.length>1&&l.layerFolder&&folderPath.at(-1)?.id===l.layerFolder.id&&folderPath.at(-1)?.name===l.layerFolder.name,"Mismatched registered folder path");}
  let parentId=null;const visited=new Set();
  for(const f of folderPath){fields(f,["id","name"]);check(id(f.id)&&f.id.startsWith("folder-")&&text(f.name,100)&&!visited.has(f.id),"Invalid registered layer folder");visited.add(f.id);const known=folders.get(f.id);check(!known||known.name===f.name&&known.parentId===parentId&&known.lastIndex===i-1,"Layer folder source must be contiguous and consistently named");if(!known)folders.set(f.id,{id:f.id,name:f.name,parentId,lastIndex:i,members:[]});else known.lastIndex=i;parentId=f.id;}
  if(l.empty===true)continue;
  const p=pair(l.pivot,-100000,100000)?l.pivot:[l.x+l.width/2,l.y+l.height/2],item={id:"layer-"+String(i+1).padStart(5,"0"),name:l.name.slice(0,150),kind:"layer",parentId,origin:[l.x,l.y],pivot:[p[0]-l.x,p[1]-l.y],asset:{png:l.png,index:i,width:l.width,height:l.height},pose:{},visible:true};
  objects.push(item);for(const f of folderPath)folders.get(f.id).members.push(item);
 }
 check(objects.length>0,"No visible layer assets");
 for(const f of folders.values()){const members=f.members;if(!members.length)continue;const left=Math.min(...members.map(o=>o.origin[0])),top=Math.min(...members.map(o=>o.origin[1])),right=Math.max(...members.map(o=>o.origin[0]+o.asset.width)),bottom=Math.max(...members.map(o=>o.origin[1]+o.asset.height));objects.push({id:f.id,name:f.name,kind:"group",parentId:f.parentId,origin:[0,0],pivot:[(left+right)/2,(top+bottom)/2],asset:null,pose:{},visible:true});}
 return validateMotionScene({format:MOTION_FORMAT,version:MOTION_VERSION,source:{artworkSHA256,manifestSHA256,width:W,height:H},durationMs,fps,objects,tracks:[]});
}
export function assertSource(scene,source){check(scene.source.artworkSHA256===source?.artworkSHA256&&scene.source.manifestSHA256===source?.manifestSHA256,"Motion source changed; explicit rebind required");}
export function kappaPackageCompatibility(m,zipBytes){
 const reasons=[];
 if(!integer(zipBytes,1,25*1024*1024))reasons.push("KappaMotion v0.2 candidate archive limit: 25 MiB.");
 if(!Array.isArray(m?.layers)||m.layers.length>200||!m.layers.length)reasons.push("KappaMotion v0.2 candidate limit: 200 registered layers.");
 if(m?.range?.start!==1||m?.range?.end!==m?.totalComponents||m?.totalComponents!==m?.layers?.length)reasons.push("A full component range is required.");
 if(m?.layers?.some(l=>l.layerFolder))reasons.push("KappaMotion v0.2 native folder import is not qualified.");
 if(m?.layers?.some(l=>l.clipBaseIndex!==undefined))reasons.push("KappaMotion v0.2 live clipping support is not qualified.");
 if(m?.layers?.some(l=>l.blend&&l.blend!=="normal"))reasons.push("KappaMotion v0.2 blend-mode support is not qualified.");
 if(!integer(m?.artboard?.width,1,16000000)||!integer(m?.artboard?.height,1,16000000)||m.artboard.width*m.artboard.height>16000000)reasons.push("Invalid or oversized artboard.");
 return {withinKnownLimits:!reasons.length,reasons,verifiedImport:false};
}
function ease(kind,u){switch(kind){case"hold":return 0;case"ease-in":return u*u;case"ease-out":return u*(2-u);case"ease-in-out":return u<.5?2*u*u:1-2*(1-u)**2;default:return u;}}
function sample(keys,ms,base){
 if(ms<keys[0].ms)return base;
 let lo=0,hi=keys.length-1;
 while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(keys[mid].ms<=ms)lo=mid;else hi=mid-1;}
 const a=keys[lo],b=keys[lo+1];return b?a.value+(b.value-a.value)*ease(a.ease,(ms-a.ms)/(b.ms-a.ms)):a.value;
}
export function localMatrix(o,p=o.pose){
 const a=p.rotation*Math.PI/180,c=Math.cos(a),s=Math.sin(a),delta=[c*p.scaleX,s*p.scaleX,-s*p.scaleY,c*p.scaleY,0,0];
 return multiply(translation(o.origin[0]+p.x,o.origin[1]+p.y),about(delta,{x:o.pivot[0],y:o.pivot[1]}));
}
// Compile once per edit; evaluation is read-only and does not parse/validate every frame.
export function compileMotion(raw){
 const scene=validateMotionScene(raw),objects=new Map(scene.objects.map(o=>[o.id,o])),tracks=new Map();
 for(const t of scene.tracks){if(!tracks.has(t.objectId))tracks.set(t.objectId,[]);tracks.get(t.objectId).push(t);}
 const incoming=new Map((scene.links?.items||[]).map(l=>[l.follower,l])),base=new Map(scene.objects.map(o=>[o.id,localMatrix(o)])),springs=new Map();
 function localAt(o,time,locals){
   const key=o.id+":"+time;if(locals.has(key))return locals.get(key);
   const p={...o.pose};for(const t of tracks.get(o.id)||[])p[t.channel]=sample(t.keys,time,p[t.channel]);
   let matrix=localMatrix(o,p);const l=incoming.get(o.id);
   if(l){
    if(l.mode==="spring"){const [x,y]=springs.get(o.id)(time);matrix=multiply(translation(x,y),matrix);}
    else{const leader=objects.get(l.leader),sampleTime=l.mode==="lag"?Math.max(0,time-l.delayMs):time;
     matrix=linkedMatrix(l,leader,o,base.get(leader.id),base.get(o.id),localAt(leader,sampleTime,locals).matrix,matrix,time,scene.durationMs);}
   }
   check(matrix.every(Number.isFinite),"Nonfinite linked transform");const result={matrix,pose:p};locals.set(key,result);return result;
 }
 const built=new Set();
 function buildSpring(o){
  if(built.has(o.id))return;
  const l=incoming.get(o.id);
  if(l){const leader=objects.get(l.leader);buildSpring(leader);
   if(l.mode==="spring"){const pivot={x:leader.pivot[0],y:leader.pivot[1]},origin=apply(base.get(leader.id),pivot);
    springs.set(o.id,springTable(scene.durationMs,l.weight,l.damping,t=>{const q=apply(localAt(leader,t,new Map()).matrix,pivot);return [q.x-origin.x,q.y-origin.y];}));}
  }
  built.add(o.id);
 }
 for(const o of scene.objects)buildSpring(o);
 return Object.freeze({durationMs:scene.durationMs,fps:scene.fps,evaluate(ms){
  check(finite(ms,0,scene.durationMs),"Invalid playback time");const frames=new Map(),locals=new Map();
  function visit(o){if(frames.has(o.id))return frames.get(o.id);
   const {matrix:local,pose:p}=localAt(o,ms,locals);
   const parent=o.parentId===null?null:visit(objects.get(o.parentId)),world=multiply(parent?.matrix||IDENTITY,local);
   check(world.every(Number.isFinite),"Nonfinite composed transform");
   const frame={id:o.id,kind:o.kind,matrix:world,opacity:(parent?.opacity??1)*p.opacity,visible:o.visible&&(parent?.visible??true),pose:p};
   frames.set(o.id,frame);return frame;
  }
  return scene.objects.map(visit);
 }});
}
export function reparentPreservingBase(scene,objectId,parentId){
 // Reparent only if the source and destination parents have identical coordinate frames.
 // General animated reparenting needs explicit baking and is deliberately rejected.
 const s=validateMotionScene(scene),o=s.objects.find(x=>x.id===objectId);
 check(o&&(!parentId||s.objects.some(x=>x.id===parentId&&x.kind==="group")),"Unknown reparent target");
 if(o.parentId===parentId)return s;
 check(o.parentId===null&&parentId!==null,"Reparenting between transformed groups requires baking");
 const parent=s.objects.find(x=>x.id===parentId);
 check(parent.parentId===null&&parent.visible&&parent.pose.opacity===1&&parent.origin.every(x=>x===0)&&localMatrix(parent).every((x,i)=>Math.abs(x-IDENTITY[i])<1e-10)&&!s.tracks.some(t=>t.objectId===parentId),"Destination must be an unanimated identity group");
 o.parentId=parentId;return validateMotionScene(s);
}
// Preserve baked tracks when intentionally switching from a declarative program to manual edits.
export function detachProgram(scene){const next=structuredClone(scene);delete next.program;next.version=sceneVersion(next);return next;}
export function editMotion(raw,command){
 let s=validateMotionScene(raw);check(object(command),"Invalid motion command");
 if(s.program&&command.type!=="set-visible")s=detachProgram(s);
 switch(command.type){
 case"set-key":{
  fields(command,["type","objectId","channel","key"]);let t=s.tracks.find(t=>t.objectId===command.objectId&&t.channel===command.channel);
  if(!t){t={objectId:command.objectId,channel:command.channel,keys:[]};s.tracks.push(t);}
  check(object(command.key),"Invalid key");t.keys=t.keys.filter(k=>k.ms!==command.key.ms);t.keys.push(clone(command.key));t.keys.sort((a,b)=>a.ms-b.ms);break;
 }
 case"move-key":{
  fields(command,["type","objectId","channel","fromMs","toMs"]);
  const t=s.tracks.find(t=>t.objectId===command.objectId&&t.channel===command.channel),k=t?.keys.find(k=>k.ms===command.fromMs);
  check(k,"Unknown keyframe");check(integer(command.toMs,0,s.durationMs),"Invalid keyframe time");
  if(command.fromMs===command.toMs)break;
  check(!t.keys.some(k=>k.ms===command.toMs),"A keyframe already exists at that time");
  k.ms=command.toMs;t.keys.sort((a,b)=>a.ms-b.ms);break;
 }
 case"delete-key":{
  fields(command,["type","objectId","channel","ms"]);const t=s.tracks.find(t=>t.objectId===command.objectId&&t.channel===command.channel);check(t&&t.keys.some(k=>k.ms===command.ms),"Unknown keyframe");t.keys=t.keys.filter(k=>k.ms!==command.ms);s.tracks=s.tracks.filter(t=>t.keys.length);break;
 }
 case"set-visible":{
  fields(command,["type","objectId","visible"]);const o=s.objects.find(o=>o.id===command.objectId);check(o&&typeof command.visible==="boolean","Invalid visibility change");o.visible=command.visible;break;
 }
 case"set-pose":{
  fields(command,["type","objectId","pose"]);const o=s.objects.find(o=>o.id===command.objectId);check(o,"Unknown object");fields(command.pose,Object.keys(CHANNELS));o.pose={...o.pose,...command.pose};break;
 }
 case"add-group":{
  fields(command,["type","id","name"]);s.objects.push({id:command.id,name:command.name,kind:"group",parentId:null,origin:[0,0],pivot:[0,0],asset:null,pose:{},visible:true});break;
 }
 case"reparent":fields(command,["type","objectId","parentId"]);return reparentPreservingBase(s,command.objectId,command.parentId);
 default:throw Error("Unsupported motion command");
 }
 return validateMotionScene(s);
}
export function createMotionHistory(initial){
 let current=validateMotionScene(initial),past=[],future=[];
 function commit(next){if(JSON.stringify(next)===JSON.stringify(current))return clone(current);past.push(current);if(past.length>LIMITS.history)past.shift();current=next;future=[];return clone(current);}
 return Object.freeze({snapshot:()=>clone(current),get canUndo(){return !!past.length;},get canRedo(){return !!future.length;},
  execute(command){return commit(editMotion(current,command));},
  replace(next){return commit(validateMotionScene(next));},
  undo(){if(past.length){future.push(current);current=past.pop();}return clone(current);},
  redo(){if(future.length){past.push(current);current=future.pop();}return clone(current);}
 });
}
// Host supplies monotonic timestamps; no timers or rendering side effects.
export function createPlaybackClock(durationMs,{loop=false}={}){
 check(integer(durationMs,1,LIMITS.durationMs)&&typeof loop==="boolean","Invalid clock");
 let position=0,started=null,last=null,playing=false;
 function update(now){check(finite(now,0,Number.MAX_SAFE_INTEGER)&&(last===null||now>=last),"Non-monotonic clock");last=now;
  if(playing){const elapsed=now-started;if(loop){position=elapsed%durationMs;}else{position=Math.min(durationMs,elapsed);if(position===durationMs)playing=false;}}return position;}
 return Object.freeze({get playing(){return playing;},get position(){return position;},
  play(now){update(now);if(!playing){if(position===durationMs)position=0;started=now-position;playing=true;}return position;},
  pause(now){update(now);playing=false;return position;},
  seek(ms,now){check(finite(ms,0,durationMs),"Invalid seek");update(now);position=ms;if(playing)started=now-position;return position;},
  tick: update
 });
}


// Read-only attachment query over the exact evaluator's world matrices.
// Object-local pixels (crop-local for layers); camera projection is separate.
export function evaluateMotionAnchor(compiled,ms,anchor){
 if(!anchor||typeof anchor!=="object"||Array.isArray(anchor)||Object.keys(anchor).length!==3||!["version","objectId","point"].every(k=>Object.hasOwn(anchor,k))||anchor.version!==1||!id(anchor.objectId)||!pair(anchor.point,-100000,100000))throw Error("Invalid motion anchor");
 const frame=compiled.evaluate(ms).find(f=>f.id===anchor.objectId);
 if(!frame)throw Error("Unknown motion anchor object");
 const p=apply(frame.matrix,{x:anchor.point[0],y:anchor.point[1]});
 check(Number.isFinite(p.x)&&Number.isFinite(p.y),"Nonfinite motion anchor");
 return {objectId:frame.id,point:[p.x,p.y],visible:frame.visible,opacity:frame.opacity};
}
