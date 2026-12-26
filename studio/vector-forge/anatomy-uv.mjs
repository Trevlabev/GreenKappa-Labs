import {validateWarp,warpBounds,compileWarp,inverseWarp,forwardWarp,warpDistortion,identityWarp} from "./surface-warp.mjs";
// Preserve OBJ's explicit position/UV pairs, splitting vertices at UV seams.
export function parseAnatomyUV(source){
 if(typeof source!=="string"||source.length>3000000)throw Error("OBJ too large");
 const v=[],vt=[],positions=[],uv=[],indices=[],pairs=new Map();let group="",faces=0;
 const finite=(a,n)=>a.length===n&&a.every(Number.isFinite);
 function vertex(s){const [vi,ti]=s.split("/").map(Number);if(!Number.isInteger(vi)||vi<1||vi>v.length||!Number.isInteger(ti)||ti<1||ti>vt.length)throw Error("Body face missing valid native UV");const key=vi+"/"+ti;if(!pairs.has(key)){if(pairs.size>=65535)throw Error("Mesh exceeds 16-bit index budget");pairs.set(key,pairs.size);positions.push(...v[vi-1]);uv.push(...vt[ti-1]);}return pairs.get(key);}
 for(const line of source.split(/\r?\n/)){const a=line.trim().split(/\s+/);if(a[0]==="v"){const p=a.slice(1,4).map(Number);if(!finite(p,3)||p.some(x=>Math.abs(x)>1e4))throw Error("Invalid vertex");v.push(p);}else if(a[0]==="vt"){const p=a.slice(1,3).map(Number);if(!finite(p,2)||p.some(x=>x<0||x>1))throw Error("Native UV outside unit atlas");vt.push(p);}else if(a[0]==="g")group=a.slice(1).join(" ");else if(a[0]==="f"&&group==="body"){if(a.length<4||a.length>9||++faces>40000)throw Error("Invalid body face");const p=a.slice(1).map(vertex);for(let i=1;i<p.length-1;i++)indices.push(p[0],p[i],p[i+1]);}}
 if(!indices.length)throw Error("No native UV body faces");const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let i=0;i<positions.length;i++){const j=i%3;lo[j]=Math.min(lo[j],positions[i]);hi[j]=Math.max(hi[j],positions[i]);}const extent=Math.max(...hi.map((x,i)=>x-lo[i]));if(!extent)throw Error("Degenerate mesh");for(let i=0;i<positions.length;i++)positions[i]-=(hi[i%3]+lo[i%3])/2;
 return {positions:new Float32Array(positions),uv:new Float32Array(uv),indices:new Uint16Array(indices),extent,vertices:pairs.size,faces,origin:lo.map((x,i)=>(x+hi[i])/2)};
}
export function uvDecal(canvas,image,{u,v,width,rotation,opacity},clear=true){if(![u,v,width,rotation,opacity].every(Number.isFinite)||u<0||u>1||v<0||v>1||width<.01||width>1||Math.abs(rotation)>180||opacity<0||opacity>1||!image||!(image.width>0&&image.height>0))throw Error("Invalid UV placement");const c=canvas.getContext("2d"),w=canvas.width,h=canvas.height;if(clear)c.clearRect(0,0,w,h);c.save();c.translate(u*w,(1-v)*h);c.rotate(rotation*Math.PI/180);c.globalAlpha=opacity;const x=width*w,y=x*image.height/image.width;c.drawImage(image,-x/2,-y/2,x,y);c.restore();}
export function drawUVGuide(canvas,mesh){const c=canvas.getContext("2d"),w=canvas.width,h=canvas.height;c.clearRect(0,0,w,h);c.strokeStyle="#8b8892";c.lineWidth=.35;c.beginPath();for(let i=0;i<mesh.indices.length;i+=3){for(let j=0;j<3;j++){const k=mesh.indices[i+j]*2,x=mesh.uv[k]*w,y=(1-mesh.uv[k+1])*h;if(j)c.lineTo(x,y);else c.moveTo(x,y);}c.closePath();}c.stroke();}

