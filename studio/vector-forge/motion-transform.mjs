// Motion Transform M01/M02: local raster morph kernel and separate source-bound plan. No DOM, network or dependencies.
const MORPH_MAX_EDGE=512;
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const clamp=v=>Math.max(0,Math.min(1,v));
function raster(raw){
 check(raw&&Number.isInteger(raw.width)&&Number.isInteger(raw.height)&&raw.width>0&&raw.height>0&&raw.width<=MORPH_MAX_EDGE&&raw.height<=MORPH_MAX_EDGE&&raw.data instanceof Uint8ClampedArray&&raw.data.length===raw.width*raw.height*4,"Invalid or oversized morph raster");
 return {width:raw.width,height:raw.height,data:new Uint8ClampedArray(raw.data)};
}
function edt1(f,n,d,nearest,v,z){
 let k=-1;
 for(let q=0;q<n;q++){
  if(!Number.isFinite(f[q]))continue;
  if(k<0){v[++k]=q;z[k]=-Infinity;z[k+1]=Infinity;continue;}
  let s;
  for(;;){const p=v[k];s=((f[q]+q*q)-(f[p]+p*p))/(2*(q-p));if(s>z[k])break;if(--k<0)break;}
  if(k<0){v[++k]=q;z[k]=-Infinity;z[k+1]=Infinity;}
  else{v[++k]=q;z[k]=s;z[k+1]=Infinity;}
 }
 if(k<0){for(let q=0;q<n;q++){d[q]=Infinity;nearest[q]=-1;}return;}
 let j=0;for(let q=0;q<n;q++){while(j<k&&z[j+1]<q)j++;const p=v[j];d[q]=(q-p)*(q-p)+f[p];nearest[q]=p;}
}
export function distanceTransform(mask,w,h){
 check(mask instanceof Uint8Array&&Number.isInteger(w)&&Number.isInteger(h)&&w>0&&h>0&&w<=MORPH_MAX_EDGE+2&&h<=MORPH_MAX_EDGE+2&&mask.length===w*h,"Invalid distance mask");
 const n=Math.max(w,h),f=new Float64Array(n),d=new Float64Array(n),nearest=new Int32Array(n),v=new Int32Array(n),z=new Float64Array(n+1);
 const vertical=new Float64Array(w*h),vy=new Int32Array(w*h),distance=new Float64Array(w*h),indices=new Int32Array(w*h);
 for(let x=0;x<w;x++){
  for(let y=0;y<h;y++)f[y]=mask[y*w+x]?0:Infinity;
  edt1(f,h,d,nearest,v,z);
  for(let y=0;y<h;y++){vertical[y*w+x]=d[y];vy[y*w+x]=nearest[y];}
 }
 for(let y=0;y<h;y++){
  for(let x=0;x<w;x++)f[x]=vertical[y*w+x];
  edt1(f,w,d,nearest,v,z);
  for(let x=0;x<w;x++){const p=y*w+x,ix=nearest[x];distance[p]=d[x];indices[p]=ix<0?-1:vy[y*w+ix]*w+ix;}
 }
 return {distance,indices};
}

export function prepareSilhouette(input){
 const {width:w,height:h,data}=raster(input),pw=w+2,ph=h+2,mask=new Uint8Array(pw*ph);let visible=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=y*w+x;if(data[p*4+3]>=128){mask[(y+1)*pw+x+1]=1;visible++;}}
 check(visible>0,"Morph component has no opaque silhouette");
 const inside=distanceTransform(mask,pw,ph),outside=distanceTransform(Uint8Array.from(mask,x=>1-x),pw,ph),field=new Float32Array(w*h),rgb=new Uint8ClampedArray(w*h*3);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const p=y*w+x,q=(y+1)*pw+x+1,ix=inside.indices[q],j=(Math.floor(ix/pw)-1)*w+(ix%pw-1);
  field[p]=mask[q]?Math.sqrt(outside.distance[q])-.5:.5-Math.sqrt(inside.distance[q]);
  for(let c=0;c<3;c++)rgb[p*3+c]=data[j*4+c];
 }
 return {field,rgb};
}

export function compileMorph(source,target){
 const s=raster(source),d=raster(target);check(s.width===d.width&&s.height===d.height,"Normalize both components to the same grid first");
 const A=prepareSilhouette(s),B=prepareSilhouette(d),{width,height}=s;
 return Object.freeze({width,height,render(t){
  check(typeof t==="number"&&Number.isFinite(t)&&t>=0&&t<=1,"Invalid morph progress");
  if(t===0)return raster(s);if(t===1)return raster(d);
  const data=new Uint8ClampedArray(width*height*4);
  for(let p=0;p<width*height;p++){const q=p*4,j=p*3,dist=A.field[p]+(B.field[p]-A.field[p])*t;
   data[q+3]=255*clamp(dist+.5);
   for(let c=0;c<3;c++)data[q+c]=A.rgb[j+c]+(B.rgb[j+c]-A.rgb[j+c])*t;
  }
  return {width,height,data};
 }});
}

