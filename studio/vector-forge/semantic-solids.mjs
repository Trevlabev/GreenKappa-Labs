// Bounded constructive solids for semantic 3D reimagination. Geometry exists
// independently of any source silhouette, planar projection or hidden pixels.
const families=Object.freeze(["semantic-ellipsoid","semantic-open-box","semantic-box-band","semantic-vault","semantic-icosahedron","semantic-block","semantic-crystal","semantic-crest","semantic-star","semantic-leaf","semantic-elytron","semantic-fin","semantic-dome","semantic-panel"]);
const finite=(v,a,b)=>typeof v==="number"&&Number.isFinite(v)&&v>=a&&v<=b;
const exact=(o,k)=>o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).length===k.length&&k.every(x=>Object.hasOwn(o,x));
const dims=["width","height","depth"],size=p=>dims.every(k=>finite(p[k],.01,4));
const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const semanticSolidFamily=f=>families.includes(f);
export const smoothSemanticFamily=f=>f==="semantic-ellipsoid"||f==="semantic-vault"||f==="semantic-leaf"||f==="semantic-elytron"||f==="semantic-fin"||f==="semantic-dome"||f==="semantic-panel";
export function semanticSolidParameters(f,p){
 if(["semantic-ellipsoid","semantic-block","semantic-crystal","semantic-star"].includes(f))return exact(p,dims)&&size(p);
 if(["semantic-crest","semantic-leaf","semantic-elytron","semantic-fin"].includes(f))return exact(p,[...dims,"edgeColor"])&&size(p)&&Array.isArray(p.edgeColor)&&p.edgeColor.length===3&&p.edgeColor.every(v=>finite(v,0,1));
 if(f==="semantic-icosahedron")return exact(p,["radius","edgeColor"])&&finite(p.radius,.01,2)&&Array.isArray(p.edgeColor)&&p.edgeColor.length===3&&p.edgeColor.every(v=>finite(v,0,1));
 if(f==="semantic-panel")return (exact(p,[...dims,"outline","elevations"])||exact(p,[...dims,"outline","elevations","edgeColor","edgeBand"])&&Array.isArray(p.edgeColor)&&p.edgeColor.length===3&&p.edgeColor.every(v=>finite(v,0,1))&&finite(p.edgeBand,.02,.50))&&size(p)&&Array.isArray(p.outline)&&p.outline.length>=3&&p.outline.length<=24&&p.outline.every(v=>Array.isArray(v)&&v.length===3&&finite(v[0],-.501,.501)&&finite(v[1],-.501,.501)&&finite(v[2],-1,1))&&Array.isArray(p.elevations)&&p.elevations.length===1+3*p.outline.length&&p.elevations.every(z=>finite(z,-1,1));
 if(f==="semantic-dome")return exact(p,[...dims,"wall"])&&size(p)&&finite(p.wall,.002,Math.min(p.width,p.depth,p.height)*.16);
 if(f==="semantic-vault")return exact(p,[...dims,"wall"])&&size(p)&&finite(p.wall,.002,Math.min(p.height,p.depth/2)*.48);
 if(f==="semantic-open-box"||f==="semantic-box-band")return exact(p,[...dims,"wall","roundness"])&&size(p)&&finite(p.roundness,.04,.4)&&finite(p.wall,.002,Math.min(p.width,p.depth)*.22)&&(f==="semantic-box-band"||p.wall<p.height*.65);
 return false;
}
function connect(f,a,b){const n=a.length;if(n!==b.length)throw Error("Mismatched constructive ring.");for(let i=0;i<n;i++){const j=(i+1)%n;f.push([a[i],a[j],b[j]],[a[i],b[j],b[i]]);}}
function cap(f,ring,c,reverse=false){for(let i=0;i<ring.length;i++){const j=(i+1)%ring.length;f.push(reverse?[c,ring[j],ring[i]]:[c,ring[i],ring[j]]);}}
function roundRing(w,d,y,roundness){
 const a=w/2,b=d/2,r=Math.min(a,b)*roundness,out=[];
 for(let k=0;k<4;k++){const c=k*Math.PI/2+Math.PI/4,cx=Math.sign(Math.cos(c))*(a-r),cz=Math.sign(Math.sin(c))*(b-r);for(let i=0;i<=5;i++){const t=k*Math.PI/2+i*Math.PI/10;out.push([cx+r*Math.cos(t),y,cz+r*Math.sin(t)]);}}
 return out;
}
function box(p,band){
 const {width:w,height:h,depth:d,wall:t,roundness:r}=p,lower=-h/2,upper=h/2;
 // Outer wall, real top rim, inner wall, and bottom floor. A band is
 // a closed hollow ring: its empty center is not painted or approximated.
 const bottom=band?1:.90;const points=[roundRing(w*bottom,d*bottom,lower,r),roundRing(w,d,upper,r),roundRing(w-2*t,d-2*t,upper,r),roundRing(w*bottom-2*t,d*bottom-2*t,band?lower:lower+t,r)];
 const positions=[],faces=[],rings=points.map(row=>row.map(v=>positions.push(v)-1));
 for(let i=1;i<rings.length;i++)connect(faces,rings[i-1],rings[i]);
 if(band)connect(faces,rings.at(-1),rings[0]);else{cap(faces,rings[0],positions.push([0,lower,0])-1,true);cap(faces,rings.at(-1),positions.push([0,lower+t,0])-1);}
 return {positions,faces};
}
function ellipsoid({width,height,depth}){
 const positions=[[0,-height/2,0]],faces=[],rings=[],n=24,levels=12;
 for(let k=1;k<levels;k++){const t=-Math.PI/2+k*Math.PI/levels,c=Math.cos(t),y=Math.sin(t)*height/2;const ring=[];for(let j=0;j<n;j++){const a=j*Math.PI*2/n;ring.push(positions.push([width/2*c*Math.cos(a),y,depth/2*c*Math.sin(a)])-1)}rings.push(ring);}
 cap(faces,rings[0],0,true);for(let i=1;i<rings.length;i++)connect(faces,rings[i-1],rings[i]);cap(faces,rings.at(-1),positions.push([0,height/2,0])-1);
 return {positions,faces};
}
function vault(p,extrude){
 const {width,height,depth,wall}=p,n=24,outer=[],inner=[];
 for(let i=0;i<=n;i++){const a=i*Math.PI/n;outer.push([depth/2*Math.cos(a),height*Math.sin(a)]);inner.push([(depth/2-wall)*Math.cos(a),(height-wall)*Math.sin(a)]);}
 const m=extrude(outer.concat(inner.reverse()),width);m.positions=m.positions.map(([z,x,negativeY])=>[x,-negativeY,z]);return m;
}
// An open, thick, anatomically useful cap, not a solid ellipsoid.
// The front rim rises smoothly to expose the frontal surface. The back
// and side wrap to the base; inside, outside and continuous rim are native.
function dome({width:w,height:h,depth:d,wall:t}){
 const positions=[],faces=[],n=32,levels=10,make=inside=>{
  const rings=[],rx=w/2-(inside?t:0),rz=d/2-(inside?t:0),hh=h-(inside?t:0);
  for(let k=0;k<levels;k++){const ring=[];for(let j=0;j<n;j++){const a=2*Math.PI*j/n,front=Math.max(0,Math.sin(a)),base=.57*front**1.4,phi=base+(Math.PI/2-base)*k/levels;ring.push(positions.push([rx*Math.cos(phi)*Math.cos(a),hh*Math.sin(phi),rz*Math.cos(phi)*Math.sin(a)])-1);}rings.push(ring);}
  return {rings,top:positions.push([0,hh,0])-1};
 };
 const outer=make(false),inner=make(true);
 for(let i=1;i<levels;i++){connect(faces,outer.rings[i-1],outer.rings[i]);connect(faces,inner.rings[i],inner.rings[i-1]);}
 cap(faces,outer.rings.at(-1),outer.top);cap(faces,inner.rings.at(-1),inner.top,true);connect(faces,inner.rings[0],outer.rings[0]);
 return {positions,faces};
}
function faceted({radius,edgeColor},material){
 const phi=(1+Math.sqrt(5))/2,positions=[];for(const a of [-1,1])for(const b of [-phi,phi])positions.push([0,a,b],[a,b,0],[b,0,a]);
 const s=radius/Math.hypot(1,phi);for(const p of positions)for(let i=0;i<3;i++)p[i]*=s;
 const faces=[],vertexColors=positions.map(()=>[...edgeColor]),edge=2*s,isEdge=(a,b)=>Math.abs(Math.hypot(...sub(positions[a],positions[b]))-edge)<1e-6;
 // Genuine triangular icosahedron faces; inset each triangle so its gold
 // edge structure is geometric instead of a planar decal of a dice drawing.
 for(let a=0;a<12;a++)for(let b=a+1;b<12;b++)for(let c=b+1;c<12;c++){
  if(!isEdge(a,b)||!isEdge(b,c)||!isEdge(c,a))continue;
  const center=[0,1,2].map(k=>(positions[a][k]+positions[b][k]+positions[c][k])/3);
  const ids=dot(cross(sub(positions[b],positions[a]),sub(positions[c],positions[a])),center)>0?[a,b,c]:[a,c,b];
  const inset=ids.map(id=>{const p=positions[id].map((v,k)=>(center[k]+(v-center[k])*.76)*.985);vertexColors.push(material.slice(0,3));return positions.push(p)-1});
  for(let i=0;i<3;i++){const j=(i+1)%3;faces.push([ids[i],ids[j],inset[j]],[ids[i],inset[j],inset[i]])}faces.push(inset);
 }
 return {positions,faces,vertexColors};
}
function crest({width:w,height:h,depth:d,edgeColor},material){
 const positions=[],faces=[],vertexColors=[],rings=[],navy=material.slice(0,3),n=12;
 const hex=i=>{const k=Math.floor(i/2),a=k*Math.PI/3,b=(k+1)*Math.PI/3;return i%2?[(Math.cos(a)+Math.cos(b))/2,(Math.sin(a)+Math.sin(b))/2]:[Math.cos(a),Math.sin(a)]};
 const ring=(y,s,color,star=false)=>{const ids=[];for(let j=0;j<n;j++){const a=j*Math.PI/6,k=star?(j%2?.45:1):1,[x,z]=star?[Math.cos(a),Math.sin(a)]:hex(j);ids.push(positions.push([w*s*k/2*x,y,d*s*k/2*z])-1);vertexColors.push([...color]);}rings.push(ids);};
 ring(-h/2,.86,edgeColor);ring(h*.27,1,edgeColor);ring(h*.5,.81,edgeColor);ring(h*.5,.73,navy);ring(h*.5,.63,navy,true);ring(h*.58,.57,edgeColor,true);ring(h*.62,.48,edgeColor,true);
 for(let i=1;i<rings.length;i++)connect(faces,rings[i-1],rings[i]);cap(faces,rings[0],positions.push([0,-h/2,0])-1,true);vertexColors.push([...edgeColor]);cap(faces,rings.at(-1),positions.push([0,h*.62,0])-1);vertexColors.push([...edgeColor]);return {positions,faces,vertexColors};
}
// True thin curved botanical lamina: a closed serrated longitudinal mesh,
// with a central raised midrib and material-colored edge on both surfaces.
function leafBlade({width:w,height:h,depth:d,edgeColor},material){
 const positions=[[0,0,0]],faces=[],vertexColors=[edgeColor.slice()],rings=[],n=16,levels=12,base=material.slice(0,3);
 for(let k=1;k<levels;k++){
  const t=k/levels,spread=Math.sin(Math.PI*t)**.68*(1+.11*Math.sin(t*Math.PI*8)),bow=h*.16*Math.sin(Math.PI*t);
  const ring=[];for(let j=0;j<n;j++){
   const a=2*Math.PI*j/n,x=Math.cos(a),z=Math.sin(a),ridge=Math.pow(Math.abs(z),5);
   ring.push(positions.push([w*.5*spread*x,h*t,bow+spread*d*(z*.34+Math.sign(z)*ridge*.16)-h*.045*spread*x*x])-1);
   const edge=Math.abs(x)>.96,vein=Math.abs(x)<.10,mix=edge?.38:vein?.52:.05+.09*Math.abs(x);
   vertexColors.push(base.map((v,i)=>Math.max(0,Math.min(1,v*(1-mix)+edgeColor[i]*mix))));
  }rings.push(ring);
 }
 cap(faces,rings[0],0,true);for(let k=1;k<rings.length;k++)connect(faces,rings[k-1],rings[k]);const tip=positions.push([0,h,0])-1;vertexColors.push(base);cap(faces,rings.at(-1),tip);return {positions,faces,vertexColors};
}
// A closed, curved fin fan. Unlike the pointed botanical blade, the
// trailing edge opens broadly from a narrow attachment, with longitudinal
// ray relief and color integrated into both native surfaces.
function finFan({width:w,height:h,depth:d,edgeColor},material){
 const positions=[[0,0,0]],faces=[],vertexColors=[edgeColor.slice()],rings=[],n=32,levels=18,base=material.slice(0,3);
 for(let k=1;k<=levels;k++){
  const t=k/(levels+1),spread=Math.pow(t,.74),bow=h*.19*Math.sin(Math.PI*t*.8),ring=[];
  for(let j=0;j<n;j++){
   const a=2*Math.PI*j/n,x=Math.cos(a),z=Math.sin(a),ray=.5+.5*Math.cos((x+1)*Math.PI*7);
   const y=h*t*(1-.11*Math.abs(x)**1.7),thickness=d*(.36+.16*ray)*Math.sin(Math.PI*t)**.40;
   ring.push(positions.push([w*.5*spread*x,y,bow+h*.035*x*t+z*thickness+h*.012*ray*t])-1);
   const mix=Math.min(.94,.10+ray*.68+Math.pow(t,5)*.18);vertexColors.push(base.map((v,i)=>v*(1-mix)+edgeColor[i]*mix));
  }rings.push(ring);
 }
 cap(faces,rings[0],0,true);for(let k=1;k<rings.length;k++)connect(faces,rings[k-1],rings[k]);
 const end=positions.push([0,h,h*.19*Math.sin(Math.PI*.8)])-1;vertexColors.push(edgeColor.slice());cap(faces,rings.at(-1),end);
 return {positions,faces,vertexColors};
}
// Convex/tapered dorsal wing case, flattened inner face rather than an
// inflated silhouette. Raised axial rib and metallic rim are native vertices.
function elytron({width:w,height:h,depth:d,edgeColor},material){
 const positions=[[0,-h/2,0]],faces=[],rings=[],vertexColors=[edgeColor.slice()],base=material.slice(0,3),n=32,levels=26;
 for(let k=1;k<levels;k++){
  const t=k/levels,a=Math.PI*t,spread=Math.sin(a)**.58*(.70+.30*t),ring=[];
  for(let j=0;j<n;j++){
   const q=j*2*Math.PI/n,x=Math.cos(q),z=Math.sin(q),top=z>=0,radial=Math.abs(z),rib=top?Math.pow(radial,8)*d*.065:0;
   // Five small recessed/raised bands engraved into the dorsal surface,
   // with a geometric central rib and polished outer rim.
   const bandDist=Math.min(...[.22,.36,.50,.64,.78].map(c=>Math.abs(t-c))),gemDistance=Math.abs(x)/.50+bandDist/.052,inset=top&&gemDistance<1;
   const relief=inset?d*.040*(1-gemDistance):0;
   ring.push(positions.push([w*.5*spread*x,h*(t-.5),spread*(top?d*.48*radial+rib+relief:-d*.12*radial)])-1);
   const mix=Math.abs(x)>.92?.88:inset?.85:top&&Math.abs(x)<.13?.24:top?.05:.16;vertexColors.push(base.map((v,i)=>v*(1-mix)+edgeColor[i]*mix));
  }rings.push(ring);
 }
 cap(faces,rings[0],0,true);for(let i=1;i<rings.length;i++)connect(faces,rings[i-1],rings[i]);const tip=positions.push([0,h/2,0])-1;vertexColors.push(edgeColor.slice());cap(faces,rings.at(-1),tip);return {positions,faces,vertexColors};
}
export function semanticSolidMesh(f,p,material,extrude,loft){
 if(!semanticSolidParameters(f,p))throw RangeError("Invalid semantic solid parameters or wall fit");
 if(f==="semantic-ellipsoid")return ellipsoid(p);
 if(f==="semantic-dome")return dome(p);
 if(f==="semantic-panel"){const {width:w,height:h,depth:d,outline,elevations}=p,profile=outline.map(([x,y])=>[x*w,y*h]);extrude(profile,d);
  // The checked star-visible source outline determines actual topology. Concentric
  // triangulated rings follow the parent surface at local measured stations,
  // rather than chords that disappear into the rounded supporting solid.
  const n=profile.length,turn=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),mid=profile.reduce((a,q)=>[a[0]+q[0]/n,a[1]+q[1]/n],[0,0]),sign=Math.sign(turn(profile[0],profile[1],mid));if(!sign||profile.some((q,i)=>sign*turn(q,profile[(i+1)%n],mid)<=1e-10))throw RangeError("Panel profile is not radially visible from its center");
  const positions=[],faces=[],vertexColors=[],accent=p.edgeColor,base=material.slice(0,3),band=p.edgeBand??0;
  const stations=[...new Set([.25,.5,.75,1,...(accent?[1-band,1-band*.76]:[])])].sort((a,b)=>a-b);
  const value=(i,j)=>j===0?elevations[0]:j===4?outline[i][2]:elevations[1+(j-1)*n+i];
  const sample=(i,t)=>{const k=Math.min(3,Math.floor(t*4)),a=t*4-k;return value(i,k)*(1-a)+value(i,k+1)*a;};
  const build=side=>{
   const rings=[],center=positions.push([mid[0],mid[1],elevations[0]*h+side*d/2])-1;vertexColors.push(base);
   for(const t of stations){rings.push(profile.map((q,i)=>{const id=positions.push([mid[0]+(q[0]-mid[0])*t,mid[1]+(q[1]-mid[1])*t,sample(i,t)*h+side*d/2])-1;vertexColors.push(accent&&t>=1-band*.76-1e-9?accent:base);return id;}));}return {rings,center};
  };
  const a=build(1),b=build(-1);
  cap(faces,a.rings[0],a.center,true);cap(faces,b.rings[0],b.center);for(let k=1;k<stations.length;k++){connect(faces,a.rings[k-1],a.rings[k]);connect(faces,b.rings[k],b.rings[k-1]);}connect(faces,a.rings.at(-1),b.rings.at(-1));return {positions,faces,...(accent?{vertexColors}: {})};
 }
 if(f==="semantic-leaf")return leafBlade(p,material);
 if(f==="semantic-fin")return finFan(p,material);
 if(f==="semantic-elytron")return elytron(p,material);
 if(f==="semantic-block"){const {width:w,height:h,depth:d}=p,profile=roundRing(w,d,0,.18).map(([x,,z])=>[x,z]);return loft(profile,[[-h/2,.89],[-h*.36,1],[h*.36,1],[h/2,.89]]);}
 if(f==="semantic-star"){const {width:w,height:h,depth:d}=p,profile=Array.from({length:8},(_,i)=>{const a=i*Math.PI/4,k=i%2?.36:1;return [w/2*k*Math.cos(a),d/2*k*Math.sin(a)]});return loft(profile,[[-h/2,.42],[-h*.14,1],[h*.14,1],[h/2,.42]]);}
 if(f==="semantic-crystal"){const {width:w,height:h,depth:d}=p,profile=Array.from({length:6},(_,i)=>[w/2*Math.cos(i*Math.PI/3),d/2*Math.sin(i*Math.PI/3)]);return loft(profile,[[-h/2,.42],[-h*.32,1],[h*.28,1],[h/2,.24]]);}
 if(f==="semantic-open-box"||f==="semantic-box-band")return box(p,f==="semantic-box-band");
 if(f==="semantic-vault")return vault(p,extrude);
 if(f==="semantic-icosahedron")return faceted(p,material);
 if(["semantic-crest","semantic-leaf","semantic-elytron","semantic-fin"].includes(f))return crest(p,material);
 throw RangeError("Unknown semantic solid family");
}