// Region views use the bundled MakeHuman joint landmarks and original surface triangles.
export const REGION_NAMES=Object.freeze({"full":"Full body","torso":"Torso / back","headneck":"Head and neck","head":"Head","neck":"Neck","l-arm":"Left full arm","l-upperarm":"Left upper arm","l-forearm":"Left forearm","l-hand":"Left hand","l-leg":"Left full leg","l-thigh":"Left thigh","l-calf":"Left lower leg","l-foot":"Left foot","r-arm":"Right full arm","r-upperarm":"Right upper arm","r-forearm":"Right forearm","r-hand":"Right hand","r-leg":"Right full leg","r-thigh":"Right thigh","r-calf":"Right lower leg","r-foot":"Right foot"});
export function anatomyLandmarks(source){
 const vertices=[],groups=new Map();let group="";
 for(const line of source.split(/\r?\n/)){const a=line.trim().split(/\s+/);if(a[0]==="v")vertices.push(a.slice(1,4).map(Number));else if(a[0]==="g")group=a[1];else if(a[0]==="f"&&/^joint-(?:[lr]-(?:shoulder|elbow|hand|upper-leg|knee|ankle)|neck|head)$/.test(group)){if(!groups.has(group))groups.set(group,new Set());for(const s of a.slice(1))groups.get(group).add(Number(s.split("/")[0])-1);}}
 const out={};for(const [name,ids] of groups){const points=[...ids].map(i=>vertices[i]);if(!points.length||points.some(p=>!p||p.length!==3||!p.every(Number.isFinite)))throw Error("Invalid anatomical landmarks");out[name.slice(6)]=[0,1,2].map(i=>points.reduce((sum,p)=>sum+p[i],0)/points.length);}
 for(const key of ["neck","head",...["l","r"].flatMap(s=>["shoulder","elbow","hand","upper-leg","knee","ankle"].map(j=>s+"-"+j))])if(!out[key])throw Error("Missing anatomical landmark: "+key);
 return out;
}
export function classifyAnatomy(point,joints){
 const [x,y,z]=point,side=x>=0?"l":"r",sign=x>=0?1:-1;
 const shoulder=joints[side+"-shoulder"],elbow=joints[side+"-elbow"],hand=joints[side+"-hand"],hip=joints[side+"-upper-leg"],knee=joints[side+"-knee"],ankle=joints[side+"-ankle"];
 const projection=(a,b)=>{const d=b.map((n,i)=>n-a[i]);return point.reduce((s,n,i)=>s+(n-a[i])*d[i],0)/d.reduce((s,n)=>s+n*n,0);};
 // Joint-derived cut planes, with an axillary guard to avoid selecting torso or thigh as arm.
 if(sign*x>=Math.abs(shoulder[0])-(y>elbow[1]+.7?.22:-.10)&&y>hand[1]-1.35&&projection(shoulder,elbow)>=-.22){
  if(projection(elbow,hand)>=.98)return side+"-hand";
  if(projection(shoulder,elbow)>=1)return side+"-forearm";
  return side+"-upperarm";
 }
 if(y<hip[1]-.22){
  if(projection(knee,ankle)>=1)return side+"-foot";
  if(projection(hip,knee)>=1)return side+"-calf";
  return side+"-thigh";
 }
 if(y>=joints.head[1]-.30)return "head";
 if(y>=joints.neck[1]-.12&&Math.abs(x)<1.08)return "neck";
 return "torso";
}
export function anatomyRegions(mesh,joints){
 if(!mesh.origin||mesh.origin.length!==3)throw Error("Original mesh coordinate origin required");
 const buckets={};for(let i=0;i<mesh.indices.length;i+=3){const t=Array.from(mesh.indices.slice(i,i+3));const p=[0,1,2].map(k=>mesh.origin[k]+t.reduce((s,id)=>s+mesh.positions[id*3+k],0)/3);const tag=classifyAnatomy(p,joints);(buckets[tag]??=[]).push(...t);}
 return buckets;
}
export function regionMesh(mesh,buckets,region){
 if(!Object.hasOwn(REGION_NAMES,region))throw Error("Unknown anatomical region");
 if(region==="full")return {...mesh,region:"full"};
 let keys=[region];if(region==="headneck")keys=["head","neck"];else if(/^[lr]-arm$/.test(region))keys=["upperarm","forearm","hand"].map(k=>region[0]+"-"+k);else if(/^[lr]-leg$/.test(region))keys=["thigh","calf","foot"].map(k=>region[0]+"-"+k);
 const old=keys.flatMap(k=>buckets[k]||[]);if(!old.length)throw Error("No mesh triangles for region");
 const ids=new Map(),p=[],uv=[],indices=[];
 for(const id of old){if(!ids.has(id)){ids.set(id,ids.size);p.push(...mesh.positions.slice(id*3,id*3+3));uv.push(...mesh.uv.slice(id*2,id*2+2));}indices.push(ids.get(id));}
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let i=0;i<p.length;i++){const k=i%3;lo[k]=Math.min(lo[k],p[i]);hi[k]=Math.max(hi[k],p[i]);}
 const center=lo.map((n,i)=>(n+hi[i])/2);for(let i=0;i<p.length;i++)p[i]-=center[i%3];
 return {positions:new Float32Array(p),uv:new Float32Array(uv),indices:new Uint16Array(indices),extent:Math.max(...hi.map((n,i)=>n-lo[i])),vertices:ids.size,faces:indices.length/3,region};
}
export function uvContains(mesh,u,v){
 for(let i=0;i<mesh.indices.length;i+=3){const [a,b,c]=Array.from(mesh.indices.slice(i,i+3),id=>[mesh.uv[id*2],mesh.uv[id*2+1]]);const det=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(det)<1e-12)continue;const x=((b[1]-c[1])*(u-c[0])+(c[0]-b[0])*(v-c[1]))/det,y=((c[1]-a[1])*(u-c[0])+(a[0]-c[0])*(v-c[1]))/det;if(x>=-1e-6&&y>=-1e-6&&x+y<=1+1e-6)return true;}
 return false;
}
export function regionAnchor(mesh){
 let best=null,score=-Infinity;for(let i=0;i<mesh.indices.length;i+=3){const ids=Array.from(mesh.indices.slice(i,i+3)),[a,b,c]=ids.map(id=>[mesh.uv[id*2],mesh.uv[id*2+1]]),area=Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]));if(area<1e-12)continue;const dist=Math.hypot(...[0,1,2].map(k=>ids.reduce((s,id)=>s+mesh.positions[id*3+k],0)/3))/mesh.extent;const rank=Math.log(area)-2*dist;if(rank>score){score=rank;best=[(a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3];}}
 if(!best)throw Error("No usable UV region");return best;
}

// Orthographic hit testing matches the WebGL vertex shader, resolving nearest visible surface.
const cameraCache=new WeakMap();
export function pickAnatomyUV(mesh,{yaw,pitch,aspect,x,y,zoom=1,panX=0,panY=0}){
 if(![yaw,pitch,aspect,x,y,zoom,panX,panY].every(Number.isFinite)||aspect<=0||zoom<=0||mesh.extent<=0||Math.abs(x)>1||Math.abs(y)>1)return null;
 const key=[yaw,pitch,aspect,zoom,panX,panY].join("/");let cached=cameraCache.get(mesh);
 if(!cached||cached.key!==key){const a=yaw*Math.PI/180,b=pitch*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),scale=1.7*zoom/mesh.extent,sx=scale/Math.max(1,aspect),sy=scale*Math.min(1,aspect),p=mesh.positions,projected=new Float64Array(p.length);
 for(let i=0;i<p.length;i+=3){const X=ca*p[i]+sa*p[i+2],Z=-sa*p[i]+ca*p[i+2];projected[i]=X*sx+panX;projected[i+1]=(cb*p[i+1]-sb*Z)*sy+panY;projected[i+2]=sb*p[i+1]+cb*Z;}cached={key,projected};cameraCache.set(mesh,cached);}
 const projected=cached.projected,indices=mesh.indices,uv=mesh.uv;let hit=null,depth=-Infinity;
 for(let i=0;i<indices.length;i+=3){const ia=indices[i],ib=indices[i+1],ic=indices[i+2],A=ia*3,B=ib*3,C=ic*3,ax=projected[A],ay=projected[A+1],bx=projected[B],by=projected[B+1],cx=projected[C],cy=projected[C+1];if(x<Math.min(ax,bx,cx)-1e-7||x>Math.max(ax,bx,cx)+1e-7||y<Math.min(ay,by,cy)-1e-7||y>Math.max(ay,by,cy)+1e-7)continue;
 const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(det)<1e-12)continue;const u=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/det,v=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/det,w=1-u-v;if(Math.min(u,v,w)<-1e-7)continue;const z=u*projected[A+2]+v*projected[B+2]+w*projected[C+2];if(z<=depth)continue;depth=z;hit={u:u*uv[ia*2]+v*uv[ib*2]+w*uv[ic*2],v:u*uv[ia*2+1]+v*uv[ib*2+1]+w*uv[ic*2+1],triangle:i/3};}
 return hit;
}

