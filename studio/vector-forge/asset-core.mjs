// Local asset ingestion. No network, SVG execution, or private-library upload.
export const ASSET_LIMIT=16000000;
export const ASSET_KINDS=["palette","brush","grain","dither","normal","roughness","arm","fixture","sprite"];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hex=v=>typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v);
export function validateAssetPack(raw){
 if(!raw||raw.format!=="vector-forge-assets"||raw.version!==1||!Array.isArray(raw.assets)||raw.assets.length>600)throw Error("Invalid asset pack or over 600 assets.");
 const ids=new Set(),assets=[];
 for(const a of raw.assets){
  if(!a||typeof a.id!=="string"||!/^[a-z0-9-]{1,100}$/.test(a.id)||ids.has(a.id)||!ASSET_KINDS.includes(a.kind)||typeof a.name!=="string"||!a.name.trim()||a.name.length>160||typeof a.license!=="string"||a.license.length>200||typeof a.source!=="string"||a.source.length>2000||typeof a.sha256!=="string"||!/^[0-9a-f]{64}$/i.test(a.sha256))throw Error("Invalid or duplicate asset metadata.");
  if(!/^(CC0-1\.0|Original generated research asset|Original AI-generated engineering fixture)(;|$)/i.test(a.license))throw Error("Asset is not approved for this runtime library.");
  const b={id:a.id,kind:a.kind,name:a.name,license:a.license,source:a.source,sha256:a.sha256.toLowerCase()};
  if(a.kind==="palette"){if(!Array.isArray(a.colors)||a.colors.length<2||a.colors.length>32||!a.colors.every(hex))throw Error("Invalid palette.");b.colors=a.colors.map(v=>v.toLowerCase());}
  else if(a.kind==="fixture"){if(typeof a.svg!=="string"||a.svg.length>600000||!/^<svg[\s>]/.test(a.svg.trim()))throw Error("Invalid fixture SVG.");b.svg=a.svg;}
  else if(a.kind==="sprite"){if(typeof a.png!=="string"||a.png.length>180000||!/^iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$/.test(a.png)||a.png.length<44||a.png.length%4)throw Error("Invalid sprite PNG.");const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",header=[];for(let i=0;i<32;i+=4){const v=(alphabet.indexOf(a.png[i])<<18)|(alphabet.indexOf(a.png[i+1])<<12)|(alphabet.indexOf(a.png[i+2])<<6)|alphabet.indexOf(a.png[i+3]);header.push((v>>>16)&255,(v>>>8)&255,v&255);}const word=i=>header[i]*16777216+header[i+1]*65536+header[i+2]*256+header[i+3];if(word(8)!==13||word(12)!==0x49484452||word(16)<1||word(16)>256||word(20)<1||word(20)>256)throw Error("Sprite dimensions exceed the 256-pixel reference budget.");b.png=a.png;}
  else{
   const channels=a.kind==="normal"||a.kind==="arm"?3:1;
   if(!Number.isInteger(a.size)||a.size<4||a.size>32||!Array.isArray(a.values)||a.values.length!==a.size*a.size*channels||!a.values.every(v=>Number.isInteger(v)&&v>=0&&v<=255))throw Error("Invalid sampled map.");
   b.size=a.size;b.values=a.values;
  }
  ids.add(b.id);assets.push(b);
 }return assets;
}
// Sampled tip envelope: describes a vector pen, not raster-brush stamping.
export function tipProfile(asset){
 if(!asset||asset.kind!=="brush")return {aspect:1,density:1};
 let mass=0,xx=0,yy=0;const n=asset.size;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const a=asset.values[y*n+x]/255;mass+=a;xx+=a*((x+.5)/n-.5)**2;yy+=a*((y+.5)/n-.5)**2;}
 return {aspect:clamp(Math.sqrt((yy+.00001)/(xx+.00001)),.25,1.5),density:clamp(mass/(n*n)*3,.15,1)};
}
export function brushPoints(points,asset,grain=null){
 const p=tipProfile(asset);return points.map((v,i)=>{
  const g=grain&&grain.kind==="grain"?.8+.2*grain.values[(i*17)%grain.values.length]/255:1;
  return {...v,p:clamp((Number.isFinite(v.p)?v.p:.5)*Math.sqrt(p.aspect)*g,.04,1)};
 });
}
// Discrete directional relief, derived from normal vectors and optional roughness.
// Output grouped editable path data in unit-cell coordinates, never embedded bitmap.
export function surfaceRelief(normal,roughness,angle=315,strength=.25){
 if(!normal||normal.kind!=="normal")return [];
 const n=normal.size,theta=angle*Math.PI/180,lx=.65*Math.cos(theta),ly=.65*Math.sin(theta),lz=Math.sqrt(1-.65**2);
 const levels=new Map(),s=clamp(Number(strength)||0,0,.65);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const k=(y*n+x)*3,ax=normal.values[k]/127.5-1,ay=normal.values[k+1]/127.5-1,az=normal.values[k+2]/127.5-1,len=Math.hypot(ax,ay,az)||1;
  const r=roughness&&roughness.kind==="roughness"?roughness.values[Math.min(roughness.size-1,Math.floor(y*roughness.size/n))*roughness.size+Math.min(roughness.size-1,Math.floor(x*roughness.size/n))]/255:.5;
  const d=clamp(((ax*lx-ay*ly+az*lz)/len-lz)*(1-.5*r),-.9,.9),level=Math.round(d*5);
  if(!level)continue;
  const arr=levels.get(level)||[];arr.push("M"+x+" "+y+"h1v1h-1Z");levels.set(level,arr);
 }
 return [...levels].map(([level,parts])=>({d:parts.join(""),fill:level>0?"#fff6e7":"#151020",opacity:Math.abs(level)/5*s}));
}

