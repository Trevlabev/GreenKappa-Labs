import {smoothSemanticFamily} from "./semantic-solids.mjs";
import {geometryFaceColor} from "./procedural-geometry-core.mjs";
// Native glTF node animation from the existing validated, editable assembly.
// No skinning or inferred joints; sampled transform tracks preserve source pivots.
import {evaluateFramedJSON,exportAssembly,rotate} from "./frames.mjs";
import {poseAssembly,pivotTowardParentMesh} from "./pivot-pose.mjs";
const check=(v,m)=>{if(!v)throw RangeError(m);};
export const GEOMETRY_TIMING=Object.freeze(["linear","smooth","accelerate","decelerate"]);
export function geometryTimingFraction(mode="linear",fraction){
 const x=Math.max(0,Math.min(1,fraction));check(Number.isFinite(fraction)&&GEOMETRY_TIMING.includes(mode),"Invalid timing curve.");
 return mode==="smooth"?x*x*(3-2*x):mode==="accelerate"?x*x:mode==="decelerate"?1-(1-x)*(1-x):x;
}
export function validateGeometryMotion(recipe,animation){
 const rest=evaluateFramedJSON(JSON.stringify(recipe));check(rest.vertices<=12000&&rest.faces<=24000,"Assembly exceeds animation preview budget.");
 const duration=animation?.duration,tracks=animation?.tracks,ids=new Set(rest.nodes.map(n=>n.id)),seen=new Set();
 check(Number.isFinite(duration)&&duration>=.25&&duration<=12&&Array.isArray(tracks)&&tracks.length>0&&tracks.length<=12,"Choose 1–12 tracks and a duration of .25–12 seconds.");
 for(const t of tracks){
  check(ids.has(t?.partId)&&!seen.has(t.partId)&&["x","y","z"].includes(t.axis)&&Array.isArray(t.keys)&&t.keys.length>=2&&t.keys.length<=16,"Invalid track identity, axis or key count.");seen.add(t.partId);
  check(t.interpolation===undefined||GEOMETRY_TIMING.includes(t.interpolation),"Unsupported animation timing curve.");
  check(t.keys[0].time===0&&t.keys.at(-1).time===duration,"Keys must start at zero and finish at the clip duration.");
  for(let i=0;i<t.keys.length;i++){const k=t.keys[i];check(Number.isFinite(k.time)&&k.time>=0&&k.time<=duration&&(!i||k.time>t.keys[i-1].time)&&Number.isFinite(k.degrees)&&Math.abs(k.degrees)<=180,"Invalid animation key.");}
 }
 return {rest,animation:structuredClone(animation)};
}
export function geometryMotionPose(rest,animation,time){
 const rotations=new Map();
 for(const track of animation.tracks){const keys=track.keys,t=Math.max(0,Math.min(animation.duration,time));let i=keys.findIndex(k=>k.time>=t);if(i<1)i=1;const a=keys[i-1],b=keys[i],f=geometryTimingFraction(track.interpolation,(t-a.time)/(b.time-a.time)),deg=a.degrees+(b.degrees-a.degrees)*f,angle=deg*Math.PI/360,q=[0,0,0,Math.cos(angle)];q[["x","y","z"].indexOf(track.axis)]=Math.sin(angle);rotations.set(track.partId,q);}
 return poseAssembly(rest,rotations);
}
export function geometryMotionPreview(asset,{highlight=null}={}){
 const positions=[],faces=[],faceMaterials=[],faceSmooth=[],vertexColors=[],vertexUVs=[],faceTextures=[];
 for(const part of asset.nodes){const off=positions.length,tint=c=>!highlight?c:part.id===highlight?c.map((v,i)=>i<3?v*.38+[1,.66,.18][i]*.62:v):c.map((v,i)=>i<3?v*.31:v);for(const [k,p] of part.asset.mesh.positions.entries()){positions.push(rotate(part.worldRotation,p).map((v,i)=>v+part.worldTranslation[i]));vertexColors.push(tint(part.asset.mesh.vertexColors?.[k]??part.asset.recipe.material.slice(0,3)));vertexUVs.push(part.asset.mesh.vertexUVs?.[k]??[0,0]);}for(const f of part.asset.mesh.faces){faces.push(f.map(i=>i+off));faceMaterials.push(tint(geometryFaceColor(part.asset,f)));faceTextures.push(highlight?null:part.asset.recipe.parameters?.projectedField??null);faceSmooth.push(["artwork-rounded-volume","artwork-inflated-volume","artwork-axial-volume"].includes(part.asset.recipe.family)||smoothSemanticFamily(part.asset.recipe.family)||part.asset.mesh.smooth===true);}}
 return {mesh:{positions,faces,faceMaterials,faceSmooth,vertexColors,vertexUVs,faceTextures,artworkCamera:asset.nodes.some(n=>n.asset.recipe.parameters?.projectedField)},recipe:{id:asset.id,family:"linked-assembly"},report:{partCount:asset.nodes.length,vertexCount:positions.length,faceCount:faces.length}};
}
export function geometryMotionEnvelope(recipe,animation){validateGeometryMotion(recipe,animation);return {format:"inklith.geometry-motion",version:1,id:recipe.id+"-motion",recipe,animation};}
export function exportGeometryMotion(recipe,animation){
 const {rest}=validateGeometryMotion(recipe,animation),base=exportAssembly(rest),dv=new DataView(base.buffer,base.byteOffset,base.byteLength),jsonLength=dv.getUint32(12,true),json=JSON.parse(new TextDecoder().decode(base.subarray(20,20+jsonLength))),original=base.subarray(28+jsonLength);
 const count=Math.ceil(animation.duration*24)+1,grid=Array.from({length:count},(_,i)=>animation.duration*i/(count-1));
 // Curved timing is sampled from precisely the same evaluator as preview.
 // Include exact authored boundaries, even for off-grid key times, while
 // retaining previous linear-only exports byte-for-byte.
 const times=animation.tracks.some(t=>t.interpolation&&t.interpolation!=="linear")?[...new Set([...grid,...animation.tracks.flatMap(t=>t.keys.map(k=>k.time))])].sort((a,b)=>a-b).filter((t,i,all)=>i===0||Math.fround(t)>Math.fround(all[i-1])):grid,append=[original];let offset=original.length;
 function accessor(values,type,components,range=false){const array=new Float32Array(values),bytes=new Uint8Array(array.length*4),d=new DataView(bytes.buffer);for(let i=0;i<array.length;i++)d.setFloat32(i*4,array[i],true);const bv=json.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length})-1;offset+=bytes.length;append.push(bytes);return json.accessors.push({bufferView:bv,componentType:5126,count:array.length/components,type,...(range?{min:[array[0]],max:[array.at(-1)]}:{})})-1;}
 const time=accessor(times,"SCALAR",1,true),poses=times.map(t=>geometryMotionPose(rest,animation,t)),samplers=[],channels=[];
 for(const track of animation.tracks){const node=rest.nodes.findIndex(n=>n.id===track.partId),rotations=[],translations=[];let prior=null;
  for(const pose of poses){const n=pose.nodes[node];let q=n.rotation;if(prior&&q.reduce((sum,x,i)=>sum+x*prior[i],0)<0)q=q.map(x=>-x);prior=q;rotations.push(...q);translations.push(...n.translation);}
  for(const [path,values,type,components] of [["rotation",rotations,"VEC4",4],["translation",translations,"VEC3",3]]){const output=accessor(values,type,components),sampler=samplers.push({input:time,output,interpolation:"LINEAR"})-1;channels.push({sampler,target:{node,path}});}
 }
 json.animations=[{name:"INKLITH authored part motion",samplers,channels,extras:{source:"artist-authored local pivot tracks",samplingFPS:24}}];json.buffers[0].byteLength=offset;
 const j=new TextEncoder().encode(JSON.stringify(json)),len=Math.ceil(j.length/4)*4,out=new Uint8Array(28+len+offset),view=new DataView(out.buffer);[0x46546c67,2,out.length,len,0x4e4f534a].forEach((v,i)=>view.setUint32(i*4,v,true));out.fill(32,20,20+len);out.set(j,20);view.setUint32(20+len,offset,true);view.setUint32(24+len,0x004e4942,true);let pos=28+len;for(const bytes of append){out.set(bytes,pos);pos+=bytes.length;}check(out.length<=8_000_000,"Animated GLB exceeds export limit.");return out;
}