export function drawNativeDecals(canvas,placements){
 if(!Array.isArray(placements)||placements.length>12)throw Error("Maximum 12 anatomical placements");
 canvas.getContext("2d").clearRect(0,0,canvas.width,canvas.height);
 for(const p of placements)if(p.visible!==false)uvDecal(canvas,p.image,p,false);
}
export function validateNativeLayout(data){
 if(!data||data.format!=="inklith.anatomy-layout"||data.version!==1||!Object.hasOwn(REGION_NAMES,data.region)||typeof data.skin!=="string"||!/^#[0-9a-f]{6}$/i.test(data.skin)||!Array.isArray(data.placements)||data.placements.length>12)throw Error("Invalid anatomical layout");
 let size=0;const ids=new Set();
 for(const p of data.placements){
 if(!p||typeof p.id!=="string"||!p.id||p.id.length>100||ids.has(p.id)||typeof p.name!=="string"||p.name.length>100||typeof p.visible!=="boolean"||!Object.hasOwn(REGION_NAMES,p.region)||typeof p.image!=="string"||!/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(p.image)||p.image.length>3200000||![p.u,p.v,p.width,p.rotation,p.opacity].every(Number.isFinite)||p.u<0||p.u>1||p.v<0||p.v>1||p.width<.01||p.width>1||Math.abs(p.rotation)>180||p.opacity<0||p.opacity>1)throw Error("Invalid anatomical placement");
 ids.add(p.id);size+=p.image.length;
 }
 if(size>16000000)throw Error("Anatomical layout exceeds image budget");return data;
}

// Surface projection: native UV is the output address, never the artwork coordinate system.
const sub3=(a,b)=>a.map((v,i)=>v-b[i]);
const dot3=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
const cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit3=a=>{const n=Math.hypot(...a);return n>1e-10?a.map(x=>x/n):null;};
const bary2=(a,b,c,x,y)=>{const d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(d)<1e-14)return null;const u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/d,v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/d;return [u,v,1-u-v];};
const topologyCache=new WeakMap();
export function surfaceTopology(mesh){
 if(topologyCache.has(mesh))return topologyCache.get(mesh);
 const verts=Array.from({length:mesh.positions.length/3},(_,i)=>Array.from(mesh.positions.slice(i*3,i*3+3)));
 const welded=new Map(),ids=verts.map(p=>{const key=p.map(x=>Math.round(x*1e5)).join(",");if(!welded.has(key))welded.set(key,welded.size);return welded.get(key);});
 const faces=[],edges=new Map();
 for(let i=0;i<mesh.indices.length;i+=3){const ids0=Array.from(mesh.indices.slice(i,i+3)),p=ids0.map(j=>verts[j]),uv=ids0.map(j=>Array.from(mesh.uv.slice(j*2,j*2+2))),normal=unit3(cross3(sub3(p[1],p[0]),sub3(p[2],p[0]))),f={p,uv,normal,neighbors:[]};const fi=faces.push(f)-1;
 for(let j=0;j<3;j++){const a=ids[ids0[j]],b=ids[ids0[(j+1)%3]];if(a===b)continue;const k=a<b?a+":"+b:b+":"+a;const list=edges.get(k)||[];for(const other of list){faces[other].neighbors.push(fi);f.neighbors.push(other);}list.push(fi);edges.set(k,list);}}
 const result={faces,extent:mesh.extent};topologyCache.set(mesh,result);return result;
}
export function surfaceAnchor(top,u,v){
 if(!Number.isFinite(u)||!Number.isFinite(v))return null;
 for(let i=0;i<top.faces.length;i++){const f=top.faces[i];if(!f.normal)continue;const b=bary2(...f.uv,u,v);if(b&&Math.min(...b)>=-1e-6){return {face:i,point:[0,1,2].map(k=>b.reduce((s,w,j)=>s+w*f.p[j][k],0)),normal:f.normal};}}
 return null;
}
export function surfacePatch(top,{u,v,width,rotation,aspect,height,warp}){
 if(![u,v,width,rotation,aspect].every(Number.isFinite)||width<=0||width>1||aspect<=0||(height!==undefined&&(!Number.isFinite(height)||height<=0||height>1))||Math.abs(rotation)>180)throw Error("Invalid surface projection");
 const anchor=surfaceAnchor(top,u,v);if(!anchor)return [];
 const {point,normal}=anchor,up0=Math.abs(normal[1])>.95?[0,0,1]:[0,1,0],right=unit3(cross3(up0,normal)),up=cross3(normal,right),angle=rotation*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle),w=width*top.extent,h=(height??width/aspect)*top.extent,depth=Math.min(top.extent*.18,Math.max(w,h)*.65);
 const project=p=>{const d=sub3(p,point),x=dot3(d,right),y=-dot3(d,up);return [(c*x+s*y)/w+.5,(-s*x+c*y)/h+.5,dot3(d,normal)];};
 const domain=warpBounds(warp),queue=[anchor.face],seen=new Set(queue),out=[];
 for(let k=0;k<queue.length;k++){const f=top.faces[queue[k]];if(!f.normal||dot3(f.normal,normal)<.12)continue;const q=f.p.map(project);
 if([0,1,2].some(axis=>{const a=q.map(p=>p[axis]),lo=axis===2?-depth:domain[axis][0],hi=axis===2?depth:domain[axis][1];return Math.max(...a)<lo||Math.min(...a)>hi;}))continue;
 out.push({uv:f.uv,xy:q.map(p=>p.slice(0,2)),z:q.map(p=>p[2]),depth});
 for(const next of f.neighbors)if(!seen.has(next)){seen.add(next);queue.push(next);}}
 return out;
}
// Rasterize each connected surface triangle in the destination UV atlas, sampling artwork in tangent space.
// One sample per destination texel avoids transparent antialias cracks at shared triangle edges.
export function rasterSurfacePatch(patch,source,sw,sh,w,h,warp,samples=1){
 if(![sw,sh,w,h].every(n=>Number.isInteger(n)&&n>0&&n<=2048)||source.length!==sw*sh*4)throw Error("Invalid projection raster");
 if(![1,2].includes(samples))throw Error("Unsupported tattoo coverage sampling");
 if(samples===2)return rasterSurfacePatchAA(patch,source,sw,sh,w,h,warp);
 const out=new Uint8ClampedArray(w*h*4),compiled=compileWarp(warp);
 for(const f of patch){const uv=f.uv.map(([u,v])=>[u*w,(1-v)*h]),xs=uv.map(p=>p[0]),ys=uv.map(p=>p[1]);const minX=Math.max(0,Math.floor(Math.min(...xs))),maxX=Math.min(w-1,Math.ceil(Math.max(...xs))),minY=Math.max(0,Math.floor(Math.min(...ys))),maxY=Math.min(h-1,Math.ceil(Math.max(...ys)));
 for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){const b=bary2(...uv,x+.5,y+.5);if(!b||Math.min(...b)<-1e-7)continue;const sx=b.reduce((n,z,i)=>n+z*f.xy[i][0],0),sy=b.reduce((n,z,i)=>n+z*f.xy[i][1],0),z=b.reduce((n,z,i)=>n+z*f.z[i],0);if(Math.abs(z)>f.depth)continue;const sourcePoint=inverseWarp(compiled,sx,sy);if(!sourcePoint)continue;
 const fx=Math.max(0,Math.min(1,sourcePoint[0]))*(sw-1),fy=Math.max(0,Math.min(1,sourcePoint[1]))*(sh-1),ix=Math.floor(fx),iy=Math.floor(fy),ax=fx-ix,ay=fy-iy;const samples=[[ix,iy,(1-ax)*(1-ay)],[Math.min(ix+1,sw-1),iy,ax*(1-ay)],[ix,Math.min(iy+1,sh-1),(1-ax)*ay],[Math.min(ix+1,sw-1),Math.min(iy+1,sh-1),ax*ay]],o=(y*w+x)*4;
 let alpha=0,r=0,g=0,bl=0;for(const [px,py,weight] of samples){const i=(py*sw+px)*4,a=source[i+3]*weight;alpha+=a;r+=source[i]*a;g+=source[i+1]*a;bl+=source[i+2]*a;}if(alpha>0){out[o]=r/alpha;out[o+1]=g/alpha;out[o+2]=bl/alpha;out[o+3]=alpha;}
 }}
 return out;
}
// Area-aware tattoo projection for minified fine lines. Four individually
// owned destination samples avoid cracks at UV triangle boundaries. Accumulate
// premultiplied color in a cropped buffer (rather than a full supersampled atlas).
function rasterSurfacePatchAA(patch,source,sw,sh,w,h,warp){
 const out=new Uint8ClampedArray(w*h*4),compiled=compileWarp(warp);if(!patch.length)return out;
 let left=w,top=h,right=0,bottom=0;for(const f of patch)for(const [u,v] of f.uv){left=Math.min(left,Math.max(0,Math.floor(u*w)));top=Math.min(top,Math.max(0,Math.floor((1-v)*h)));right=Math.max(right,Math.min(w,Math.ceil(u*w)+1));bottom=Math.max(bottom,Math.min(h,Math.ceil((1-v)*h)+1));}
 if(right<=left||bottom<=top)return out;const cw=right-left,offsets=[[.25,.25],[.75,.25],[.25,.75],[.75,.75]];
 const faces=patch.map(f=>{const uv=f.uv.map(([u,v])=>[u*w,(1-v)*h]),xs=uv.map(p=>p[0]),ys=uv.map(p=>p[1]);return {f,uv,minX:Math.max(left,Math.floor(Math.min(...xs))),maxX:Math.min(right-1,Math.ceil(Math.max(...xs))),minY:Math.max(top,Math.floor(Math.min(...ys))),maxY:Math.min(bottom-1,Math.ceil(Math.max(...ys)))};});
 // Process scanline bands so a large sleeve cannot allocate a full atlas of
 // supersample intermediates. Each destination sample has one owner.
 for(let band=top;band<bottom;band+=256){const end=Math.min(bottom,band+256),ch=end-band,acc=new Uint16Array(cw*ch*4),owned=new Uint8Array(cw*ch);
 for(const {f,uv,minX,maxX,minY,maxY} of faces){if(maxY<band||minY>=end)continue;
  for(let y=Math.max(minY,band);y<=Math.min(maxY,end-1);y++)for(let x=minX;x<=maxX;x++){const k=(y-band)*cw+x-left,o=k*4;if(owned[k]===15)continue;
   for(let si=0;si<4;si++){const bit=1<<si;if(owned[k]&bit)continue;const [dx,dy]=offsets[si],b=bary2(...uv,x+dx,y+dy);if(!b||Math.min(...b)<-1e-7)continue;const sx=b.reduce((n,z,i)=>n+z*f.xy[i][0],0),sy=b.reduce((n,z,i)=>n+z*f.xy[i][1],0),depth=b.reduce((n,z,i)=>n+z*f.z[i],0);if(Math.abs(depth)>f.depth)continue;const p=inverseWarp(compiled,sx,sy);if(!p)continue;
    owned[k]|=bit;const fx=Math.max(0,Math.min(1,p[0]))*(sw-1),fy=Math.max(0,Math.min(1,p[1]))*(sh-1),ix=Math.floor(fx),iy=Math.floor(fy),ax=fx-ix,ay=fy-iy,neighbors=[[ix,iy,(1-ax)*(1-ay)],[Math.min(ix+1,sw-1),iy,ax*(1-ay)],[ix,Math.min(iy+1,sh-1),(1-ax)*ay],[Math.min(ix+1,sw-1),Math.min(iy+1,sh-1),ax*ay]];let a=0,r=0,g=0,bl=0;for(const [px,py,weight] of neighbors){const i=(py*sw+px)*4,q=source[i+3]*weight;a+=q;r+=source[i]*q;g+=source[i+1]*q;bl+=source[i+2]*q;}acc[o]+=Math.round(r/255);acc[o+1]+=Math.round(g/255);acc[o+2]+=Math.round(bl/255);acc[o+3]+=Math.round(a);
   }
  }
 }
 for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){const k=(y*cw+x)*4,a=acc[k+3];if(!a)continue;const o=((y+band)*w+x+left)*4;out[o]=acc[k]*255/a;out[o+1]=acc[k+1]*255/a;out[o+2]=acc[k+2]*255/a;out[o+3]=a/4;}
 }return out;
}
const projectionCache=new WeakMap();
export function drawSurfaceDecals(canvas,mesh,placements){
 if(!Array.isArray(placements)||placements.length>12)throw Error("Maximum 12 anatomical placements");
 const ctx=canvas.getContext("2d"),w=canvas.width,h=canvas.height,top=surfaceTopology(mesh);ctx.clearRect(0,0,w,h);
 for(const p of placements){if(!p.visible)continue;const key=[p.u,p.v,p.width,p.height,p.rotation,p.projection,JSON.stringify(p.warp||null),w,h].join("/");let cached=projectionCache.get(p);
 if(!cached||cached.key!==key||cached.mesh!==mesh||cached.image!==p.image){const sw=p.image.width,sh=p.image.height,source=p.image.getContext("2d").getImageData(0,0,sw,sh).data,patch=(p.projection==="wrap"?conformSurfacePatch:surfacePatch)(top,{...p,aspect:sw/sh}),pixels=rasterSurfacePatch(patch,source,sw,sh,w,h,p.warp,2),layer=canvas.ownerDocument.createElement("canvas");let minX=w,minY=h,maxX=-1,maxY=-1;for(const face of patch)for(const [u,v] of face.uv){minX=Math.min(minX,Math.max(0,Math.floor(u*w)));maxX=Math.max(maxX,Math.min(w-1,Math.ceil(u*w)));minY=Math.min(minY,Math.max(0,Math.floor((1-v)*h)));maxY=Math.max(maxY,Math.min(h-1,Math.ceil((1-v)*h)));}if(maxX<minX||maxY<minY){minX=minY=0;maxX=maxY=0;}const cw=maxX-minX+1,ch=maxY-minY+1;layer.width=cw;layer.height=ch;const lc=layer.getContext("2d"),im=lc.createImageData(cw,ch);for(let y=0;y<ch;y++){const start=((y+minY)*w+minX)*4;im.data.set(pixels.subarray(start,start+cw*4),y*cw*4);}lc.putImageData(im,0,0);cached={key,mesh,image:p.image,layer,x:minX,y:minY,patch};projectionCache.set(p,cached);}
 ctx.save();ctx.globalAlpha=p.opacity;ctx.drawImage(cached.layer,cached.x,cached.y);ctx.restore();}
}
export function validateSurfaceLayout(data){
 if(!data||data.version!==2)throw Error("This workspace requires a version 2 surface layout. Open older UV layouts in v0.21; automatic conversion would change artwork placement.");
 if(!Number.isFinite(data.bodyHeight)||data.bodyHeight<130||data.bodyHeight>220)throw Error("Invalid reference body height");
 // Validate shared fields against the existing schema, allowing smaller surface widths.
 if(!Array.isArray(data.placements)||data.placements.some(p=>!p||!Number.isFinite(p.width)||p.width<.002||p.width>1||(p.projection!==undefined&&!["wrap","planar"].includes(p.projection))||(p.height!==undefined&&(!Number.isFinite(p.height)||p.height<.002||p.height>1))))throw Error("Invalid surface width");
 validateNativeLayout({...data,version:1,placements:data.placements.map(p=>({...p,width:Math.max(.01,p.width)}))});for(const p of data.placements){if(p.warp!==undefined)validateWarp(p.warp);if(p.locked!==undefined&&typeof p.locked!=="boolean")throw Error("Invalid tattoo lock");if(p.sourceArtwork!==undefined){const a=p.sourceArtwork;if(!a||typeof a!=="object"||Array.isArray(a)||Object.keys(a).length!==3||typeof a.projectId!=="string"||typeof a.revision!=="string"||typeof a.snapshotSHA256!=="string"||!/^vf-[\w-]{1,100}$/.test(a.projectId||"")||!/^[a-f0-9]{64}$/.test(a.revision||"")||!/^[a-f0-9]{64}$/.test(a.snapshotSHA256||""))throw Error("Invalid tattoo artwork source identity");}}return data;
}

