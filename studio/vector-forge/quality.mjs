import {localSourceWithinBudget} from "./raster-paint.mjs";
import {ART_ROLES,OBJECT_KINDS} from "./artistic-scene.mjs";
import {normalizePathData} from "./svg-path.mjs";
// Shared preflight helpers. Limits describe current contracts, not target architecture.
export const LIMITS=Object.freeze({localSvg:3000000,remoteSvg:180000,sharedSvg:600000,sharedBytes:850000,sharedEffects:1500,sharedEffectChars:70000,prompt:8000});
export function documentBudget(project){
 if(!project||typeof project.svg!=="string")throw Error("Invalid project.");
 const svg=project.svg.length,effects=Object.keys(project.effects||{}).length,effectChars=JSON.stringify(project.effects||{}).length;
 const sharedBytes=new TextEncoder().encode(JSON.stringify(project)).length;
 return {svg,effects,effectChars,sharedBytes,local:localSourceWithinBudget(project.svg),ai:svg<=LIMITS.remoteSvg,shared:svg<=LIMITS.sharedSvg&&sharedBytes<=LIMITS.sharedBytes&&effects<=LIMITS.sharedEffects&&effectChars<=LIMITS.sharedEffectChars};
}
export function budgetMessage(b){return b.svg.toLocaleString("en-US")+" SVG characters · AI "+(b.ai?"within limit":"over 180,000")+" · shared "+(b.shared?"within limit":"over SVG/effect/byte budget")+" (600,000 SVG chars max)"+(!b.local?" · exceeds local parser":"");}
export function composeBrief(brief,controls="",limit=LIMITS.prompt){
 if(typeof brief!=="string"||!brief.trim()||typeof controls!=="string")throw Error("Creative brief required.");
 const text=brief+(controls?"\n\nArtistic controls:\n"+controls:"");
 if(text.length>limit)throw Error("Creative brief plus artistic controls uses "+text.length+" of "+limit+" characters. Shorten the brief or disable optional directions; nothing was submitted.");
 return text;
}
export function printResolution(longMm){if(!Number.isFinite(longMm)||longMm<10||longMm>1200)throw Error("Invalid print size.");const edge=Math.min(4500,Math.max(320,Math.round(longMm/25.4*300)));return {edge,ppi:edge/longMm*25.4};}
// Approximate dark-region width at sampled distance-field ridges.
// Distance is a chamfer approximation, not exact Euclidean medial-axis geometry.
// Border-touching artwork is flagged; tips, corners, junctions and black masses
// can generate false positives. Never use this as a pass/fail tattoo standard.
export function darkThickness(rgba,w,h,dx,dy,threshold,black=45){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w*h>1000000||rgba.length!==w*h*4||![dx,dy,threshold].every(v=>Number.isFinite(v)&&v>0)||!Number.isFinite(black)||black<0||black>255)throw Error("Invalid dark-region sample.");
 const stride=w+2,n=stride*(h+2),d=new Float32Array(n),mask=new Uint8Array(n),diag=Math.hypot(dx,dy);let dark=0,border=false;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,j=(y+1)*stride+x+1;if(rgba[i+3]>=128&&.2126*rgba[i]+.7152*rgba[i+1]+.0722*rgba[i+2]<=black){mask[j]=1;d[j]=Infinity;dark++;if(!x||x===w-1||!y||y===h-1)border=true;}}
 for(let y=1;y<=h;y++)for(let x=1;x<=w;x++){const j=y*stride+x;if(mask[j])d[j]=Math.min(d[j],d[j-1]+dx,d[j-stride]+dy,d[j-stride-1]+diag,d[j-stride+1]+diag);}
 for(let y=h;y>=1;y--)for(let x=w;x>=1;x--){const j=y*stride+x;if(mask[j])d[j]=Math.min(d[j],d[j+1]+dx,d[j+stride]+dy,d[j+stride-1]+diag,d[j+stride+1]+diag);}
 const eps=1e-5,step=Math.min(dx,dy);let ridges=0,narrow=0,min=Infinity;
 for(let y=1;y<=h;y++)for(let x=1;x<=w;x++){const j=y*stride+x,v=d[j];if(!mask[j])continue;const ridge=[1,stride,stride-1,stride+1].some(k=>v+eps>=d[j-k]&&v+eps>=d[j+k]&&(v>d[j-k]+eps||v>d[j+k]+eps));if(!ridge)continue;
  const width=Math.max(step,2*v-step);ridges++;if(width<threshold)narrow++;min=Math.min(min,width);}
 return {dark,ridges,narrow,min:Number.isFinite(min)?min:null,border,step,thresholdBelowSample:threshold<Math.max(dx,dy)};
}

