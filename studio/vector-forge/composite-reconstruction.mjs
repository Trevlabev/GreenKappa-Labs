// Composite trace policy: registered path records, stable ownership, optional guarded palette matching.
import {normalizeSemanticRegions,normalizeComponentProfile} from "./semantic-trace.mjs";
import {normalizePathData} from "./svg-path.mjs";
export function compositeGeometryKey(regions,global,options){
 const r=normalizeSemanticRegions(regions).map(({profile,...shape})=>shape.kind==="mask"?{...shape,mask:Array.from(shape.mask)}:shape);
 return JSON.stringify({regions:r,global:normalizeComponentProfile(global),palette:options.palette===true,seams:options.seams!==false});
}
export function effectiveProfiles(regions,global){
 const p=normalizeComponentProfile(global);return normalizeSemanticRegions(regions).map(r=>r.profile||p);
}
export function canRebuildSelected(oldProfiles,newProfiles,index){
 return Number.isInteger(index)&&index>=0&&index<newProfiles.length&&oldProfiles.length===newProfiles.length&&newProfiles.every((p,i)=>i===index||JSON.stringify(p)===JSON.stringify(oldProfiles[i]));
}
export function tracePathRecords(result){
 const root=new DOMParser().parseFromString(result.svg,"image/svg+xml").documentElement;
 if(root.localName!=="svg"||root.querySelector("parsererror")||root.querySelectorAll("*").length>1501)throw Error("Invalid trace result.");
 const paths=[...root.querySelectorAll("path")];if(paths.length!==result.regions||paths.some(p=>p.parentElement!==root))throw Error("Trace path registration differs.");
 return paths.map(p=>{const d=normalizePathData(p.getAttribute("d")),fill=p.getAttribute("fill"),rule=p.getAttribute("fill-rule");if(!/^#[a-f0-9]{6}$/i.test(fill||"")||rule!=="evenodd")throw Error("Unexpected trace paint.");return {d,fill:fill.toLowerCase(),rule};});
}
export function referenceGroups(result,records,count){
 if(!Number.isInteger(count)||count<1||count>12||!Array.isArray(result.semantic?.regionGroups)||result.semantic.regionGroups.length!==records.length)throw Error("Missing shared boundary reference.");
 const groups=Array.from({length:count+1},()=>[]);
 result.semantic.regionGroups.forEach((n,i)=>{if(!Number.isInteger(n)||n<0||n>count)throw Error("Invalid reference ownership.");groups[n].push(records[i]);});return groups;
}
export function boundaryBand(labels,w,h,index){
 if(labels.length!==w*h||!Number.isInteger(index)||index<1||index>12)throw Error("Invalid boundary reference.");
 const band=new Uint8Array(labels.length);
 // One-sample band on both sides of a component ownership boundary.
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x,inside=labels[i]===index;
  for(const j of [x?i-1:-1,x+1<w?i+1:-1,y?i-w:-1,y+1<h?i+w:-1])if(j>=0&&(labels[j]===index)!==inside){band[i]=1;break;}
 }
 return band;
}
export function compareSeam(before,after,labels,band,index){
 if(before.length!==after.length||before.length!==labels.length*4||band.length!==labels.length)throw Error("Seam dimensions differ.");
 let samples=0,missing=0,added=0,spillBefore=0,spillAfter=0;
 for(let i=0;i<labels.length;i++){
  const a=before[i*4+3]>=128,b=after[i*4+3]>=128;
  if(labels[i]!==index){spillBefore+=+a;spillAfter+=+b;}
  if(!band[i])continue;samples++;missing+=+(a&&!b);added+=+(!a&&b);
 }
 // At most 2% of boundary-band samples, minimum two for antialias/registration rounding.
 const limit=Math.max(2,Math.floor(samples*.02));
 return {samples,missing,added,spillBefore,spillAfter,limit,accepted:missing+added<=limit&&spillAfter<=spillBefore+limit};
}
export function nearestSharedPaint(fill,palette,maxDelta=6){
 if(!/^#[a-f0-9]{6}$/i.test(fill)||!Array.isArray(palette))throw Error("Invalid palette paint.");
 const rgb=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),a=rgb(fill);let best=fill,dist=Infinity;
 for(const p of palette){if(!/^#[a-f0-9]{6}$/i.test(p))continue;const b=rgb(p),diff=a.map((v,i)=>Math.abs(v-b[i])),d=diff.reduce((n,v)=>n+v*v,0);if(Math.max(...diff)<=maxDelta&&d<dist){dist=d;best=p;}}
 return best;
}
export function validateCompositeBudget(groups){
 let paths=0,chars=0,commands=0;
 for(const g of groups){if(!Array.isArray(g.records))throw Error("Missing component paths.");for(const p of g.records){paths++;chars+=p.d.length+150;commands+=(p.d.match(/[MmLlHhVvCcSsQqTtAaZz]/g)||[]).length;}}
 if(!paths)throw Error("No visible components to assemble.");
 if(paths>4500||chars>550000||commands>60000)throw Error("Composite exceeds local editable geometry budget. Reduce component detail or palette size.");
 return {paths,chars,commands};
}
