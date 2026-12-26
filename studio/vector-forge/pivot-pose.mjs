import {rotate,multiply} from './frames.mjs';
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]);
const valid=q=>Array.isArray(q)&&q.length===4&&q.every(Number.isFinite)&&Math.abs(Math.hypot(...q)-1)<1e-8;
// Local post-rotation around the asset pivot. Descendants inherit the pose.
export function poseAssembly(rest, rotations, {signal}={}) {
 if(!rest||!Array.isArray(rest.nodes)||!(rotations instanceof Map))throw new RangeError('pose contract');
 const ids=new Set(rest.nodes.map(n=>n.id));
 for(const [id,q] of rotations)if(!ids.has(id)||!valid(q))throw new RangeError('invalid pose target or quaternion');
 const done=new Map(),nodes=[];
 for(const n of rest.nodes){signal?.throwIfAborted();const parent=n.parent===null?null:done.get(n.parent);if(n.parent!==null&&!parent)throw new RangeError('invalid hierarchy');
 const delta=rotations.get(n.id),rotation=delta?multiply(n.rotation,delta):n.rotation.slice(),pivot=n.asset.pivot;
 const translation=delta?add(n.translation,sub(rotate(n.rotation,pivot),rotate(rotation,pivot))):n.translation.slice();
 const worldRotation=parent?multiply(parent.worldRotation,rotation):rotation.slice(),worldTranslation=parent?add(parent.worldTranslation,rotate(parent.worldRotation,translation)):translation.slice();
 const posed={...n,rotation,translation,worldRotation,worldTranslation};done.set(n.id,posed);nodes.push(posed);}
 return {...rest,nodes};
}

// Choose a material-supported parent-facing rim from the actual editable mesh,
// not the enclosing rectangle of a perforated mask. Project x/z (artwork
// plane); opposite facing or side edges provide the silhouette, including holes.
export function pivotTowardParentMesh(rest,partId){
 const part=rest?.nodes?.find(n=>n.id===partId),parent=rest?.nodes?.find(n=>n.id===part?.parent);if(!part||!parent)throw Error("Choose a child part.");
 const q=part.worldRotation,d=rotate([-q[0],-q[1],-q[2],q[3]],parent.worldTranslation.map((v,i)=>v-part.worldTranslation[i]));if(Math.hypot(d[0],d[2])<1e-8)throw Error("Part and parent centers coincide; enter a pivot manually.");
 const mesh=part.asset?.mesh,vertices=mesh?.positions,faces=mesh?.faces;if(!Array.isArray(vertices)||!Array.isArray(faces)||vertices.length>100000||faces.length>200000)throw Error("Mesh pivot exceeds the supported geometry budget.");
 const edges=new Map();
 for(const face of faces){let area=0;for(let i=0;i<face.length;i++){const a=vertices[face[i]],b=vertices[face[(i+1)%face.length]];area+=a[0]*b[2]-b[0]*a[2];}const sign=area>1e-12?1:area< -1e-12?-1:0;for(let i=0;i<face.length;i++){const a=face[i],b=face[(i+1)%face.length],key=a<b?a+":"+b:b+":"+a;let e=edges.get(key);if(!e){e={a,b,signs:new Set()};edges.set(key,e);}e.signs.add(sign);}}
 let best=null,score=Infinity;
 for(const {a,b,signs} of edges.values()){if(!(signs.has(1)&&signs.has(-1)||signs.has(0)&&(signs.has(1)||signs.has(-1))))continue;const u=vertices[a],v=vertices[b],dx=v[0]-u[0],dz=v[2]-u[2],den=dx*dx+dz*dz;if(den<1e-14)continue;const t=Math.max(0,Math.min(1,((d[0]-u[0])*dx+(d[2]-u[2])*dz)/den)),point=u.map((x,i)=>x+t*(v[i]-x)),distance=(point[0]-d[0])**2+(point[2]-d[2])**2;if(distance<score){score=distance;best=point;}}
 if(!best)throw Error("No supported material rim found. Enter a pivot manually.");
 return best.map(v=>Number(v.toFixed(6)));
}
