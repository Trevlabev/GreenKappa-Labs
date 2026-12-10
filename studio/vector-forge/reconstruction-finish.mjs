// Artist-directed finishing and conservative registered component replacement.
import {SURFACE_RECIPES,surfaceSettings,relightSurfaceEffects} from "./core.mjs";
const hex=s=>typeof s==="string"&&/^#[a-f0-9]{6}$/i.test(s);
const rgb=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));
export function oklab(s){
 if(!hex(s))throw Error("Expected a solid RGB paint.");
 const [r,g,b]=rgb(s).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});
 const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),q=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
 return [.2104542553*l+.793617785*m-.0040720468*q,1.9779984951*l-2.428592205*m+.4505937099*q,.0259040371*l+.7827717662*m-.808675766*q];
}
export function perceptualMatch(fill,palette,tolerance=.025){
 if(!hex(fill)||!Array.isArray(palette)||!Number.isFinite(tolerance)||tolerance<0||tolerance>.05)throw Error("Invalid palette match.");
 const a=oklab(fill),ra=rgb(fill);let best=fill,distance=tolerance;
 for(const paint of palette){if(!hex(paint))continue;const r=rgb(paint);if(r.some((v,i)=>Math.abs(v-ra[i])>16))continue;
  const b=oklab(paint),d=Math.hypot(...a.map((v,i)=>v-b[i]));
  if(d<distance-1e-12){distance=d;best=paint;}
 }
 return best;
}
export function finishOptions(raw){
 const n=(v,min,max)=>{if(typeof v!=="number"||!Number.isFinite(v)||v<min||v>max)throw Error("Finishing value out of range.");return v;};
 if(!raw||!["selected","all"].includes(raw.scope)||!["none",...Object.keys(SURFACE_RECIPES)].includes(raw.recipe)||!hex(raw.ink))throw Error("Invalid finishing options.");
 return {scope:raw.scope,palette:raw.palette===true,outline:raw.outline===true,includeProtected:raw.includeProtected===true,recipe:raw.recipe,ink:raw.ink.toLowerCase(),weight:n(raw.weight,.025,1),lightAngle:n(raw.lightAngle,0,360),intensity:n(raw.intensity,0,1),relight:raw.relight===true};
}
export function groupIndex(group){const m=/^vf-composite-group-(0|[1-9]|1[0-2])$/.exec(group?.id||"");return m?Number(m[1]):-1;}
export function directGroups(svg){return [...svg.children].filter(g=>g.localName==="g"&&groupIndex(g)>=0);}
export function findGroup(svg,index){return directGroups(svg).find(g=>groupIndex(g)===index)||null;}
const serialize=el=>new XMLSerializer().serializeToString(el);
export function assertReplaceableGroup(current,original,index,effects){
 if(current.getAttribute("viewBox")!==original.getAttribute("viewBox"))throw Error("Artboard registration changed; component replacement is unavailable.");
 const target=findGroup(current,index),baseline=findGroup(original,index);
 if(!target||!baseline||serialize(target)!==serialize(baseline))throw Error("Selected group has been edited, removed or transformed. Preserve the hand-edited artwork; rebuild a separate composite instead.");
 const ids=new Set([target.id,...[...target.querySelectorAll("[id]")].map(e=>e.id)]);
 if(Object.keys(effects||{}).some(id=>ids.has(id)))throw Error("Selected group has assigned effects. Clear them explicitly or rebuild a separate draft.");
 for(const el of [current,...current.querySelectorAll("*")]){
  if(target.contains(el))continue;
  for(const a of el.attributes){const m=/^url\(#([^)]+)\)$/.exec(a.value);if(m&&ids.has(m[1])||a.localName==="href"&&a.value.startsWith("#")&&ids.has(a.value.slice(1)))throw Error("Another component references this group. Replacement would break a reference.");}
 }
 return target;
}
export function replaceRegisteredGroup(current,original,proposed,index,effects){
 const target=assertReplaceableGroup(current,original,index,effects),incoming=findGroup(proposed,index);
 if(proposed.getAttribute("viewBox")!==current.getAttribute("viewBox")||!incoming||!incoming.querySelector("path"))throw Error("Replacement has no registered visible geometry.");
 const next=current.ownerDocument.importNode(incoming,true),ids=new Set([next.id,...[...next.querySelectorAll("[id]")].map(e=>e.id)]);
 for(const el of current.querySelectorAll("[id]"))if(!target.contains(el)&&ids.has(el.id))throw Error("Replacement ID conflicts with existing artwork.");
 target.replaceWith(next);return next;
}
export function applyCompositeFinish(svg,effects,raw,index){
 const o=finishOptions(raw),groups=directGroups(svg),selected=o.scope==="all"?groups:groups.filter(g=>groupIndex(g)===index);
 if(!selected.length)throw Error("Choose a registered composite group.");
 const protectedGroup=g=>(g.getAttribute("data-vf-label")||"").endsWith(" · protected trace");
 const targets=selected.filter(g=>o.includeProtected||!protectedGroup(g));
 if(!targets.length)throw Error("Selected group is protected. Explicitly allow finishing protected groups to proceed.");
 const next={...effects},allPaths=groups.flatMap(g=>[...g.children].filter(p=>p.localName==="path")),paths=targets.flatMap(g=>[...g.children].filter(p=>p.localName==="path"));
 if(paths.length>1200)throw Error("Finish fewer components at once.");
 const vb=(svg.getAttribute("viewBox")||"").trim().split(/[\s,]+/).map(Number);
 if(vb.length!==4||!vb.every(Number.isFinite)||vb[2]<=0||vb[3]<=0)throw Error("Invalid composite artboard.");
 const palette=[...new Set(allPaths.map(p=>p.getAttribute("fill")).filter(hex))].slice(0,256),counts=new Map();
 for(const p of allPaths){const fill=p.getAttribute("fill");if(hex(fill))counts.set(fill,(counts.get(fill)||0)+1);}
 const canonical=palette.slice().sort((a,b)=>(counts.get(b)||0)-(counts.get(a)||0)||a.localeCompare(b));
 // Build a deterministic compact palette, favoring frequently used colors.
 const anchors=[];for(const c of canonical)if(perceptualMatch(c,anchors)===c)anchors.push(c);
 let colors=0,lines=0,surfaces=0,skipped=0,relit=0;
 if(o.recipe!=="none"&&paths.length>80)throw Error("Surface assignment limited to 80 paths per preview; select a smaller group.");
 for(const p of paths){
  if(!p.id||p.hasAttribute("transform")||p.closest('[display="none"],[visibility="hidden"],[mask],[clip-path],[data-vf-owner]')){skipped++;continue;}
  const fill=p.getAttribute("fill");if(!hex(fill)){skipped++;continue;}
  // Existing authored effects and strokes are preserved unless a separate explicit relight is requested.
  if(o.palette&&!Object.hasOwn(next,p.id)){const color=perceptualMatch(fill,anchors);if(color!==fill){p.setAttribute("fill",color);colors++;}}
  if(o.outline&&!Object.hasOwn(next,p.id)&&(!p.hasAttribute("stroke")||p.getAttribute("stroke")==="none")){
   const m=/^translate\(([-+\deE.]+) ([-+\deE.]+)\) scale\(([-+\deE.]+) ([-+\deE.]+)\)$/.exec(p.parentElement.getAttribute("transform")||"");
   const sx=m?Number(m[3]):NaN,sy=m?Number(m[4]):NaN;
   // Artboard width approximated in local coordinates. Refuse altered/nonuniform registrations.
   if(Number.isFinite(sx)&&Number.isFinite(sy)&&sx>0&&sy>0&&Math.max(sx,sy)/Math.min(sx,sy)<=1.05){
    const width=Math.max(vb[2],vb[3])*o.weight/100/Math.sqrt(sx*sy);
    if(Number.isFinite(width)&&width>0&&width<=100){p.setAttribute("stroke",o.ink);p.setAttribute("stroke-width",Number(width.toFixed(5)));p.setAttribute("stroke-linejoin","round");p.setAttribute("stroke-linecap","round");lines++;}
   }
  }
  if(o.recipe!=="none"&&!Object.hasOwn(next,p.id)){next[p.id]=surfaceSettings({recipe:o.recipe,color:p.getAttribute("fill"),lightAngle:o.lightAngle,intensity:o.intensity});surfaces++;}
  if(o.relight&&next[p.id]?.type==="surface"){next[p.id]=relightSurfaceEffects({[p.id]:next[p.id]},{lightAngle:o.lightAngle,intensity:o.intensity})[p.id];relit++;}
 }
 return {effects:next,colors,lines,surfaces,relit,skipped,protectedSkipped:selected.length-targets.length};
}
