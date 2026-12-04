// Bounded shape-aware field in component-local coordinates; no mesh or raster asset.
export const FORM_DETAILS=Object.freeze({bevel:"Directional bevel",recess:"Recessed compartment",wear:"Localized edge wear",grain:"Contour-following bands"});
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
export function normalizeFormDetail(raw){
 if(!raw||!Object.hasOwn(FORM_DETAILS,raw.mode))return null;
 const n=(v,min,max,d)=>Number.isFinite(v)?clamp(v,min,max):d;
 return {version:1,mode:raw.mode,width:n(raw.width,.04,.25,.12),strength:n(raw.strength,0,.65,.4),seed:Math.round(n(raw.seed,0,4294967295,42)),...(raw.engine==="continuous"?{engine:"continuous",quality:[3,5,8].includes(raw.quality)?raw.quality:5}:{})};
}
export function contourField(mask,size,aspect=1){
 if(!Number.isInteger(size)||size<8||size>32||mask.length!==size*size||!Number.isFinite(aspect)||aspect<1/12||aspect>12||!Array.from(mask).every(v=>v===0||v===1))throw Error("Unsupported contour grid.");
 const sx=Math.max(1,aspect)/size,sy=Math.max(1,1/aspect)/size,edges=[];
 const occupied=(x,y)=>x>=0&&x<size&&y>=0&&y<size&&mask[y*size+x]===1;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(occupied(x,y)){
  if(!occupied(x-1,y))edges.push({x:x*sx,y:y*sy,dx:0,dy:sy,nx:-1,ny:0});
  if(!occupied(x+1,y))edges.push({x:(x+1)*sx,y:y*sy,dx:0,dy:sy,nx:1,ny:0});
  if(!occupied(x,y-1))edges.push({x:x*sx,y:y*sy,dx:sx,dy:0,nx:0,ny:-1});
  if(!occupied(x,y+1))edges.push({x:x*sx,y:(y+1)*sy,dx:sx,dy:0,nx:0,ny:1});
 }
 const field=Array(mask.length).fill(null);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=y*size+x;if(!mask[i])continue;const px=(x+.5)*sx,py=(y+.5)*sy;let best=Infinity,nx=0,ny=0,ties=0;
  for(const e of edges){const t=clamp(((px-e.x)*e.dx+(py-e.y)*e.dy)/(e.dx*e.dx+e.dy*e.dy)),dx=px-e.x-t*e.dx,dy=py-e.y-t*e.dy,d=dx*dx+dy*dy;
   if(d<best-1e-12){best=d;nx=e.nx;ny=e.ny;ties=1;}else if(Math.abs(d-best)<=1e-12){nx+=e.nx;ny+=e.ny;ties++;}
  }
  if(Number.isFinite(best)){const l=Math.hypot(nx,ny)||1;field[i]={distance:Math.sqrt(best),nx:nx/l,ny:ny/l};}
 }
 return {size,field,edgeCount:edges.length};
}
function random(i,seed){let x=(Math.imul(i+1,0x9e3779b1)^seed)>>>0;x=Math.imul(x^(x>>>16),0x7feb352d);return ((x^(x>>>15))>>>0)/4294967295;}
export function contourLayers(data,raw,angle=315,intensity=1,rig=null){
 const o=normalizeFormDetail(raw);if(!o||!o.strength||!intensity||!data?.edgeCount)return [];
 const a=angle*Math.PI/180,lx=Math.cos(a),ly=Math.sin(a),key=clamp(rig?.key??1,0,2),fill=clamp(rig?.fill??.35),rim=clamp(rig?.rim??.15),warm=(rig?.temperature??5600)<4800?"#ffe1b8":(rig?.temperature??5600)>6800?"#c8e7ff":"#fff6e7",groups=new Map();
 for(let i=0;i<data.field.length;i++){
  const p=data.field[i];if(!p||p.distance>o.width)continue;
  const edge=1-p.distance/o.width,light=p.nx*lx+p.ny*ly;let v=0;
  if(o.mode==="bevel")v=edge*(light*key*.85+rim*.12);
  if(o.mode==="recess")v=edge*(-light*key*.65-.30);
  if(o.mode==="wear")v=edge*edge*(random(i,o.seed)>.64?(.45+.45*Math.max(0,light)):-.24)*Math.min(1,key+rim);
  if(o.mode==="grain")v=edge*Math.sin(2*Math.PI*p.distance/o.width*2)*(.35+.45*light)*Math.min(1,key+rim);
  const level=Math.round(clamp(v/(1+fill*.55),-1,1)*6);if(!level)continue;
  const cells=groups.get(level)||[];cells.push("M"+(i%data.size)+" "+Math.floor(i/data.size)+"h1v1h-1Z");groups.set(level,cells);
 }
 return [...groups].sort((a,b)=>a[0]-b[0]).map(([level,cells])=>({d:cells.join(""),fill:level>0?warm:"#17121f",opacity:Math.abs(level)/6*o.strength*clamp(intensity),level}));
}

