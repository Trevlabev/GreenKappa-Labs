// Artist-directed spatial partitioning. No inference, network or model weights.
// Bounded source-space masks; no model inference.
const grid=(w,h)=>{if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w*h>102400||w>320||h>320)throw Error("Invalid selection grid.");};
const point=p=>{if(!Array.isArray(p)||p.length!==2||!p.every(v=>Number.isFinite(v)&&v>=0&&v<=1))throw Error("Selection point must lie in the source image.");return [...p];};
export function polygonMask(w,h,raw){
 grid(w,h);if(!Array.isArray(raw)||raw.length<3||raw.length>64)throw Error("Use 3–64 polygon vertices.");
 const points=raw.map(point),out=new Uint8Array(w*h);
 // Even-odd scanline crossings at pixel centers; horizontal edges excluded.
 for(let y=0;y<h;y++){
  const v=(y+.5)/h,cross=[];
  for(let i=0,j=points.length-1;i<points.length;j=i++){
   const [ax,ay]=points[j],[bx,by]=points[i];
   if((ay>v)!==(by>v))cross.push(ax+(v-ay)*(bx-ax)/(by-ay));
  }
  cross.sort((a,b)=>a-b);
  for(let k=0;k+1<cross.length;k+=2){
   const start=Math.max(0,Math.ceil(cross[k]*w-.5)),end=Math.min(w,Math.ceil(cross[k+1]*w-.5));
   if(end>start)out.fill(1,y*w+start,y*w+end);
  }
 }
 return out;
}
export function connectedSelection(rgba,w,h,raw,tolerance=40,edgeTolerance=255){
 grid(w,h);if(!rgba||rgba.length!==w*h*4||!Array.isArray(raw)||raw.length>16||!Number.isFinite(tolerance)||tolerance<0||tolerance>255||!Number.isFinite(edgeTolerance)||edgeTolerance<0||edgeTolerance>255)throw Error("Invalid connected selection.");
 const seeds=raw.map(s=>({point:point(s.point),negative:s.negative===true})),n=w*h,positive=new Uint8Array(n),negative=new Uint8Array(n),seen=new Uint8Array(n),queue=new Int32Array(n);
 for(const seed of seeds){
  const [u,v]=seed.point,x=Math.min(w-1,Math.floor(u*w)),y=Math.min(h-1,Math.floor(v*h)),i=y*w+x,k=4*i;
  if(rgba[k+3]<96)continue;
  const target=seed.negative?negative:positive,r=rgba[k],g=rgba[k+1],b=rgba[k+2],max=tolerance*tolerance*3;
  seen.fill(0);let first=0,last=1;queue[0]=i;seen[i]=1;
  while(first<last){
   const j=queue[first++],a=4*j;
   if(rgba[a+3]<96||(rgba[a]-r)**2+(rgba[a+1]-g)**2+(rgba[a+2]-b)**2>max)continue;
   target[j]=1;const xx=j%w;
   for(const q of [xx?j-1:-1,xx<w-1?j+1:-1,j>=w?j-w:-1,j<n-w?j+w:-1])if(q>=0&&!seen[q]){const k=q*4;if((rgba[k]-rgba[a])**2+(rgba[k+1]-rgba[a+1])**2+(rgba[k+2]-rgba[a+2])**2>3*edgeTolerance*edgeTolerance)continue;seen[q]=1;queue[last++]=q;}
  }
 }
 for(let i=0;i<n;i++)if(negative[i])positive[i]=0;
 return positive;
}
export function normalizeComponentProfile(p){
 if(!p||![128,192,320,448,512].includes(p.detail)||![8,16,24,32,48,64].includes(p.colors)||!Number.isInteger(p.minArea)||p.minArea<1||p.minArea>40||typeof p.removeWhite!=="boolean"||typeof p.smoothing!=="boolean")throw Error("Invalid component trace settings.");
 return {detail:p.detail,colors:p.colors,minArea:p.minArea,removeWhite:p.removeWhite,smoothing:p.smoothing};
}
export function normalizeSemanticRegions(raw=[]){
 if(!Array.isArray(raw)||raw.length>12)throw Error("Use at most twelve named regions.");
 const names=new Set();
 return raw.map(r=>{
  if(!r||typeof r.name!=="string")throw Error("Enter a region name.");
  const name=r.name.trim(),key=name.toLowerCase();
  if(!name||name.length>64||/[\u0000-\u001f\u007f]/.test(name)||names.has(key)||key==="unassigned")throw Error("Use distinct region names of 1–64 characters (not Unassigned).");
  names.add(key);
  const profile=r.profile==null?{}:{profile:normalizeComponentProfile(r.profile)};
  if(r.kind==="polygon"){
   if(!Array.isArray(r.points)||r.points.length<3||r.points.length>64)throw Error("Use 3–64 polygon vertices.");
   const points=r.points.map(point);if(!polygonMask(320,320,points).some(Boolean))throw Error("Polygon has no sampled area.");
   return {name,kind:"polygon",points,protect:r.protect===true,...profile};
  }
  if(r.kind==="mask"){
   grid(r.width,r.height);
   if(!(r.mask instanceof Uint8Array)||r.mask.length!==r.width*r.height||r.mask.some(v=>v!==0&&v!==1)||!r.mask.some(Boolean))throw Error("Select a nonempty binary region.");
   return {name,kind:"mask",width:r.width,height:r.height,mask:r.mask.slice(),protect:r.protect===true,...profile};
  }
  if(r.kind&&r.kind!=="rectangle")throw Error("Unknown region shape.");
  const {x,y,w,h}=r;
  if(![x,y,w,h].every(Number.isFinite)||x<0||y<0||w<=0||h<=0||x+w>1+1e-8||y+h>1+1e-8)throw Error("Region bounds must be within the source image.");
  return {name,x,y,w:Math.min(w,1-x),h:Math.min(h,1-y),protect:r.protect===true,...profile};
 });
}
export function partitionSemanticRegions(width,height,raw){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width*height>102400)throw Error("Invalid semantic sampling grid.");
 const regions=normalizeSemanticRegions(raw),labels=new Uint8Array(width*height),protectedMask=new Uint8Array(width*height);
 // First listed region wins, regardless of selection shape.
 for(let j=0;j<regions.length;j++){
  const r=regions[j],poly=r.kind==="polygon"?polygonMask(width,height,r.points):null;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const i=y*width+x;if(labels[i])continue;
   const u=(x+.5)/width,v=(y+.5)/height;
   const inside=poly?poly[i]:r.kind==="mask"?r.mask[Math.min(r.height-1,Math.floor(v*r.height))*r.width+Math.min(r.width-1,Math.floor(u*r.width))]:u>=r.x&&u<r.x+r.w&&v>=r.y&&v<r.y+r.h;
   if(inside){labels[i]=j+1;protectedMask[i]=+r.protect;}
  }
 }
 return {labels,protectedMask,groups:[{name:"Unassigned",protect:false},...regions.map(({name,protect})=>({name,protect}))]};
}
export function protectedPixelsUnchanged(before,after,mask){
 if(!mask)return true;
 if(before.length!==after.length||before.length!==mask.length*4)return false;
 for(let i=0;i<mask.length;i++)if(mask[i])for(let c=0;c<4;c++)if(before[i*4+c]!==after[i*4+c])return false;
 return true;
}
// Native trace orders paths by partition, then by area. Group contiguous runs without
// changing paint order, path geometry, fill, fill-rule or existing component IDs.
export function groupSemanticTrace(svg,metadata){
 if(!metadata||!Array.isArray(metadata.groups)||!Array.isArray(metadata.regionGroups))throw Error("Missing semantic trace metadata.");
 const paths=[...svg.querySelectorAll("path")];
 if(paths.length!==metadata.regionGroups.length||paths.some(p=>p.parentNode!==svg))throw Error("Semantic component registration differs.");
 const doc=svg.ownerDocument,ns=svg.namespaceURI,used=new Set();let previous=-1,group=null,groupCount=0;
 for(let i=0;i<paths.length;i++){
  const n=metadata.regionGroups[i],info=metadata.groups[n];
  if(!Number.isInteger(n)||!info||typeof info.name!=="string"||info.name.length>64)throw Error("Invalid semantic group.");
  if(n!==previous){
   if(used.has(n))throw Error("Noncontiguous semantic group; refusing to reorder paint.");
   used.add(n);previous=n;groupCount++;
   group=doc.createElementNS(ns,"g");group.setAttribute("id","vf-semantic-group-"+n);group.setAttribute("data-vf-label",info.name+(info.protect?" · protected trace":""));svg.insertBefore(group,paths[i]);
  }
  group.append(paths[i]);
 }
 return groupCount;
}

