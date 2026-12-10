// Shared production component surface renderer. Browser-only; explicit dependency injection for IDs.
import {surfacePaint,surfaceRig,surfaceSettings} from "./core.mjs";
import {surfaceLighting} from "./asset-core.mjs";
import {contourField,contourLayers,continuousContourPlan} from "./contour-material.mjs";
import {shapePath} from "./precision-geometry.mjs";
import {normalizePathData} from "./svg-path.mjs";
export const CONTOUR_LIMIT=16;
const NS="http://www.w3.org/2000/svg";
const node=(tag,attrs={})=>{const el=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));return el;};
function defs(svg){let d=Array.from(svg.children).find(el=>el.localName==="defs");if(!d){d=node("defs");svg.insertBefore(d,svg.firstChild);}return d;}
export function createSurfaceRenderer(uid){
 if(typeof uid!=="function")throw Error("Surface renderer needs an ID factory.");
 const cache=new Map();
 function contourGeometry(el,strict=false){
  let host,canvas;
  try{
   if(!el||!["path","rect","circle","ellipse","polygon"].includes(el.localName))throw Error("Unsupported filled shape.");
   if(el.closest("[mask],[clip-path],[data-vf-owner]"))throw Error("Clipped, masked or baked shape.");
   // Do not retain style or document ownership from a parsed XML element.
   let rule="nonzero";for(let p=el;p;p=p.parentElement)if(p.hasAttribute("fill-rule")){rule=p.getAttribute("fill-rule")==="evenodd"?"evenodd":"nonzero";break;}
   const d=el.localName==="path"?normalizePathData(el.getAttribute("d")):shapePath(el);
   if(d.length>40000)throw Error("Contour path exceeds 40,000 characters.");
   const key=rule+":"+d;
   if(cache.has(key)){const field=cache.get(key);cache.delete(key);cache.set(key,field);return field;}
   // Fresh SVG geometry supplies the bounds, independent Canvas Path2D supplies fill tests.
   const shape=node("path",{d,fill:"#ffffff",stroke:"none","fill-rule":rule});
   host=node("svg",{width:1,height:1,viewBox:"0 0 1 1"});
   host.style.cssText="position:fixed;left:-10000px;top:-10000px;opacity:0;pointer-events:none;overflow:visible";
   host.append(shape);document.body.append(host);
   const b=shape.getBBox(),aspect=b.width/b.height,size=32;
   if(![b.x,b.y,b.width,b.height].every(Number.isFinite)||b.width<=0||b.height<=0||aspect<1/12||aspect>12||Math.max(Math.abs(b.x),Math.abs(b.y),b.width,b.height)>1e6)throw Error("Contour bounds are empty, too large or outside the 1:12–12:1 aspect ratio.");
   canvas=document.createElement("canvas");canvas.width=canvas.height=size;
   const ctx=canvas.getContext("2d");if(!ctx)throw Error("Canvas geometry sampling unavailable.");
   const path=new Path2D(d),mask=new Uint8Array(size*size);
   for(let y=0;y<size;y++)for(let x=0;x<size;x++)mask[y*size+x]=+ctx.isPointInPath(path,b.x+(x+.5)*b.width/size,b.y+(y+.5)*b.height/size,rule);
   const field=contourField(mask,size,aspect);if(!field.edgeCount)throw Error("Contour grid contains no occupied cells.");
   field.bounds={x:b.x,y:b.y,width:b.width,height:b.height};cache.set(key,field);
   while(cache.size>48)cache.delete(cache.keys().next().value);
   return field;
  }catch(e){if(strict)throw Error("Contour geometry: "+e.message);return null;}
  finally{host?.remove();if(canvas)canvas.width=canvas.height=1;}
 }
 function componentSurfacePaint(svg,raw,el=null,enableContour=true){
  const e=surfaceSettings(raw);
  const paint=surfacePaint(e),key=uid(),[x1,y1,x2,y2]=paint.axis,gradient=node("linearGradient",{id:key,x1,y1,x2,y2});for(const s of paint.stops)gradient.append(node("stop",{offset:s.at,"stop-color":s.color,"stop-opacity":s.alpha}));defs(svg).append(gradient);
  const fill="url(#"+key+")",texture=e.texture;if(e.translucency>0||!e.intensity)return fill;
  const rig=surfaceRig(e.rig),angle=((e.lightAngle-e.orientation)%360+360)%360,size=texture?.size||4;
  const layers=texture?.strength?surfaceLighting({normal:{kind:"normal",size,values:texture.normal},roughness:{kind:"roughness",size,values:texture.roughness||Array(size*size).fill(Math.round(e.roughness*255))},metallic:{kind:"metallic",size,values:Array(size*size).fill(Math.round(e.metallic*255))},angle,...rig,strength:texture.strength*e.intensity}):[];
  const field=enableContour&&e.formDetail?.strength?contourGeometry(el):null,continuous=field&&e.formDetail.engine==="continuous"?(()=>{try{shapePath(el);return continuousContourPlan(field.bounds,e.formDetail,angle,e.intensity,rig);}catch{return null;}})():null,form=field&&!continuous&&e.formDetail.engine!=="continuous"?contourLayers(field,e.formDetail,angle,e.intensity,rig):[];
  if(!layers.length&&!form.length&&!continuous)return fill;
  const id=uid(),pattern=node("pattern",{id,patternUnits:"objectBoundingBox",patternContentUnits:"objectBoundingBox",width:1,height:1});pattern.append(node("rect",{x:0,y:0,width:1,height:1,fill,stroke:"none"}));
  if(layers.length){const repeat=texture.repeat,scale=1/(size*repeat);for(let y=0;y<repeat;y++)for(let x=0;x<repeat;x++){const g=node("g",{transform:"translate("+x/repeat+" "+y/repeat+") scale("+scale+")"});for(const layer of layers)g.append(node("path",{d:layer.d,fill:layer.fill,"fill-opacity":layer.opacity,stroke:"none"}));pattern.append(g);}}
  if(form.length){const g=node("g",{"data-vf-label":"Shape-aware / "+e.formDetail.mode,transform:"scale("+1/field.size+")"});for(const layer of form)g.append(node("path",{d:layer.d,fill:layer.fill,"fill-opacity":layer.opacity,stroke:"none"}));pattern.append(g);}
  if(continuous){
   const path=shapePath(el),gid=uid(),[x1,y1,x2,y2]=continuous.axis,g=node("g",{"data-vf-label":"Continuous contour / "+e.formDetail.mode,transform:continuous.transform}),gradient=node("linearGradient",{id:gid,gradientUnits:"userSpaceOnUse",x1,y1,x2,y2});
   for(const stop of continuous.stops)gradient.append(node("stop",{offset:stop.at,"stop-color":stop.color}));defs(svg).append(gradient);
   for(const b of continuous.bands)g.append(node("path",{d:path,fill:"none",stroke:b.color||"url(#"+gid+")","stroke-width":b.width,"stroke-opacity":b.opacity,"stroke-linejoin":"round","stroke-linecap":"round",...(b.dash?{"stroke-dasharray":b.dash.join(" "),"stroke-dashoffset":b.offset}:{})}));
   pattern.append(g);
  }
  defs(svg).append(pattern);return "url(#"+id+")";
 }

 return {contourGeometry,componentSurfacePaint};
}