// Project study editing uses the same validated recipe/track contract as the
// Illustration preview, Motion renderer and native GLB exporter.
// A reusable, artist-targeted cascade of exact existing rigid-joint tracks.
// Input order explicitly controls overlap; no inferred skeleton, pivot rewrite,
// destructive overwrite, geometry mutation or implicit motion parent.
export function staggeredGeometryGesture(recipe,animation,{partIds,axis="z",amplitude=24,overlap=.22,style="organic",replace=false}={}){
 const rest=evaluateFramedJSON(JSON.stringify(recipe)),ids=new Set(rest.nodes.map(n=>n.id));
 check(Array.isArray(partIds)&&partIds.length>=2&&partIds.length<=12&&new Set(partIds).size===partIds.length&&partIds.every(id=>ids.has(id)),"Choose 2–12 distinct existing parts in gesture order.");
 check(["x","y","z"].includes(axis)&&["organic","mechanical","hierarchical-sway"].includes(style)&&Number.isFinite(amplitude)&&Math.abs(amplitude)>=5&&Math.abs(amplitude)<=75&&Number.isFinite(overlap)&&overlap>=0&&overlap<=.5,"Choose a supported gesture axis, style, range and stagger.");
 check(Number.isFinite(animation?.duration)&&animation.duration>=.25&&animation.duration<=12&&Array.isArray(animation.tracks),"Invalid clip.");
 // Only neutral placeholder tracks may be replaced without explicit approval.
 const animated=animation.tracks.filter(t=>partIds.includes(t.partId)&&t.keys.some(k=>k.degrees!==0));
 check(replace===true||animated.length===0,"Selected parts already contain motion. Confirm replacing those tracks, or choose unanimated parts.");
 const duration=animation.duration,tracks=animation.tracks.filter(t=>!partIds.includes(t.partId)).map(t=>structuredClone(t));
 check(tracks.length+partIds.length<=12,"Gesture exceeds the 12-track animation budget.");
 const parents=new Map(rest.nodes.map(n=>[n.id,n.parent])),selected=new Set(partIds);
 function selectedDepth(id){let depth=0;for(let p=parents.get(id);p;p=parents.get(p))if(selected.has(p))depth++;return depth;}
 for(const [i,partId] of partIds.entries()){
  if(style==="hierarchical-sway"){
   // A smooth closed wind impulse in the actual authored hierarchy. Parent
   // motion carries children; selected descendants add smaller local sway
   // with delayed phase instead of duplicating their parent's full amplitude.
   const depth=selectedDepth(partId),delay=Math.min(.5,overlap*i/(partIds.length-1)+depth*.08),angle=amplitude*Math.pow(.58,depth);
   const keys=Array.from({length:13},(_,k)=>{const f=k/12,envelope=Math.sin(Math.PI*f)**2;return {time:k===12?duration:Number((duration*f).toFixed(7)),degrees:k===0||k===12?0:Number((angle*envelope*Math.sin((f*1.65-delay)*Math.PI*2)).toFixed(5))};});
   tracks.push({partId,axis,interpolation:"smooth",keys});continue;
  }
  const delay=overlap*i/(partIds.length-1),span=1-delay,phase=f=>Number(((delay+span*f)*duration).toFixed(7)),curve=style==="organic"?[[.15,-.13],[.43,1],[.68,.3],[.83,-.19]]:[[.16,0],[.36,1],[.70,1],[.87,0]];
  const keys=[{time:0,degrees:0}];if(delay>0)keys.push({time:phase(0),degrees:0});
  for(const [f,m] of curve)keys.push({time:phase(f),degrees:Number((amplitude*m).toFixed(5))});keys.push({time:duration,degrees:0});
  tracks.push({partId,axis,interpolation:"smooth",keys});
 }
 return geometryMotionEnvelope(structuredClone(recipe),{duration,tracks});
}
export function openGeometryMotionDraft(data){
 if(data?.format==="inklith.geometry-motion"&&data.version===1){
  return geometryMotionEnvelope(structuredClone(data.recipe),structuredClone(data.animation));
 }
 check(Array.isArray(data?.parts)&&data.parts.length>0,"Choose a supported linked assembly.");
 const recipe=structuredClone(data),rest=evaluateFramedJSON(JSON.stringify(recipe));
 const root=rest.nodes.find(n=>!n.parent);
 check(root,"Linked assembly has no root.");
 return geometryMotionEnvelope(recipe,{duration:2,tracks:[{partId:root.id,axis:"z",keys:[{time:0,degrees:0},{time:2,degrees:0}]}]});
}
export function reviseGeometryMotion(data,{duration=data.animation.duration,track=null,remove=null,rename=null,gesture=null}={}){
 const source=openGeometryMotionDraft(data),old=source.animation;
 if(rename){const part=source.recipe.parts.find(p=>p.id===rename.partId);check(part,"Choose an existing part.");check(typeof rename.label==="string"&&rename.label.trim().length>0&&rename.label.length<=100&&!/[\x00-\x1f\x7f]/.test(rename.label),"Enter a valid part label of 1–100 characters.");part.label=rename.label.trim();}
 check(Number.isFinite(duration)&&duration>=.25&&duration<=12,"Choose a duration of .25–12 seconds.");
 let tracks=old.tracks.map(t=>({...t,keys:t.keys.map((k,i)=>({...k,time:i===0?0:i===t.keys.length-1?duration:k.time/old.duration*duration}))}));
 if(remove!==null){check(tracks.some(t=>t.partId===remove),"Choose an existing track.");tracks=tracks.filter(t=>t.partId!==remove);}
 if(track){const copy=structuredClone(track),index=tracks.findIndex(t=>t.partId===copy.partId);if(index<0)tracks.push(copy);else tracks[index]=copy;}
 return gesture?staggeredGeometryGesture(source.recipe,{duration,tracks},gesture):geometryMotionEnvelope(source.recipe,{duration,tracks});
}


