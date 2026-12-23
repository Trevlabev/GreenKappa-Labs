import {interpolateCurve,curvePoints} from "./asset-core-runtime.mjs";
// Brush Forge: sampled alpha deposition, independent of the vector pen.
// All persisted artwork is safe SVG mask geometry; the transient raster is only a preview.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const num=(v,a,b,f)=>Number.isFinite(Number(v))?clamp(Number(v),a,b):f;
export function brushSettings(o={}){
 return {pressureCurve:o.pressureCurve?curvePoints(o.pressureCurve,0,1):null,size:num(o.size,1,160,24),spacing:num(o.spacing,.06,1,.18),flow:num(o.flow,.01,1,.8),opacity:num(o.opacity,.01,1,1),angle:num(o.angle,-180,180,0),rotation:["fixed","direction","tilt"].includes(o.rotation)?o.rotation:"fixed",pressureSize:o.pressureSize!==false,pressureFlow:o.pressureFlow===true,stabilization:num(o.stabilization,0,.85,.25),grainStrength:num(o.grainStrength,0,1,.55),scatter:num(o.scatter,0,.5,0),rotationJitter:num(o.rotationJitter,0,180,0)};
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
 {id:"tapered-ink",name:"Tapered ink",tip:"calligraphy-3",description:"Directional pressure-shaped contour",settings:{size:19,spacing:.08,flow:1,opacity:1,rotation:"direction",stabilization:.32,pressureSize:true,pressureFlow:false}},
 {id:"whip-shade",name:"Whip shading",tip:"dry-ink-4",description:"Textured pressure-sensitive directional fade",settings:{size:36,spacing:.22,flow:.44,opacity:.78,rotation:"direction",scatter:.13,rotationJitter:24,stabilization:.11,pressureSize:true,pressureFlow:true}},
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
const point=p=>({x:Number(p.x),y:Number(p.y),p:num(p.p,0,1,.5),tiltX:num(p.tiltX,-90,90,0),tiltY:num(p.tiltY,-90,90,0)});
const lerp=(a,b,t)=>a+(b-a)*t;
export function dabPlanner(settings,emit){
 const s=brushSettings(settings);let prev=null,carry=0,lastDab=null,rawLast=null,sequence=0;
 const random=(n,salt)=>{let z=Math.imul(n+1,0x9e3779b1)^Math.imul(salt+1,0x85ebca6b);z=Math.imul(z^(z>>>16),0x7feb352d);return ((z^(z>>>15))>>>0)/4294967296;};
 const diameter=p=>s.size*(s.pressureSize?(s.pressureCurve?Math.max(.04,interpolateCurve(s.pressureCurve,p.p)):.25+.75*p.p):1);
 function dab(p,angle){
  const tilt=Math.hypot(p.tiltX,p.tiltY),rot=s.rotation==="direction"?angle:s.rotation==="tilt"&&tilt>3?Math.atan2(p.tiltY,p.tiltX):0;
  const i=sequence++,d=diameter(p),off=(random(i,1)*2-1)*s.scatter*d,spin=(random(i,2)*2-1)*s.rotationJitter*Math.PI/180;
  emit({...p,x:p.x-Math.sin(angle)*off,y:p.y+Math.cos(angle)*off,diameter:d,angle:rot+s.angle*Math.PI/180+spin,alpha:s.flow*(s.pressureFlow?.12+.88*p.p:1)});lastDab={...p};
 }
 function add(raw,final=false){
  const q=point(raw);if(!Number.isFinite(q.x)||!Number.isFinite(q.y))return;
  rawLast=q;
  if(!prev){prev=q;dab(q,0);return;}
  const k=final?1:1-s.stabilization,p={x:lerp(prev.x,q.x,k),y:lerp(prev.y,q.y,k),p:q.p,tiltX:q.tiltX,tiltY:q.tiltY};
  const dx=p.x-prev.x,dy=p.y-prev.y,len=Math.hypot(dx,dy),angle=Math.atan2(dy,dx);if(len<1e-7)return;
  let distance=0,guard=0;
  while(distance<len&&guard++<10000){
   const t=distance/len,pressure=lerp(prev.p,p.p,t),step=Math.max(.05,diameter({p:pressure})*s.spacing),remaining=Math.max(.00001,step-carry);
   if(distance+remaining>len){carry+=len-distance;break;}
   distance+=remaining;carry=0;const u=distance/len;
   dab({x:lerp(prev.x,p.x,u),y:lerp(prev.y,p.y,u),p:lerp(prev.p,p.p,u),tiltX:p.tiltX,tiltY:p.tiltY},angle);
  }
  prev=p;
 }
 return {add,finish(){if(rawLast&&prev){const q=rawLast;add(q,true);if(lastDab&&Math.hypot(q.x-lastDab.x,q.y-lastDab.y)>diameter(q)*s.spacing*.45)dab(q,Math.atan2(q.y-lastDab.y,q.x-lastDab.x));}}};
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
 const plan=dabPlanner(s,d=>{
  if(++dabs>16000)throw Error("Stroke dab budget reached. Lift the pen and continue in a new stroke.");
  ctx.save();ctx.scale(W/w,H/h);ctx.translate(d.x-x,d.y-y);ctx.rotate(d.angle);ctx.globalAlpha=d.alpha;ctx.imageSmoothingEnabled=true;ctx.drawImage(stamp,-d.diameter/2,-d.diameter/2,d.diameter,d.diameter);ctx.restore();
 });
 return {add:plan.add,preview(){return surface.toDataURL("image/png");},finish(budget=650000){
   plan.finish();let work=surface;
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
