// Non-destructive artist-authored alpha clipping. The source holds only stable
// base IDs. SVG presentation masks are materialized from that source.
import {inverse,apply,svgMatrix} from "./transform-tools.mjs";
const NS="http://www.w3.org/2000/svg",NON_PAINT=new Set(["defs","title","desc","metadata"]);
const ref=/^url\(#([A-Za-z_][\w:.-]*)\)$/;
export const CLIP_BASE="data-vf-clip-base",CLIP_RENDER="data-vf-clip-render-mask",CLIP_ORIGINAL="data-vf-clip-original-mask";
const paint=svg=>[...svg.children].filter(el=>!NON_PAINT.has(el.localName));
const find=(svg,id)=>[...svg.querySelectorAll("[id]")].find(el=>el.id===id);
const node=(svg,tag,attrs={})=>{const el=svg.ownerDocument.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));return el;};
export function originalLayerMask(el){return el.hasAttribute(CLIP_RENDER)?el.getAttribute(CLIP_ORIGINAL)||null:el.getAttribute("mask");}
export function eligibleClipBase(svg,el,isLayer){
 const layers=paint(svg),i=layers.indexOf(el);if(i<1||!isLayer(el))return null;
 const below=layers[i-1],base=below.hasAttribute(CLIP_BASE)?find(svg,below.getAttribute(CLIP_BASE)):below;
 return base&&isLayer(base)&&!base.hasAttribute(CLIP_BASE)?base:null;
}
export function validateLayerClips(svg,isLayer){
 for(const el of svg.querySelectorAll("["+CLIP_BASE+"]")){
  const candidate=eligibleClipBase(svg,el,isLayer);
  if(!candidate||candidate.id!==el.getAttribute(CLIP_BASE))throw Error("Clip layers must remain immediately above their base or its clipped siblings. Release clipping before reordering or deleting the base.");
  const own=originalLayerMask(el);
  if(own){const id=own.match(ref)?.[1],mask=find(svg,id);if(!mask||mask.localName!=="mask"||mask.getAttribute("maskUnits")!=="userSpaceOnUse"||mask.getAttribute("maskContentUnits")==="objectBoundingBox")throw Error("Layer clipping requires an independent user-space mask; retain or revise the imported mask before clipping.");}
  const clone=el.cloneNode(false),matrix=clone.transform?.baseVal?.consolidate()?.matrix;if(matrix)inverse([matrix.a,matrix.b,matrix.c,matrix.d,matrix.e,matrix.f]);
 }
}
export function normalizeRenderedClips(svg){
 for(const el of svg.querySelectorAll("["+CLIP_RENDER+"],["+CLIP_ORIGINAL+"]")){
  const id=el.getAttribute(CLIP_RENDER),mask=find(svg,id),orig=el.getAttribute(CLIP_ORIGINAL);
  if(!el.hasAttribute(CLIP_BASE)||el.parentNode!==svg||!id||!mask||mask.localName!=="mask"||mask.parentNode?.localName!=="defs"||mask.getAttribute("data-vf-clip-owner")!==el.id||el.getAttribute("mask")!=="url(#"+id+")"||orig===null||orig&&!ref.test(orig))throw Error("Invalid materialized clip registration.");
  const use=mask.querySelector("use");if(!use||use.getAttribute("href")!=="#"+el.getAttribute(CLIP_BASE))throw Error("Invalid materialized clip source.");
  if(orig)el.setAttribute("mask",orig);else el.removeAttribute("mask");el.removeAttribute(CLIP_RENDER);el.removeAttribute(CLIP_ORIGINAL);mask.remove();
 }
}
function clipGeometry(svg,el){const [x,y,w,h]=svg.getAttribute("viewBox").trim().split(/[ ,]+/).map(Number),clone=el.cloneNode(false),mat=clone.transform?.baseVal?.consolidate()?.matrix,m=mat?inverse([mat.a,mat.b,mat.c,mat.d,mat.e,mat.f]):[1,0,0,1,0,0];const corners=[[x,y],[x+w,y],[x,y+h],[x+w,y+h]].map(([x,y])=>apply(m,{x,y})),xx=corners.map(p=>p.x),yy=corners.map(p=>p.y),left=Math.min(...xx),top=Math.min(...yy);return {x:left,y:top,width:Math.max(...xx)-left,height:Math.max(...yy)-top,transform:svgMatrix(m)};}
 export function refreshRenderedClips(svg){for(const el of [...svg.children].filter(e=>e.hasAttribute(CLIP_RENDER))){const mask=find(svg,el.getAttribute(CLIP_RENDER)),use=mask?.querySelector("use");if(!use)continue;const {transform,...box}=clipGeometry(svg,el);for(const [k,v] of Object.entries(box))mask.setAttribute(k,String(v));use.setAttribute("transform",transform);}}
 export function renderLayerClips(svg){
 const clipped=[...svg.children].filter(el=>el.hasAttribute(CLIP_BASE));if(!clipped.length)return svg;
 let defs=[...svg.children].find(el=>el.localName==="defs");if(!defs){defs=node(svg,"defs");svg.prepend(defs);}
 for(const el of clipped){
  const base=el.getAttribute(CLIP_BASE),orig=el.getAttribute("mask")||"",{transform,...bounds}=clipGeometry(svg,el);
  let id="vf-layerclip-"+el.id;while(find(svg,id))id+="-1";
  const mask=node(svg,"mask",{id,"data-vf-clip-owner":el.id,maskUnits:"userSpaceOnUse",maskContentUnits:"userSpaceOnUse","mask-type":"alpha",...bounds});
  const use=node(svg,"use",{href:"#"+base,transform});if(orig){const group=node(svg,"g",{mask:orig});group.append(use);mask.append(group);}else mask.append(use);
  defs.append(mask);el.setAttribute(CLIP_RENDER,id);el.setAttribute(CLIP_ORIGINAL,orig);el.setAttribute("mask","url(#"+id+")");
 }
 return svg;
}
export function stripLayerClipRendering(el){if(!el.hasAttribute(CLIP_RENDER))return;const original=originalLayerMask(el);if(original)el.setAttribute("mask",original);else el.removeAttribute("mask");el.removeAttribute(CLIP_RENDER);el.removeAttribute(CLIP_ORIGINAL);el.removeAttribute(CLIP_BASE);}