// Bounded editable vector lighting approximation, not a calibrated PBR renderer.
// Normal maps use +Z toward the viewer; +Y points up. Azimuth is in screen coordinates.
export function surfaceLighting({normal,roughness,height,metallic,angle=315,elevation=40,key=1,fill=.35,rim=.15,temperature=5600,strength=.2}={}){
 if(!normal||normal.kind!=="normal"||!Number.isInteger(normal.size)||normal.size<4||normal.size>32||normal.values?.length!==normal.size*normal.size*3) return [];
 const n=normal.size,cl=(v,lo,hi,d)=>Number.isFinite(Number(v))?clamp(Number(v),lo,hi):d;
 const az=cl(angle,0,360,315)*Math.PI/180,el=cl(elevation,5,90,40)*Math.PI/180;
 const k=cl(key,0,2,1),f=cl(fill,0,1,.35),r=cl(rim,0,1,.15),s=cl(strength,0,.65,.2),t=cl(temperature,2500,10000,5600);
 if(!s)return [];
 const L=[Math.cos(az)*Math.cos(el),-Math.sin(az)*Math.cos(el),Math.sin(el)],hn=Math.hypot(L[0],L[1],L[2]+1),H=[L[0]/hn,L[1]/hn,(L[2]+1)/hn];
 const warm=t<4800?"#ffe1b8":t>6800?"#c8e7ff":"#fff6e7",shadow="#151020";
 const map=(a,kind,x,y,d)=>a?.kind===kind&&Number.isInteger(a.size)&&a.size>=4&&a.size<=32&&a.values?.length===a.size*a.size?cl(a.values[Math.floor(((y%n+n)%n)*a.size/n)*a.size+Math.floor(((x%n+n)%n)*a.size/n)]/255,0,1,d):d;
 const groups=new Map();
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=(y*n+x)*3,depth=map(height,"height",x,y,.5),hx=map(height,"height",x+1,y,depth)-map(height,"height",x-1,y,depth),hy=map(height,"height",x,y+1,depth)-map(height,"height",x,y-1,depth);
  let nx=normal.values[i]/127.5-1-hx*.65,ny=normal.values[i+1]/127.5-1+hy*.65,nz=Math.max(.05,normal.values[i+2]/127.5-1),len=Math.hypot(nx,ny,nz)||1;nx/=len;ny/=len;nz/=len;
  const rough=map(roughness,"roughness",x,y,.5),metal=map(metallic,"metallic",x,y,0);
  const ndl=Math.max(0,nx*L[0]+ny*L[1]+nz*L[2]),ndh=Math.max(0,nx*H[0]+ny*H[1]+nz*H[2]),shine=(.06+.66*metal)*Math.pow(ndh,4+60*(1-rough)),baseShine=(.06+.66*metal)*Math.pow(Math.max(0,H[2]),4+60*(1-rough));
  const edge=r*(1-nz)*.5,occlusion=(.5-depth)*.24,contrast=(k*(ndl-L[2])*(1-.45*metal)+k*(shine-baseShine)+edge-occlusion)/(1+f*1.7);
  const level=Math.round(clamp(contrast,-1,1)*6);if(!level)continue;
  const arr=groups.get(level)||[];arr.push("M"+x+" "+y+"h1v1h-1Z");groups.set(level,arr);
 }
 return [...groups].sort((a,b)=>a[0]-b[0]).map(([level,paths])=>({d:paths.join(""),fill:level>0?warm:shadow,opacity:Math.abs(level)/6*s,level}));
}
