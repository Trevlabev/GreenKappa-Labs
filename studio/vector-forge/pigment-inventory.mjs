import {hexToOklch} from "./advanced.mjs";
import {paletteText} from "./color-lab.mjs";
export const PIGMENT_LIMIT=512;
const validHex=v=>typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v);
function pigmentKey(brand,name){return JSON.stringify([brand.toLowerCase(),name.toLowerCase()]);}
function cleanName(value,label){if(typeof value!=="string"||!value.trim()||value.trim().length>80||/[\u0000-\u001f]/.test(value))throw Error("Enter a valid "+label+".");return value.trim();}
export function readPigmentCatalog(input){
 if(!input||input.version!==1||!Array.isArray(input.inks)||input.inks.length>PIGMENT_LIMIT)throw Error("Expected version 1 and an inks array (maximum 512).");
 const seen=new Set();
 return input.inks.map(row=>{
  const brand=cleanName(row?.brand,"brand"),name=cleanName(row?.name,"ink name");
  if(!validHex(row.hex))throw Error("Pigment swatch requires six-digit hex color.");
  if(row.owned!==undefined&&typeof row.owned!=="boolean")throw Error("Owned must be true or false.");
  const id=pigmentKey(brand,name);
  if(seen.has(id))throw Error("Duplicate pigment: "+brand+" / "+name);
  seen.add(id);
  return {id,brand,name,hex:row.hex.toLowerCase(),...(row.owned===undefined?{}:{owned:row.owned})};
 });
}
export function mergePigmentCatalog(current,imported){
 const map=new Map(current.map(x=>[x.id,x]));
 for(const row of imported){const old=map.get(row.id);map.set(row.id,{...row,owned:row.owned??old?.owned??false});}
 if(map.size>PIGMENT_LIMIT)throw Error("Inventory exceeds 512 pigments.");
 return [...map.values()];
}
export const pigmentEnvelope=rows=>({version:1,inks:rows.map(({brand,name,hex,owned})=>({brand,name,hex,owned:owned===true}))});
const lab=hex=>{const p=hexToOklch(hex),h=p.h*Math.PI/180;return [p.l,p.c*Math.cos(h),p.c*Math.sin(h)];};
const distance=(x,y)=>Math.hypot(...x.map((v,i)=>v-y[i]));
export function rankPigments(palette,rows,{ownedOnly=true}={}){
 const colors=paletteText(palette.join(","));
 const allowed=rows.filter(row=>!ownedOnly||row.owned).map(row=>({...row,lab:lab(row.hex)}));
 return colors.map(target=>{const x=lab(target);return {target,matches:allowed.map(({lab:y,...row})=>({...row,distance:distance(x,y)})).sort((a,b)=>a.distance-b.distance||(a.id<b.id?-1:a.id>b.id?1:0)).slice(0,3)};});
}
// Digital linear-light color interpolation; intentionally not a pigment mixing,
// optical skin, or healed-tattoo model.
const decode=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
const encode=v=>v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055;
export function comparePigmentPair(a,b,fraction){
 if(!validHex(a)||!validHex(b)||!Number.isFinite(fraction)||fraction<0||fraction>1)throw Error("Choose two valid swatches and a weight from zero to one.");
 const rgb=s=>[1,3,5].map(i=>decode(parseInt(s.slice(i,i+2),16)/255));
 const x=rgb(a),y=rgb(b);
 return "#"+x.map((v,i)=>Math.round(255*encode(v*(1-fraction)+y[i]*fraction)).toString(16).padStart(2,"0")).join("");
}
// Search a bounded set of nearby available reference swatches. These are
// candidate digital color comparisons, never instructions for mixing real ink.
export function suggestPigmentPair(target,rows){
 if(!validHex(target))throw Error("Choose a six-digit target color.");
 const desired=lab(target),pool=rows.filter(x=>x.owned).map(row=>({row,d:distance(desired,lab(row.hex))})).sort((a,b)=>a.d-b.d||(a.row.id<b.row.id?-1:1)).slice(0,20);
 let best=null;
 for(let i=0;i<pool.length;i++)for(let j=i+1;j<pool.length;j++)for(const fraction of [.25,.5,.75]){
  const a=pool[i].row,b=pool[j].row,hex=comparePigmentPair(a.hex,b.hex,fraction),d=distance(desired,lab(hex));
  if(!best||d<best.distance)best={a,b,hex,fraction,distance:d};
 }
 return best;
}

// Distinct digital swatch assignment: bounded rectangular Hungarian minimizer.
// Independent nearest-neighbour matches can collapse different design colors.
// Deduplicate identical display colors, then minimize total OKLab distance.
export function planOwnedPalette(palette,rows){
 const targets=paletteText(palette.join(",")),unique=new Map();
 for(const row of rows.filter(r=>r.owned).sort((a,b)=>a.id.localeCompare(b.id)))if(!unique.has(row.hex))unique.set(row.hex,row);
 const pool=[...unique.values()];if(pool.length<targets.length)throw Error("Need at least "+targets.length+" distinct owned swatches; reduce the color set or add inventory.");
 const a=targets.map(lab),b=pool.map(r=>lab(r.hex)),n=a.length,m=b.length;
 const cost=a.map(x=>b.map(y=>distance(x,y))),u=new Float64Array(n+1),v=new Float64Array(m+1),p=new Int32Array(m+1),way=new Int32Array(m+1);
 for(let i=1;i<=n;i++){
  p[0]=i;let j0=0;const min=new Float64Array(m+1).fill(Infinity),used=new Uint8Array(m+1);
  do{used[j0]=1;const i0=p[j0];let delta=Infinity,j1=0;
   for(let j=1;j<=m;j++)if(!used[j]){const cur=cost[i0-1][j-1]-u[i0]-v[j];if(cur<min[j]){min[j]=cur;way[j]=j0;}if(min[j]<delta){delta=min[j];j1=j;}}
   for(let j=0;j<=m;j++)if(used[j]){u[p[j]]+=delta;v[j]-=delta;}else min[j]-=delta;
   j0=j1;
  }while(p[j0]!==0);
  do{const j1=way[j0];p[j0]=p[j1];j0=j1;}while(j0!==0);
 }
 const selected=new Array(n);for(let j=1;j<=m;j++)if(p[j])selected[p[j]-1]=j-1;
 return targets.map((target,i)=>({target,pigment:pool[selected[i]],distance:cost[i][selected[i]]}));
}