export const TRANSFORM_EFFECTS=Object.freeze(["fade","slide","wipe-right","wipe-left","wipe-down","wipe-up"]);
function validateTransformEvents(events,durationMs,known,used,clipIds){
 check(Array.isArray(events)&&events.length<=128,"Transformation event budget exceeded");
 const ids=new Set(clipIds),owners=[new Set(used[0]),new Set(used[1])];
 for(const e of events){
  check(e&&typeof e==="object"&&!Array.isArray(e)&&Object.keys(e).length===8&&["id","side","layerId","startMs","endMs","effect","ease","offset"].every(k=>Object.hasOwn(e,k)),"Invalid transformation event");
  check(typeof e.id==="string"&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,95}$/.test(e.id)&&!ids.has(e.id),"Duplicate or invalid event ID");
  check(e.side==="source"||e.side==="target","Invalid event side");const i=e.side==="source"?0:1;
  check(typeof e.layerId==="string"&&known[i].has(e.layerId)&&!owners[i].has(e.layerId),"Layer already mapped or assigned an event");
  check(Number.isInteger(e.startMs)&&Number.isInteger(e.endMs)&&e.startMs>=0&&e.endMs>e.startMs&&e.endMs<=durationMs,"Invalid event timing");
  check(TRANSFORM_EFFECTS.includes(e.effect)&&["linear","smooth"].includes(e.ease),"Invalid event effect");
  check(Array.isArray(e.offset)&&e.offset.length===2&&e.offset.every(v=>typeof v==="number"&&Number.isFinite(v)&&Math.abs(v)<=100000),"Invalid event offset");
  ids.add(e.id);owners[i].add(e.layerId);
 }
}
export function sampleTransformEvent(event,ms){
 check(typeof ms==="number"&&Number.isFinite(ms),"Invalid transformation event time");
 const q=clamp((ms-event.startMs)/(event.endMs-event.startMs)),p=event.ease==="smooth"?q*q*(3-2*q):q;
 const visible=event.side==="source"?1-p:p;
 return {visible,opacity:event.effect.startsWith("wipe-")?1:visible,offset:event.effect==="slide"?event.offset.map(v=>v*(1-visible)):[0,0]};
}

export function validateTransformPlan(raw,sourceScene,targetScene){
 const obj=(v,keys)=>v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
 const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
 const num=(v,min,max)=>typeof v==="number"&&Number.isFinite(v)&&v>=min&&v<=max;
 const id=v=>typeof v==="string"&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,95}$/.test(v);
 const identity=(actual,expected)=>obj(actual,["artworkSHA256","manifestSHA256","width","height"])&&["artworkSHA256","manifestSHA256"].every(k=>typeof actual[k]==="string"&&/^[a-f0-9]{64}$/.test(actual[k])&&actual[k]===expected?.[k])&&["width","height"].every(k=>int(actual[k],1,16384)&&actual[k]===expected?.[k])&&actual.width*actual.height<=16000000;
 check([1,2].includes(raw?.version)&&obj(raw,["format","version","source","target","durationMs","fps","clips",...(raw.version===2?["events"]:[])])&&raw.format==="inklith.motion-transform","Unsupported transformation plan");
 check(identity(raw.source,sourceScene?.source)&&identity(raw.target,targetScene?.source),"Transformation artwork snapshot mismatch");
 check(int(raw.durationMs,1,30000)&&int(raw.fps,1,60)&&Array.isArray(raw.clips)&&raw.clips.length>0&&raw.clips.length<=16,"Transformation budget exceeded");
 const known=[sourceScene,targetScene].map(s=>new Set(s.objects.filter(o=>o.kind==="layer").map(o=>o.id))),used=[new Set(),new Set()],clipIds=new Set();
 for(const c of raw.clips){
  check(obj(c,["id","sourceIds","targetIds","startMs","endMs","ease","arc","rotation"])&&id(c.id)&&!clipIds.has(c.id),"Invalid or duplicate transformation clip");clipIds.add(c.id);
  for(const [i,k] of ["sourceIds","targetIds"].entries()){
   check(Array.isArray(c[k])&&c[k].length>0&&c[k].length<=64,"Invalid component group");
   for(const v of c[k]){check(id(v)&&known[i].has(v)&&!used[i].has(v),"Unknown or multiply mapped layer");used[i].add(v);}
  }
  check(int(c.startMs,0,raw.durationMs-1)&&int(c.endMs,c.startMs+1,raw.durationMs)&&["linear","smooth"].includes(c.ease),"Invalid transformation timing");
  check(Array.isArray(c.arc)&&c.arc.length===2&&c.arc.every(v=>num(v,-100000,100000))&&num(c.rotation,-360,360),"Invalid transformation movement");
 }
 if(raw.version===2)validateTransformEvents(raw.events,raw.durationMs,known,used,clipIds);
 return JSON.parse(JSON.stringify(raw));
}

export function sampleTransformClip(clip,ms){
 check(typeof ms==="number"&&Number.isFinite(ms),"Invalid transformation time");
 const q=clamp((ms-clip.startMs)/(clip.endMs-clip.startMs)),p=clip.ease==="smooth"?q*q*(3-2*q):q,s=p===0||p===1?0:Math.sin(Math.PI*p);
 return {progress:p,offset:[clip.arc[0]*s,clip.arc[1]*s],rotation:clip.rotation*s};
}
