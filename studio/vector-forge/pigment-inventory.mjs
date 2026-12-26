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
  const metadata={};for(const k of ["reference","source"])if(row[k]!==undefined){if(typeof row[k]!=="string"||row[k].length>160||/[\u0000-\u001f]/.test(row[k]))throw Error("Invalid catalog reference metadata.");metadata[k]=row[k];}
  return {id,brand,name,hex:row.hex.toLowerCase(),...metadata,...(row.owned===undefined?{}:{owned:row.owned})};
 });
}
export function mergePigmentCatalog(current,imported){
 const map=new Map(current.map(x=>[x.id,x]));
 for(const row of imported){const old=map.get(row.id);map.set(row.id,{...old,...row,owned:row.owned??old?.owned??false});}
 if(map.size>PIGMENT_LIMIT)throw Error("Inventory exceeds 512 pigments.");
 return [...map.values()];
}
export const pigmentEnvelope=rows=>({version:1,inks:rows.map(({brand,name,hex,owned,reference,source})=>({brand,name,hex,owned:owned===true,...(reference?{reference}:{}),...(source?{source}:{})}))});
const lab=hex=>{const p=hexToOklch(hex),h=p.h*Math.PI/180;return [p.l,p.c*Math.cos(h),p.c*Math.sin(h)];};
const distance=(x,y)=>Math.hypot(...x.map((v,i)=>v-y[i]));
export function rankPigments(palette,rows,{ownedOnly=true}={}){
 const colors=paletteText(palette.join(","));
 const allowed=rows.filter(row=>!ownedOnly||row.owned).map(row=>({...row,lab:lab(row.hex)}));
 return colors.map(target=>{const x=lab(target);return {target,matches:allowed.map(({lab:y,...row})=>({...row,distance:distance(x,y)})).sort((a,b)=>a.distance-b.distance||(a.id<b.id?-1:a.id>b.id?1:0)).slice(0,3)};});
}
// The nearest displayed palette cluster receives each visible pixel's
// fractional alpha weight. This is sampled display-color coverage, not a
// physical estimate of ink quantity or skin saturation.
// Alpha-weighted representative screen colors. A soft wash remains evidence
// even when no pixel reaches 50% opacity. The bounded 12-bit bins keep sampling
// deterministic without conflating RGB hue distance with OKLab matching.
export function inkMapPalette(rgba,count=8){
 if(!(rgba instanceof Uint8ClampedArray||rgba instanceof Uint8Array)||rgba.length%4||rgba.length>320*320*4||!Number.isInteger(count)||count<2||count>16)throw Error("Invalid ink map sample.");
 const bins=new Map();for(let i=0;i<rgba.length;i+=4){const a=rgba[i+3]/255;if(!a)continue;const r=rgba[i],g=rgba[i+1],b=rgba[i+2],key=(r>>4)*256+(g>>4)*16+(b>>4),v=bins.get(key)||[0,0,0,0];v[0]+=r*a;v[1]+=g*a;v[2]+=b*a;v[3]+=a;bins.set(key,v);}
 const hex=v=>"#"+v.map(x=>Math.max(0,Math.min(255,Math.round(x))).toString(16).padStart(2,"0")).join("");
 const points=[...bins.values()].map(v=>{const h=hex(v.slice(0,3).map(x=>x/v[3]));return {hex:h,lab:lab(h),n:v[3]};}).sort((a,b)=>b.n-a.n||a.hex.localeCompare(b.hex));
 if(!points.length)throw Error("No visible artwork colors.");const picked=[points[0]];while(picked.length<Math.min(count,points.length)){let best=null,score=-1;for(const p of points){if(picked.some(q=>q.hex===p.hex))continue;const value=Math.min(...picked.map(q=>distance(p.lab,q.lab)))*Math.sqrt(p.n);if(value>score){best=p;score=value;}}if(!best)break;picked.push(best);}return picked.map(p=>p.hex);
}
export function artworkInkRegionMap(rgba,w,h,palette){
 if(!(rgba instanceof Uint8ClampedArray||rgba instanceof Uint8Array)||!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>320||h>320||rgba.length!==w*h*4||!Array.isArray(palette))throw Error("Invalid artwork color coverage sample.");
 const colors=paletteText(palette.join(",")),labs=colors.map(lab),weights=new Float64Array(colors.length),labels=new Uint8Array(w*h);labels.fill(255);let total=0;const cache=new Map();
 for(let i=0;i<rgba.length;i+=4){const a=rgba[i+3];if(!a)continue;const key=rgba[i]*65536+rgba[i+1]*256+rgba[i+2];let best=cache.get(key);if(best===undefined){const c=lab("#"+key.toString(16).padStart(6,"0"));let dist=Infinity;best=0;for(let j=0;j<labs.length;j++){const d=distance(c,labs[j]);if(d<dist){best=j;dist=d;}}cache.set(key,best);}labels[i/4]=best;weights[best]+=a;total+=a;}
 if(!total)throw Error("No visible artwork colors.");
 const coverage=colors.map((target,i)=>({target,fraction:weights[i]/total})).sort((a,b)=>b.fraction-a.fraction||a.target.localeCompare(b.target));return {w,h,palette:colors,labels,coverage};
}
export function artworkPigmentCoverage(rgba,w,h,palette){return artworkInkRegionMap(rgba,w,h,palette).coverage;}
export function renderInkRegionMap(map,rgba,selected=null){
 if(!(map?.labels instanceof Uint8Array)||map.labels.length*4!==rgba.length||selected!==null&&!map.palette.includes(selected))throw Error("Invalid ink zone preview.");
 const colors=map.palette.map(h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16))),out=new Uint8ClampedArray(rgba.length);
 for(let i=0;i<map.labels.length;i++){const idx=map.labels[i],k=i*4;if(idx===255)continue;if(idx>=colors.length)throw Error("Invalid ink zone label.");const active=selected===null||map.palette[idx]===selected;if(active){out.set([...colors[idx],rgba[k+3]],k);}else{const gray=Math.round(.2126*rgba[k]+.7152*rgba[k+1]+.0722*rgba[k+2]);out.set([gray,gray,gray,rgba[k+3]*.2],k);}}return out;
}
export function artworkInkPlan(coverage,rows){
 if(!Array.isArray(coverage)||coverage.length<1||coverage.length>32||coverage.some(x=>!validHex(x?.target)||!Number.isFinite(x.fraction)||x.fraction<0||x.fraction>1)||new Set(coverage.map(x=>x.target.toLowerCase())).size!==coverage.length)throw Error("Invalid artwork color coverage.");
 const colors=coverage.map(x=>x.target),owned=rankPigments(colors,rows,{ownedOnly:true}),catalog=rankPigments(colors,rows,{ownedOnly:false});
 return coverage.map((x,i)=>({...x,owned:owned[i].matches[0]||null,catalog:catalog[i].matches[0]||null}));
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

// Bounded, reproducible selection of two or three owned reference colors.
// Screen-space comparisons only: a linear-light RGB convex combination is
// deliberately not an empirical model of real tattoo pigment mixing.
export function suggestPigmentMixture(target,rows){
 if(!validHex(target))throw Error("Choose a six-digit target color.");
 const desired=lab(target),unique=new Map();for(const r of rows.filter(r=>r.owned).sort((a,b)=>a.id.localeCompare(b.id)))if(!unique.has(r.hex))unique.set(r.hex,r);
 const ranked=[...unique.values()].map(pigment=>({pigment,d:distance(desired,lab(pigment.hex))})).sort((a,b)=>a.d-b.d||a.pigment.id.localeCompare(b.pigment.id)),pool=ranked.slice(0,18).map(x=>x.pigment);
 if(pool.length<2)return null;
 // Include all previous 25/50/75 pair comparisons over the nearest twenty
 // candidates and a 10%-step pair/triple search over the nearest eighteen.
 let best=null,checks=0;
 const consider=ingredients=>{const {hex}=comparePigmentMixture(ingredients),d=distance(desired,lab(hex));checks++;if(!best||d<best.distance-1e-12||(Math.abs(d-best.distance)<1e-12&&ingredients.length<best.ingredients.length))best={ingredients,hex,distance:d};};
 const pair=suggestPigmentPair(target,rows);if(pair)consider([{pigment:pair.a,weight:100-pair.fraction*100},{pigment:pair.b,weight:pair.fraction*100}]);
 for(let i=0;i<pool.length;i++)for(let j=i+1;j<pool.length;j++){
  for(let a=1;a<10;a++)consider([{pigment:pool[i],weight:10*a},{pigment:pool[j],weight:100-10*a}]);
  for(let k=j+1;k<pool.length;k++)for(let a=1;a<=8;a++)for(let b=1;b<10-a;b++)consider([{pigment:pool[i],weight:10*a},{pigment:pool[j],weight:10*b},{pigment:pool[k],weight:100-10*a-10*b}]);
 }
 return {...best,single:{pigment:ranked[0].pigment,distance:ranked[0].d},compared:checks};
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

// Project-local immutable snapshots. Inventory updates must not silently change
// a saved digital recipe, palette, or reference sheet.
export function normalizePigmentProject(raw){
 const empty={version:1,recipes:[],palette:[],skin:"#bb8b72",opacity:75,selected:null};
 if(!raw||raw.version!==1)return empty;
 const snapshot=v=>{try{return readPigmentCatalog({version:1,inks:[v]})[0]}catch{return null}};
 const recipes=[];
 for(const row of Array.isArray(raw.recipes)?raw.recipes.slice(0,48):[]){
  const a=snapshot(row?.a),b=snapshot(row?.b),name=typeof row?.name==="string"?row.name.trim().slice(0,80):"",weight=row?.weight;
  if(name&&Array.isArray(row?.ingredients)){const ingredients=row.ingredients.map(x=>({pigment:snapshot(x?.pigment),weight:x?.weight}));try{comparePigmentMixture(ingredients);recipes.push({name,ingredients,...(validHex(row.target)?{target:row.target.toLowerCase()}:{})});}catch{/* invalid reference remains omitted */}}
  else if(a&&b&&name&&Number.isInteger(weight)&&weight>=0&&weight<=100)recipes.push({name,a,b,weight});
 }
 const palette=[];
 for(const row of Array.isArray(raw.palette)?raw.palette.slice(0,32):[]){const pigment=snapshot(row?.pigment);if(pigment&&validHex(row.target))palette.push({target:row.target,pigment});}
 const inkPlan=[];for(const row of Array.isArray(raw.inkPlan)?raw.inkPlan.slice(0,48):[]){const ink=snapshot(row);if(ink&&!inkPlan.some(x=>x.id===ink.id))inkPlan.push(ink);}
 return {version:1,recipes,palette,...(inkPlan.length?{inkPlan}:{}),skin:validHex(raw.skin)?raw.skin:empty.skin,opacity:Number.isInteger(raw.opacity)&&raw.opacity>=0&&raw.opacity<=100?raw.opacity:empty.opacity,selected:snapshot(raw.selected)};
}
export function digitalSkinPreview(hex,skin,opacity){
 return comparePigmentPair(skin,hex,opacity/100);
}
export function pigmentReferenceSheet(raw){
 const p=normalizePigmentProject(raw),esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const rows=[...(p.inkPlan||[]).map(x=>({name:x.brand+" · "+x.name,hex:x.hex,note:"Project ink plan · "+(x.owned?"owned":"not marked owned")+" · "+(x.reference||"catalog reference")})),...p.palette.map(x=>({name:x.pigment.brand+" · "+x.pigment.name,hex:x.pigment.hex,note:"Artwork "+x.target+" · "+(x.pigment.reference||"custom reference")})),...p.recipes.map(x=>({name:x.name,hex:pigmentRecipeColor(x),note:(x.target?"Target "+x.target+" · ":"")+pigmentRecipeLabel(x)+" (digital weights)"})),...(p.selected?[{name:p.selected.brand+" · "+p.selected.name,hex:p.selected.hex,note:p.selected.reference||"selected reference"}]:[])];
 const h=120+rows.length*55;
 return '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="'+h+'" viewBox="0 0 960 '+h+'"><rect width="100%" height="100%" fill="#fff"/><g font-family="sans-serif" fill="#202120"><text x="24" y="34" font-size="22">INKLITH · Pigment reference</text><text x="24" y="60" font-size="14">Display colors and digital blends only. Not physical ink ratios or healed tattoo predictions.</text><text x="24" y="83" font-size="13">Reference / digital skin preview ('+esc(p.skin)+', '+p.opacity+'% display weight)</text>'+rows.map((r,i)=>{const y=100+i*55;return '<rect x="24" y="'+y+'" width="42" height="42" fill="'+r.hex+'"/><rect x="73" y="'+y+'" width="42" height="42" fill="'+digitalSkinPreview(r.hex,p.skin,p.opacity)+'"/><text x="130" y="'+(y+15)+'" font-size="16">'+esc(r.name)+'</text><text x="130" y="'+(y+35)+'" font-size="12">'+esc(r.hex+' · '+r.note)+'</text>';}).join("")+'</g></svg>';
}

// Weighted linear-light screen mix, not a physical recipe. Relative weights
// are normalized and preserved in the editable reference snapshot.
export function comparePigmentMixture(ingredients){
 if(!Array.isArray(ingredients)||ingredients.length<2||ingredients.length>5||ingredients.some(x=>!validHex(x?.pigment?.hex)||!Number.isFinite(x.weight)||x.weight<=0||x.weight>1000))throw Error("Choose 2–5 valid swatches with positive digital weights.");
 const total=ingredients.reduce((s,x)=>s+x.weight,0),rgb=[0,0,0];for(const {pigment,weight} of ingredients)for(let c=0;c<3;c++)rgb[c]+=decode(parseInt(pigment.hex.slice(1+c*2,3+c*2),16)/255)*weight/total;
 return {hex:"#"+rgb.map(x=>Math.round(255*encode(x)).toString(16).padStart(2,"0")).join(""),weights:ingredients.map(x=>x.weight/total)};
}
export function pigmentRecipeColor(recipe){return recipe.ingredients?comparePigmentMixture(recipe.ingredients).hex:comparePigmentPair(recipe.a.hex,recipe.b.hex,recipe.weight/100);}
export function pigmentRecipeLabel(recipe){return recipe.ingredients?recipe.ingredients.map(x=>x.pigment.name+" "+x.weight+" parts").join(" / "):recipe.a.name+" "+(100-recipe.weight)+"% / "+recipe.b.name+" "+recipe.weight+"%";}
export function compositeArtworkSkin(rgba,w,h,skin,opacity){
 if(!(rgba instanceof Uint8ClampedArray||rgba instanceof Uint8Array)||!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>320||h>320||rgba.length!==w*h*4||!validHex(skin)||!Number.isFinite(opacity)||opacity<0||opacity>100)throw Error("Invalid digital preview sample.");
 const bg=[1,3,5].map(i=>decode(parseInt(skin.slice(i,i+2),16)/255)),lut=Array.from({length:256},(_,i)=>decode(i/255)),out=new Uint8ClampedArray(rgba.length);
 for(let i=0;i<rgba.length;i+=4){const alpha=rgba[i+3]/255*opacity/100;for(let c=0;c<3;c++)out[i+c]=Math.round(255*encode(lut[rgba[i+c]]*alpha+bg[c]*(1-alpha)));out[i+3]=255;}
 return out;
}
// RFC 4180-style bounded text catalog import. Manufacturer references are
// optional factual fields; ownership absent must survive refresh.
export function readPigmentCSV(text){
 if(typeof text!=="string"||text.length>250000)throw Error("Catalog exceeds 250 KB.");
 const rows=[];let row=[],field="",quoted=false,afterQuote=false;
 for(let i=0;i<=text.length;i++){let c=text[i]??"\n";if(quoted){if(c==='"'&&text[i+1]==='"'){field+='"';i++;}else if(c==='"'){quoted=false;afterQuote=true;}else{field+=c;}continue;}if(c==='"'&&!field&&!afterQuote){quoted=true;continue;}if(afterQuote&&c!==","&&c!=="\r"&&c!=="\n")throw Error("Invalid CSV quote.");if(c===","){row.push(field);field="";afterQuote=false;}else if(c==="\r"||c==="\n"){if(c==="\r"&&text[i+1]==="\n")i++;row.push(field);if(row.some(x=>x.trim()))rows.push(row);row=[];field="";afterQuote=false;}else field+=c;}
 if(quoted)throw Error("Unclosed CSV quote.");const header=rows.shift()?.map(x=>x.trim().toLowerCase().replace(/^\uFEFF/,""))??[];if(!["brand","name","hex"].every(x=>header.includes(x))||new Set(header).size!==header.length)throw Error("CSV needs unique brand, name, hex columns.");
 return readPigmentCatalog({version:1,inks:rows.map(r=>{if(r.length!==header.length)throw Error("CSV row length differs from header.");const x=Object.fromEntries(header.map((k,i)=>[k,r[i].trim()]));let out={brand:x.brand,name:x.name,hex:x.hex};for(const k of ["reference","source"])if(x[k])out[k]=x[k];if(x.owned){if(!["true","false"].includes(x.owned.toLowerCase()))throw Error("Owned must be true or false.");out.owned=x.owned.toLowerCase()==="true";}return out;})});
}

// Artist-selected local reference sample. A small median neighborhood rejects
// transparent areas and reduces JPEG/pixel noise; no calibration or optics.
export function samplePigmentReference(rgba,w,h,x,y){
 if(!(rgba instanceof Uint8ClampedArray||rgba instanceof Uint8Array)||!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>768||h>768||rgba.length!==w*h*4||![x,y].every(Number.isFinite)||x<0||x>=w||y<0||y>=h)throw Error("Invalid reference sample.");
 const c=[[],[],[]],cx=Math.floor(x),cy=Math.floor(y);
 for(let j=Math.max(0,cy-2);j<=Math.min(h-1,cy+2);j++)for(let i=Math.max(0,cx-2);i<=Math.min(w-1,cx+2);i++){const k=(j*w+i)*4;if(rgba[k+3]<200)continue;for(let q=0;q<3;q++)c[q].push(rgba[k+q]);}
 if(!c[0].length)throw Error("Choose an opaque area of the chart.");
 return "#"+c.map(a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)].toString(16).padStart(2,"0")).join("");
}