// Rebase a receipt only in a deliberate whole-project copy with the exact
// source revision verified independently. Detached/older receipts stay stale.
export function rebindSurfaceArtworkSources(layout,oldIdentity,newIdentity){
 if(!layout)return layout;
 validateSurfaceLayout(layout);
 if(!oldIdentity||!newIdentity||oldIdentity.revision!==newIdentity.revision)return layout;
 return validateSurfaceLayout({...layout,placements:layout.placements.map(p=>p.sourceArtwork?.projectId===oldIdentity.projectId&&p.sourceArtwork?.revision===oldIdentity.revision?{...p,sourceArtwork:{...p.sourceArtwork,projectId:newIdentity.projectId}}:p)});
}

// Inches are a UI unit; the portable V2 schema retains centimetre reference height and model-relative dimensions.
export const INCH_CM=2.54;
export function inchesToModel(inches,bodyHeight){if(!Number.isFinite(inches)||inches<=0||!Number.isFinite(bodyHeight)||bodyHeight<=0)throw Error("Invalid size");return inches*INCH_CM/bodyHeight;}
export function modelToInches(value,bodyHeight){return value*bodyHeight/INCH_CM;}
export function decalDimensions(p){const height=p.height??p.width*p.image.height/p.image.width;return {width:p.width,height};}
export function resizeSurfaceDecal(p,axis,value,locked=false){
 if(!["width","height"].includes(axis)||!Number.isFinite(value))throw Error("Invalid resize");
 const old=decalDimensions(p),clamp=n=>Math.max(.002,Math.min(1,n)),other=axis==="width"?"height":"width",next={...old,[axis]:clamp(value)};
 if(locked){const ratio=Math.min(1/old.width,1/old.height,Math.max(.002/old.width,.002/old.height,next[axis]/old[axis]));return {width:old.width*ratio,height:old.height*ratio};}
 return next;
}
export function surfaceDecalAt(canvas,mesh,placements,u,v){
 const x=Math.max(0,Math.min(canvas.width-1,Math.floor(u*canvas.width))),y=Math.max(0,Math.min(canvas.height-1,Math.floor((1-v)*canvas.height)));
 for(let i=placements.length-1;i>=0;i--){const p=placements[i],c=projectionCache.get(p);if(!p.visible||p.opacity<=0||!c||c.mesh!==mesh)continue;const lx=x-c.x,ly=y-c.y;if(lx<0||ly<0||lx>=c.layer.width||ly>=c.layer.height)continue;
 if(c.layer.getContext("2d").getImageData(lx,ly,1,1).data[3]*p.opacity>15)return p;}
 return null;
}
// Project an anchor into normalized device coordinates using the same camera as the body renderer.
export function surfaceScreenPoint(mesh,u,v,{yaw,pitch,aspect,zoom=1,panX=0,panY=0}){
 const anchor=surfaceAnchor(surfaceTopology(mesh),u,v);if(!anchor)return null;
 const [x,y,z]=anchor.point,a=yaw*Math.PI/180,b=pitch*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),X=ca*x+sa*z,Z=-sa*x+ca*z,scale=1.7*zoom/mesh.extent;
 return {x:X*scale/Math.max(1,aspect)+panX,y:(cb*y-sb*Z)*scale*Math.min(1,aspect)+panY};
}