// Local graphic composition: bounded, artist-authored text and independent shapes.
// A plan is transient, not another persisted artwork schema.
function fitGraphicWording(label,wording,x,y,w,h,maxSize,minSize,weight,fill,measure){
  for(let size=maxSize;size>=minSize;size--){
   const lines=[];let line="",valid=true;
   for(const word of wording.trim().split(/ +/)){
    const width=t=>{const v=measure(t,size,weight);if(!Number.isFinite(v)||v<=0)throw Error("Text measurement unavailable.");return v;};
    if(width(word)>w){valid=false;break;}
    const joined=line?line+" "+word:word;
    if(width(joined)>w){lines.push(line);line=word;}else line=joined;
   }
   if(line)lines.push(line);
   const step=size*1.25;
   if(valid&&lines.length&&lines.length*step<=h){return {label,wording,x,y,w,h,size,weight,fill,lines,step};}
  }
  throw Error(label+" does not fit at a readable size. Shorten the wording; no text was truncated.");
 }
export function planGraphicCard(input,measure){
 if(!input||typeof measure!=="function"||!Array.isArray(input.sections)||input.sections.length!==3)throw Error("A card requires exactly three sections.");
 const hex=v=>typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v);
 for(const k of ["ink","paper","accent"])if(!hex(input[k]))throw Error("Choose solid six-digit card colors.");
 const text=(value,max)=>{if(typeof value!=="string"||!value.trim()||value.length>max||!/^[\x20-\x7e]+$/.test(value))throw Error("Enter nonempty printable ASCII wording within the field limit.");return value;};
 const brand=text(input.brand,42),title=text(input.title,76),sections=input.sections.map(s=>({heading:text(s?.heading,38),body:text(s?.body,200)}));
 const rects=[],blocks=[],{ink,paper,accent}=input;
 const rect=(label,x,y,w,h,r,fill,stroke="none",sw=0)=>rects.push({label,x,y,w,h,r,fill,stroke,sw});
 function block(label,wording,x,y,w,h,maxSize,minSize,weight,fill){blocks.push(fitGraphicWording(label,wording,x,y,w,h,maxSize,minSize,weight,fill,measure));}
 rect("Card outer border",4,4,492,692,32,ink);
 rect("Card paper",12,12,476,676,24,paper);
 rect("Card header",24,24,452,54,12,ink);
 rect("Title accent",28,175,444,5,2,accent);
 block("Card header",brand,38,30,424,42,25,16,"bold",paper);
 block("Card title",title,28,88,444,80,34,22,"bold",ink);
 for(let i=0;i<3;i++){
  const y=194+i*158,s=sections[i],n="Section "+(i+1);
  rect(n+" panel",24,y,452,146,12,paper,ink,2);
  rect(n+" heading band",24,y,452,36,10,accent);
  block(n+" heading",s.heading,38,y+4,424,28,20,14,"bold",ink);
  block(n+" body",s.body,38,y+43,424,94,20,14,"normal",ink);
 }
 return {viewBox:[0,0,500,700],rects,blocks};
}

export const CARD_WORDING_SLOTS=Object.freeze(["Card header","Card title","Section 1 heading","Section 1 body","Section 2 heading","Section 2 body","Section 3 heading","Section 3 body"]);
export function planCardWording(slot,wording,fill,measure){
 const i=CARD_WORDING_SLOTS.indexOf(slot);if(i<0)throw Error("Unsupported card wording slot.");
 const input={brand:"HEADER",title:"TITLE",ink:fill,paper:fill,accent:fill,sections:Array.from({length:3},()=>({heading:"HEADING",body:"BODY"}))};
 if(i===0)input.brand=wording;else if(i===1)input.title=wording;else input.sections[Math.floor((i-2)/2)][i%2===0?"heading":"body"]=wording;
 return planGraphicCard(input,measure).blocks[i];
}

