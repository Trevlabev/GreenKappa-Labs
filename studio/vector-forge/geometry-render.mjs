import {vertexNormals} from "./procedural-geometry-core.mjs";
import {geometryMotionPose} from "./geometry-motion.mjs";
import {rotate} from "./frames.mjs";
export function projectGeometryPoints(positions,yaw,pitch,artworkCamera=false){
 const a=yaw*Math.PI/180,b=pitch*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
 return positions.map(p=>{const [x,y,z]=artworkCamera?[p[0],p[2],-p[1]]:p;return [ca*x-sa*z,sb*(sa*x+ca*z)-cb*y,cb*(sa*x+ca*z)+sb*y];});
}
export function geometryBounds(points){return [0,1].map(i=>points.reduce(([lo,hi],p)=>[Math.min(lo,p[i]),Math.max(hi,p[i])],[Infinity,-Infinity]));}
// Fixed shot bounds: sample the scheduled clip and every authored key. A margin
// keeps the framing stable in playback and deterministic frame exports.
export function geometryShotBounds(rest,animation,yaw,pitch){
 if(!Number.isFinite(yaw)||!Number.isFinite(pitch))throw Error("Invalid camera angle.");
 const artworkCamera=rest.nodes.some(n=>n.asset.recipe.parameters?.projectedField);const count=Math.ceil(animation.duration*12),times=new Set([...Array.from({length:count+1},(_,i)=>i*animation.duration/count),...animation.tracks.flatMap(t=>t.keys.map(k=>k.time))]),bounds=[[Infinity,-Infinity],[Infinity,-Infinity]];
 for(const t of times){const pose=geometryMotionPose(rest,animation,t);for(const n of pose.nodes){const points=projectGeometryPoints(n.asset.mesh.positions.map(p=>rotate(n.worldRotation,p).map((v,i)=>v+n.worldTranslation[i])),yaw,pitch,artworkCamera);const b=geometryBounds(points);for(let i=0;i<2;i++){bounds[i][0]=Math.min(bounds[i][0],b[i][0]);bounds[i][1]=Math.max(bounds[i][1],b[i][1]);}}}
 return bounds;
}
// A bounded orthographic Z-buffer and Gouraud interpolation for native smooth
// geometry. Unlike triangle-average painter fills it retains sampled color and
// normal variation across faces, avoids artificial triangle seams, and handles
// interpenetrating/overlapping part depths independently of submission order.
export function rasterizeGeometryFaces(w,h,projected,points,mesh,material){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w*h>4_194_304)throw Error("Geometry preview pixel budget");
 const rgba=new Uint8ClampedArray(w*h*4),depth=new Float32Array(w*h);depth.fill(-Infinity);
 const textures=new Map();const normals=vertexNormals(points,mesh.faces),shade=n=>{const len=Math.hypot(...n)||1;return .52+.42*Math.max(0,(n[0]*-.35+n[1]*-.4+n[2]*.848)/len);};
 const color=(base,n)=>base.slice(0,3).map(v=>255*Math.min(1,v*shade(n)+.12));
 const edge=(a,b,x,y)=>(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);
 for(const [index,[i,j,k]] of mesh.faces.entries()){
  const a=projected[i],b=projected[j],c=projected[k],area=edge(a,b,c[0],c[1]);if(Math.abs(area)<=1e-8)continue;
  const field=mesh.faceTextures?.[index];let rgb;if(field){if(!textures.has(field))textures.set(field,Uint8Array.from(field.rgb.match(/../g),v=>parseInt(v,16)));rgb=textures.get(field);}const uv=field?[i,j,k].map(n=>mesh.vertexUVs[n]):null;
  const m=mesh.faceMaterials?.[index]??material,smooth=mesh.faceSmooth?.[index]??true;let colors;
  if(smooth)colors=[i,j,k].map(n=>color(mesh.vertexColors?.[n]??m,normals[n]));
  else{const u=points[j].map((v,n)=>v-points[i][n]),v=points[k].map((x,n)=>x-points[i][n]),normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],rgb=color(m,normal);colors=[rgb,rgb,rgb];}
  const x0=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),x1=Math.min(w-1,Math.ceil(Math.max(a[0],b[0],c[0]))),y0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),y1=Math.min(h-1,Math.ceil(Math.max(a[1],b[1],c[1])));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const u=edge(b,c,x+.5,y+.5)/area,v=edge(c,a,x+.5,y+.5)/area,t=1-u-v;if(u< -1e-7||v< -1e-7||t< -1e-7)continue;
   const z=u*a[2]+v*b[2]+t*c[2],ix=y*w+x;if(z<depth[ix])continue;depth[ix]=z;const p=ix*4;
   if(field){const n=field.grid,xx=Math.max(0,Math.min(n-1,(u*uv[0][0]+v*uv[1][0]+t*uv[2][0])*(n-1))),yy=Math.max(0,Math.min(n-1,(u*uv[0][1]+v*uv[1][1]+t*uv[2][1])*(n-1))),x0=Math.floor(xx),y0=Math.floor(yy),x1=Math.min(n-1,x0+1),y1=Math.min(n-1,y0+1),ax=xx-x0,ay=yy-y0,light=.84+.16*(u*shade(normals[i])+v*shade(normals[j])+t*shade(normals[k]));
    for(let d=0;d<3;d++)rgba[p+d]=light*((1-ay)*((1-ax)*rgb[(y0*n+x0)*3+d]+ax*rgb[(y0*n+x1)*3+d])+ay*((1-ax)*rgb[(y1*n+x0)*3+d]+ax*rgb[(y1*n+x1)*3+d]));
   }else for(let d=0;d<3;d++)rgba[p+d]=u*colors[0][d]+v*colors[1][d]+t*colors[2][d];rgba[p+3]=255;
  }
 }
 return rgba;
}
export function renderGeometry(canvas,asset,yaw=30,pitch=35,fixedBounds=null,{antialias=false}={}){
 const ctx=canvas.getContext("2d"),w=canvas.width,h=canvas.height;
 if(!ctx)throw Error("Preview canvas unavailable");
 ctx.clearRect(0,0,w,h);
 const points=projectGeometryPoints(asset.mesh.positions,yaw,pitch,asset.mesh.artworkCamera||asset.mesh.faceTextures?.some(Boolean));
 const bounds=fixedBounds||geometryBounds(points);
 const scale=.83*Math.min(w/(bounds[0][1]-bounds[0][0]||1),h/(bounds[1][1]-bounds[1][0]||1));
 const projected=points.map(p=>[w/2+scale*(p[0]-(bounds[0][0]+bounds[0][1])/2),h/2+scale*(p[1]-(bounds[1][0]+bounds[1][1])/2),p[2]]);
 if(asset.mesh.faceSmooth?.some(Boolean)||["artwork-rounded-volume","artwork-inflated-volume"].includes(asset.recipe.family)){
  let rgba;if(antialias&&w*h*4<=4_194_304){const hi=rasterizeGeometryFaces(w*2,h*2,projected.map(p=>[p[0]*2,p[1]*2,p[2]]),points,asset.mesh,asset.recipe.material??[.5,.5,.5,1]);rgba=downsampleGeometryRGBA(hi,w,h);}else rgba=rasterizeGeometryFaces(w,h,projected,points,asset.mesh,asset.recipe.material??[.5,.5,.5,1]);ctx.putImageData(new ImageData(rgba,w,h),0,0);return;
 }
 const smooth=null;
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

// Area average true rendered subpixels with premultiplied alpha; no enlargement
// of an existing low-resolution preview and no alteration to editable geometry.
export function downsampleGeometryRGBA(hi,w,h){if(hi.length!==w*h*16)throw Error("Invalid supersampled frame");const out=new Uint8ClampedArray(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=(y*w+x)*4;let a=0,r=0,g=0,b=0;for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){const i=((y*2+dy)*w*2+x*2+dx)*4,z=hi[i+3];a+=z;r+=hi[i]*z;g+=hi[i+1]*z;b+=hi[i+2]*z;}if(a){out[k]=r/a;out[k+1]=g/a;out[k+2]=b/a;out[k+3]=a/4;}}return out;}
