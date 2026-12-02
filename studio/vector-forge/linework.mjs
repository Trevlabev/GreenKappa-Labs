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
  if(count!==n)for(const d of traceMask(components(mask,w,h,Math.max(1,Math.floor(detail/2))),w,h,smooth))add("Outer contour",d,outer,"none",true);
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
  if(opts.strokeStyle==="tapered")add(primary?"Structural lines":"Detail lines",taperedOutline(p,width),0,"#000000",true);
  else add(primary?"Structural lines":"Detail lines",linePath(p,smooth),opts.strokeStyle==="uniform"?inner:width);
 }
 if(!paths.length)throw Error("No linework detected.");
 return {paths,groups:[...groups],width:w,height:h,foreground:count};
}