// Path authoring is a numeric, bounded contour contract, not an SVG input
// escape hatch. Bézier controls are within the declared box, so the curve
// remains inside it by convex-hull containment.
function structuredContour(e){
 if(typeof e.d!=="string"||e.d.length>4096)throw Error("Contour path exceeds 4,096 characters.");
 let d;try{d=normalizePathData(e.d);}catch{throw Error("Invalid closed contour in "+e.label+".");}
 const commands=d.split(/ (?=[MmLlHhVvCcSsQqTtAaZz])/u);
 if(commands.length<4||commands.length>97||commands[0][0]!=="M"||commands.at(-1)!=="Z"||commands.slice(1,-1).some(t=>!/^[LCQ]/.test(t)))throw Error("Use one closed absolute M/L/Q/C/Z contour in "+e.label+".");
 for(const cmd of commands.slice(0,-1)){
  const n=cmd.slice(1).split(" ").map(Number);
  for(let i=0;i<n.length;i+=2)if(n[i]<e.x||n[i]>e.x+e.w||n[i+1]<e.y||n[i+1]>e.y+e.h)throw Error("Contour control point outside declared bounds in "+e.label+".");
 }
 return d;
}
// Bounded authoring input, not a persisted artwork schema. Array order is physical paint order.
// Semantic parent references are independent and may refer forward in the array.
export function planStructuredLayout(input,measure,{complexLocal=false}={}){
 const maximumElements=complexLocal===true?64:32;
 const object=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
 const exact=(o,keys)=>object(o)&&Object.keys(o).sort().join(",")===keys.split(",").sort().join(",");
 const number=(v,min,max)=>typeof v==="number"&&Number.isFinite(v)&&v>=min&&v<=max;
 const key=v=>typeof v==="string"&&/^[a-zA-Z][a-zA-Z0-9_-]{0,39}$/.test(v);
 const name=v=>typeof v==="string"&&v.trim()===v&&v.length>0&&v.length<=80&&!/[\u0000-\u001f\u007f]/.test(v)&&!/(url\s*\(|javascript:|https?:|data:)/i.test(v);
 const hex=v=>typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v);
 if(!exact(input,"version,name,width,height,elements"+(Object.hasOwn(input??{},"treatment")?",treatment":""))||input.version!==1||!name(input.name)||!number(input.width,64,4096)||!number(input.height,64,4096)||typeof measure!=="function"||!Array.isArray(input.elements)||input.elements.length<1||input.elements.length>maximumElements)throw Error("Invalid layout plan: use version 1, a name, 64–4096 artboard dimensions, and 1–"+maximumElements+" elements.");
 if(Object.hasOwn(input,"treatment")&&(!exact(input.treatment,"mode,angle")||input.treatment.mode!=="directional"||!number(input.treatment.angle,-180,180)))throw Error("Invalid bounded lighting treatment.");
 const byId=new Map(),elements=[];let textCount=0,lineCount=0,wordingChars=0;
 for(const e of input.elements){
  if(!object(e)||!key(e.key)||byId.has(e.key)||!name(e.label)||e.parent!==null&&!key(e.parent)||!["rect","ellipse","text","path"].includes(e.type))throw Error("Invalid or duplicate layout element identity.");
  const common="key,parent,label,type,x,y,w,h,fill"+(Object.hasOwn(e,"role")?",role":"")+(Object.hasOwn(e,"kind")?",kind":"");
  if(Object.hasOwn(e,"role")&&!ART_ROLES.includes(e.role)||Object.hasOwn(e,"kind")&&!OBJECT_KINDS.includes(e.kind))throw Error("Invalid declared semantic role or object kind in "+e.label+".");
  if(!exact(e,common+(e.type==="rect"?",radius,stroke,strokeWidth":e.type==="ellipse"?",stroke,strokeWidth":e.type==="path"?",d,stroke,strokeWidth":",wording,maxSize,minSize,weight")))throw Error("Unexpected or missing fields in "+e.label+".");
  if(!number(e.x,0,input.width)||!number(e.y,0,input.height)||!number(e.w,1,input.width)||!number(e.h,1,input.height)||e.x+e.w>input.width||e.y+e.h>input.height||!hex(e.fill))throw Error("Invalid bounds or color in "+e.label+".");
  let item={...e};
  if(e.type==="text"){
   if(++textCount>12||typeof e.wording!=="string"||!e.wording.trim()||e.wording.length>200||!/^[\x20-\x7e]+$/.test(e.wording)||(wordingChars+=e.wording.length)>1600||!Number.isInteger(e.minSize)||!Number.isInteger(e.maxSize)||!number(e.minSize,10,128)||!number(e.maxSize,e.minSize,128)||!["normal","bold"].includes(e.weight))throw Error("Invalid or excessive wording in "+e.label+".");
   const block=fitGraphicWording(e.label,e.wording,e.x,e.y,e.w,e.h,e.maxSize,e.minSize,e.weight,e.fill,measure);
   lineCount+=block.lines.length;if(block.lines.length>16||lineCount>48)throw Error("Layout exceeds the 48-line lettering budget.");
   item={...item,block};
  }else{
   if(!(e.stroke==="none"||hex(e.stroke))||!number(e.strokeWidth,0,Math.min(40,e.w,e.h))||e.stroke==="none"&&e.strokeWidth!==0||e.stroke!=="none"&&(e.x-e.strokeWidth/2<0||e.y-e.strokeWidth/2<0||e.x+e.w+e.strokeWidth/2>input.width||e.y+e.h+e.strokeWidth/2>input.height)||e.type==="rect"&&!number(e.radius,0,Math.min(e.w,e.h)/2))throw Error("Invalid radius, stroke or stroked bounds in "+e.label+".");
   if(e.type==="path")item={...item,d:structuredContour(e)};
  }
  byId.set(e.key,item);elements.push(item);
 }
 for(const e of elements){const seen=new Set([e.key]);let p=e.parent;while(p!==null){if(seen.has(p)||seen.size>=16||!byId.has(p))throw Error("Unknown, cyclic or excessively deep semantic parent in "+e.label+".");seen.add(p);p=byId.get(p).parent;}}
 return {name:input.name,viewBox:[0,0,input.width,input.height],elements,textCount,lineCount,...(input.treatment?{treatment:{...input.treatment}}:{})};
}
export function readStructuredLayout(text,measure,{complexLocal=false}={}){
 if(typeof text!=="string"||text.length>(complexLocal===true?64000:32000))throw Error("Layout JSON exceeds "+(complexLocal===true?"64,000":"32,000")+" characters.");
 let raw;try{raw=JSON.parse(text);}catch{throw Error("Invalid layout JSON.");}
 return planStructuredLayout(raw,measure,{complexLocal});
}
