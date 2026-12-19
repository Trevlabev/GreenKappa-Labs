// Bounded sibling-layer relationships. All calculations occur in common parent coordinates.
// Source registration, local tracks, layer stacking and visibility are never modified.
import {multiply,inverse,apply,translation} from "./transform-tools.mjs";
export const LINK_MODES=Object.freeze([["attach","Attach · transform together"],["follow","Follow · position only"],["lag","Delayed follow"],["mirror","Mirror horizontal movement"],["orbit","Orbit around leader"],["spring","Spring follow"]].map(Object.freeze));
export const LINK_LIMIT=128,LINK_DEPTH=8;
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
const exact=(v,keys)=>v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
export function validateLinks(raw,objects){
 check(exact(raw,["version","items"])&&raw.version===1&&Array.isArray(raw.items)&&raw.items.length>0&&raw.items.length<=LINK_LIMIT,"Invalid or oversized motion relationships.");
 const byId=new Map(objects.map(o=>[o.id,o])),incoming=new Map();
 const items=raw.items.map(l=>{
  const fields=["leader","follower","mode","delayMs","direction"];if(l?.mode==="spring")fields.push("weight","damping");
  check(exact(l,fields)&&LINK_MODES.some(([id])=>id===l.mode)&&["left","right"].includes(l.direction)&&Number.isInteger(l.delayMs)&&l.delayMs>=0&&l.delayMs<=2000,"Invalid relationship settings.");
  const a=byId.get(l.leader),b=byId.get(l.follower);
  check(a?.kind==="layer"&&b?.kind==="layer"&&a.id!==b.id&&a.parentId===b.parentId&&!incoming.has(b.id),"Relationships require distinct sibling layers and one leader per follower.");
  if(l.mode==="spring")check([l.weight,l.damping].every(v=>Number.isInteger(v)&&v>=0&&v<=100),"Spring weight and damping must be 0–100.");
  const item={leader:a.id,follower:b.id,mode:l.mode,delayMs:l.mode==="lag"?l.delayMs:0,direction:l.mode==="orbit"?l.direction:"right",...(l.mode==="spring"?{weight:l.weight,damping:l.damping}:{})};incoming.set(b.id,item);return item;
 });
 check(items.filter(l=>l.mode==="spring").length<=24,"Spring relationship budget exceeded (24).");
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
export function familyFollowers(raw,leader){
 const layers=raw.artwork?.layers||[],anchor=layers.find(a=>a.id===leader);
 if(!anchor?.family)return [];
 return layers.filter(l=>l.id!==leader&&(anchor.sourceObjectId?l.sourceObjectId===anchor.sourceObjectId:!l.sourceObjectId&&l.family===anchor.family));
}
export function linkFamily(raw,leader,family,settings){
 const a=raw.objects.find(o=>o.id===leader),annotation=(raw.artwork?.layers||[]).find(x=>x.id===leader),members=familyFollowers(raw,leader);
 check(a?.kind==="layer"&&annotation?.family&&annotation.family===family&&members.length,"Choose a leader with an approved family containing other layers.");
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

// Exact damped-oscillator step for a constant input during the sample interval.
// Natural frequency is controlled by mass, damping ratio by the artist's damping setting.
export function springStep(position,velocity,target,seconds,weight,damping){
 const mass=.5+2.5*weight/100,omega=12/Math.sqrt(mass),z=.25+.70*damping/100,w=omega*Math.sqrt(1-z*z);
 const a=position-target,b=(velocity+z*omega*a)/w,e=Math.exp(-z*omega*seconds),c=Math.cos(w*seconds),s=Math.sin(w*seconds);
 const q=a*c+b*s;
 return [target+e*q,e*(-z*omega*q-a*w*s+b*w*c)];
}
export function springTable(durationMs,weight,damping,targetAt){
 check(durationMs>0&&durationMs<=30000,"Spring follow supports clips up to 30 seconds.");
 const count=Math.max(1,Math.ceil(durationMs*60/1000)),step=durationMs/count;
 let [x,y]=targetAt(0),vx=0,vy=0;const samples=[[x,y]];
 for(let i=1;i<=count;i++){const [tx,ty]=targetAt((i-1)*step);[x,vx]=springStep(x,vx,tx,step/1000,weight,damping);[y,vy]=springStep(y,vy,ty,step/1000,weight,damping);check([x,y,vx,vy].every(Number.isFinite),"Invalid spring response.");samples.push([x,y]);}
 return time=>{const f=Math.max(0,Math.min(count,time/step)),i=Math.min(count-1,Math.floor(f)),u=f-i;return [samples[i][0]+(samples[i+1][0]-samples[i][0])*u,samples[i][1]+(samples[i+1][1]-samples[i][1])*u];};
}
