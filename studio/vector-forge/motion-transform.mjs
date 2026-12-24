import {normalizePathData} from "./svg-path.mjs";
import {artworkOutlineSample,normalizeProfile} from "./procedural-geometry-core.mjs";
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
 check([1,2,3].includes(raw?.version)&&obj(raw,["format","version","source","target","durationMs","fps","clips",...(raw.version>=2?["events"]:[])])&&raw.format==="inklith.motion-transform","Unsupported transformation plan");
 check(identity(raw.source,sourceScene?.source)&&identity(raw.target,targetScene?.source),"Transformation artwork snapshot mismatch");
 check(int(raw.durationMs,1,30000)&&int(raw.fps,1,60)&&Array.isArray(raw.clips)&&raw.clips.length>0&&raw.clips.length<=16,"Transformation budget exceeded");
 const known=[sourceScene,targetScene].map(s=>new Set(s.objects.filter(o=>o.kind==="layer").map(o=>o.id))),used=[new Set(),new Set()],clipIds=new Set();
 for(const c of raw.clips){
  check(obj(c,["id","sourceIds","targetIds","startMs","endMs","ease","arc","rotation",...(raw.version===3?["interpolation"]:[])])&&(raw.version!==3||["raster","native-when-compatible","aligned-contour"].includes(c.interpolation))&&id(c.id)&&!clipIds.has(c.id),"Invalid or duplicate transformation clip");clipIds.add(c.id);
  for(const [i,k] of ["sourceIds","targetIds"].entries()){
   check(Array.isArray(c[k])&&c[k].length>0&&c[k].length<=64,"Invalid component group");
   for(const v of c[k]){check(id(v)&&known[i].has(v)&&!used[i].has(v),"Unknown or multiply mapped layer");used[i].add(v);}
  }
  check(int(c.startMs,0,raw.durationMs-1)&&int(c.endMs,c.startMs+1,raw.durationMs)&&["linear","smooth"].includes(c.ease),"Invalid transformation timing");
  check(Array.isArray(c.arc)&&c.arc.length===2&&c.arc.every(v=>num(v,-100000,100000))&&num(c.rotation,-360,360),"Invalid transformation movement");
 }
 if(raw.version>=2)validateTransformEvents(raw.events,raw.durationMs,known,used,clipIds);
 return JSON.parse(JSON.stringify(raw));
}

export function sampleTransformClip(clip,ms){
 check(typeof ms==="number"&&Number.isFinite(ms),"Invalid transformation time");
 const q=clamp((ms-clip.startMs)/(clip.endMs-clip.startMs)),p=clip.ease==="smooth"?q*q*(3-2*q):q,s=p===0||p===1?0:Math.sin(Math.PI*p);
 return {progress:p,offset:[clip.arc[0]*s,clip.arc[1]*s],rotation:clip.rotation*s};
}

