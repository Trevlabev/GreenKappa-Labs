// Bounded sampled shape construction. This is not analytic Bezier clipping.
function dimensions(w,h){if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w*h>102400)throw Error("Geometry sample exceeds 320×320 budget.");return w*h;}
export function combineMasks(masks,w,h,operation){
 const n=dimensions(w,h);if(!Array.isArray(masks)||masks.length<1||masks.length>12||masks.some(m=>m.length!==n))throw Error("Select 1–12 valid components.");
 if(!["union","intersect","subtract","xor"].includes(operation))throw Error("Unknown Boolean operation.");
 const out=new Uint8Array(n);
 for(let i=0;i<n;i++){let count=0;for(const m of masks)count+=m[i]?1:0;out[i]=operation==="union"?+(count>0):operation==="intersect"?+(count===masks.length):operation==="subtract"?+(!!masks[0][i]&&count===1):count%2;}
 return out;
}
// Euclidean disk dilation/erosion. Radius limited to 24 sample pixels.
// Horizontal disk spans with row prefix sums avoid a full disk scan per pixel.
export function offsetMask(mask,w,h,radius){
 const n=dimensions(w,h);if(mask.length!==n||!Number.isInteger(radius)||Math.abs(radius)>24)throw Error("Offset must be an integer from -24 to 24 sample pixels.");
 if(!radius)return Uint8Array.from(mask,v=>+!!v);
 const r=Math.abs(radius),grow=radius>0,out=new Uint8Array(n),stride=w+1,prefix=new Uint16Array(stride*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)prefix[y*stride+x+1]=prefix[y*stride+x]+(mask[y*w+x]?1:0);
 const span=Array.from({length:r+1},(_,dy)=>Math.floor(Math.sqrt(r*r-dy*dy)));
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let keep=!grow;
  for(let dy=-r;dy<=r;dy++){const row=y+dy,dx=span[Math.abs(dy)],lo=x-dx,hi=x+dx;
   if(row<0||row>=h){if(!grow){keep=false;break;}continue;}
   if(!grow&&(lo<0||hi>=w)){keep=false;break;}
   const a=Math.max(0,lo),b=Math.min(w-1,hi),hits=prefix[row*stride+b+1]-prefix[row*stride+a];
   if(grow&&hits){keep=true;break;}if(!grow&&hits!==hi-lo+1){keep=false;break;}
  }out[y*w+x]=+keep;
 }return out;
}
export function maskRGBA(mask,w,h,hex){
 const n=dimensions(w,h);if(mask.length!==n||!/^#[0-9a-f]{6}$/i.test(hex))throw Error("Invalid shape mask or paint.");
 const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),out=new Uint8ClampedArray(n*4);
 for(let i=0;i<n;i++)if(mask[i])out.set([...rgb,255],i*4);return out;
}
// Taper profile for an open sampled centerline. Produces an editable filled outline.
// Rounded end caps are supplied by a separate circle if required.
export function taperedContour(points,start,mid,end){
 if(!Array.isArray(points)||points.length<2||points.length>800||points.some(p=>!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite))||![start,mid,end].every(v=>Number.isFinite(v)&&v>0&&v<=10000))throw Error("Invalid contour settings.");
 const clean=points.filter((p,i)=>!i||Math.hypot(p[0]-points[i-1][0],p[1]-points[i-1][1])>1e-6);if(clean.length<2)throw Error("Centerline is too short.");
 const lengths=[0];for(let i=1;i<clean.length;i++)lengths.push(lengths[i-1]+Math.hypot(clean[i][0]-clean[i-1][0],clean[i][1]-clean[i-1][1]));
 const left=[],right=[],total=lengths[lengths.length-1];
 for(let i=0;i<clean.length;i++){const p=clean[i],a=clean[Math.max(0,i-1)],b=clean[Math.min(clean.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);if(len<1e-8)throw Error("Centerline reverses direction at a cusp.");
  const t=lengths[i]/total,width=t<=.5?start+(mid-start)*t*2:mid+(end-mid)*(t-.5)*2,r=width/2;
  left.push([p[0]-dy/len*r,p[1]+dx/len*r]);right.push([p[0]+dy/len*r,p[1]-dx/len*r]);
 }const fmt=p=>p.map(v=>Number(v.toFixed(4))).join(" ");return "M"+left.concat(right.reverse()).map(fmt).join(" L")+" Z";
}