// Artist-selected paired child hinges. This is a bounded authored motion preset,
// not inferred anatomy. Artwork volumes live in the X/Z plane; Z is their
// vertical hinge. Rest geometry remains unchanged.
export function pairedArtworkHinge(recipe,animation,first,second,amplitude=34){
 const rest=evaluateFramedJSON(JSON.stringify(recipe)),a=rest.nodes.find(n=>n.id===first),b=rest.nodes.find(n=>n.id===second);check(a&&b&&a.id!==b.id&&a.parent&&a.parent===b.parent,"Choose two distinct children attached to the same parent.");const parent=rest.nodes.find(n=>n.id===a.parent);
 check([a,b].every(n=>n.asset.recipe.parameters?.projectedField&&Math.abs(n.worldRotation[3])>.999),"Paired artwork motion requires unrotated projected artwork volumes.");
 const x1=a.worldTranslation[0]-parent.worldTranslation[0],x2=b.worldTranslation[0]-parent.worldTranslation[0];check(x1*x2< -1e-10,"Choose opposite left/right child volumes.");
 check(Number.isFinite(amplitude)&&amplitude>=10&&amplitude<=55,"Choose a motion range from 10° to 55°.");const duration=animation.duration;check(Number.isFinite(duration)&&duration>=.25&&duration<=12,"Invalid duration.");
 const source=structuredClone(recipe);for(const n of [a,b])source.parts.find(p=>p.id===n.id).pivot=pivotTowardParentMesh(rest,n.id);
 const keys=sign=>Array.from({length:13},(_,i)=>{const f=i/12,s=Math.sin(2*Math.PI*f),v=s>=0?s:s*.38;return {time:i===12?duration:f*duration,degrees:i===0||i===12?0:Number((sign*amplitude*v).toFixed(4))};});
 const tracks=[...animation.tracks.filter(t=>t.partId!==first&&t.partId!==second),{partId:first,axis:"z",keys:keys(x1<0?1:-1)},{partId:second,axis:"z",keys:keys(x2<0?1:-1)}];const next={duration,tracks},checked=validateGeometryMotion(source,next);
 for(const n of rest.nodes){const moved=checked.rest.nodes.find(x=>x.id===n.id);check(moved.worldTranslation.every((v,i)=>Math.abs(v-n.worldTranslation[i])<1e-6),"Paired hinge would change rest registration; use manual pivots instead.");}
 return {recipe:source,animation:next};
}
