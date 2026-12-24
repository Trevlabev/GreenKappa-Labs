// Two verified immutable package snapshots; no network, no scene-schema mutation.
import {compileMorph,validateTransformPlan,sampleTransformClip,sampleTransformEvent,compileVectorPathMorph,compileAlignedVectorMorph,parseMorphPath} from "./motion-transform.mjs";
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
const mix=(a,b,t)=>a+(b-a)*t;
export const TRANSFORM_GRID=320;
export const TRANSFORM_DECODE_BUDGET=24000000;
export function containFit(source,width,height){
 const scale=Math.min(width/source.width,height/source.height);
 return {scale,x:(width-source.width*scale)/2,y:(height-source.height*scale)/2};
}
export function registeredBounds(scene,ids){
 const selected=new Set(ids),layers=scene.objects.filter(o=>o.kind!=="group"&&o.asset&&selected.has(o.id));
 check(layers.length===selected.size&&layers.length>0,"Missing registered layer");
 const x=Math.min(...layers.map(o=>o.origin[0])),y=Math.min(...layers.map(o=>o.origin[1]));
 const right=Math.max(...layers.map(o=>o.origin[0]+o.asset.width)),bottom=Math.max(...layers.map(o=>o.origin[1]+o.asset.height));
 return {x,y,width:right-x,height:bottom-y};
}
export function fittedBounds(b,fit){return {x:b.x*fit.scale+fit.x,y:b.y*fit.scale+fit.y,width:b.width*fit.scale,height:b.height*fit.scale};}
export function interpolatedBounds(a,b,p,offset){
 return {x:mix(a.x,b.x,p)+offset[0],y:mix(a.y,b.y,p)+offset[1],width:mix(a.width,b.width,p),height:mix(a.height,b.height,p)};
}
export function contiguousGroup(scene,ids){
 const set=new Set(ids),indices=scene.objects.filter(o=>o.kind!=="group").map((o,i)=>set.has(o.id)?i:-1).filter(i=>i>=0);
 return indices.length===set.size&&indices.length>0&&indices.at(-1)-indices[0]+1===indices.length;
}
function canvas(w,h){const c=document.createElement("canvas");c.width=w;c.height=h;return c;}
function normalized(session,ids,b){
 const c=canvas(TRANSFORM_GRID,TRANSFORM_GRID);
 try{
  const ctx=c.getContext("2d",{willReadFrequently:true});
  ctx.setTransform(TRANSFORM_GRID/b.width,0,0,TRANSFORM_GRID/b.height,-b.x*TRANSFORM_GRID/b.width,-b.y*TRANSFORM_GRID/b.height);
  session.drawRegistered(ctx,ids);
  return ctx.getImageData(0,0,TRANSFORM_GRID,TRANSFORM_GRID);
 }finally{c.width=c.height=1;}
}
function draw(ctx,session,ids,fit,alpha=1){
 ctx.save();try{ctx.globalAlpha=alpha;ctx.translate(fit.x,fit.y);ctx.scale(fit.scale,fit.scale);session.drawRegistered(ctx,ids);}finally{ctx.restore();}
}
function drawEvent(ctx,session,layer,fit,event,ms){
 const state=sampleTransformEvent(event,ms);if(state.visible<=0)return;
 if(state.visible>=1){draw(ctx,session,[layer.id],fit);return;}
 ctx.save();try{
  ctx.translate(...state.offset);
  if(event.effect.startsWith("wipe-")){
   const b=layer.bounds,p=state.visible;let x=b.x,y=b.y,w=b.width,h=b.height;
   if(event.effect==="wipe-right")w*=p;
   if(event.effect==="wipe-left"){x+=w*(1-p);w*=p;}
   if(event.effect==="wipe-down")h*=p;
   if(event.effect==="wipe-up"){y+=h*(1-p);h*=p;}
   ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
  }
  draw(ctx,session,[layer.id],fit,state.opacity);
 }finally{ctx.restore();}
}
export function compileTransformRenderer(raw,sourceSession,targetSession){
 const S=sourceSession.initial(),T=targetSession.initial(),plan=validateTransformPlan(raw,S,T);
 check(sourceSession.decodedPixels+targetSession.decodedPixels<=TRANSFORM_DECODE_BUDGET,"Combined artwork exceeds the Transform pixel budget");
 const {width,height}=T.source,fitS=containFit(S.source,width,height),fitT=containFit(T.source,width,height);
 const rank=(s,ids)=>{const selected=new Set(ids);return s.objects.findIndex(o=>selected.has(o.id))/Math.max(1,s.objects.length);};
 const scratch=canvas(TRANSFORM_GRID,TRANSFORM_GRID),scratchCtx=scratch.getContext("2d"),groups=[];
 const usedS=new Set(),usedT=new Set();
 try{
  for(const c of plan.clips){
   check(contiguousGroup(S,c.sourceIds)&&contiguousGroup(T,c.targetIds),"Each mapped group must be contiguous in original layer order; split nonadjacent groups into separate mappings.");
   const sb=registeredBounds(S,c.sourceIds),tb=registeredBounds(T,c.targetIds);
   let vector=null;
   if(["native-when-compatible","aligned-contour"].includes(c.interpolation)&&c.sourceIds.length===1&&c.targetIds.length===1&&sourceSession.vectorPath&&targetSession.vectorPath){
    const a=sourceSession.vectorPath(c.sourceIds[0]),b=targetSession.vectorPath(c.targetIds[0]),map=(p,f)=>p&&parseMorphPath(p.d,p.color,[f.scale,0,0,f.scale,f.x,f.y]);
    vector=(c.interpolation==="aligned-contour"?compileAlignedVectorMorph:compileVectorPathMorph)(map(a,fitS),map(b,fitT));
   }
   const engine=vector?null:compileMorph(normalized(sourceSession,c.sourceIds,sb),normalized(targetSession,c.targetIds,tb));
   groups.push({clip:c,engine,vector,a:fittedBounds(sb,fitS),b:fittedBounds(tb,fitT),rankA:rank(S,c.sourceIds),rankB:rank(T,c.targetIds)});
   c.sourceIds.forEach(id=>usedS.add(id));c.targetIds.forEach(id=>usedT.add(id));
  }
 }catch(e){scratch.width=scratch.height=1;throw e;}
 const first=Math.min(...plan.clips.map(c=>c.startMs)),last=Math.max(...plan.clips.map(c=>c.endMs));
 const events=plan.events||[],eventMaps=[new Map(),new Map()];
 for(const e of events)eventMaps[e.side==="source"?0:1].set(e.layerId,e);
 const earliest=Math.min(first,...events.map(e=>e.startMs)),latest=Math.max(last,...events.map(e=>e.endMs));
 const leftovers=(scene,used,fit)=>scene.objects.filter(o=>o.kind==="layer").flatMap((o,i)=>used.has(o.id)?[]:[{id:o.id,z:i/scene.objects.length,bounds:fittedBounds(registeredBounds(scene,[o.id]),fit)}]);
 const leftoverS=leftovers(S,usedS,fitS),leftoverT=leftovers(T,usedT,fitT);
 let disposed=false;
 const nativeCount=groups.filter(g=>g.vector).length;
 function editableFrame(ms){
  check(!disposed&&nativeCount>0&&Number.isFinite(ms)&&ms>=0&&ms<=plan.durationMs,"No editable native contour frame available");
  const shapes=groups.filter(g=>g.vector).map(g=>{const {progress:p,offset,rotation}=sampleTransformClip(g.clip,ms),q=g.vector.sample(p),b=interpolatedBounds(g.a,g.b,p,offset),cx=b.x+b.width/2,cy=b.y+b.height/2,nums=[cx,cy,offset[0],offset[1],rotation].map(v=>Number(v.toFixed(6))),transform="rotate("+nums[4]+" "+nums[0]+" "+nums[1]+") translate("+nums[2]+" "+nums[3]+")";
   return {z:mix(g.rankA,g.rankB,p),svg:'<path id="vf-morph-'+g.clip.id+'" data-vf-label="Matched path '+g.clip.id+'" d="'+q.d+'" fill="'+q.fill+'" transform="'+transform+'"/>'};}).sort((a,b)=>a.z-b.z);
  return {svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' '+height+'"><title>Editable matched contour frame — excludes raster mappings and unmapped artwork</title>'+shapes.map(s=>s.svg).join("")+'</svg>',count:nativeCount,total:groups.length};
 }
 const mappingModes=Object.freeze(Object.fromEntries(groups.map(g=>[g.clip.id,g.vector?(g.clip.interpolation==="aligned-contour"?"aligned contour":"native path"):"raster silhouette"])));
 return Object.freeze({nativeCount,mappingModes,editableFrame,durationMs:plan.durationMs,fps:plan.fps,width,height,dispose(){disposed=true;scratch.width=scratch.height=1;},render(out,ms){
  check(!disposed&&Number.isFinite(ms)&&ms>=0&&ms<=plan.durationMs,"Invalid Transform render time");
  check(out.width>0&&out.height>0&&out.width*out.height<=16000000,"Invalid Transform canvas");
  const ctx=out.getContext("2d"),fit=containFit({width,height},out.width,out.height);
  ctx.save();try{
   ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,out.width,out.height);ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";
   ctx.translate(fit.x,fit.y);ctx.scale(fit.scale,fit.scale);ctx.beginPath();ctx.rect(0,0,width,height);ctx.clip();
   // Endpoints use the full original registered artwork, not a resized morph field.
   if(ms<=earliest){draw(ctx,sourceSession,S.objects.filter(o=>o.kind==="layer").map(o=>o.id),fitS);return;}
   if(ms>=latest){draw(ctx,targetSession,T.objects.filter(o=>o.kind==="layer").map(o=>o.id),fitT);return;}
   const global=Math.max(0,Math.min(1,(ms-first)/(last-first))),fade=global*global*(3-2*global),items=[];
   for(const [i,session,fit,alpha,layers] of [[0,sourceSession,fitS,1-fade,leftoverS],[1,targetSession,fitT,fade,leftoverT]]){
    for(const o of layers){const event=eventMaps[i].get(o.id);
     if(event)items.push({z:o.z,paint:()=>drawEvent(ctx,session,o,fit,event,ms)});
     else if(alpha>0)items.push({z:o.z,paint:()=>draw(ctx,session,[o.id],fit,alpha)});
    }
   }
   for(const g of groups){
    const {progress:p,offset,rotation}=sampleTransformClip(g.clip,ms);
    items.push({z:mix(g.rankA,g.rankB,p),paint(){
     if(p===0){draw(ctx,sourceSession,g.clip.sourceIds,fitS);return;}
     if(p===1){draw(ctx,targetSession,g.clip.targetIds,fitT);return;}
     const b=interpolatedBounds(g.a,g.b,p,offset),cx=b.x+b.width/2,cy=b.y+b.height/2;
     if(g.vector){const q=g.vector.sample(p);ctx.save();try{ctx.translate(cx,cy);ctx.rotate(rotation*Math.PI/180);ctx.translate(-cx+offset[0],-cy+offset[1]);ctx.fillStyle=q.fill;ctx.fill(new Path2D(q.d));}finally{ctx.restore();}return;}
     const r=g.engine.render(p);scratchCtx.putImageData(new ImageData(r.data,r.width,r.height),0,0);
     ctx.save();try{ctx.translate(cx,cy);ctx.rotate(rotation*Math.PI/180);ctx.drawImage(scratch,-b.width/2,-b.height/2,b.width,b.height);}finally{ctx.restore();}
    }});
   }
   items.sort((a,b)=>a.z-b.z);for(const item of items)item.paint();
  }finally{ctx.restore();}
 }});
}
