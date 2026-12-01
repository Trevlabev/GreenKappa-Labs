// Deterministic editable geometry, perceptual color and material helpers.
const cap=(v,a,b)=>Math.max(a,Math.min(b,v));
const fmt=v=>Number(v.toFixed(3));
const xy=p=>p.map(fmt).join(" ");
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export function roundPolygon(pts,amount=.28){
 if(pts.length<3)return "";
 amount=cap(Number(amount)||0,0,.45);
 if(!amount)return "M"+pts.map(xy).join("L")+"Z";
 const corners=pts.map((p,i)=>{const a=pts[(i+pts.length-1)%pts.length],b=pts[(i+1)%pts.length],r=Math.min(.48,Math.min(dist(a,p),dist(p,b))*amount);return {p,in:mix(p,a,r/(dist(a,p)||1)),out:mix(p,b,r/(dist(b,p)||1))};});
 return "M"+xy(corners[0].in)+corners.map((q,i)=>(i?"L"+xy(q.in):"")+"C"+xy(mix(q.in,q.p,2/3))+" "+xy(mix(q.out,q.p,2/3))+" "+xy(q.out)).join("")+"Z";
}
export function deformSegments(segments,amount=0,kind="bulge"){
 if(!segments?.length)throw Error("Select an editable absolute path.");
 const pairs=segments.flatMap(s=>Array.from({length:s.values.length/2},(_,i)=>s.values.slice(i*2,i*2+2)));
 if(!pairs.length||pairs.some(p=>!p.every(Number.isFinite)))throw Error("Invalid geometry.");
 const xs=pairs.map(p=>p[0]),ys=pairs.map(p=>p[1]),cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2,rx=Math.max(1,(Math.max(...xs)-Math.min(...xs))/2),ry=Math.max(1,(Math.max(...ys)-Math.min(...ys))/2),a=cap(Number(amount)||0,-.65,.65);
 return segments.map(s=>({cmd:s.cmd,values:s.values.flatMap((v,i)=>{if(i%2)return [];const x=(v-cx)/rx,y=(s.values[i+1]-cy)/ry;let u=x,w=y;
 if(kind==="bulge"){u=x*(1+a*(1-.65*y*y));w=y*(1-a*.15*(1-x*x));}else if(kind==="lean"){u=x+a*y;w=y;}else if(kind==="stretch"){u=x*(1-a*.65);w=y*(1+a);}else throw Error("Unknown deformation.");
 return [fmt(cx+u*rx),fmt(cy+w*ry)];})}));
}
export function smoothSamples(points){
 if(points.length<3)return points.slice();
 const p=points.map((v,i)=>i===0||i===points.length-1?v:{x:(points[i-1].x+2*v.x+points[i+1].x)/4,y:(points[i-1].y+2*v.y+points[i+1].y)/4,p:((points[i-1].p??.5)+2*(v.p??.5)+(points[i+1].p??.5))/4});
 return p;
}
export function flowStitches(bounds,settings,boundary=[]){
 const {x,y,width:w,height:h}=bounds;if(![x,y,w,h].every(Number.isFinite)||w<=0||h<=0)return null;
 const a=settings.angle*Math.PI/180,cs=Math.cos(a),sn=Math.sin(a),radius=Math.hypot(w,h)/2,cx=x+w/2,cy=y+h/2;
 const spacing=Math.max(settings.spacing,2*radius/110),step=Math.max(settings.length,spacing*1.5,2*radius/110);
 const point=(u,v)=>[cx+u*cs-v*sn,cy+u*sn+v*cs];
 let dark="",light="",count=0;
 for(let u=-radius;u<=radius;u+=spacing){for(let v=-radius;v<radius;v+=step){
  if(++count>10000)throw Error("Stitch field exceeds budget.");
  const bend=(u/radius)*Math.min(step*.34,radius*.11),end=Math.min(radius,v+step*.9),mid=(v+end)/2;
  const center=point(u,mid);let direction=[-sn,cs],nearest=-1,best=Infinity;
  for(let j=1;j<boundary.length-1;j++){const d=(boundary[j][0]-center[0])**2+(boundary[j][1]-center[1])**2;if(d<best){best=d;nearest=j;}}
  if(nearest>=0&&best<(spacing*3)**2){const p=boundary[nearest-1],q=boundary[nearest+1],dx=q[0]-p[0],dy=q[1]-p[1],n=Math.hypot(dx,dy);if(n&&n<spacing*8){let normal=[-dy/n,dx/n];if(normal[0]*direction[0]+normal[1]*direction[1]<0)normal=normal.map(v=>-v);const weight=.78*(1-Math.sqrt(best)/(spacing*3));direction=mix(direction,normal,weight);const l=Math.hypot(...direction)||1;direction=direction.map(v=>v/l);}}
  const perpendicular=[direction[1],-direction[0]],half=(end-v)/2;
  const segment=offset=>{const c=[center[0]+perpendicular[0]*offset,center[1]+perpendicular[1]*offset];return "M"+xy([c[0]-direction[0]*half,c[1]-direction[1]*half])+"Q"+xy([c[0]+perpendicular[0]*bend,c[1]+perpendicular[1]*bend])+" "+xy([c[0]+direction[0]*half,c[1]+direction[1]*half]);};
  dark+=segment(0);light+=segment(spacing*.23);
 }}
 return {dark,light,spacing,count};
}
export function edgeStitches(samples,width,spacing){
 if(samples.length<3)return "";
 let d="";for(let i=0;i<samples.length;i++){const a=samples[Math.max(0,i-1)],b=samples[Math.min(samples.length-1,i+1)],p=samples[i],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);if(!len)continue;const nx=-dy/len,ny=dx/len;const r=width*.46;d+="M"+xy([p[0]-nx*r,p[1]-ny*r])+"Q"+xy([p[0]+dx/len*spacing*.16,p[1]+dy/len*spacing*.16])+" "+xy([p[0]+nx*r,p[1]+ny*r]);}return d;
}
const lin=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
const gam=v=>v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055;
export function hexToOklch(hex){
 if(!/^#[0-9a-f]{6}$/i.test(hex))throw Error("Use a six-digit hex color.");
 const [r,g,b]=[1,3,5].map(i=>lin(parseInt(hex.slice(i,i+2),16)/255)),l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b),L=.2104542553*l+.793617785*m-.0040720468*s,A=1.9779984951*l-2.428592205*m+.4505937099*s,B=.0259040371*l+.7827717662*m-.808675766*s;
 return {l:L,c:Math.hypot(A,B),h:(Math.atan2(B,A)*180/Math.PI+360)%360};
}
export function oklchToHex(L,C,H){
 L=cap(L,0,1);C=Math.max(0,C);const angle=H*Math.PI/180;
 function rgb(c){const a=c*Math.cos(angle),b=c*Math.sin(angle),l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3;return [4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s];}
 let vals=rgb(C);const valid=v=>v.every(x=>x>=-1e-6&&x<=1.000001);if(!valid(vals)){let lo=0,hi=C;for(let i=0;i<24;i++){const mid=(lo+hi)/2;if(valid(rgb(mid)))lo=mid;else hi=mid;}vals=rgb(lo);}
 return "#"+vals.map(v=>Math.round(cap(gam(cap(v,0,1)),0,1)*255).toString(16).padStart(2,"0")).join("");
}
export function colorRamp(base,shift=25,intensity=1,adapter=null){
 const p=adapter?adapter.fromHex(base):hexToOklch(base),convert=adapter?adapter.toHex:oklchToHex,delta=cap(Number(shift)||0,-90,90),c=cap(Number(intensity)||1,.2,1.5);
 return [[.25,.6,-.5],[.12,.9,-.25],[0,1,0],[-.13,1.05,.6],[-.27,.8,1]].map(([l,k,h])=>convert(cap(p.l+l,.04,.96),p.c*k*c,p.h+delta*h));
}

