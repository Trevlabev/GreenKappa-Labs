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

// Artist-directed engraving that follows an arbitrary measured fill, not a
// template. The caller supplies independent geometry membership; no opacity,
// hidden-side or object identity is inferred.
export function planContourEngraving({bounds,contains,angle=35,spacing=8,width=1.2,style="shadow",bend=.35,seed=42}={}){
 const b=bounds||{},valid=[b.x,b.y,b.width,b.height,angle,spacing,width].every(Number.isFinite);
 if(!valid||b.width<=0||b.height<=0||Math.max(Math.abs(b.x),Math.abs(b.y),b.width,b.height)>100000||typeof contains!=="function"||Math.abs(angle)>180||spacing<1||spacing>100||width<.15||width>Math.min(12,spacing*.6)||!["even","shadow","cross","flow","stipple"].includes(style)||!Number.isFinite(bend)||Math.abs(bend)>1||!Number.isInteger(seed)||seed<0||seed>4294967295)throw Error("Choose a measurable contour, spacing 1–100, line width .15–12 and a valid direction.");
 const margin=Math.max(width*1.5,spacing*.22),step=Math.max(.3,Math.min(spacing*.18,width*.75)),segments=[],curves=[];let probes=0;
 const safe=(x,y,ux,uy,vx,vy)=>{
  if(++probes>65000)throw Error("Engraving sample budget exceeded. Increase spacing or choose a smaller component.");
  return [[0,0],[ux*margin,uy*margin],[-ux*margin,-uy*margin],[vx*margin,vy*margin],[-vx*margin,-vy*margin],
   [(ux+vx)*margin*.707,(uy+vy)*margin*.707],[(ux-vx)*margin*.707,(uy-vy)*margin*.707],[(-ux+vx)*margin*.707,(-uy+vy)*margin*.707],[(-ux-vx)*margin*.707,(-uy-vy)*margin*.707]].every(([dx,dy])=>contains(x+dx,y+dy));
 };
 if(style==="stipple"){
  const nx=Math.ceil(b.width/spacing),ny=Math.ceil(b.height/spacing);if(nx*ny>16000)throw Error("Stipple grid exceeds budget; increase spacing.");
  const a=angle*Math.PI/180,ux=Math.cos(a),uy=Math.sin(a),vx=-uy,vy=ux,dots=[];
  const v=[b.x*vx+b.y*vy,(b.x+b.width)*vx+b.y*vy,b.x*vx+(b.y+b.height)*vy,(b.x+b.width)*vx+(b.y+b.height)*vy],low=Math.min(...v),span=Math.max(...v)-low;
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
   const k=j*nx+i,x=b.x+(i+.5+(random(k*3,seed)-.5)*.42)*spacing,y=b.y+(j+.5+(random(k*3+1,seed)-.5)*.42)*spacing,shade=(x*vx+y*vy-low)/span;
   if(random(k*3+2,seed)>.20+.72*clamp(shade)||!safe(x,y,ux,uy,vx,vy))continue;
   if(dots.length>=512)throw Error("Too many stipple dots; increase spacing.");
   const r=Number((width*.5*(.40+.6*clamp(shade))).toFixed(4));dots.push({x:Number(x.toFixed(4)),y:Number(y.toFixed(4)),r});
  }
  const d=dots.map(({x,y,r})=>"M"+(x+r).toFixed(4)+" "+y+" A"+r+" "+r+" 0 1 0 "+(x-r).toFixed(4)+" "+y+" A"+r+" "+r+" 0 1 0 "+(x+r).toFixed(4)+" "+y+" Z").join(" ");
  return {segments:[],curves:[],dots,d,width,margin,probes,style,markCount:dots.length,paintMode:"fill"};
 }
 const pass=(degrees,shadeStart)=>{
  const a=degrees*Math.PI/180,ux=Math.cos(a),uy=Math.sin(a),vx=-uy,vy=ux;
  const points=[[b.x,b.y],[b.x+b.width,b.y],[b.x,b.y+b.height],[b.x+b.width,b.y+b.height]],U=points.map(([x,y])=>x*ux+y*uy),V=points.map(([x,y])=>x*vx+y*vy);
  const lo=Math.min(...U),hi=Math.max(...U),vl=Math.min(...V),vh=Math.max(...V),start=vl+(vh-vl)*shadeStart;
  if((vh-start)/spacing>180)throw Error("Too many engraving lines. Increase spacing.");
  for(let v=start+spacing*.5;v<vh;v+=spacing){
   let begin=null,last=null;
   for(let u=lo;u<=hi+step*.1;u+=step){const x=u*ux+v*vx,y=u*uy+v*vy;
    if(safe(x,y,ux,uy,vx,vy)){if(begin===null)begin=u;last=u;}
    else if(begin!==null){emit(begin,last,v,ux,uy,vx,vy);begin=last=null;}
   }
   if(begin!==null)emit(begin,last,v,ux,uy,vx,vy);
  }
 };
 function emit(a,b,v,ux,uy,vx,vy){
  a+=step*.5;b-=step*.5;if(b-a<Math.max(width*3,spacing*.55))return;
  if(segments.length>=512)throw Error("Too many engraving segments; increase spacing.");
  const xy=u=>[Number((u*ux+v*vx).toFixed(4)),Number((u*uy+v*vy).toFixed(4))],start=xy(a),end=xy(b);let control=null;
  if(style==="flow"&&bend){
   // Try a smooth quadratic curve; reduce bend if sampled interior clearance
   // fails. Straight segments remain a safe fallback, not guessed geometry.
   for(const ratio of [1,.5,.25]){
    const mid=xy((a+b)/2),amount=(b-a)*.28*bend*ratio,c=[Number((mid[0]+vx*amount).toFixed(4)),Number((mid[1]+vy*amount).toFixed(4))],n=Math.max(4,Math.ceil((b-a+Math.abs(amount))/step));
    let ok=true;for(let i=1;i<n;i++){const t=i/n,k=1-t,x=k*k*start[0]+2*k*t*c[0]+t*t*end[0],y=k*k*start[1]+2*k*t*c[1]+t*t*end[1];if(!safe(x,y,ux,uy,vx,vy)){ok=false;break;}}
    if(ok){control=c;break;}
   }
  }
  segments.push([start,end]);curves.push(control);
 }
 pass(angle,style==="even"?0:style==="cross"?.18:style==="flow"?.28:.45);if(style==="cross")pass(angle+65,.58);
 const d=segments.map(([a,b],i)=>"M"+a.join(" ")+(curves[i]?" Q"+curves[i].join(" ")+" ":" L")+b.join(" ")).join(" ");
 return {segments,curves,d,width,margin,probes,style,markCount:segments.length,paintMode:"stroke"};
}
