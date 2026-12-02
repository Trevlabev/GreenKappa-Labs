import {interpolateCurve} from "./asset-core-runtime.mjs";
// Local linework extraction. All output is editable path geometry; no embedded images.
import {traceRaster} from "./trace-core.mjs";
const clamp=(v,a,b,f)=>Number.isFinite(Number(v))?Math.max(a,Math.min(b,Number(v))):f;
const fmt=v=>Number(v.toFixed(2));
const xy=p=>p.map(fmt).join(" ");
const rect=(x,y,w,h)=>"M"+x+" "+y+"L"+(x+w)+" "+y+"L"+(x+w)+" "+(y+h)+"L"+x+" "+(y+h)+"Z";
const neighbors4=(i,w,h)=>{const x=i%w,y=Math.floor(i/w);return [x?i-1:-1,x<w-1?i+1:-1,y?i-w:-1,y<h-1?i+w:-1];};
export function foregroundMask(rgba,w,h,background="light",settings={}){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w*h>102400||rgba.length!==w*h*4)throw Error("Linework sampling exceeds 320 × 320 pixels.");
 const n=w*h,mask=new Uint8Array(n),visited=new Uint8Array(n),queue=[];
 for(let i=0;i<n;i++)mask[i]=rgba[i*4+3]>=96?1:0;
 // Remove only border-connected near-neutral background; enclosed white eyes/highlights survive.
 const cutoff=clamp(settings.backgroundTolerance,5,100,32);const eligible=i=>{const k=i*4,r=rgba[k],g=rgba[k+1],b=rgba[k+2];return !mask[i]||background==="light"&&Math.min(r,g,b)>=255-cutoff&&Math.max(r,g,b)-Math.min(r,g,b)<=cutoff||background==="dark"&&Math.max(r,g,b)<=cutoff;};
 if(background!=="alpha"){
  const push=i=>{if(i>=0&&!visited[i]&&eligible(i)){visited[i]=1;queue.push(i);}};
  for(let x=0;x<w;x++){push(x);push((h-1)*w+x);}
  for(let y=0;y<h;y++){push(y*w);push(y*w+w-1);}
  for(let j=0;j<queue.length;j++){const i=queue[j];mask[i]=0;for(const p of neighbors4(i,w,h))push(p);}
 }
 return mask;
}
function maskRGBA(mask){const a=new Uint8ClampedArray(mask.length*4);for(let i=0;i<mask.length;i++)if(mask[i])a.set([0,0,0,255],4*i);return a;}
function traceMask(mask,w,h,smooth,minArea=1){
 if(!mask.some(Boolean))return [];
 // Trace binary regions; disconnected paths and transparent holes are preserved.
 const r=traceRaster(maskRGBA(mask),w,h,{colors:2,minArea,smoothing:smooth});
 return [...r.svg.matchAll(/<path [^>]*\bd="([^"]+)"\/>/g)].map(m=>m[1]);
}
function simplify(points,tolerance){
 if(points.length<3)return points;
 const keep=new Set([0,points.length-1]),stack=[[0,points.length-1]];
 while(stack.length){const [a,b]=stack.pop(),p=points[a],q=points[b],dx=q[0]-p[0],dy=q[1]-p[1],den=dx*dx+dy*dy;let best=tolerance,index=-1;
  for(let i=a+1;i<b;i++){const v=points[i],t=den?Math.max(0,Math.min(1,((v[0]-p[0])*dx+(v[1]-p[1])*dy)/den)):0,d=Math.hypot(v[0]-p[0]-t*dx,v[1]-p[1]-t*dy);if(d>best){best=d;index=i;}}
  if(index>=0){keep.add(index);stack.push([a,index],[index,b]);}
 }return points.filter((_,i)=>keep.has(i));
}
function linePath(points,smooth){
 if(points.length<2)return "";
 if(!smooth||points.length<3)return "M"+points.map(xy).join("L");
 // Rounded joins follow the simplified centerline; endpoints are retained.
 let d="M"+xy(points[0]);
 for(let i=1;i<points.length-1;i++){const a=points[i],b=points[i+1];d+="Q"+xy(a)+" "+xy([(a[0]+b[0])/2,(a[1]+b[1])/2]);}
 return d+"L"+xy(points.at(-1));
}