// Continuous SVG stroke bands. Exact source contour, sampled directional illumination.
// Each band is clipped implicitly by the original fill's objectBoundingBox pattern.
// No offset curves, no claim of exact normal-based bevel shading.
export function continuousContourPlan(bounds,raw,angle=315,intensity=1,rig=null){
 const o=normalizeFormDetail(raw);if(!o||o.engine!=="continuous"||!o.strength||!intensity)return null;
 const {x,y,width:w,height:h}=bounds||{};if(![x,y,w,h].every(Number.isFinite)||w<=0||h<=0||w/h<1/12||w/h>12||Math.max(Math.abs(x),Math.abs(y),w,h)>1e6)throw Error("Invalid continuous contour bounds.");
 const n=o.quality,minor=Math.min(w,h),depth=minor*o.width,a=angle*Math.PI/180,lx=Math.cos(a),ly=Math.sin(a),cx=x+w/2,cy=y+h/2,span=Math.abs(lx)*w/2+Math.abs(ly)*h/2;
 const key=clamp(rig?.key??1,0,2),fill=clamp(rig?.fill??.35),rim=clamp(rig?.rim??.15),amp=clamp(intensity)*o.strength*Math.min(1,(key+rim)/(1+fill*.55)),warm=(rig?.temperature??5600)<4800?"#ffe1b8":(rig?.temperature??5600)>6800?"#c8e7ff":"#fff6e7";
 if(!amp)return null;
 const round=v=>Number(v.toFixed(7)),axis=[cx+lx*span,cy+ly*span,cx-lx*span,cy-ly*span].map(round);
 const stops=o.mode==="recess"?[{at:0,color:"#17121f"},{at:.5,color:"#473949"},{at:1,color:warm}]:[{at:0,color:warm},{at:.5,color:"#b8a1a6"},{at:1,color:"#17121f"}];
 const bands=[];
 if(o.mode==="grain"){
  for(let i=n;i>=1;i--)bands.push({width:round(2*depth*i/n),opacity:round(amp*.36),color:i%2?warm:"#17121f"});
 }else if(o.mode==="wear"){
  for(let i=0;i<Math.min(n,5);i++){const r=random(i,o.seed),d=minor*(.018+.06*r),gap=minor*(.06+.15*random(i+11,o.seed));bands.push({width:round(2*depth*(1-i/(n+1))),opacity:round(amp*(.12+.22*r)),color:i%2?"#17121f":warm,dash:[round(d),round(gap)],offset:round(minor*random(i+20,o.seed))});}
 }else{
  // Wide low-opacity stroke followed by progressively narrower bands; no visible cell boundaries.
  for(let i=n;i>=1;i--)bands.push({width:round(2*depth*i/n),opacity:round(1-(1-amp)**(1/n)),color:null});
 }
 return {axis,stops,bands,transform:"scale("+round(1/w)+" "+round(1/h)+") translate("+round(-x)+" "+round(-y)+")"};
}