// Keep the original body intact, move the camera's pivot to the selected anatomy.
// Native coordinates and face ordering are unchanged, even across UV seams.
export function anatomicalFocus(mesh,buckets,region){
 if(region==="full")return {...mesh,region,depthExtent:mesh.extent*2,context:true};
 const target=regionMesh(mesh,buckets,region);
 let context=region;
 if(/^[lr]-(upperarm|forearm|hand)$/.test(region))context=region[0]+"-arm";
 else if(/^[lr]-(thigh|calf|foot)$/.test(region))context=region[0]+"-leg";
 else if(region==="head"||region==="neck")context="headneck";
 const refs=regionMesh(mesh,buckets,context),selected=new Set();
 // Recover the translation by matching exact original UV and triangle topology, without changing regionMesh.
 const keys=region==="headneck"?["head","neck"]:/^[lr]-arm$/.test(region)?["upperarm","forearm","hand"].map(k=>region[0]+"-"+k):/^[lr]-leg$/.test(region)?["thigh","calf","foot"].map(k=>region[0]+"-"+k):[region];
 for(const key of keys)for(const id of buckets[key]||[])selected.add(id);
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const i of selected)for(let k=0;k<3;k++){const n=mesh.positions[i*3+k];lo[k]=Math.min(lo[k],n);hi[k]=Math.max(hi[k],n);}
 if(!selected.size)throw Error("No anatomical focus vertices");
 const center=lo.map((x,i)=>(x+hi[i])/2),positions=new Float32Array(mesh.positions.length);
 for(let i=0;i<positions.length;i++)positions[i]=mesh.positions[i]-center[i%3];
 const extent=Math.min(mesh.extent,Math.max(target.extent*1.65,refs.extent*.83,mesh.extent*.09));
 return {...mesh,positions,extent,depthExtent:mesh.extent*2,region,context:true,focusCenter:center};
}

