import {vertexNormals} from "./procedural-geometry-core.mjs";
import {geometryMotionPose} from "./geometry-motion.mjs";
import {rotate} from "./frames.mjs";
export function projectGeometryPoints(positions,yaw,pitch){
 const a=yaw*Math.PI/180,b=pitch*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
 return positions.map(([x,y,z])=>[ca*x-sa*z,sb*(sa*x+ca*z)-cb*y,cb*(sa*x+ca*z)+sb*y]);
}
export function geometryBounds(points){return [0,1].map(i=>points.reduce(([lo,hi],p)=>[Math.min(lo,p[i]),Math.max(hi,p[i])],[Infinity,-Infinity]));}
// Fixed shot bounds: sample the scheduled clip and every authored key. A margin
// keeps the framing stable in playback and deterministic frame exports.
export function geometryShotBounds(rest,animation,yaw,pitch){
 if(!Number.isFinite(yaw)||!Number.isFinite(pitch))throw Error("Invalid camera angle.");
 const count=Math.ceil(animation.duration*12),times=new Set([...Array.from({length:count+1},(_,i)=>i*animation.duration/count),...animation.tracks.flatMap(t=>t.keys.map(k=>k.time))]),bounds=[[Infinity,-Infinity],[Infinity,-Infinity]];
 for(const t of times){const pose=geometryMotionPose(rest,animation,t);for(const n of pose.nodes){const points=projectGeometryPoints(n.asset.mesh.positions.map(p=>rotate(n.worldRotation,p).map((v,i)=>v+n.worldTranslation[i])),yaw,pitch);const b=geometryBounds(points);for(let i=0;i<2;i++){bounds[i][0]=Math.min(bounds[i][0],b[i][0]);bounds[i][1]=Math.max(bounds[i][1],b[i][1]);}}}
 return bounds;
}
export function renderGeometry(canvas,asset,yaw=30,pitch=35,fixedBounds=null){
 const ctx=canvas.getContext("2d"),w=canvas.width,h=canvas.height;
 if(!ctx)throw Error("Preview canvas unavailable");
 ctx.clearRect(0,0,w,h);
 const points=projectGeometryPoints(asset.mesh.positions,yaw,pitch);
 const bounds=fixedBounds||geometryBounds(points);
 const scale=.83*Math.min(w/(bounds[0][1]-bounds[0][0]||1),h/(bounds[1][1]-bounds[1][0]||1));
 const projected=points.map(p=>[w/2+scale*(p[0]-(bounds[0][0]+bounds[0][1])/2),h/2+scale*(p[1]-(bounds[1][0]+bounds[1][1])/2),p[2]]);
 const smooth=asset.mesh.faceSmooth?.some(Boolean)?vertexNormals(points,asset.mesh.faces):null;
 const order=asset.mesh.faces.map((f,i)=>[f,f.reduce((n,i)=>n+points[i][2],0),i]).sort((a,b)=>a[1]-b[1]);
 for(const [[i,j,k],,index] of order){
  const a=projected[i],b=projected[j],c=projected[k],cross=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  if(cross<=0)continue;
  const u=points[j].map((v,n)=>v-points[i][n]),v=points[k].map((x,n)=>x-points[i][n]),normal=smooth&&asset.mesh.faceSmooth[index]?[0,1,2].map(c=>smooth[i][c]+smooth[j][c]+smooth[k][c]):[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],length=Math.hypot(...normal)||1;
  const shade=.52+.42*Math.max(0,(normal[0]*-.35+normal[1]*-.4+normal[2]*.848)/length),rgb=(asset.mesh.faceMaterials?.[index]??asset.recipe.material).slice(0,3).map(x=>Math.round(255*Math.min(1,x*shade+.12)));
  ctx.fillStyle="rgb("+rgb.join(",")+")";ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=.45;
  ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(c[0],c[1]);ctx.closePath();ctx.fill();ctx.stroke();
 }
}