// Artist-reviewed digital reference substitution for a tattoo texture. The
// original shade offsets within each target zone and exact alpha are retained.
// This is not spectral simulation, skin chemistry, or a healed prediction.
export function recolorTattooReferencePixels(rgba,w,h,targets,ownedRows){
 if(!(rgba instanceof Uint8ClampedArray||rgba instanceof Uint8Array)||!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w*h>4_000_000||rgba.length!==w*h*4||!Array.isArray(targets))throw Error("Tattoo reference preview exceeds pixel budget.");
 const rows=rankPigments(targets,ownedRows,{ownedOnly:true});if(!rows.length||rows.some(r=>!r.matches.length))throw Error("Mark owned ink references in Color Studio before previewing.");
 const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),entries=rows.map(r=>({target:r.target,pigment:r.matches[0],lab:lab(r.target),delta:rgb(r.matches[0].hex).map((v,i)=>v-rgb(r.target)[i])})),out=new Uint8ClampedArray(rgba),lookup=new Map();
 for(let k=0;k<rgba.length;k+=4){if(!rgba[k+3])continue;const key=(rgba[k]>>4)*256+(rgba[k+1]>>4)*16+(rgba[k+2]>>4);let entry=lookup.get(key);if(!entry){const h="#"+[rgba[k],rgba[k+1],rgba[k+2]].map(v=>((v>>4)*16+8).toString(16).padStart(2,"0")).join(""),c=lab(h);entry=entries.reduce((a,b)=>distance(c,b.lab)<distance(c,a.lab)?b:a);lookup.set(key,entry);}for(let j=0;j<3;j++)out[k+j]=rgba[k+j]+entry.delta[j];}
 return {rgba:out,mappings:entries.map(({target,pigment})=>({target,pigment:{id:pigment.id,brand:pigment.brand,name:pigment.name,hex:pigment.hex}}))};
}
