// Versioned declarative motion vocabulary. Pure data, no DOM, network, eval or generated code.
export const BLOCK_EFFECTS=Object.freeze([
 ["float","Float",["y"]],["pulse","Breathe",["scaleX","scaleY"]],["sway","Sway",["rotation"]],["spin","Spin",["rotation"]],["drift","Drift",["x"]],["orbit","Orbit",["x","y"]],["fade-in","Fade in",["opacity"]],["fade-out","Fade out",["opacity"]],["slide-in","Slide in",["x","opacity"]],["slide-out","Slide out",["x","opacity"]],["pop","Pop into place",["scaleX","scaleY","opacity"]],["elastic","Elastic settle",["scaleX","scaleY"]],["jitter","Mechanical jitter",["x","y"]],["rise-in","Rise in",["y","opacity"]],["sink-out","Sink away",["y","opacity"]],["zoom-in","Zoom reveal",["scaleX","scaleY","opacity"]],["zoom-out","Shrink away",["scaleX","scaleY","opacity"]],["pendulum","Pendulum",["rotation"]],["recoil","Recoil",["x"]],["squash","Squash and stretch",["scaleX","scaleY"]],["shimmer","Soft shimmer",["opacity"]]
].map(([id,label,channels])=>Object.freeze({id,label,channels:Object.freeze(channels)})));
export const PROGRAM_LIMIT=120;
// "original" means exact v0.42.5 interpolation. Personalities change timing, not artwork.
export const PERSONALITIES=Object.freeze([["original","Original movement"],["organic","Organic · flowing"],["precise","Mechanical · precise"],["heavy","Heavy · accelerating"],["snappy","Snappy · quick response"]].map(x=>Object.freeze(x)));
const personalityEase=Object.freeze({organic:"ease-in-out",precise:"linear",heavy:"ease-in",snappy:"ease-out"});
export const effectCategory=id=>["fade-in","slide-in","pop","rise-in","zoom-in"].includes(id)?"Entrance":["fade-out","slide-out","sink-out","zoom-out"].includes(id)?"Exit":["elastic","jitter","pendulum","recoil","squash","shimmer"].includes(id)?"Expression":"Continuous motion";
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
const exact=(o,keys)=>o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const validId=s=>typeof s==="string"&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,95}$/.test(s);
export const blockEffect=id=>BLOCK_EFFECTS.find(e=>e.id===id);
export function validateProgram(raw,scene){
 check(exact(raw,["version","blocks"])&&raw.version===1&&Array.isArray(raw.blocks)&&raw.blocks.length>0&&raw.blocks.length<=PROGRAM_LIMIT,"Invalid or oversized motion program.");
 const ids=new Set(),targets=new Set(scene.objects.map(o=>o.id));
 const blocks=raw.blocks.map(b=>{
  const fields=["id","target","effect","startMs","durationMs","strength","direction","repeats"];if(b&&Object.hasOwn(b,"personality"))fields.push("personality");
  check(exact(b,fields),"Unknown or missing motion block field.");
  check(!Object.hasOwn(b,"personality")||PERSONALITIES.some(([id])=>id===b.personality),"Invalid timing personality.");
  check(validId(b.id)&&!ids.has(b.id)&&targets.has(b.target)&&blockEffect(b.effect),"Invalid motion block identity, target or effect.");
  ids.add(b.id);
  check(Number.isInteger(b.startMs)&&b.startMs>=0&&Number.isInteger(b.durationMs)&&b.durationMs>=100&&b.startMs+b.durationMs<=scene.durationMs,"Motion block must fit within the clip (minimum 0.1 seconds).");
  check(Number.isInteger(b.strength)&&b.strength>=10&&b.strength<=100&&["left","right"].includes(b.direction)&&[1,2,3,4].includes(b.repeats),"Invalid motion block settings.");
  return {id:b.id,target:b.target,effect:b.effect,startMs:b.startMs,durationMs:b.durationMs,strength:b.strength,direction:b.direction,repeats:b.repeats,...(b.personality&&b.personality!=="original"?{personality:b.personality}:{})};
 });
 return {version:1,blocks:blocks.sort((a,b)=>a.startMs-b.startMs||(a.id<b.id?-1:a.id>b.id?1:0))};
}
export const ownedTrackIds=program=>new Set((program?.blocks||[]).flatMap(b=>blockEffect(b.effect).channels.map(ch=>b.target+":"+ch)));
const trackId=t=>t.objectId+":"+t.channel;
export function compileProgramTracks(raw,scene,channels){
 const program=validateProgram(raw,scene),byId=new Map(scene.objects.map(o=>[o.id,o])),lanes=new Map();
 for(const b of program.blocks){
  const p=byId.get(b.target).pose,k=b.strength/50,sign=b.direction==="right"?1:-1,edge=Math.min(scene.source.width,scene.source.height),amp=edge*.055*k,slide=edge*.22*k;
  const sequences=new Map();
  const single=(ch,values,ease="ease-in-out")=>sequences.set(ch,values.map(([f,v,e])=>[f,v,e||ease]));
  const cycle=(ch,base,values)=>{const points=[];for(let i=0;i<b.repeats;i++)for(const [f,v,e] of values)points.push([(i+f)/b.repeats,base+v,e]);single(ch,points);};
  switch(b.effect){
   case"float":cycle("y",p.y,[[0,0],[.5,-amp],[1,0]]);break;
   case"pulse":for(const ch of ["scaleX","scaleY"])cycle(ch,p[ch],[[0,0],[.5,p[ch]*.12*k],[1,0]]);break;
   case"sway":cycle("rotation",p.rotation,[[0,0],[.25,sign*15*k],[.75,-sign*15*k],[1,0]]);break;
   case"spin":single("rotation",[[0,p.rotation],[1,p.rotation+sign*360*b.repeats]],"linear");break;
   case"drift":cycle("x",p.x,[[0,0],[.5,sign*amp],[1,0]]);break;
   case"orbit":cycle("x",p.x,[[0,0],[.25,sign*amp],[.5,0],[.75,-sign*amp],[1,0]]);cycle("y",p.y,[[0,0],[.25,-amp],[.5,-2*amp],[.75,-amp],[1,0]]);break;
   case"fade-in":single("opacity",[[0,0],[1,p.opacity]],"ease-out");break;
   case"fade-out":single("opacity",[[0,p.opacity],[1,0]],"ease-in");break;
   case"slide-in":single("x",[[0,p.x-sign*slide],[1,p.x]],"ease-out");single("opacity",[[0,0],[1,p.opacity]],"ease-out");break;
   case"slide-out":single("x",[[0,p.x],[1,p.x+sign*slide]],"ease-in");single("opacity",[[0,p.opacity],[1,0]],"ease-in");break;
   case"pop":for(const ch of ["scaleX","scaleY"])single(ch,[[0,p[ch]*.65],[.7,p[ch]*(1+.08*k)],[1,p[ch]]],"ease-out");single("opacity",[[0,0],[.5,p.opacity],[1,p.opacity]],"ease-out");break;
   case"elastic":for(const ch of ["scaleX","scaleY"])cycle(ch,p[ch],[[0,0],[.24,p[ch]*.2*k],[.48,-p[ch]*.09*k],[.72,p[ch]*.04*k],[1,0]]);break;
   case"rise-in":single("y",[[0,p.y+slide*.65],[1,p.y]],"ease-out");single("opacity",[[0,0],[1,p.opacity]],"ease-out");break;
   case"sink-out":single("y",[[0,p.y],[1,p.y+slide*.65]],"ease-in");single("opacity",[[0,p.opacity],[1,0]],"ease-in");break;
   case"zoom-in":for(const ch of ["scaleX","scaleY"])single(ch,[[0,p[ch]*Math.max(.2,1-.35*k)],[1,p[ch]]],"ease-out");single("opacity",[[0,0],[1,p.opacity]],"ease-out");break;
   case"zoom-out":for(const ch of ["scaleX","scaleY"])single(ch,[[0,p[ch]],[1,p[ch]*Math.max(.15,1-.45*k)]],"ease-in");single("opacity",[[0,p.opacity],[1,0]],"ease-in");break;
   case"pendulum":cycle("rotation",p.rotation,[[0,0],[.25,sign*24*k],[.75,-sign*24*k],[1,0]]);break;
   case"recoil":cycle("x",p.x,[[0,0],[.18,-sign*amp*.35],[.35,sign*amp],[.55,-sign*amp*.18],[1,0]]);break;
   case"squash":cycle("scaleX",p.scaleX,[[0,0],[.3,p.scaleX*.16*k],[.65,-p.scaleX*.09*k],[1,0]]);cycle("scaleY",p.scaleY,[[0,0],[.3,-p.scaleY*.14*k],[.65,p.scaleY*.11*k],[1,0]]);break;
   case"shimmer":cycle("opacity",p.opacity,[[0,0],[.25,-p.opacity*.18*k],[.5,0],[.75,-p.opacity*.08*k],[1,0]]);break;
   case"jitter":cycle("x",p.x,[[0,0],[.2,amp*.25],[.4,-amp*.22],[.6,amp*.14],[.8,-amp*.08],[1,0]]);cycle("y",p.y,[[0,0],[.2,-amp*.1],[.4,amp*.2],[.6,-amp*.18],[.8,amp*.08],[1,0]]);break;
  }
  for(const [channel,values] of sequences){
   const id=b.target+":"+channel,[lo,hi]=channels[channel],points=new Map();
   for(const [fraction,value,ease] of values){
    const ms=b.startMs+Math.round(b.durationMs*fraction),v=Math.max(lo,Math.min(hi,value));
    if(points.has(ms))check(Math.abs(points.get(ms).value-v)<1e-8,"Block timing is too short for this movement and repeat count.");
    points.set(ms,{ms,value:v,ease:personalityEase[b.personality]||ease});
   }
   const keys=[...points.values()].sort((a,b)=>a.ms-b.ms);
   if(!lanes.has(id))lanes.set(id,{objectId:b.target,channel,keys:[],end:-1});
   const lane=lanes.get(id),previous=lane.keys.at(-1),first=keys[0];
   check(b.startMs>=lane.end,"Motion blocks overlap on the same property. Move or shorten one block.");
   if(previous){
    if(b.startMs===lane.end){check(Math.abs(previous.value-first.value)<1e-8,"Adjacent blocks have incompatible boundary values. Leave a gap or choose compatible movements.");lane.keys.pop();}
    else previous.ease="hold";
   }else if(b.startMs>0){
    // Before its first block, an entrance is held out of view; other blocks hold their initial pose.
    lane.keys.push({ms:0,value:first.value,ease:"hold"});
   }
   lane.keys.push(...keys);lane.end=b.startMs+b.durationMs;
  }
 }
 return [...lanes.values()].map(({objectId,channel,keys})=>({objectId,channel,keys}));
}
export function verifyProgramTracks(scene,channels){
 if(!scene.program)return;
 const expected=compileProgramTracks(scene.program,scene,channels),owned=ownedTrackIds(scene.program);
 const actual=scene.tracks.filter(t=>owned.has(trackId(t)));
 const sort=xs=>[...xs].sort((a,b)=>trackId(a)<trackId(b)?-1:trackId(a)>trackId(b)?1:0);
 check(JSON.stringify(sort(expected))===JSON.stringify(sort(actual)),"Saved motion blocks and compiled tracks disagree.");
}
