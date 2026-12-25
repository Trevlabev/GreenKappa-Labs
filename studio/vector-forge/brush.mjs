import {interpolateCurve,curvePoints} from "./asset-core-runtime.mjs";
// Brush Forge: sampled alpha deposition, independent of the vector pen.
// All persisted artwork is safe SVG mask geometry; the transient raster is only a preview.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const num=(v,a,b,f)=>Number.isFinite(Number(v))?clamp(Number(v),a,b):f;
export function brushSettings(o={}){
 return {smoothInk:o.smoothInk===true,shapeAssist:o.shapeAssist===true,pressureCurve:o.pressureCurve?curvePoints(o.pressureCurve,0,1):null,size:num(o.size,1,160,24),spacing:num(o.spacing,.06,1,.18),flow:num(o.flow,.01,1,.8),opacity:num(o.opacity,.01,1,1),angle:num(o.angle,-180,180,0),rotation:["fixed","direction","tilt"].includes(o.rotation)?o.rotation:"fixed",pressureSize:o.pressureSize!==false,pressureFlow:o.pressureFlow===true,stabilization:num(o.stabilization,0,.85,.25),grainStrength:num(o.grainStrength,0,1,.55),scatter:num(o.scatter,0,.5,0),rotationJitter:num(o.rotationJitter,0,180,0),taperStart:num(o.taperStart,0,4,0),taperEnd:num(o.taperEnd,0,4,0),taperMin:num(o.taperMin,.08,1,.15),speedSize:num(o.speedSize,-1,1,0),speedFlow:num(o.speedFlow,-1,1,0)};
}
export function brushPreset(name=""){
 const n=String(name).toLowerCase();
 if(n.startsWith("soft-airbrush"))return {spacing:.08,flow:.16,rotation:"fixed",scatter:0,rotationJitter:0};
 if(n.startsWith("dry-ink"))return {spacing:.21,flow:.84,rotation:"direction",scatter:.07,rotationJitter:23};
 if(n.startsWith("stipple"))return {spacing:.34,flow:.88,rotation:"fixed",scatter:.18,rotationJitter:180};
 if(n.startsWith("bristle"))return {spacing:.095,flow:.72,rotation:"direction",scatter:.015,rotationJitter:4};
 if(n.startsWith("calligraphy"))return {spacing:.09,flow:1,rotation:"fixed",scatter:0,rotationJitter:0};
 return {spacing:.08,flow:1,rotation:"fixed",scatter:0,rotationJitter:0};
}
// Artist-facing starter instruments, not additional raw tips or claims about
// physical needles. Existing first-party brushes and shared dab dynamics.
export const TATTOO_BRUSH_PRESETS=Object.freeze([
 {id:"fine-line",name:"Fine liner",tip:"hard-ink-1",description:"Small stabilized pressure-sensitive line",settings:{size:5,spacing:.07,flow:1,opacity:1,stabilization:.55,pressureSize:true,pressureFlow:false}},
 {id:"bold-line",name:"Bold outline",tip:"hard-ink-5",description:"Opaque, steady structural contour",settings:{size:20,spacing:.06,flow:1,opacity:1,stabilization:.42,pressureSize:false,pressureFlow:false}},
 {id:"tapered-ink",name:"Tapered ink",tip:"calligraphy-3",description:"Directional pressure-shaped contour with independent endpoint taper",settings:{taperStart:.65,taperEnd:1.1,size:19,spacing:.08,flow:1,opacity:1,rotation:"direction",stabilization:.32,pressureSize:true,pressureFlow:false}},
 {id:"whip-shade",name:"Whip shading",tip:"dry-ink-4",description:"Textured pressure-sensitive directional fade",settings:{taperStart:.15,taperEnd:1.6,size:36,spacing:.22,flow:.44,opacity:.78,rotation:"direction",scatter:.13,rotationJitter:24,stabilization:.11,pressureSize:true,pressureFlow:true}},
 {id:"soft-shade",name:"Soft shader",tip:"soft-airbrush-4",description:"Low flow continuous tonal build-up",settings:{size:72,spacing:.075,flow:.13,opacity:.68,rotation:"fixed",stabilization:.18,pressureSize:true,pressureFlow:true}},
 {id:"pepper",name:"Pepper stipple",tip:"stipple-4",description:"Separated scattered textured marks",settings:{size:44,spacing:.56,flow:.76,opacity:.83,rotation:"fixed",scatter:.30,rotationJitter:180,stabilization:.12,pressureSize:true,pressureFlow:true}},
 {id:"gray-wash",name:"Grey wash",tip:"soft-airbrush-8",description:"Controlled translucent pigment wash",settings:{size:105,spacing:.10,flow:.07,opacity:.42,rotation:"fixed",stabilization:.22,pressureSize:false,pressureFlow:true}},
 {id:"dry-shade",name:"Dry texture",tip:"bristle-4",description:"Linear textured shader",settings:{size:38,spacing:.12,flow:.65,opacity:.86,rotation:"direction",scatter:.025,rotationJitter:7,stabilization:.15,pressureSize:true,pressureFlow:false}}
].map(x=>Object.freeze({...x,settings:Object.freeze(brushSettings(x.settings))})));
export function stampAlpha(tip,grain,strength=.55){
 const n=tip?.kind==="brush"?tip.size:32,alpha=new Uint8ClampedArray(n*n);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const radius=Math.hypot((x+.5)/n-.5,(y+.5)/n-.5)*2;
  const value=tip?.kind==="brush"?tip.values[y*n+x]:255*clamp((1-radius)*n/2,0,1);
  const g=grain?.kind==="grain"?grain.values[Math.floor(y*grain.size/n)*grain.size+Math.floor(x*grain.size/n)]/255:1;
  alpha[y*n+x]=Math.round(value*(1-clamp(strength,0,1)*(1-g)));
 }return {size:n,alpha};
}
const point=p=>({x:Number(p.x),y:Number(p.y),p:num(p.p,0,1,.5),tiltX:num(p.tiltX,-90,90,0),tiltY:num(p.tiltY,-90,90,0),t:Number.isFinite(p.t)?p.t:null});
const lerp=(a,b,t)=>a+(b-a)*t;
export function dabPlanner(settings,emit){
 const s=brushSettings(settings);let prev=null,carry=0,lastDab=null,rawLast=null,sequence=0,arc=0,firstMovementSpeed=null;const saved=[],replay=s.taperEnd>0||s.speedSize!==0||s.speedFlow!==0;const factor=(distance,length)=>length<=0?1:s.taperMin+(1-s.taperMin)*clamp(distance/length,0,1);
 const random=(n,salt)=>{let z=Math.imul(n+1,0x9e3779b1)^Math.imul(salt+1,0x85ebca6b);z=Math.imul(z^(z>>>16),0x7feb352d);return ((z^(z>>>15))>>>0)/4294967296;};
 const speedFactor=(amount,speed)=>Math.max(.08,1+amount*(speed||0));const diameter=p=>s.size*(s.pressureSize?(s.pressureCurve?Math.max(.04,interpolateCurve(s.pressureCurve,p.p)):.25+.75*p.p):1)*speedFactor(s.speedSize,p.speed);
 function dab(p,angle){
  const tilt=Math.hypot(p.tiltX,p.tiltY),rot=s.rotation==="direction"?angle:s.rotation==="tilt"&&tilt>3?Math.atan2(p.tiltY,p.tiltX):0;
  const i=sequence++,d=diameter(p),off=(random(i,1)*2-1)*s.scatter*d,spin=(random(i,2)*2-1)*s.rotationJitter*Math.PI/180;
  if(lastDab)arc+=Math.hypot(p.x-lastDab.x,p.y-lastDab.y);const raw={...p,x:p.x-Math.sin(angle)*off,y:p.y+Math.cos(angle)*off,diameter:d,angle:rot+s.angle*Math.PI/180+spin,alpha:clamp(s.flow*(s.pressureFlow?.12+.88*p.p:1)*speedFactor(s.speedFlow,p.speed),0,1)};const start=s.taperStart>0?factor(arc,s.size*s.taperStart):1;if(replay)saved.push({raw,arc,start});emit({...raw,diameter:d*start});lastDab={...p};
 }
 function add(raw,final=false){
  const q=point(raw);if(!Number.isFinite(q.x)||!Number.isFinite(q.y))return;
  const dt=q.t===null||rawLast?.t==null?0:q.t-rawLast.t,travel=rawLast?Math.hypot(q.x-rawLast.x,q.y-rawLast.y):0;q.speed=final?rawLast?.speed||0:dt>0&&travel>1e-7?clamp(travel*1000/(dt*s.size*16),0,1):rawLast?.speed||0;if(firstMovementSpeed===null&&travel>1e-7&&dt>0){firstMovementSpeed=q.speed;if(prev)prev.speed=q.speed;}rawLast=q;
  if(!prev){prev=q;dab(q,0);return;}
  const k=final?1:1-s.stabilization,p={x:lerp(prev.x,q.x,k),y:lerp(prev.y,q.y,k),p:q.p,tiltX:q.tiltX,tiltY:q.tiltY,speed:q.speed};
  const dx=p.x-prev.x,dy=p.y-prev.y,len=Math.hypot(dx,dy),angle=Math.atan2(dy,dx);if(len<1e-7)return;
  let distance=0,guard=0;
  while(distance<len&&guard++<10000){
   const t=distance/len,pressure=lerp(prev.p,p.p,t),step=Math.max(.05,diameter({p:pressure,speed:lerp(prev.speed||0,p.speed||0,t)})*s.spacing),remaining=Math.max(.00001,step-carry);
   if(distance+remaining>len){carry+=len-distance;break;}
   distance+=remaining;carry=0;const u=distance/len;
   dab({x:lerp(prev.x,p.x,u),y:lerp(prev.y,p.y,u),p:lerp(prev.p,p.p,u),tiltX:p.tiltX,tiltY:p.tiltY,speed:lerp(prev.speed||0,p.speed||0,u)},angle);
  }
  prev=p;
 }
 return {add,finish(){if(rawLast&&prev){const q=rawLast;add(q,true);if(lastDab&&Math.hypot(q.x-lastDab.x,q.y-lastDab.y)>diameter(q)*s.spacing*.45)dab(q,Math.atan2(q.y-lastDab.y,q.x-lastDab.x));}return replay?saved.map(({raw,arc:at,start},i)=>{const initial=i===0&&firstMovementSpeed!==null,diameter=raw.diameter*(initial?speedFactor(s.speedSize,firstMovementSpeed):1)*Math.min(start,factor(arc-at,s.size*s.taperEnd)),alpha=clamp(raw.alpha*(initial?speedFactor(s.speedFlow,firstMovementSpeed):1),0,1);return {...raw,diameter,alpha};}):null;}};
}
// A separate continuous round ink instrument. The same stabilized, pressure,
// speed and taper planner supplies samples. Analytic union of cubic discs and
// shared external tangents has no raster mask, no seams, and no self-crossing
// cancellation; every subpath has positive winding.
export function smoothInkCompatible(settings,tip=null,grain=null){
 const s=brushSettings(settings);return !tip&&!grain&&s.flow===1&&!s.pressureFlow&&s.speedFlow===0&&s.scatter===0;
}
export function smoothInkPath(dabs,budget=180000){
 if(!Array.isArray(dabs)||dabs.length>16000||!Number.isFinite(budget)||budget<100||dabs.some(p=>![p.x,p.y,p.diameter].every(Number.isFinite)||p.diameter<=0||Math.max(Math.abs(p.x),Math.abs(p.y),p.diameter)>1000000))throw Error("Invalid smooth ink samples.");
 if(!dabs.length)return "";
 // Bounded simplification in joint center/radius space. The floor avoids
 // generating a dense stack of nearly identical subpaths on straight marks.
 const tolerance=.08,keep=new Set([0,dabs.length-1]),stack=dabs.length>1?[[0,dabs.length-1]]:[];
 while(stack.length){const [a,b]=stack.pop(),p=dabs[a],q=dabs[b],dx=q.x-p.x,dy=q.y-p.y,dr=(q.diameter-p.diameter)/2,n=dx*dx+dy*dy+dr*dr;let worst=tolerance,index=-1;
  for(let i=a+1;i<b;i++){const v=dabs[i],tx=v.x-p.x,ty=v.y-p.y,tr=(v.diameter-p.diameter)/2,t=n?clamp((tx*dx+ty*dy+tr*dr)/n,0,1):0,error=Math.hypot(tx-t*dx,ty-t*dy,tr-t*dr);if(error>worst){worst=error;index=i;}}
  if(index>=0){keep.add(index);if(keep.size>512)throw Error("Smooth ink contour is too complex; lift the pen and continue in a new stroke.");stack.push([a,index],[index,b]);}
 }
 const knots=[...keep].sort((a,b)=>a-b).map(i=>dabs[i]),samples=[knots[0]];
 // Reinterpolate the simplified centerline with corner-aware Hermite arcs.
 // Fine native subdivision (max 0.0125 coordinate error) eliminates visible
 // chord facets without adding texture or moving authored knot positions.
 const direction=(a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy);return l>1e-9?[dx/l,dy/l]:null;};
 const tangent=(prev,p,next,fallback)=>{if(!prev||!next)return fallback;const u=direction(prev,p),v=direction(p,next);if(!u||!v||u[0]*v[0]+u[1]*v[1]<.78)return fallback;const x=u[0]+v[0],y=u[1]+v[1],l=Math.hypot(x,y);return [x/l,y/l];};
 for(let j=1;j<knots.length;j++){const a=knots[j-1],b=knots[j],v=direction(a,b),len=Math.hypot(b.x-a.x,b.y-a.y);if(!v){samples.push(b);continue;}
  const ta=tangent(knots[j-2],a,b,v),tb=tangent(a,b,knots[j+1],v),c1={x:a.x+ta[0]*len/3,y:a.y+ta[1]*len/3},c2={x:b.x-tb[0]*len/3,y:b.y-tb[1]*len/3};
  const at=t=>{const u=1-t;return {x:u*u*u*a.x+3*u*u*t*c1.x+3*u*t*t*c2.x+t*t*t*b.x,y:u*u*u*a.y+3*u*u*t*c1.y+3*u*t*t*c2.y+t*t*t*b.y,diameter:a.diameter+(b.diameter-a.diameter)*t};};
  const flat=(u,w,p,q)=>Math.max(...[.25,.5,.75].map(f=>{const r=at(u+(w-u)*f);return Math.hypot(r.x-(p.x+(q.x-p.x)*f),r.y-(p.y+(q.y-p.y)*f));}));
  const refine=(u,w,p,q,depth)=>{if(samples.length>1200)throw Error("Smooth ink contour is too complex; lift the pen and continue.");if(depth>=9||flat(u,w,p,q)<=.0125){samples.push(q);return;}const t=(u+w)/2,m=at(t);refine(u,t,p,m,depth+1);refine(t,w,m,q,depth+1);};
  refine(0,1,a,b,0);
 }
 const parts=[],fmt=(x,y)=>Number(x.toFixed(4))+" "+Number(y.toFixed(4));let chars=0;
 const push=d=>{chars+=d.length;if(chars>budget)throw Error("Smooth ink geometry budget reached; shorten the stroke.");parts.push(d);};
 for(const {x,y,diameter} of samples){const r=diameter/2,k=r*.5522847498307936;
  push("M"+fmt(x+r,y)+"C"+fmt(x+r,y+k)+" "+fmt(x+k,y+r)+" "+fmt(x,y+r)+"C"+fmt(x-k,y+r)+" "+fmt(x-r,y+k)+" "+fmt(x-r,y)+"C"+fmt(x-r,y-k)+" "+fmt(x-k,y-r)+" "+fmt(x,y-r)+"C"+fmt(x+k,y-r)+" "+fmt(x+r,y-k)+" "+fmt(x+r,y)+"Z");
 }
 for(let i=1;i<samples.length;i++){const a=samples[i-1],b=samples[i],r=a.diameter/2,s=b.diameter/2,dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d<=Math.abs(s-r)+1e-9)continue;
  const ux=dx/d,uy=dy/d,t=(r-s)/d,c=Math.sqrt(Math.max(0,1-t*t)),nx=t*ux+c*uy,ny=t*uy-c*ux,mx=t*ux-c*uy,my=t*uy+c*ux;
  push("M"+fmt(a.x+nx*r,a.y+ny*r)+"L"+fmt(b.x+nx*s,b.y+ny*s)+"L"+fmt(b.x+mx*s,b.y+my*s)+"L"+fmt(a.x+mx*r,a.y+my*r)+"Z");
 }
 return parts.join(" ");
}
// Conservative opt-in hold-to-shape classification. A held gesture still
// remains freehand when evidence is ambiguous; no unconditional line fitting.
export function recognizeHeldInkShape(points,size){
 if(!Array.isArray(points)||points.length<5||points.length>3000||!Number.isFinite(size)||size<=0||points.some(p=>![p.x,p.y].every(Number.isFinite)))return null;
 const p=points[0],q=points.at(-1),dx=q.x-p.x,dy=q.y-p.y,len=Math.hypot(dx,dy);
 if(len>=Math.max(10,size*.9)){let worst=0,back=0,prior=0;for(const v of points){const t=((v.x-p.x)*dx+(v.y-p.y)*dy)/(len*len);worst=Math.max(worst,Math.abs((v.x-p.x)*dy-(v.y-p.y)*dx)/len);if(t<prior)back+=prior-t;prior=t;}
  if(worst<=Math.max(.65,Math.min(4,len*.05))&&back<.12)return {kind:"line",points:[{x:p.x,y:p.y,diameter:size},{x:q.x,y:q.y,diameter:size}]};
 }
 const x0=Math.min(...points.map(v=>v.x)),x1=Math.max(...points.map(v=>v.x)),y0=Math.min(...points.map(v=>v.y)),y1=Math.max(...points.map(v=>v.y)),rx=(x1-x0)/2,ry=(y1-y0)/2,cx=(x1+x0)/2,cy=(y1+y0)/2;
 if(Math.min(rx,ry)<Math.max(5,size*.55)||Math.max(rx,ry)/Math.min(rx,ry)>4||len>Math.max(rx,ry)*.35)return null;
 let radial=0,max=0,angle=null,total=0,absolute=0;
 for(const v of points){const x=(v.x-cx)/rx,y=(v.y-cy)/ry,r=Math.abs(Math.hypot(x,y)-1),t=Math.atan2(y,x);radial+=r*r;max=Math.max(max,r);if(angle!==null){let step=t-angle;while(step>Math.PI)step-=2*Math.PI;while(step< -Math.PI)step+=2*Math.PI;total+=step;absolute+=Math.abs(step);}angle=t;}
 if(Math.sqrt(radial/points.length)>.105||max>.23||Math.abs(total)<Math.PI*1.7||absolute>Math.abs(total)*1.22)return null;
 // Sample the observed axis-aligned ellipse rather than inventing geometry.
 const start=Math.atan2((p.y-cy)/ry,(p.x-cx)/rx),sign=Math.sign(total),n=80;
 return {kind:"ellipse",points:Array.from({length:n+1},(_,i)=>{const t=start+sign*i*2*Math.PI/n;return {x:cx+rx*Math.cos(t),y:cy+ry*Math.sin(t),diameter:size};})};
}
export function createSmoothInkSession(settings){
 const s=brushSettings(settings);if(!smoothInkCompatible(s))throw Error("Smooth vector ink requires full flow, no grain, scatter or flow dynamics.");
 let dabs=[],settled=false;const planner=dabPlanner(s,d=>{if(dabs.length>=16000)throw Error("Stroke budget reached; lift the pen.");dabs.push(d);});
 const settle=()=>{if(settled)return;settled=true;const final=planner.finish();if(final)dabs=final;};
 return {add(p){if(!settled)planner.add(p);},previewPath(){return smoothInkPath(dabs);},settle,finish(budget){settle();const d=smoothInkPath(dabs,Math.min(180000,budget));return d?{smooth:true,d,dabs:dabs.length,opacity:s.opacity}:null;},opacity:s.opacity,dispose(){dabs=[];}};
}