// Find a visible initial location within the selected anatomical focus, never a foreground neighbor.
export function focusCameraAnchor(view,target,aspect){
 const candidates=[0,30,-30,60,-60,90,-90,180];
 for(const yaw of candidates){for(const [x,y] of [[0,0],[.12,0],[-.12,0],[0,.12],[0,-.12],[.22,.12],[-.22,.12],[.22,-.12],[-.22,-.12]]){const hit=pickAnatomyUV(view,{yaw,pitch:0,aspect,x,y});if(hit&&uvContains(target,hit.u,hit.v))return {yaw,pitch:0,u:hit.u,v:hit.v};}}
 const [u,v]=regionAnchor(target);return {yaw:0,pitch:0,u,v};
}

// Geodesic-like chart: unfold adjacent triangles in physical edge-length units.
// Each welded vertex gets one chart coordinate. Shortest arrival paths avoid
// repeatedly winding around a closed limb; incompatible branch-cut faces are rejected.
const wrapCharts=new WeakMap(),wrapCoordinateCache=new WeakMap();
export function surfaceWrapChart(top,u,v,radius){
 if(![u,v,radius].every(Number.isFinite)||radius<=0)return [];const key=[u,v,radius].join("/");let cache=wrapCoordinateCache.get(top);if(!cache){cache=new Map();wrapCoordinateCache.set(top,cache);}if(cache.has(key)){const hit=cache.get(key);cache.delete(key);cache.set(key,hit);return hit;}const anchor=surfaceAnchor(top,u,v);if(!anchor)return [];
 const seed=top.faces[anchor.face],{point,normal}=anchor,up0=Math.abs(normal[1])>.95?[0,0,1]:[0,1,0],right=unit3(cross3(up0,normal)),up=cross3(normal,right);
 let topology=wrapCharts.get(top);
 if(!topology){const map=new Map(),verts=[],faceIds=[],incident=[];for(let i=0;i<top.faces.length;i++){const ids=top.faces[i].p.map(p=>{const k=p.map(x=>Math.round(x*1e5)).join(",");if(!map.has(k)){map.set(k,verts.length);verts.push(p);incident.push([]);}return map.get(k);});faceIds.push(ids);for(const id of new Set(ids))incident[id].push(i);}topology={verts,faceIds,incident};wrapCharts.set(top,topology);}
 const {verts,faceIds,incident}=topology,coords=new Map(),dist=new Map(),heap=[],visited=new Set(),out=[];
 function push(e){let i=heap.length;heap.push(e);while(i){const p=(i-1)>>1;if(heap[p].d<=e.d)break;heap[i]=heap[p];i=p;}heap[i]=e;}
 function pop(){const first=heap[0],last=heap.pop();if(heap.length){let i=0;while(2*i+1<heap.length){let j=2*i+1;if(j+1<heap.length&&heap[j+1].d<heap[j].d)j++;if(heap[j].d>=last.d)break;heap[i]=heap[j];i=j;}heap[i]=last;}return first;}
 const seedIds=faceIds[anchor.face];for(const id of seedIds){const d=sub3(verts[id],point);coords.set(id,[dot3(d,right),-dot3(d,up)]);dist.set(id,Math.hypot(...d));}
 const offer=(face,d)=>{if(!visited.has(face)&&d<=radius+top.extent*.04)push({face,d});};
 offer(anchor.face,0);
 while(heap.length){const {face,d}=pop();if(visited.has(face))continue;const ids=faceIds[face],f=top.faces[face];if(!f.normal||new Set(ids).size!==3)continue;const known=ids.filter(id=>coords.has(id));if(known.length<2)continue;
 if(known.length===2){
 const [a,b]=known,c=ids.find(id=>id!==a&&id!==b),A=coords.get(a),B=coords.get(b),dx=B[0]-A[0],dy=B[1]-A[1],l=Math.hypot(dx,dy),actual=Math.hypot(...sub3(verts[b],verts[a]));if(l<1e-9||actual<1e-9||l/actual<.65||l/actual>1.5){visited.add(face);continue;}
 const ac=Math.hypot(...sub3(verts[c],verts[a])),bc=Math.hypot(...sub3(verts[c],verts[b])),along=(ac*ac-bc*bc+actual*actual)/(2*actual),perp=Math.sqrt(Math.max(0,ac*ac-along*along));
 // Adjacent triangle winding fixes which side of the chart edge to unfold.
 const ia=ids.indexOf(a),ib=ids.indexOf(b),sign=(ia+1)%3===ib?-1:1;
 const X=A[0]+dx/l*along-dy/l*perp*sign,Y=A[1]+dy/l*along+dx/l*perp*sign;
 coords.set(c,[X,Y]);dist.set(c,Math.min(dist.get(a)+ac,dist.get(b)+bc));
 }
 visited.add(face);const q=ids.map(id=>coords.get(id));if(q.some(p=>!p))continue;
 let good=true;for(let j=0;j<3;j++){const k=(j+1)%3,real=Math.hypot(...sub3(verts[ids[j]],verts[ids[k]])),chart=Math.hypot(q[j][0]-q[k][0],q[j][1]-q[k][1]);if(real<1e-9||chart/real<.55||chart/real>1.8){good=false;break;}}
 const signed=(q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[1][1]-q[0][1])*(q[2][0]-q[0][0]);if(signed>=-1e-12)good=false;
 if(!good)continue;
 out.push({uv:f.uv,xy:q});
 for(const next of f.neighbors){const shared=faceIds[next].filter(id=>ids.includes(id));if(shared.length<2)continue;const nd=Math.min(...shared.map(id=>dist.get(id)??Infinity));offer(next,nd);}
 }
 cache.set(key,out);if(cache.size>4)cache.delete(cache.keys().next().value);return out;
}
export function conformSurfacePatch(top,{u,v,width,height,rotation,aspect,warp}){
 if(![u,v,width,rotation,aspect].every(Number.isFinite)||width<=0||width>1||aspect<=0||(height!==undefined&&(!Number.isFinite(height)||height<=0||height>1))||Math.abs(rotation)>180)throw Error("Invalid surface projection");
 const w=width*top.extent,h=(height??width/aspect)*top.extent,a=rotation*Math.PI/180,c=Math.cos(a),s=Math.sin(a),domain=warpBounds(warp),radius=Math.hypot(w,h)*(warp?1.3:.8);
 return surfaceWrapChart(top,u,v,radius).map(f=>({uv:f.uv,xy:f.xy.map(([x,y])=>[(c*x+s*y)/w+.5,(-s*x+c*y)/h+.5]),z:[0,0,0],depth:1})).filter(f=>[0,1].every(k=>Math.min(...f.xy.map(p=>p[k]))<=domain[k][1]&&Math.max(...f.xy.map(p=>p[k]))>=domain[k][0]));
}
export function normalizeTattooRotation(degrees){if(!Number.isFinite(degrees))throw Error("Invalid tattoo angle");return ((degrees+180)%360+360)%360-180;}
export function rotationFromDrag(start,dx,snap=false){const n=normalizeTattooRotation(start+dx*.8);return snap?normalizeTattooRotation(Math.round(n/15)*15):n;}