// Reviewed correspondence between independently verified packages. Names are
// display-only; only exact registered Illustration object AND region identities
// may propose a pairing. No inferred pairing or automatic plan mutation.
export function suggestTransformCorrespondence(sourceScene,targetScene,sourceFamilies,targetFamilies,plan=null){
 const S=sourceScene,T=targetScene,scenes=[S,T],families=[sourceFamilies,targetFamilies];
 check(families.every(Array.isArray)&&families.every(x=>x.length<=256),"Correspondence scope exceeds budget");
 const used=[new Set(),new Set()];
 for(const clip of plan?.clips||[]){for(const id of clip.sourceIds)used[0].add(id);for(const id of clip.targetIds)used[1].add(id);}
 for(const event of plan?.events||[])used[event.side==="source"?0:1].add(event.layerId);
 const rows=families.map((groups,i)=>{
  const known=new Set(scenes[i].objects.filter(o=>o.kind==="layer").map(o=>o.id)),map=new Map(),ambiguous=new Set(),seen=new Set();
  for(const g of groups){
   if(!/^soi-[\w-]{1,100}$/.test(g?.objectId||"")||!Array.isArray(g.members)||g.members.length!==g.count||g.count<1||g.count>256)continue;
   for(const m of g.members){
    if(!known.has(m.id)||!/^vf-[\w-]{1,150}$/.test(m.region||""))continue;
    const key=g.objectId+"/"+m.region;if(map.has(key)||seen.has(m.id)){ambiguous.add(key);for(const [k,r] of map)if(r.id===m.id)ambiguous.add(k);}
    seen.add(m.id);map.set(key,{id:m.id,objectId:g.objectId,region:m.region,name:g.name||g.objectId});
   }
  }
  for(const key of ambiguous)map.delete(key);
  return map;
 });
 const candidates=[],whole=new Set(),byObject=families.map(groups=>{
  const counts=new Map();for(const g of groups)counts.set(g?.objectId,(counts.get(g?.objectId)||0)+1);return new Map(groups.filter(g=>counts.get(g?.objectId)===1).map(g=>[g.objectId,g]));
 });
 const complete=(g,map,scene,usedIds)=>{
  if(!g||!Array.isArray(g.members)||g.members.length!==g.count||!g.count||g.count>64||g.members.some(m=>map.get(g.objectId+"/"+m.region)?.id!==m.id||usedIds.has(m.id)))return null;
  const ids=new Set(g.members.map(m=>m.id)),indices=scene.objects.flatMap((o,i)=>ids.has(o.id)?[i]:[]);
  return indices.length===ids.size&&indices.length&&indices.at(-1)-indices[0]+1===indices.length?indices.map(i=>scene.objects[i].id):null;
 };
 // An unchanged exact object identity can support an explicit whole-object
 // one-to-many mapping when its complete direct member set changed.
 // Noncontiguous, incomplete or already mapped families remain unresolved.
 for(const [objectId,a] of byObject[0]){
  const b=byObject[1].get(objectId);if(!a||!b||!Array.isArray(a.members)||!Array.isArray(b.members))continue;
  const aRegions=a.members.map(m=>m.region).sort(),bRegions=b.members.map(m=>m.region).sort();
  if(JSON.stringify(aRegions)===JSON.stringify(bRegions))continue;
  const sourceIds=complete(a,rows[0],S,used[0]),targetIds=complete(b,rows[1],T,used[1]);if(!sourceIds||!targetIds)continue;
  whole.add(objectId);candidates.push({key:"object/"+objectId,sourceIds,targetIds,name:a.name,targetName:b.name,region:objectId,mode:"whole-object"});
 }
 for(const [key,a] of rows[0]){const b=rows[1].get(key);if(b&&!whole.has(a.objectId)&&!used[0].has(a.id)&&!used[1].has(b.id))candidates.push({key,sourceId:a.id,targetId:b.id,sourceIds:[a.id],targetIds:[b.id],name:a.name,targetName:b.name,region:a.region,mode:"exact-region"});}
 const remaining=Math.max(0,16-(plan?.clips?.length||0)),matched=[new Set(candidates.flatMap(c=>c.sourceIds)),new Set(candidates.flatMap(c=>c.targetIds))];
 return {candidates,remaining,unmatchedSource:sourceScene.objects.filter(o=>o.kind==="layer"&&!used[0].has(o.id)&&!matched[0].has(o.id)).length,unmatchedTarget:targetScene.objects.filter(o=>o.kind==="layer"&&!used[1].has(o.id)&&!matched[1].has(o.id)).length};
}

export function applyTransformCorrespondence(current,sourceScene,targetScene,review,keys,{durationMs,startMs,endMs}){
 check(Array.isArray(keys)&&keys.length>0&&new Set(keys).size===keys.length&&keys.length<=review.remaining,"Choose reviewed matches within the mapping budget");
 const byKey=new Map(review.candidates.map(c=>[c.key,c])),clips=(current?.clips||[]).map(c=>({...c,interpolation:c.interpolation||"raster"})),events=current?.events||[],reserved=new Set([...clips,...events].map(c=>c.id));
 for(const key of keys){const c=byKey.get(key);check(c,"Correspondence changed; review again");let id="semantic-"+(clips.length+1);while(reserved.has(id))id+="x";reserved.add(id);clips.push({id,sourceIds:[...c.sourceIds],targetIds:[...c.targetIds],startMs,endMs,ease:"smooth",arc:[0,0],rotation:0,interpolation:"native-when-compatible"});}
 return validateTransformPlan({format:"inklith.motion-transform",version:3,source:sourceScene.source,target:targetScene.source,durationMs:current?.durationMs??durationMs,fps:current?.fps??30,clips,events},sourceScene,targetScene);
}