function binary(mask,w,h){grid(w,h);if(!(mask instanceof Uint8Array)||mask.length!==w*h||mask.some(x=>x!==0&&x!==1))throw Error("Invalid binary mask.");}
export function paintMask(mask,w,h,from,to,radius,add=true){
 binary(mask,w,h);const a=point(from),b=point(to);if(!Number.isFinite(radius)||radius<1||radius>32)throw Error("Brush radius must be 1–32 samples.");
 const ax=a[0]*w,ay=a[1]*h,bx=b[0]*w,by=b[1]*h,dx=bx-ax,dy=by-ay,len=dx*dx+dy*dy,r2=radius*radius;
 for(let y=Math.max(0,Math.floor(Math.min(ay,by)-radius));y<Math.min(h,Math.ceil(Math.max(ay,by)+radius));y++)for(let x=Math.max(0,Math.floor(Math.min(ax,bx)-radius));x<Math.min(w,Math.ceil(Math.max(ax,bx)+radius));x++){
  const t=len?Math.max(0,Math.min(1,((x+.5-ax)*dx+(y+.5-ay)*dy)/len)):0;
  if((x+.5-ax-t*dx)**2+(y+.5-ay-t*dy)**2<=r2)mask[y*w+x]=add?1:0;
 }
 return mask;
}
export function offsetBinaryMask(mask,w,h,amount){
 binary(mask,w,h);if(!Number.isInteger(amount)||Math.abs(amount)>12)throw Error("Boundary offset must be an integer within ±12 samples.");
 if(!amount)return mask.slice();
 const out=new Uint8Array(mask.length),r=Math.abs(amount),grow=amount>0,offsets=[];
 for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++)if(x*x+y*y<=r*r)offsets.push([x,y]);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x;if(grow&&mask[i]||!grow&&!mask[i]){out[i]=mask[i];continue;}
  let value=grow?0:1;
  for(const [dx,dy] of offsets){const xx=x+dx,yy=y+dy,selected=xx>=0&&xx<w&&yy>=0&&yy<h&&mask[yy*w+xx];if(grow?selected:!selected){value=grow?1:0;break;}}
  out[i]=value;
 }
 return out;
}
export function decodeMaskPixels(rgba,w,h,mode="luma",threshold=128,invert=false){
 grid(w,h);if(!rgba||rgba.length!==w*h*4||!["luma","alpha"].includes(mode)||!Number.isInteger(threshold)||threshold<1||threshold>255)throw Error("Invalid external mask settings.");
 const out=new Uint8Array(w*h);
 for(let i=0;i<out.length;i++){const k=i*4,a=rgba[k+3],v=mode==="alpha"?a:a<128?0:.2126*rgba[k]+.7152*rgba[k+1]+.0722*rgba[k+2];out[i]=+(invert?v<threshold:v>=threshold);}
 return out;
}
export function maskPNGDimensions(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length<33||![137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v)||String.fromCharCode(...bytes.slice(12,16))!=="IHDR")throw Error("Choose a PNG mask.");
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);const width=d.getUint32(16),height=d.getUint32(20);
 if(d.getUint32(8)!==13||width<1||height<1||width>8192||height>8192||width*height>16777216)throw Error("PNG mask exceeds 16-megapixel decode budget.");
 return {width,height};
}