// Closed raster ring approximation. RDP simplifies staircase edges, cubic arcs
// round shallow joins, deliberate sharp corners stay nearly exact. Bounded
// area change protects narrow silhouettes; preview still required at shared edges.
export function fitRasterContour(pts,tolerance=.78){
 if(pts.length<12)return roundPolygon(pts,.28);
 tolerance=cap(Number(tolerance)||.78,.3,.9);
 const area=a=>a.reduce((s,p,i)=>{const q=a[(i+1)%a.length];return s+p[0]*q[1]-p[1]*q[0];},0)/2;
 const original=area(pts);if(Math.abs(original)<18)return roundPolygon(pts,.2);
 const anchor=pts.reduce((best,p,i)=>p[0]<pts[best][0]||p[0]===pts[best][0]&&p[1]<pts[best][1]?i:best,0);
 const ring=pts.slice(anchor).concat(pts.slice(0,anchor)),start=ring[0];let opposite=1;
 for(let i=2;i<ring.length;i++)if(dist(start,ring[i])>dist(start,ring[opposite]))opposite=i;
 const segmentDistance=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],len=dx*dx+dy*dy,t=len?cap(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/len,0,1):0;return dist(p,[a[0]+dx*t,a[1]+dy*t]);};
 function simplify(chain){
  const keep=new Set([0,chain.length-1]),stack=[[0,chain.length-1]];
  while(stack.length){const [lo,hi]=stack.pop();let best=tolerance,index=-1;for(let i=lo+1;i<hi;i++){const d=segmentDistance(chain[i],chain[lo],chain[hi]);if(d>best){best=d;index=i;}}if(index>=0){keep.add(index);stack.push([lo,index],[index,hi]);}}
  return chain.filter((_,i)=>keep.has(i));
 }
 const a=simplify(ring.slice(0,opposite+1)),b=simplify(ring.slice(opposite).concat([ring[0]])),simple=a.slice(0,-1).concat(b.slice(0,-1));
 const ar=area(simple);if(simple.length<3||Math.sign(ar)!==Math.sign(original)||Math.abs(ar-original)>Math.abs(original)*.07)return roundPolygon(pts,.28);
 const corners=simple.map((p,i)=>{const prev=simple[(i+simple.length-1)%simple.length],next=simple[(i+1)%simple.length],da=dist(prev,p)||1,db=dist(next,p)||1,dot=((p[0]-prev[0])*(next[0]-p[0])+(p[1]-prev[1])*(next[1]-p[1]))/(da*db),sharp=dot<.25,r=Math.min(sharp?.18:1.6,Math.min(da,db)*(sharp?.08:.28));return {p,in:mix(p,prev,r/da),out:mix(p,next,r/db)};});
 return "M"+xy(corners[0].in)+corners.map((q,i)=>(i?"L"+xy(q.in):"")+"C"+xy(mix(q.in,q.p,2/3))+" "+xy(mix(q.out,q.p,2/3))+" "+xy(q.out)).join("")+"Z";
}