// Optional native path interpolation only for a single closed, same-command
// contour. Coordinates are finite, absolute and sampled for simple topology;
// no SVG markup is executed. Everything else uses the established raster SDF.
const nativePaint=/^#[0-9a-f]{6}$/i;
const pathText=commands=>commands.map(([k,...values])=>k+values.map(v=>Number(v.toFixed(6))).join(" ")).join(" ");
export function parseMorphPath(d,color,matrix=[1,0,0,1,0,0]){
 if(typeof d!=="string"||d.length>12000||!nativePaint.test(color)||!Array.isArray(matrix)||matrix.length!==6||!matrix.every(Number.isFinite))return null;
 try{
  const tokens=normalizePathData(d).split(/ (?=[A-Za-z])/),cmds=tokens.map(token=>[token[0],...token.slice(1).trim().split(/ +/).filter(Boolean).map(Number)]);
  if(cmds.length<3||cmds.length>64||cmds[0][0]!=="M"||cmds.at(-1)[0]!=="Z"||cmds.slice(1,-1).some(c=>!["L","Q","C"].includes(c[0])))return null;
  const [a,b,c,e,x,y]=matrix;
  const commands=cmds.map(([k,...v])=>[k,...v.flatMap((_,i)=>i%2?[]:[a*v[i]+c*v[i+1]+x,b*v[i]+e*v[i+1]+y])]);
  if(commands.some(row=>row.slice(1).some(x=>!Number.isFinite(x)||Math.abs(x)>100000)))return null;
  return {commands,color:color.toLowerCase(),d:pathText(commands)};
 }catch{return null;}
}
function topology(d){
 try{const {points,center,span}=artworkOutlineSample({d,matrix:[1,0,0,1,0,0]},{sampleCurves:true}),scale=1/span,p=points.map(v=>v.map((x,i)=>(x-center[i])*scale));normalizeProfile(p);return Math.sign(p.reduce((total,a,i)=>{const b=p[(i+1)%p.length];return total+a[0]*b[1]-b[0]*a[1];},0));}catch{return 0;}
}
export function compileVectorPathMorph(a,b){
 if(!a||!b||a.commands.length!==b.commands.length||a.commands.some((c,i)=>c[0]!==b.commands[i][0]||c.length!==b.commands[i].length))return null;
 const color=(t)=>"#"+[1,3,5].map(i=>Math.round(parseInt(a.color.slice(i,i+2),16)*(1-t)+parseInt(b.color.slice(i,i+2),16)*t).toString(16).padStart(2,"0")).join("");
 const sample=t=>{if(!Number.isFinite(t)||t<0||t>1)throw Error("Invalid vector morph progress");const commands=a.commands.map(([k,...values],i)=>[k,...values.map((v,j)=>v+(b.commands[i][j+1]-v)*t)]);return {d:pathText(commands),fill:color(t)};};
 const orientation=topology(a.d);if(!orientation)return null;
 for(let i=1;i<=8;i++)if(topology(sample(i/8).d)!==orientation)return null;
 return Object.freeze({sample});
}

