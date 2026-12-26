// Reusable animation relationship/track template, without artwork pixels or
// package registration. Transfers only to verified exact semantic identities.
import {validateMotionScene,LIMITS} from "./motion-scene.mjs";
import {effectiveArtPolicy,artPolicyAllows} from "./artwork-intelligence.mjs";
import {setLinks} from "./motion-links.mjs";
const fail=(ok,message)=>{if(!ok)throw Error(message)};
const key=b=>b.objectId+"/"+b.region;
function binding(id,sourceFamily){
 const family=sourceFamily(id),member=family?.members.find(m=>m.id===id);
 fail(family&&member&&/^soi-[\w-]{1,100}$/.test(family.objectId)&&/^vf-[\w-]{1,150}$/.test(member.region),"Every moving/linked layer needs a complete registered Illustration identity.");
 return {objectId:family.objectId,region:member.region};
}
export function makeMotionRig(raw,sourceFamily){
 const scene=validateMotionScene(raw);
 const ids=new Set([...scene.tracks.map(t=>t.objectId),...(scene.links?.items??[]).flatMap(l=>[l.leader,l.follower])]);
 fail(ids.size>0&&ids.size<=128,"Choose a rig with 1–128 tracked or linked layers.");
 const lookup=new Map(),parts=[];
 for(const id of ids){
  const o=scene.objects.find(o=>o.id===id);
  fail(o?.kind==="layer"&&o.parentId===null,"Reusable rig supports independent registered layers, not group hierarchy.");
  const b=binding(id,sourceFamily);
  fail(![...lookup.values()].includes(key(b)),"Duplicate semantic identity.");
  lookup.set(id,key(b));
  const pivot=[o.pivot[0]/o.asset.width,o.pivot[1]/o.asset.height];
  fail(pivot.every(v=>Number.isFinite(v)&&v>=0&&v<=1),"Rig pivots must lie within their registered layer.");
  fail(Object.entries(o.pose).every(([k,v])=>v===(k==="scaleX"||k==="scaleY"||k==="opacity"?1:0))&&o.visible,"Rig requires visible neutral base poses; keyframes carry the movement.");
  parts.push({...b,pivot});
 }
 const tracks=scene.tracks.map(t=>({part:lookup.get(t.objectId),channel:t.channel,keys:t.keys.map(k=>({...k,value:k.value/(t.channel==="x"?scene.source.width:t.channel==="y"?scene.source.height:1)}))}));
 const links=(scene.links?.items??[]).map(l=>({...l,leader:lookup.get(l.leader),follower:lookup.get(l.follower)}));
 const out={format:"inklith.motion-rig",version:1,durationMs:scene.durationMs,fps:scene.fps,parts,tracks,links};
 fail(new TextEncoder().encode(JSON.stringify(out)).length<=LIMITS.bytes,"Rig exceeds import budget.");
 return out;
}
export function applyMotionRig(raw,rig,sourceFamily){
 const scene=validateMotionScene(raw),exact=(v,keys)=>v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
 fail(exact(rig,["format","version","durationMs","fps","parts","tracks","links"])&&rig.format==="inklith.motion-rig"&&rig.version===1,"Invalid reusable Motion rig.");
 fail(!scene.tracks.length&&!scene.links&&!scene.program,"Open a fresh unanimated scene before importing a rig; existing animation is never replaced.");
 fail(Array.isArray(rig.parts)&&rig.parts.length>0&&rig.parts.length<=128&&Array.isArray(rig.tracks)&&rig.tracks.length<=LIMITS.tracks&&Array.isArray(rig.links)&&rig.links.length<=128,"Rig limit exceeded.");
 const registered=new Map();
 for(const o of scene.objects.filter(o=>o.kind==="layer")){
  let b;try{b=binding(o.id,sourceFamily)}catch{continue}
  const k=key(b);fail(!registered.has(k),"Ambiguous registered semantic identity.");registered.set(k,o.id);
 }
 const matched=new Map();
 for(const p of rig.parts){
  fail(exact(p,["objectId","region","pivot"])&&typeof p.objectId==="string"&&typeof p.region==="string"&&Array.isArray(p.pivot)&&p.pivot.length===2&&p.pivot.every(v=>Number.isFinite(v)&&v>=0&&v<=1),"Invalid rig part.");
  const k=key(p),id=registered.get(k),o=scene.objects.find(o=>o.id===id);
  fail(id&&!matched.has(k)&&o.parentId===null&&o.visible&&Object.entries(o.pose).every(([ch,v])=>v===(ch==="scaleX"||ch==="scaleY"||ch==="opacity"?1:0)),"A rig part is missing, ambiguous, grouped or not neutral.");
  fail(effectiveArtPolicy(scene,id)==="free","Review protected artwork movement before importing a rig.");
  matched.set(k,id);o.pivot=[p.pivot[0]*o.asset.width,p.pivot[1]*o.asset.height];
 }
 const tracks=rig.tracks.map(t=>{
  fail(exact(t,["part","channel","keys"])&&matched.has(t.part)&&Array.isArray(t.keys)&&t.keys.length<=LIMITS.keys,"Invalid rig track.");
  const id=matched.get(t.part);fail(artPolicyAllows(effectiveArtPolicy(scene,id),[t.channel]),"Protected motion channel.");
  return {objectId:id,channel:t.channel,keys:t.keys.map(k=>({...k,value:k.value*(t.channel==="x"?scene.source.width:t.channel==="y"?scene.source.height:1)}))};
 });
 const links=rig.links.map(l=>{fail(matched.has(l.leader)&&matched.has(l.follower),"Rig relationship references an unregistered part.");return {...l,leader:matched.get(l.leader),follower:matched.get(l.follower)};});
 const next={...scene,durationMs:rig.durationMs,fps:rig.fps,tracks};
 return validateMotionScene(setLinks(next,links));
}