// Bounded arc-length profiles; the width is the full width, not a radius.
// Strength governs continuous variance; endpoint taper is independent.
// Closed paths have two separate rings (even-odd fill) and never taper at the seam.
export function lineWeightProfile(points,width,settings={},sample=()=>0,closed=false){
 if(!Array.isArray(points)||points.length<2||points.some(p=>!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite))||!Number.isFinite(width)||width<=0)throw Error("Invalid line profile.");
 const a=points.filter((p,i)=>!i||Math.hypot(p[0]-points[i-1][0],p[1]-points[i-1][1])>.001);
 if(closed&&a.length>2&&Math.hypot(a[0][0]-a.at(-1)[0],a[0][1]-a.at(-1)[1])<.001)a.pop();
 if(a.length<(closed?3:2))return null;
 const seq=closed?a.concat([a[0]]):a,arc=[0];for(let i=1;i<seq.length;i++)arc.push(arc.at(-1)+Math.hypot(seq[i][0]-seq[i-1][0],seq[i][1]-seq[i-1][1]));
 const total=arc.at(-1);if(total<.01)return null;
 const n=Math.max(closed?8:5,Math.min(240,Math.ceil(total/Math.max(.8,width*.35)))),pts=[];let j=1;
 for(let i=0;i<(closed?n:n+1);i++){const d=i*total/n;while(j<arc.length-1&&arc[j]<d)j++;const t=(d-arc[j-1])/(arc[j]-arc[j-1]||1);pts.push([seq[j-1][0]+t*(seq[j][0]-seq[j-1][0]),seq[j-1][1]+t*(seq[j][1]-seq[j-1][1])]);}
 const strength=clamp(settings.variance,0,.95,.55),taper=clamp(settings.taperLength,0,.45,.22),tip=clamp(settings.tipRatio,.08,1,.25),direction=clamp(settings.shadowDirection,-180,180,90)*Math.PI/180,directional=clamp(settings.directional,0,1,.65);
 const get=i=>pts[closed?(i+pts.length)%pts.length:Math.max(0,Math.min(pts.length-1,i))];
 const normals=pts.map((p,i)=>{const a=get(i-1),b=get(i+1),dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);return l>.001?[-dy/l,dx/l]:[0,1];});
 const raw=pts.map((p,i)=>{const [nx,ny]=normals[i],dot=nx*Math.cos(direction)+ny*Math.sin(direction);const signal=sample(p,normals[i]);const contrast=typeof signal==="number"?signal:signal.contrast||0;const orient=typeof signal==="object"&&Number.isFinite(signal.facing)?signal.facing:2*Math.abs(dot)-1;return clamp((1-directional)*contrast+directional*orient,-1,1,0);});
 // Local smoothing prevents abrupt pixel-driven weight chatter.
 const smoothed=raw.map((_,i)=>{let sum=0,den=0;for(let k=-2;k<=2;k++){const idx=closed?(i+k+raw.length)%raw.length:Math.max(0,Math.min(raw.length-1,i+k)),v=3-Math.abs(k);sum+=raw[idx]*v;den+=v;}return sum/den;});
 const widths=pts.map((p,i)=>{const t=i/n,edge=closed||!taper?1:Math.min(1,Math.min(t,1-t)/taper),ease=edge*edge*(3-2*edge);let v=width*(1+strength*smoothed[i])*(tip+(1-tip)*ease);if(!closed&&settings.profilePoints){v=width*(1+strength*smoothed[i])*interpolateCurve(settings.profilePoints,t);}
 // Conservative local radius cap at sharp reversals; does not guarantee a simple polygon.
 const a=get(i-1),b=get(i+1),u=[p[0]-a[0],p[1]-a[1]],z=[b[0]-p[0],b[1]-p[1]],ul=Math.hypot(...u),zl=Math.hypot(...z);if(ul>.001&&zl>.001){const angle=Math.acos(clamp((u[0]*z[0]+u[1]*z[1])/(ul*zl),-1,1,1));if(angle>1.1)v=Math.min(v,Math.max(width*.12,Math.min(ul,zl)*1.6));}return Math.max(width*.04,v);});
 return {points:pts,normals,widths,closed};
}
export function variableOutline(profile){
 if(!profile)return "";const {points,normals,widths,closed}=profile,left=[],right=[];
 for(let i=0;i<points.length;i++){const [x,y]=points[i],[nx,ny]=normals[i],r=widths[i]/2;left.push([x+nx*r,y+ny*r]);right.push([x-nx*r,y-ny*r]);}
 const ring=p=>"M"+p.map(xy).join("L")+"Z";
 return closed?ring(left)+ring(right.reverse()):ring(left.concat(right.reverse()));
}

