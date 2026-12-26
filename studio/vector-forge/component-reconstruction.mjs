// Registered source extraction, isolated component sampling and portable guide plans.
import {normalizeSemanticRegions,normalizeComponentProfile} from "./semantic-trace.mjs";
export const MAX_EXTRACT_PIXELS=8388608;
function dims(w,h){if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>8192||h>8192||w*h>MAX_EXTRACT_PIXELS)throw Error("Extraction exceeds 8-megapixel / 8192-edge budget. Choose a smaller export.");}
function frameCheck(f){if(!f||![f.x,f.y,f.w,f.h].every(Number.isFinite)||f.x<0||f.y<0||f.w<=0||f.h<=0||f.x+f.w>1+1e-8||f.y+f.h>1+1e-8)throw Error("Invalid normalized sample frame.");return f;}
export function extractionSize(w,h,mode){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||!["preview","1024","2048","source"].includes(mode))throw Error("Invalid source or export resolution.");
 const scale=mode==="source"?1:Math.min(1,Number(mode==="preview"?320:mode)/Math.max(w,h)),width=Math.max(1,Math.round(w*scale)),height=Math.max(1,Math.round(h*scale));dims(width,height);return {width,height};
}
export function ownedComponentMask(w,h,raw,index,frame={x:0,y:0,w:1,h:1}){
 dims(w,h);frameCheck(frame);const regions=normalizeSemanticRegions(raw);
 if(!Number.isInteger(index)||index<0||index>=regions.length)throw Error("Choose a named region.");
 const mask=new Uint8Array(w*h);
 // Fill requested region, then subtract all earlier regions: exact first-listed ownership.
 // Scanline spans avoid a per-pixel polygon crossing calculation on large images.
 function paint(r,value){
  for(let y=0;y<h;y++){
   const v=frame.y+(y+.5)*frame.h/h,base=y*w;
   const span=(a,b)=>{const start=Math.max(0,Math.min(w,Math.ceil((a-frame.x)*w/frame.w-.5))),end=Math.max(0,Math.min(w,Math.ceil((b-frame.x)*w/frame.w-.5)));if(end>start)mask.fill(value,base+start,base+end);};
   if(r.kind==="polygon"){
    const cuts=[],p=r.points;
    for(let i=0,j=p.length-1;i<p.length;j=i++){const [ax,ay]=p[j],[bx,by]=p[i];if((ay>v)!==(by>v))cuts.push(ax+(v-ay)*(bx-ax)/(by-ay));}
    cuts.sort((a,b)=>a-b);for(let k=0;k+1<cuts.length;k+=2)span(cuts[k],cuts[k+1]);
   }else if(r.kind==="mask"){
    const row=Math.min(r.height-1,Math.max(0,Math.floor(v*r.height)))*r.width;let x=0;
    while(x<r.width){if(!r.mask[row+x]){x++;continue;}const start=x;while(x<r.width&&r.mask[row+x])x++;span(start/r.width,x/r.width);}
   }else if(v>=r.y&&v<r.y+r.h)span(r.x,r.x+r.w);
  }
 }
 paint(regions[index],1);for(let i=0;i<index;i++)paint(regions[i],0);
 return mask;
}
export function extractComponentRGBA(rgba,w,h,raw,index,mode="source",frame){
 dims(w,h);if(!(rgba instanceof Uint8Array||rgba instanceof Uint8ClampedArray)||rgba.length!==w*h*4||!["source","mask"].includes(mode))throw Error("Invalid registered extraction pixels.");
 const mask=ownedComponentMask(w,h,raw,index,frame),out=new Uint8ClampedArray(rgba.length);let samples=0;
 for(let i=0,k=0;i<mask.length;i++,k+=4){
  if(mask[i])samples++;
  if(mode==="mask"){const v=mask[i]*255;out[k]=out[k+1]=out[k+2]=v;out[k+3]=255;}
  else if(mask[i]){out[k]=rgba[k];out[k+1]=rgba[k+1];out[k+2]=rgba[k+2];out[k+3]=rgba[k+3];}
 }
 if(!samples)throw Error("Region has no owned samples at this resolution. Adjust overlap priority or bounds.");
 return {rgba:out,width:w,height:h,samples};
}
export function componentFrame(raw,index,sourceWidth,sourceHeight,detail){
 const regions=normalizeSemanticRegions(raw),r=regions[index];
 if(!r||!Number.isInteger(sourceWidth)||!Number.isInteger(sourceHeight)||sourceWidth<1||sourceHeight<1||sourceWidth>32768||sourceHeight>32768||![128,192,320,448,512].includes(detail))throw Error("Invalid component crop.");
 let left,top,right,bottom;
 if(r.kind==="polygon"){left=Math.min(...r.points.map(p=>p[0]));right=Math.max(...r.points.map(p=>p[0]));top=Math.min(...r.points.map(p=>p[1]));bottom=Math.max(...r.points.map(p=>p[1]));}
 else if(r.kind==="mask"){
  let minX=r.width,minY=r.height,maxX=-1,maxY=-1;
  for(let y=0;y<r.height;y++)for(let x=0;x<r.width;x++)if(r.mask[y*r.width+x]){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);}
  left=minX/r.width;right=(maxX+1)/r.width;top=minY/r.height;bottom=(maxY+1)/r.height;
 }else{left=r.x;right=r.x+r.w;top=r.y;bottom=r.y+r.h;}
 const sx=Math.floor(left*sourceWidth),sy=Math.floor(top*sourceHeight),sw=Math.max(1,Math.min(sourceWidth,Math.ceil(right*sourceWidth))-sx),sh=Math.max(1,Math.min(sourceHeight,Math.ceil(bottom*sourceHeight))-sy);
 const scale=Math.min(1,detail/Math.max(sw,sh)),width=Math.max(1,Math.round(sw*scale)),height=Math.max(1,Math.round(sh*scale));
 return {sx,sy,sw,sh,width,height,sourceWidth,sourceHeight,frame:{x:sx/sourceWidth,y:sy/sourceHeight,w:sw/sourceWidth,h:sh/sourceHeight}};
}
const schema="inklith-segmentation-plan";
function validateSource(source){
 if(!source||!Number.isInteger(source.width)||!Number.isInteger(source.height)||source.width<1||source.height<1||source.width>32768||source.height>32768||!/^[a-f0-9]{64}$/.test(source.previewSHA256||""))throw Error("Invalid source fingerprint.");
 return {width:source.width,height:source.height,previewSHA256:source.previewSHA256};
}
function encodeMask(mask){const bytes=new Uint8Array(Math.ceil(mask.length/8));for(let i=0;i<mask.length;i++)if(mask[i])bytes[i>>3]|=1<<(i&7);let str="";for(const b of bytes)str+=String.fromCharCode(b);return btoa(str);}
function decodeMask(raw,w,h){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>320||h>320||typeof raw!=="string"||raw.length!==4*Math.ceil(Math.ceil(w*h/8)/3)||! /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(raw))throw Error("Invalid packed component mask.");
 const str=atob(raw),n=w*h;if(str.length!==Math.ceil(n/8)||n%8&&str.charCodeAt(str.length-1)>>(n%8))throw Error("Invalid mask length or padding.");
 const out=new Uint8Array(n);for(let i=0;i<n;i++)out[i]=(str.charCodeAt(i>>3)>>(i&7))&1;return out;
}
export function serializeSegmentationPlan(source,regions,settings){
 const r=normalizeSemanticRegions(regions);if(!r.length)throw Error("Add named regions before saving a segmentation plan.");
 return JSON.stringify({format:schema,version:1,source:validateSource(source),settings:normalizeComponentProfile(settings),regions:r.map(x=>{if(x.kind!=="mask")return x;const {mask,...rest}=x;return {...rest,bits:encodeMask(mask)};})},null,2);
}
export function parseSegmentationPlan(text,source){
 if(typeof text!=="string"||text.length>524288)throw Error("Segmentation plan exceeds 512 KiB.");
 const doc=JSON.parse(text),expected=validateSource(source);if(!doc||doc.format!==schema||doc.version!==1)throw Error("Not an INKLITH segmentation plan v1.");
 const saved=validateSource(doc.source);if(saved.width!==expected.width||saved.height!==expected.height||saved.previewSHA256!==expected.previewSHA256)throw Error("Source image does not match this plan. Load the matching source preview first.");
 if(!Array.isArray(doc.regions)||!doc.regions.length||doc.regions.length>12)throw Error("Invalid segmentation regions.");
 const regions=normalizeSemanticRegions(doc.regions.map(r=>r?.kind==="mask"?{...r,mask:decodeMask(r.bits,r.width,r.height)}:r));
 return {regions,settings:normalizeComponentProfile(doc.settings)};
}
