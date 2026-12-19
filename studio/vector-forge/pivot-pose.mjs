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