function taperedOutline(points,width){
 if(points.length<2)return "";
 const left=[],right=[];
 for(let i=0;i<points.length;i++){const p=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1,r=width*.5*Math.min(1,.30+i*.35,.30+(points.length-1-i)*.35);left.push([p[0]-dy/len*r,p[1]+dx/len*r]);right.push([p[0]+dy/len*r,p[1]-dx/len*r]);}
 return "M"+left.concat(right.reverse()).map(xy).join("L")+"Z";
}
function components(mask,w,h,min){
 const seen=new Uint8Array(mask.length),out=mask.slice();
 for(let i=0;i<mask.length;i++){if(!mask[i]||seen[i])continue;const q=[i];seen[i]=1;for(let k=0;k<q.length;k++)for(const j of neighbors4(q[k],w,h))if(j>=0&&mask[j]&&!seen[j]){seen[j]=1;q.push(j);}if(q.length<min)for(const j of q)out[j]=0;}
 return out;
}
// Greedy endpoint joining, constrained to short gaps and compatible tangents.
// A bridge is optional and must stay inside the foreground. Never bridges across transparency.
export function joinLineChains(chains,mask,w,h,maxGap=0){
 maxGap=Math.max(0,Math.min(8,Number(maxGap)||0));if(!maxGap||chains.length>600)return chains;
 const work=chains.map(c=>({...c,points:c.points.slice()}));
 const gapOK=(a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy);if(d>maxGap||d<.01)return false;for(let i=0;i<=Math.ceil(d*2);i++){const t=i/Math.ceil(d*2),x=Math.floor(a[0]+dx*t),y=Math.floor(a[1]+dy*t);if(x<0||x>=w||y<0||y>=h||!mask[y*w+x])return false;}return true;};
 const tangent=(a,b,c)=>{const x=b[0]-a[0],y=b[1]-a[1],u=c[0]-b[0],v=c[1]-b[1];return (x*u+y*v)/(Math.hypot(x,y)*Math.hypot(u,v)||1);};
 for(let i=0;i<work.length;i++){let a=work[i],best=null;for(let j=i+1;j<work.length;j++){const b=work[j];for(const ra of [false,true])for(const rb of [false,true]){const p=a.points,q=b.points;if(p.length<2||q.length<2)continue;const x=ra?p[0]:p.at(-1),y=rb?q.at(-1):q[0],prev=ra?p[1]:p.at(-2),next=rb?q.at(-2):q[1],d=Math.hypot(x[0]-y[0],x[1]-y[1]);if((!best||d<best.d)&&gapOK(x,y)&&tangent(prev,x,y)>.65&&tangent(x,y,next)>.65)best={j,ra,rb,d,score:b.score};}}
  if(best){const b=work[best.j],p=best.ra?a.points.slice().reverse():a.points,q=best.rb?b.points.slice().reverse():b.points;work[i]={points:p.concat(q),score:(a.score+best.score)/2};work.splice(best.j,1);i--;}}
 return work;
}
export function extractLinework(rgba,w,h,opts={}){
 const mode=["contour","structural","full","tattoo","ink"].includes(opts.mode)?opts.mode:"tattoo";
 const mask=components(foregroundMask(rgba,w,h,opts.background||"light",opts),w,h,Math.round(clamp(opts.minIsland,1,100,1))),n=w*h;
 const count=mask.reduce((a,b)=>a+b,0);if(!count)throw Error("No visible foreground. Try Alpha only or another background setting.");
 const smooth=opts.corners!=="angular",sensitivity=clamp(opts.sensitivity,10,90,45),detail=clamp(opts.detail,1,25,6);
 const scale=Math.max(w,h),outer=clamp(opts.outer,.15,3,1.1)*scale/100,inner=clamp(opts.inner,.10,2,.55)*scale/100;
 const paths=[],groups=new Map(),detailRatio=clamp(opts.detailRatio,.15,1,.55),simplification=clamp(opts.simplification,.25,3,1),edgeMode=["color","luma","chroma"].includes(opts.edgeMode)?opts.edgeMode:"color",enabled=new Set(opts.roles||["Outer contour","Structural lines","Detail lines","Existing black ink"]);
 const add=(group,d,width,fill="none",closed=false)=>{if(!d||!enabled.has(group))return;paths.push({group,d,stroke:fill==="none"?"#000000":"none",width:fill==="none"?fmt(width):0,fill,closed});groups.set(group,(groups.get(group)||0)+1);};
 if(mode!=="ink"&&enabled.has("Outer contour")){
  if(count===n&&mode==="contour")throw Error("No isolated silhouette: use a transparent or plain-background image.");
  if(count!==n){
   const clean=components(mask,w,h,Math.max(1,Math.floor(detail/2)));
   if(opts.strokeStyle==="adaptive"){
    const traced=traceRaster(maskRGBA(clean),w,h,{colors:2,minArea:1,smoothing:false,returnContours:true}),angle=clamp(opts.shadowDirection,-180,180,90)*Math.PI/180;
    for(const ring of traced.contours){
     // Pixel boundaries have the occupied area on their right (screen coordinates).
     const contour=smooth?ring.map((p,i)=>{const a=ring[(i+ring.length-1)%ring.length],b=ring[(i+1)%ring.length];return [p[0]*.8+(a[0]+b[0])*.1,p[1]*.8+(a[1]+b[1])*.1];}):ring;
     const profile=lineWeightProfile(contour,outer,{...opts,variance:clamp(opts.variance,0,.95,.55)*clamp(opts.outerVariance,0,1,1)},(p,n)=>{const x=Math.max(0,Math.min(w-1,Math.floor(p[0]+n[0]*2))),y=Math.max(0,Math.min(h-1,Math.floor(p[1]+n[1]*2))),i=(y*w+x)*4;const dark=1-(.2126*rgba[i]+.7152*rgba[i+1]+.0722*rgba[i+2])/255;return {contrast:2*dark-1,facing:-n[0]*Math.cos(angle)-n[1]*Math.sin(angle)};},true);
     add("Outer contour",variableOutline(profile),0,"#000000",true);
    }
   }else for(const d of traceMask(clean,w,h,smooth))add("Outer contour",d,outer,"none",true);
  }
 }
 // Preserve existing black ink as filled vector shapes, not a doubled outline.
 const ink=new Uint8Array(n);
 const inkThreshold=clamp(opts.inkThreshold,5,220,55);
 for(let i=0;i<n;i++){if(!mask[i])continue;const k=i*4,r=rgba[k],g=rgba[k+1],b=rgba[k+2];if((opts.inkMode==="luma"?.2126*r+.7152*g+.0722*b:Math.max(r,g,b))<=inkThreshold)ink[i]=1;}
 if(mode==="ink"||opts.blackMasses===true){
  const cleaned=components(ink,w,h,Math.max(1,Math.floor(detail/2)));
  for(const d of traceMask(cleaned,w,h,smooth))add("Existing black ink",d,0,"#000000",true);
 }
 if(mode==="ink"||mode==="contour"){if(!paths.length)throw Error("No linework detected. Adjust the black threshold or background.");return {paths,groups:[...groups],width:w,height:h,foreground:count};}
 // Color-aware Sobel gradients, mild smoothing, nonmaximum suppression and hysteresis.
 // Sample only interior foreground; silhouette is handled independently.
 const channels=Array.from({length:edgeMode==="luma"?1:edgeMode==="chroma"?2:3},()=>new Float32Array(n));
 for(let i=0;i<n;i++){const k=i*4,r=rgba[k],g=rgba[k+1],b=rgba[k+2];if(edgeMode==="luma")channels[0][i]=.2126*r+.7152*g+.0722*b;else if(edgeMode==="chroma"){channels[0][i]=(r-g)*.5;channels[1][i]=(b-g)*.5;}else{channels[0][i]=r;channels[1][i]=g;channels[2][i]=b;}}
 const blurred=channels.map(a=>{if(opts.denoise===false)return a;const b=a.slice();for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(!mask[i])continue;let sum=a[i]*4,weight=4;for(const j of neighbors4(i,w,h))if(j>=0&&mask[j]){sum+=a[j];weight++;}b[i]=sum/weight;}return b;});
 const mag=new Float32Array(n),dir=new Uint8Array(n);
 for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
  const i=y*w+x;if(!mask[i]||neighbors4(i,w,h).some(j=>j<0||!mask[j]))continue;
  let best=0,bx=0,by=0;
  for(const a of blurred){const gx=(-a[i-w-1]+a[i-w+1]-2*a[i-1]+2*a[i+1]-a[i+w-1]+a[i+w+1])/4,gy=(-a[i-w-1]-2*a[i-w]-a[i-w+1]+a[i+w-1]+2*a[i+w]+a[i+w+1])/4,m=Math.hypot(gx,gy);if(m>best){best=m;bx=gx;by=gy;}}
  mag[i]=best;dir[i]=(Math.round((Math.atan2(by,bx)*180/Math.PI+180)/45)%4);
 }
 const high=(mode==="full"?25:mode==="structural"?58:43)*(1.55-sensitivity/100),low=high*.58,nms=new Float32Array(n),edge=new Uint8Array(n),q=[];
 for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){const i=y*w+x,d=[1,w+1,w,w-1][dir[i]],m=mag[i];if(m>=low&&m>=mag[i-d]&&m>mag[i+d]){nms[i]=m;if(m>=high){edge[i]=1;q.push(i);}}}
 const adjacent=i=>{const x=i%w,y=Math.floor(i/w),a=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if((dx||dy)&&x+dx>=0&&x+dx<w&&y+dy>=0&&y+dy<h)a.push(i+dy*w+dx);return a;};
 for(let k=0;k<q.length;k++)for(const j of adjacent(q[k]))if(!edge[j]&&nms[j]>=low){edge[j]=1;q.push(j);}
 // Suppress boundaries already represented by silhouette or retained ink.
 for(let i=0;i<n;i++)if(edge[i]){
  const x=i%w,y=Math.floor(i/w);let near=false;
  for(let dy=-2;dy<=2&&!near;dy++)for(let dx=-2;dx<=2;dx++){if(dx*dx+dy*dy>5)continue;const xx=x+dx,yy=y+dy,j=yy*w+xx;if(xx<0||yy<0||xx>=w||yy>=h||!mask[j]||opts.blackMasses===true&&enabled.has("Existing black ink")&&ink[j]){near=true;break;}}
  if(near)edge[i]=0;
 }
 // Join neighboring centerline pixels. Prefer continuing a chain to repeated tiny branches.
 const seen=new Uint8Array(n),chains=[];
 function walk(start){let i=start,prev=-1,points=[],sum=0;
  while(i>=0&&!seen[i]){seen[i]=1;points.push([i%w+.5,Math.floor(i/w)+.5]);sum+=nms[i];const choices=adjacent(i).filter(j=>edge[j]&&!seen[j]);if(!choices.length)break;
   choices.sort((a,b)=>{const score=j=>{if(prev<0)return nms[j]*.01;const dx=i%w-prev%w,dy=Math.floor(i/w)-Math.floor(prev/w),ex=j%w-i%w,ey=Math.floor(j/w)-Math.floor(i/w);return (dx*ex+dy*ey)/(Math.hypot(dx,dy)*Math.hypot(ex,ey)||1)+nms[j]*.0005;};return score(b)-score(a);});prev=i;i=choices[0];
  }if(points.length>=Math.max(3,detail*(mode==="full"?.65:1)))chains.push({points,score:sum/points.length});
 }
 for(let i=0;i<n;i++)if(edge[i]&&!seen[i]&&adjacent(i).filter(j=>edge[j]).length<=1)walk(i);
 for(let i=0;i<n;i++)if(edge[i]&&!seen[i])walk(i);
 const joined=joinLineChains(chains,mask,w,h,opts.joinGap);joined.sort((a,b)=>b.points.length-a.points.length);
 for(const chain of joined.slice(0,600)){
  const primary=chain.score>=high*1.22||chain.points.length>=scale*.13;
  if(!primary&&mode==="structural")continue;
  const p=simplify(chain.points,(mode==="tattoo"?1.15:mode==="structural"?1.3:.75)*simplification),width=inner*(primary?1:detailRatio);
  if(opts.strokeStyle==="adaptive"||opts.strokeStyle==="tapered"){
   const roleOpts=opts.strokeStyle==="adaptive"?{...opts,variance:clamp(opts.variance,0,.95,.55)*(primary?clamp(opts.structuralVariance,0,1,1):clamp(opts.detailVariance,0,1,.65))}:{...opts,variance:0};
   const profile=lineWeightProfile(p,width,roleOpts,(point,norm)=>{
    const at=(x,y)=>Math.max(0,Math.min(h-1,Math.floor(y)))*w+Math.max(0,Math.min(w-1,Math.floor(x)));
    const i=at(point[0],point[1]),a=at(point[0]+norm[0]*2,point[1]+norm[1]*2),b=at(point[0]-norm[0]*2,point[1]-norm[1]*2);
    const lum=j=>.2126*rgba[4*j]+.7152*rgba[4*j+1]+.0722*rgba[4*j+2],delta=lum(b)-lum(a),angle=clamp(opts.shadowDirection,-180,180,90)*Math.PI/180;
    const dot=norm[0]*Math.cos(angle)+norm[1]*Math.sin(angle),facing=Math.abs(delta)>12?dot*Math.sign(delta):2*Math.abs(dot)-1;
    return {contrast:clamp(mag[i]/(high||1)-1,-1,1,0),facing};
   });
   add(primary?"Structural lines":"Detail lines",variableOutline(profile),0,"#000000",true);
  }
  else add(primary?"Structural lines":"Detail lines",linePath(p,smooth),opts.strokeStyle==="uniform"?inner:width);
 }
 if(!paths.length)throw Error("No linework detected.");
 if(paths.reduce((n,p)=>n+p.d.length,0)>1500000)throw Error("Lineweight detail exceeds geometry budget. Reduce sampling or detail.");
 return {paths,groups:[...groups],width:w,height:h,foreground:count};
}
