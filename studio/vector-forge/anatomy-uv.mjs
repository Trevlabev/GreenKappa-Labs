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
export function pickAnatomyUV(mesh,{yaw,pitch,aspect,x,y}){
 if(![yaw,pitch,aspect,x,y].every(Number.isFinite)||aspect<=0||mesh.extent<=0||Math.abs(x)>1||Math.abs(y)>1)return null;
 const a=yaw*Math.PI/180,b=pitch*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),scale=1.7/mesh.extent,sx=scale/Math.max(1,aspect),sy=scale*Math.min(1,aspect),p=mesh.positions,projected=new Float64Array(p.length);
 for(let i=0;i<p.length;i+=3){const X=ca*p[i]+sa*p[i+2],Z=-sa*p[i]+ca*p[i+2];projected[i]=X*sx;projected[i+1]=(cb*p[i+1]-sb*Z)*sy;projected[i+2]=sb*p[i+1]+cb*Z;}
 let hit=null,depth=-Infinity;
 for(let i=0;i<mesh.indices.length;i+=3){const [ia,ib,ic]=Array.from(mesh.indices.slice(i,i+3)),A=ia*3,B=ib*3,C=ic*3,ax=projected[A],ay=projected[A+1],bx=projected[B],by=projected[B+1],cx=projected[C],cy=projected[C+1],det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(det)<1e-12)continue;const u=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/det,v=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/det,w=1-u-v;if(Math.min(u,v,w)<-1e-7)continue;const z=u*projected[A+2]+v*projected[B+2]+w*projected[C+2];if(z<=depth)continue;depth=z;hit={u:u*mesh.uv[ia*2]+v*mesh.uv[ib*2]+w*mesh.uv[ic*2],v:u*mesh.uv[ia*2+1]+v*mesh.uv[ib*2+1]+w*mesh.uv[ic*2+1],triangle:i/3};}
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
