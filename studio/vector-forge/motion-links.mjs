// Bounded sibling-layer relationships. All calculations occur in common parent coordinates.
// Source registration, local tracks, layer stacking and visibility are never modified.
import {multiply,inverse,apply,translation} from "./transform-tools.mjs";
export const LINK_MODES=Object.freeze([["attach","Attach · transform together"],["follow","Follow · position only"],["lag","Delayed follow"],["mirror","Mirror horizontal movement"],["orbit","Orbit around leader"]].map(Object.freeze));
export const LINK_LIMIT=128,LINK_DEPTH=8;
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
const exact=(v,keys)=>v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
export function validateLinks(raw,objects){
 check(exact(raw,["version","items"])&&raw.version===1&&Array.isArray(raw.items)&&raw.items.length>0&&raw.items.length<=LINK_LIMIT,"Invalid or oversized motion relationships.");
 const byId=new Map(objects.map(o=>[o.id,o])),incoming=new Map();
 const items=raw.items.map(l=>{
  check(exact(l,["leader","follower","mode","delayMs","direction"])&&LINK_MODES.some(([id])=>id===l.mode)&&["left","right"].includes(l.direction)&&Number.isInteger(l.delayMs)&&l.delayMs>=0&&l.delayMs<=2000,"Invalid relationship settings.");
  const a=byId.get(l.leader),b=byId.get(l.follower);
  check(a?.kind==="layer"&&b?.kind==="layer"&&a.id!==b.id&&a.parentId===b.parentId&&!incoming.has(b.id),"Relationships require distinct sibling layers and one leader per follower.");
  const item={leader:a.id,follower:b.id,mode:l.mode,delayMs:l.mode==="lag"?l.delayMs:0,direction:l.mode==="orbit"?l.direction:"right"};incoming.set(b.id,item);return item;
 });
 for(const l of items){let n=l.follower,seen=new Set();while(incoming.has(n)){check(!seen.has(n),"Relationship cycle detected.");seen.add(n);check(seen.size<=LINK_DEPTH,"Relationship chain exceeds eight links.");n=incoming.get(n).leader;}}
 return {version:1,items:items.sort((a,b)=>a.follower<b.follower?-1:a.follower>b.follower?1:0)};
}
export function setLinks(raw,items){
 const s=structuredClone(raw);
 if(items.length){s.links=validateLinks({version:1,items},s.objects);s.version=5;}
 else{delete s.links;s.version=s.camera?4:s.artwork?3:s.program?2:1;}
 return s;
}
export function setLink(raw,link){return setLinks(raw,(raw.links?.items||[]).filter(l=>l.follower!==link.follower).concat(link));}
export function removeLink(raw,follower){return setLinks(raw,(raw.links?.items||[]).filter(l=>l.follower!==follower));}
export function linkFamily(raw,leader,family,settings){
 check(typeof family==="string"&&family.length>0,"Approve a semantic family for the leader first.");
 const a=raw.objects.find(o=>o.id===leader),members=(raw.artwork?.layers||[]).filter(o=>o.family===family&&o.id!==leader);
 check(a?.kind==="layer"&&members.length&&raw.artwork?.layers.some(o=>o.id===leader&&o.family===family),"Choose a leader with an approved family containing other layers.");
 const ids=new Set(members.map(a=>a.id));
 check(members.every(a=>raw.objects.some(o=>o.id===a.id&&o.parentId===raw.objects.find(x=>x.id===leader).parentId)),"Family members must share the leader's parent.");
 return setLinks(raw,(raw.links?.items||[]).filter(l=>!ids.has(l.follower)).concat(members.map(m=>({leader,follower:m.id,...settings}))));
}
// Resolve a single relationship against the leader's original BASE local matrix,
// not its animated frame zero. Follower's own local motion remains additive.
export function linkedMatrix(link,leader,follower,leaderBase,followerBase,leaderNow,followerNow,ms,durationMs){
 if(link.mode==="attach")return multiply(multiply(leaderNow,inverse(leaderBase)),followerNow);
 const pivot=o=>({x:o.pivot[0],y:o.pivot[1]}),a=apply(leaderBase,pivot(leader)),b=apply(leaderNow,pivot(leader));
 let dx=b.x-a.x,dy=b.y-a.y;
 if(link.mode==="mirror")dx=-dx;
 if(link.mode==="orbit"){
  const f=apply(followerBase,pivot(follower)),x=f.x-a.x,y=f.y-a.y,t=2*Math.PI*(ms/durationMs)*(link.direction==="left"?-1:1),c=Math.cos(t),s=Math.sin(t);
  dx+=c*x-s*y-x;dy+=s*x+c*y-y;
 }
 return multiply(translation(dx,dy),followerNow);
}