// Full-frame extraction using actual partition ownership, not the overlapping draft mask.
// Binary mask PNG: opaque white inside, opaque black outside.
// Source PNG: unchanged selected straight-alpha pixels, transparent black outside.
export function extractOwnedRegion(rgba,w,h,regions,index,mode="source"){
 grid(w,h);if(!rgba||rgba.length!==w*h*4||!Number.isInteger(index)||index<0||index>=regions.length||!["source","mask"].includes(mode))throw Error("Invalid component extraction.");
 const {labels}=partitionSemanticRegions(w,h,regions),out=new Uint8ClampedArray(w*h*4);let samples=0;
 for(let i=0;i<labels.length;i++){
  const own=labels[i]===index+1,k=i*4;if(own)samples++;
  if(mode==="mask"){const v=own?255:0;out.set([v,v,v,255],k);}
  else if(own)out.set(rgba.subarray(k,k+4),k);
 }
 if(!samples)throw Error("Selected region owns no samples at this resolution. Adjust overlap priority or bounds.");
 return {rgba:out,width:w,height:h,samples};
}

// Bound region discovery from the current artist's local source. Four-connected
// masks only, never semantic labels inferred from pixels, never join disconnected
// shapes of the same paint. Existing region ownership is immutable.
export function discoverConnectedRegions(rgba,w,h,{mode="color",tolerance=30,edgeTolerance=25,minArea=16,limit=12,occupied=null}={}){
 grid(w,h);const n=w*h;
 if(!rgba||rgba.length!==n*4||!["alpha","color"].includes(mode)||![tolerance,edgeTolerance].every(v=>Number.isFinite(v)&&v>=0&&v<=255)||!Number.isInteger(minArea)||minArea<1||minArea>n||!Number.isInteger(limit)||limit<1||limit>12||occupied&&occupied.length!==n)throw Error("Invalid region discovery controls.");
 const seen=new Uint8Array(n),queue=new Int32Array(n),retained=[];
 const distance=(a,b)=>(rgba[a*4]-rgba[b*4])**2+(rgba[a*4+1]-rgba[b*4+1])**2+(rgba[a*4+2]-rgba[b*4+2])**2;
 const maxSeed=tolerance*tolerance*3,maxEdge=edgeTolerance*edgeTolerance*3;
 let excluded=0,opaque=0,covered=0,count=0;
 for(let i=0;i<n;i++){if(rgba[i*4+3]>=96){opaque++;if(occupied?.[i])excluded++;}if(rgba[i*4+3]<96||occupied?.[i])seen[i]=1;}
 for(let seed=0;seed<n;seed++){
  if(seen[seed])continue;let head=0,tail=1;queue[0]=seed;seen[seed]=1;
  let minX=w,minY=h,maxX=0,maxY=0,r=0,g=0,b=0;
  while(head<tail){const j=queue[head++],x=j%w,y=Math.floor(j/w);minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);r+=rgba[4*j];g+=rgba[4*j+1];b+=rgba[4*j+2];
   for(const q of [x?j-1:-1,x+1<w?j+1:-1,y?j-w:-1,y+1<h?j+w:-1]){
    if(q<0||seen[q])continue;
    if(mode==="color"&&(distance(q,seed)>maxSeed||distance(q,j)>maxEdge))continue;
    seen[q]=1;queue[tail++]=q;
   }
  }
  if(tail<minArea)continue;count++;
  if(retained.length===limit&&tail<=retained.at(-1).samples)continue;
  const mask=new Uint8Array(n);for(let i=0;i<tail;i++)mask[queue[i]]=1;
  retained.push({mask,samples:tail,bounds:{x:minX,y:minY,w:maxX-minX+1,h:maxY-minY+1},color:[r,g,b].map(v=>Math.round(v/tail)),seed});
  retained.sort((a,b)=>b.samples-a.samples||a.seed-b.seed);if(retained.length>limit)retained.pop();
 }
 for(const c of retained)covered+=c.samples;
 return {candidates:retained,opaque,excluded,covered,remaining:opaque-excluded-covered,omitted:Math.max(0,count-retained.length)};
}