// Quantize real composited alpha into grouped, nonoverlapping editable mask paths.
// Crop before encoding. The caller retries at lower resolution when the path budget is exceeded.
export function alphaRuns(rgba,w,h,levels=16,budget=650000,opacity=1){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w*h>1024*1024||rgba.length!==w*h*4)throw Error("Brush mask dimensions invalid.");
 const q=i=>Math.round(rgba[4*i+3]/255*clamp(opacity,0,1)*(levels-1)),buckets=Array.from({length:levels},()=>[]);
 let minX=w,minY=h,maxX=-1,maxY=-1,chars=0,pixels=0,active=new Map();
 const flush=r=>{const d="M"+r.x+" "+r.y+"h"+r.width+"v"+r.height+"h-"+r.width+"Z";chars+=d.length;if(chars>budget)throw Error("Brush mask exceeds geometry budget.");buckets[r.a].push(d);};
 for(let y=0;y<h;y++){
  const row=new Map();let x=0;
  while(x<w){const a=q(y*w+x);if(!a){x++;continue;}let e=x+1;while(e<w&&q(y*w+e)===a)e++;
   const key=a+":"+x+":"+(e-x),old=active.get(key);
   if(old){old.height++;row.set(key,old);active.delete(key);}else row.set(key,{a,x,y,width:e-x,height:1});
   minX=Math.min(minX,x);maxX=Math.max(maxX,e-1);minY=Math.min(minY,y);maxY=Math.max(maxY,y);pixels+=e-x;x=e;
  }
  for(const r of active.values())flush(r);active=row;
 }
 for(const r of active.values())flush(r);
 if(!pixels)return null;return {paths:buckets.flatMap((v,i)=>v.length?[{d:v.join(""),opacity:i/(levels-1)}]:[]),bounds:[minX,minY,maxX-minX+1,maxY-minY+1],pixels,chars,w,h};
}
function canvas(w,h){const c=document.createElement("canvas");c.width=w;c.height=h;return c;}
export function createBrushSession({vb,tip,grain,settings,color,erase=false}){
 const s=brushSettings(settings),[x,y,w,h]=vb,scale=Math.min(2,768/Math.max(w,h));
 const W=Math.max(1,Math.round(w*scale)),H=Math.max(1,Math.round(h*scale)),surface=canvas(W,H),ctx=surface.getContext("2d",{willReadFrequently:true});
 if(!ctx)throw Error("Brush canvas unavailable.");
 const mask=stampAlpha(tip,grain,s.grainStrength),stamp=canvas(mask.size,mask.size),sc=stamp.getContext("2d"),img=sc.createImageData(mask.size,mask.size);
 const rgb=erase?[0,0,0]:[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
 for(let i=0;i<mask.alpha.length;i++){img.data[4*i]=rgb[0];img.data[4*i+1]=rgb[1];img.data[4*i+2]=rgb[2];img.data[4*i+3]=mask.alpha[i];}sc.putImageData(img,0,0);
 let dabs=0;
 const drawDab=d=>{
  if(++dabs>16000)throw Error("Stroke dab budget reached. Lift the pen and continue in a new stroke.");
  ctx.save();ctx.scale(W/w,H/h);ctx.translate(d.x-x,d.y-y);ctx.rotate(d.angle);ctx.globalAlpha=d.alpha;ctx.imageSmoothingEnabled=true;ctx.drawImage(stamp,-d.diameter/2,-d.diameter/2,d.diameter,d.diameter);ctx.restore();
 };const plan=dabPlanner(s,drawDab);let settled=false;
 const settle=()=>{if(settled)return;settled=true;const final=plan.finish();if(final){ctx.clearRect(0,0,W,H);dabs=0;for(const dab of final)drawDab(dab);}};
 return {add(p){if(!settled)plan.add(p);},preview(){return surface.toDataURL("image/png");},settle,finish(budget=650000){
   settle();let work=surface;
   for(const factor of [1,.75,.5,.35,.25]){
    if(factor!==1){work=canvas(Math.max(1,Math.round(W*factor)),Math.max(1,Math.round(H*factor)));work.getContext("2d").drawImage(surface,0,0,work.width,work.height);}
    try{const result=alphaRuns(work.getContext("2d",{willReadFrequently:true}).getImageData(0,0,work.width,work.height).data,work.width,work.height,16,budget,1);return result?{...result,vb,opacity:s.opacity,reduced:factor!==1,dabs}:null;}catch(e){if(factor===.25)throw e;}
   }
  },opacity:s.opacity,dispose(){surface.width=surface.height=stamp.width=stamp.height=1;}};
}

// Personal instruments store only selected asset identities and bounded dynamics.
// They never embed downloaded brush assets, image pixels, or project data.
export function normalizePersonalBrushes(raw){
 if(!Array.isArray(raw))return [];
 const records=[],seen=new Set(),asset=v=>typeof v==="string"&&v.length<=160&&/^[\w.:/-]*$/.test(v);
 for(const p of raw.slice(0,64)){
  if(!p||typeof p.name!=="string"||!p.name.trim()||p.name.length>64||seen.has(p.name)||!asset(p.tip)||!asset(p.grain)||!p.settings||typeof p.settings!=="object")continue;
  try{const settings=brushSettings(p.settings);records.push({name:p.name,tip:p.tip,grain:p.grain,settings,hardness:num(p.hardness,0,100,85),tilt:p.tilt===true});seen.add(p.name);}catch{}
 }
 return records;
}

// Portable settings-only instrument library. Private stamp masks and source
// artwork are intentionally absent; a missing tip must not become Round ink.
export function mergePersonalBrushLibrary(current,raw,available=()=>true){
 if(!raw||raw.format!=="inklith.instrument-library"||raw.version!==1||!Array.isArray(raw.instruments)||raw.instruments.length>64)throw Error("Invalid instrument library.");
 const incoming=normalizePersonalBrushes(raw.instruments);
 if(incoming.length!==raw.instruments.length)throw Error("Instrument library contains an invalid or duplicate record.");
 const original=normalizePersonalBrushes(current),next=[...original],added=[],same=[],conflicts=[],missing=[],full=[];
 for(const item of incoming){
  const existing=next.find(p=>p.name===item.name);
  if(existing){(JSON.stringify(existing)===JSON.stringify(item)?same:conflicts).push(item.name);continue;}
  if(!available(item.tip,item.grain)){missing.push(item.name);continue;}
  if(next.length>=64){full.push(item.name);continue;}
  next.push(item);added.push(item.name);
 }
 return {next,added,same,conflicts,missing,full};
}