// Chart lookup is geometry-based, not a UV rectangle. Ambiguous overlaps are counted rather than hidden.
export function tattooChart(mesh,p){const c=projectionCache.get(p);return c?.mesh===mesh?c.patch||[]:[];}
export function chartToSurface(patch,x,y){let hit=null,count=0;for(const f of patch){const b=bary2(...f.xy,x,y);if(!b||Math.min(...b)<-1e-7)continue;const z=b.reduce((n,v,i)=>n+v*f.z[i],0);if(Math.abs(z)>f.depth)continue;const uv=[0,1].map(k=>b.reduce((n,v,i)=>n+v*f.uv[i][k],0));if(!hit||Math.abs(z)<Math.abs(hit.z))hit={u:uv[0],v:uv[1],z};if(Math.min(...b)>1e-5)count++;}return hit?{...hit,count}:null;}
export function surfaceToChart(patch,u,v){for(const f of patch){const b=bary2(...f.uv,u,v);if(!b||Math.min(...b)<-1e-7)continue;const z=b.reduce((n,x,i)=>n+x*f.z[i],0);if(Math.abs(z)>f.depth)continue;return [0,1].map(k=>b.reduce((n,x,i)=>n+x*f.xy[i][k],0));}return null;}
export function diagnoseWrap(patch,warp,source,sw,sh,res=21){
 const compiled=compileWarp(warp),cells=[];let covered=0,opaque=0,overlap=0;
 for(let j=0;j<res;j++)for(let i=0;i<res;i++){const x=(i+.5)/res,y=(j+.5)/res,alpha=source[(Math.min(sh-1,Math.floor(y*sh))*sw+Math.min(sw-1,Math.floor(x*sw)))*4+3];if(alpha<16){cells.push(0);continue;}opaque++;const q=forwardWarp(compiled,x,y),hit=q&&chartToSurface(patch,...q);if(hit){covered++;if(hit.count>1)overlap++;cells.push(hit.count>1?3:1);}else cells.push(2);}
 return {res,cells,covered,opaque,overlap,distortion:warpDistortion(warp)};
}