// Local pixel treatment engine. Grid cells are reconstructed as native SVG paths,
// with a bounded palette, optional selective conversion, or discrete raised tile facets.
export function pixelStudy(rgba,w,h,opts={}){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w*h>9216||rgba.length!==w*h*4)throw Error("Pixel study grid exceeds 96 × 96.");
 const mode=["sprite","detailed","hybrid","tiles"].includes(opts.mode)?opts.mode:"sprite";
 const limit=Math.round(cap(Number(opts.colors)||16,4,32)),direction=["left","right","top","bottom"].includes(opts.direction)?opts.direction:"right";
 const fraction=cap(Number(opts.coverage)||.5,.15,.85),relief=cap(Number(opts.relief)||.22,.08,.38);
 const visible=new Uint8Array(w*h),hist=new Map();let minX=w,minY=h,maxX=-1,maxY=-1;
 for(let i=0;i<w*h;i++){if(rgba[4*i+3]<128)continue;visible[i]=1;const x=i%w,y=Math.floor(i/w);minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);const [r,g,b]=[rgba[4*i],rgba[4*i+1],rgba[4*i+2]],key=(r>>3)*1024+(g>>3)*32+(b>>3),p=hist.get(key)||{rgb:[0,0,0],n:0};p.rgb[0]+=r;p.rgb[1]+=g;p.rgb[2]+=b;p.n++;hist.set(key,p);}
 if(!hist.size)throw Error("No visible artwork to convert.");
 const points=[...hist.values()].map(p=>({rgb:p.rgb.map(v=>v/p.n),n:p.n}));
 function measure(a){const lo=[255,255,255],hi=[0,0,0];let total=0;for(const p of a){total+=p.n;for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],p.rgb[k]);hi[k]=Math.max(hi[k],p.rgb[k]);}}const range=hi.map((v,k)=>v-lo[k]),axis=range.indexOf(Math.max(...range));return {a,total,axis,score:range[axis]*Math.sqrt(total)};}
 let boxes=[measure(points)];while(boxes.length<limit){boxes.sort((a,b)=>b.score-a.score);const i=boxes.findIndex(b=>b.score>0&&b.a.length>1);if(i<0)break;const box=boxes.splice(i,1)[0],a=box.a.sort((p,q)=>p.rgb[box.axis]-q.rgb[box.axis]);let k=1,total=a[0].n;while(k<a.length-1&&total<box.total/2){total+=a[k].n;k++;}boxes.push(measure(a.slice(0,k)),measure(a.slice(k)));}
 const palette=boxes.map(b=>[0,1,2].map(k=>Math.round(b.a.reduce((s,p)=>s+p.rgb[k]*p.n,0)/b.total)));
 const hex=rgb=>"#"+rgb.map(v=>Math.round(cap(v,0,255)).toString(16).padStart(2,"0")).join("");
 const labels=new Int16Array(w*h).fill(-1),cache=new Map();
 for(let i=0;i<labels.length;i++){if(!visible[i])continue;const rgb=[rgba[4*i],rgba[4*i+1],rgba[4*i+2]],key=(rgb[0]>>3)*1024+(rgb[1]>>3)*32+(rgb[2]>>3);if(!cache.has(key)){let best=0,d=Infinity;palette.forEach((p,j)=>{const e=.27*(rgb[0]-p[0])**2+.5*(rgb[1]-p[1])**2+.23*(rgb[2]-p[2])**2;if(e<d){d=e;best=j;}});cache.set(key,best);}labels[i]=cache.get(key);}
 // Resolve isolated color speckles in the low-resolution sprite only.
 if(mode==="sprite"){const prior=labels.slice();for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x,c=prior[i];if(c<0)continue;const neighbors=[prior[i-1],prior[i+1],prior[i-w],prior[i+w]];if(neighbors.includes(c))continue;const votes=new Map();for(const v of neighbors)if(v>=0)votes.set(v,(votes.get(v)||0)+1);const best=[...votes].sort((a,b)=>b[1]-a[1])[0];if(best?.[1]>=3)labels[i]=best[0];}}
 const vertical=direction==="left"||direction==="right";
 const span=vertical?maxX-minX+1:maxY-minY+1;
 const start=vertical?minX:minY,end=vertical?maxX:maxY;
 const reversed=direction==="left"||direction==="top";
 const cut=reversed?start+span*fraction:end+1-span*fraction;
 const isPixel=(x,y)=>{if(mode!=="hybrid")return true;const cross=vertical?y:x,along=vertical?x:y;
  // One stepped, aligned boundary rather than a blurred or random raster mask.
  const step=Math.max(1,Math.round(span*.055)),wave=[0,1,0,-1,0,2,1,-1][Math.floor(cross/3)%8]*step;
  return reversed?along<Math.round(cut+wave):along>=Math.round(cut+wave);};
 const rect=(x,y,n=1,m=1)=>"M"+x+" "+y+"L"+(x+n)+" "+y+"L"+(x+n)+" "+(y+m)+"L"+x+" "+(y+m)+"Z";
 const buckets=palette.map(()=>[]),smooth=[],pixelMask=[];let cells=0,light="",dark="";
 for(let y=0;y<h;y++){
  let x=0;while(x<w){const label=labels[y*w+x],on=isPixel(x,y),k=on?label:-1;let e=x+1;while(e<w&&(isPixel(e,y)?labels[y*w+e]:-1)===k)e++;if(k>=0){buckets[k].push(rect(x,y,e-x));cells+=e-x;}x=e;}
  if(mode==="hybrid"){let x=0;while(x<w){const on=isPixel(x,y);let e=x+1;while(e<w&&isPixel(e,y)===on)e++;(on?pixelMask:smooth).push(rect(x,y,e-x));x=e;}}
 }
 if(mode==="tiles"){
  const at=(x,y)=>x<0||x>=w||y<0||y>=h?-1:labels[y*w+x],p=relief;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const c=at(x,y);if(c<0)continue;
   if(at(x,y-1)!==c)light+="M"+xy([x,y])+"L"+xy([x+1,y])+"L"+xy([x+1-p,y+p])+"L"+xy([x+p,y+p])+"Z";
   if(at(x-1,y)!==c)light+="M"+xy([x,y])+"L"+xy([x+p,y+p])+"L"+xy([x+p,y+1-p])+"L"+xy([x,y+1])+"Z";
   if(at(x,y+1)!==c)dark+="M"+xy([x,y+1])+"L"+xy([x+p,y+1-p])+"L"+xy([x+1-p,y+1-p])+"L"+xy([x+1,y+1])+"Z";
   if(at(x+1,y)!==c)dark+="M"+xy([x+1,y])+"L"+xy([x+1,y+1])+"L"+xy([x+1-p,y+1-p])+"L"+xy([x+1-p,y+p])+"Z";
  }
 }
 const paths=buckets.flatMap((d,i)=>d.length?[{d:d.join(""),fill:hex(palette[i]),label:"Pixel cluster "+(i+1)}]:[]);
 if(light)paths.push({d:light,fill:"#fff6d9",opacity:.27,label:"Raised pixel light facets"});
 if(dark)paths.push({d:dark,fill:"#13101e",opacity:.32,label:"Raised pixel shadow facets"});
 if(!cells)throw Error("No visible cells in pixel treatment.");
 return {paths,cells,colors:buckets.filter(p=>p.length).length,width:w,height:h,smoothClip:smooth.join(""),pixelClip:pixelMask.join(""),bounds:{minX,minY,maxX,maxY}};
}
export function alphaStudy(rgba,w,h){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w*h>102400||rgba.length!==w*h*4)throw Error("Invalid silhouette sample.");
 const mask=new Uint8ClampedArray(rgba.length);let best=-Infinity,anchor=null,count=0,minX=w,minY=h,maxX=-1,maxY=-1;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=(y*w+x)*4;if(rgba[k+3]<112)continue;mask[k]=mask[k+1]=mask[k+2]=255;mask[k+3]=255;count++;minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);const rank=x/w+y/h;if(rank>best){best=rank;anchor=[x+.5,y+.5];}}
 if(!count)throw Error("Artwork has no visible silhouette.");
 return {mask,anchor,count,bounds:{minX,minY,maxX,maxY}};
}