// Explicit, artist-selected unequal-contour correspondence. Elevate each line
// and quadratic to a cubic, align cyclic starts, then split *both* curves at
// their combined approximate arc-length breakpoints. De Casteljau subdivision
// preserves the original Bézier geometry; only correspondence is estimated.
// No direct source mutation, no implicit change to legacy v3 mappings.
const blendPoint=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const lengthBetween=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function splitCubic(c,t){
 const a=blendPoint(c[0],c[1],t),b=blendPoint(c[1],c[2],t),d=blendPoint(c[2],c[3],t),e=blendPoint(a,b,t),f=blendPoint(b,d,t),g=blendPoint(e,f,t);
 return [[c[0],a,e,g],[g,f,d,c[3]]];
}
function toCubics(path){
 const start=path.commands[0].slice(1),segments=[];let p=start;
 for(const [cmd,...v] of path.commands.slice(1)){
  const q=cmd==="Z"?start:v.slice(-2);
  if(cmd==="Z"&&lengthBetween(p,q)<1e-9)continue;
  const c=cmd==="C"?[p,v.slice(0,2),v.slice(2,4),q]:cmd==="Q"?[p,blendPoint(p,v.slice(0,2),2/3),blendPoint(q,v.slice(0,2),2/3),q]:[p,blendPoint(p,q,1/3),blendPoint(p,q,2/3),q];
  segments.push(c);p=q;
 }
 return segments;
}
function curveTable(cubics){
 const tables=cubics.map(c=>{let last=c[0],sum=0;const lengths=[0];for(let j=1;j<=24;j++){const q=splitCubic(c,j/24)[0][3];sum+=lengthBetween(last,q);lengths.push(sum);last=q;}return {c,lengths,sum};});
 const total=tables.reduce((s,c)=>s+c.sum,0);if(!Number.isFinite(total)||total<1e-8||tables.some(c=>c.sum<total*1e-7))return null;
 let n=0;const knots=[0];for(const t of tables){n+=t.sum/total;knots.push(n);}knots[knots.length-1]=1;
 function parameter(i,u){const t=tables[i],distance=Math.max(0,Math.min(t.sum,(u-knots[i])*total));if(distance<=0)return 0;if(distance>=t.sum)return 1;let j=1;while(j<24&&t.lengths[j]<distance)j++;const d=t.lengths[j]-t.lengths[j-1];return (j-1+(d>0?(distance-t.lengths[j-1])/d:0))/24;}
 function index(u){let i=0;while(i<tables.length-1&&u>=knots[i+1])i++;return i;}
 return {knots,point(u){const i=index(u);return splitCubic(cubics[i],parameter(i,u))[0][3];},section(lo,hi){const i=index((lo+hi)/2),a=parameter(i,lo),b=parameter(i,hi);const left=splitCubic(cubics[i],b)[0];return a===0?left:splitCubic(left,a/b)[1];}};
}
function normalizedSamples(table){
 const points=Array.from({length:32},(_,i)=>table.point(i/32)),center=[0,1].map(k=>points.reduce((s,p)=>s+p[k],0)/points.length);
 const radius=Math.sqrt(points.reduce((s,p)=>s+lengthBetween(p,center)**2,0)/points.length);
 return points.map(p=>p.map((v,k)=>(v-center[k])/radius));
}
export function compileAlignedVectorMorph(a,b){
 if(!a||!b)return null;
 const orientation=topology(a.d),targetOrientation=topology(b.d);if(!orientation||!targetOrientation)return null;
 const A=toCubics(a);let B=toCubics(b);if(!A.length||!B.length||A.length+B.length>60)return null;
 if(targetOrientation!==orientation)B=B.slice().reverse().map(c=>c.slice().reverse());
 const sa=curveTable(A);if(!sa)return null;const reference=normalizedSamples(sa),candidates=[];
 for(let phase=0;phase<B.length;phase++){
  const sb=curveTable(B.slice(phase).concat(B.slice(0,phase)));if(!sb)continue;
  const comparison=normalizedSamples(sb),cost=reference.reduce((sum,p,i)=>sum+lengthBetween(p,comparison[i])**2,0);
  candidates.push({sb,cost,phase});
 }
 candidates.sort((x,y)=>x.cost-y.cost||x.phase-y.phase);
 const color=t=>"#"+[1,3,5].map(i=>Math.round(parseInt(a.color.slice(i,i+2),16)*(1-t)+parseInt(b.color.slice(i,i+2),16)*t).toString(16).padStart(2,"0")).join("");
 // Try at most three plausible alignments. Test sampled intermediate geometry
 // using the existing bounded adaptive contour intersection check.
 for(const {sb} of candidates.slice(0,3)){
  const knots=[...sa.knots,...sb.knots].sort((x,y)=>x-y).filter((v,i,l)=>!i||v-l[i-1]>1e-10);knots[knots.length-1]=1;
  const pairs=knots.slice(1).map((hi,i)=>[sa.section(knots[i],hi),sb.section(knots[i],hi)]);
  function sample(t){
   check(Number.isFinite(t)&&t>=0&&t<=1,"Invalid vector morph progress");
   if(t===0)return {d:a.d,fill:a.color};if(t===1)return {d:b.d,fill:b.color};
   const curves=pairs.map(([p,q])=>p.map((v,i)=>blendPoint(v,q[i],t))),commands=[["M",...curves[0][0]],...curves.map(c=>["C",...c.slice(1).flat()]),["Z"]];
   return {d:pathText(commands),fill:color(t)};
  }
  let valid=true;for(let i=1;i<32;i++){if(topology(sample(i/32).d)!==orientation){valid=false;break;}}
  if(valid)return Object.freeze({sample});
 }
 return null;
}