export function extendedTattooChart(mesh,p){const warp=identityWarp().map(q=>q.map(v=>v*1.7-.35));return (p.projection==="wrap"?conformSurfacePatch:surfacePatch)(surfaceTopology(mesh),{...p,warp,aspect:p.image.width/p.image.height});}

// Preview only. Rotate about the landmark hinge, blending the angle over
// the elbow. Equal rest positions receive equal weights across UV splits.
export function previewElbow(mesh,joints,degrees,buckets,side="l"){
 if(!["l","r"].includes(side))throw Error("Choose the left or right elbow");
 if(!Number.isFinite(degrees)||degrees<0||degrees>30)throw Error("Elbow preview supports 0–30 degrees");
 if(!degrees)return mesh;
 const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 const unit=a=>{const n=Math.hypot(...a);if(!(n>1e-6&&Number.isFinite(n)))throw Error("Invalid elbow landmarks");return a.map(v=>v/n);};
 const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
 const shoulder=joints[side+"-shoulder"],elbow=joints[side+"-elbow"],hand=joints[side+"-hand"];
 const upper=unit(sub(elbow,shoulder)),lower=unit(sub(hand,elbow));
 const axis=unit(cross(upper,lower)),along=unit(upper.map((v,i)=>v+lower[i]));
 const pivot=sub(elbow,mesh.origin),span=Math.hypot(...sub(hand,elbow))*.29;
 const positions=mesh.positions.slice();
 const key=i=>positions[i]+","+positions[i+1]+","+positions[i+2];
 const arm=new Set(["upperarm","forearm","hand"].flatMap(k=>buckets[side+"-"+k]).map(id=>key(3*id)));
 for(let i=0;i<positions.length;i+=3){
  if(!arm.has(key(i)))continue;
  const p=sub(Array.from(positions.subarray(i,i+3)),pivot);
  const t=Math.max(0,Math.min(1,.5+dot(p,along)/(2*span)));
  if(!t)continue;
  const a=degrees*Math.PI/180*t*t*(3-2*t),c=Math.cos(a),s=Math.sin(a),q=cross(axis,p),h=dot(axis,p);
  for(let k=0;k<3;k++)positions[i+k]=pivot[k]+p[k]*c+q[k]*s+axis[k]*h*(1-c);
 }
 return {...mesh,positions};
}

export function previewKnee(mesh,joints,degrees,buckets,side="l"){
 if(!["l","r"].includes(side))throw Error("Choose the left or right knee");
 if(!Number.isFinite(degrees)||degrees<0||degrees>30)throw Error("Knee preview supports 0–30 degrees");
 if(!degrees)return mesh;
 const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 const unit=a=>{const n=Math.hypot(...a);if(!(n>1e-6&&Number.isFinite(n)))throw Error("Invalid knee landmarks");return a.map(v=>v/n);};
 const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
 const shoulder=joints[side+"-upper-leg"],knee=joints[side+"-knee"],hand=joints[side+"-ankle"];
 const upper=unit(sub(knee,shoulder)),lower=unit(sub(hand,knee));
 const axis=unit(cross(upper,lower)),along=unit(upper.map((v,i)=>v+lower[i]));
 const pivot=sub(knee,mesh.origin),span=Math.hypot(...sub(hand,knee))*.40;
 const positions=mesh.positions.slice();
 const key=i=>positions[i]+","+positions[i+1]+","+positions[i+2];
 const limb=new Set(["thigh","calf","foot"].flatMap(k=>buckets[side+"-"+k]).map(id=>key(3*id)));
 for(let i=0;i<positions.length;i+=3){
  if(!limb.has(key(i)))continue;
  const p=sub(Array.from(positions.subarray(i,i+3)),pivot);
  const t=Math.max(0,Math.min(1,.5+dot(p,along)/(2*span)));
  if(!t)continue;
  const a=degrees*Math.PI/180*t*t*(3-2*t),c=Math.cos(a),s=Math.sin(a),q=cross(axis,p),h=dot(axis,p);
  for(let k=0;k<3;k++)positions[i+k]=pivot[k]+p[k]*c+q[k]*s+axis[k]*h*(1-c);
 }
 return {...mesh,positions};
}

export function previewLeftElbow(mesh,joints,degrees,buckets){return previewElbow(mesh,joints,degrees,buckets,"l");}

// Head/neck rotation with a continuous cervical blend; no face-specific
// deformation or inferred physical strain. Identical seam positions move identically.
export function previewHeadTurn(mesh,joints,degrees){
 if(!Number.isFinite(degrees)||Math.abs(degrees)>30)throw Error("Head turn preview supports ±30 degrees");
 if(!degrees)return mesh;
 const neck=joints.neck,head=joints.head;
 const pivot=neck.map((v,i)=>v-mesh.origin[i]),span=Math.max(.24,head[1]-neck[1]+.12);
 const positions=mesh.positions.slice();
 for(let i=0;i<positions.length;i+=3){
  const x=positions[i]-pivot[0],y=positions[i+1]-pivot[1],z=positions[i+2]-pivot[2];
  const t=Math.min(1,Math.max(0,(y+.16)/span));if(!t)continue;
  const a=degrees*Math.PI/180*t*t*(3-2*t),c=Math.cos(a),s=Math.sin(a);
  positions[i]=pivot[0]+x*c+z*s;positions[i+2]=pivot[2]+z*c-x*s;
 }
 return {...mesh,positions};
}
