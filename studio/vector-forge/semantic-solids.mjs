// Bounded constructive solids for semantic 3D reimagination. Geometry exists
// independently of any source silhouette, planar projection or hidden pixels.
const families=Object.freeze(["semantic-ellipsoid","semantic-open-box","semantic-box-band","semantic-vault","semantic-icosahedron","semantic-block","semantic-crystal","semantic-crest","semantic-star","semantic-leaf","semantic-elytron"]);
const finite=(v,a,b)=>typeof v==="number"&&Number.isFinite(v)&&v>=a&&v<=b;
const exact=(o,k)=>o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).length===k.length&&k.every(x=>Object.hasOwn(o,x));
const dims=["width","height","depth"],size=p=>dims.every(k=>finite(p[k],.01,4));
const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const semanticSolidFamily=f=>families.includes(f);
export const smoothSemanticFamily=f=>f==="semantic-ellipsoid"||f==="semantic-vault"||f==="semantic-leaf"||f==="semantic-elytron";
export function semanticSolidParameters(f,p){
 if(["semantic-ellipsoid","semantic-block","semantic-crystal","semantic-star"].includes(f))return exact(p,dims)&&size(p);
 if(["semantic-crest","semantic-leaf","semantic-elytron"].includes(f))return exact(p,[...dims,"edgeColor"])&&size(p)&&Array.isArray(p.edgeColor)&&p.edgeColor.length===3&&p.edgeColor.every(v=>finite(v,0,1));
 if(f==="semantic-icosahedron")return exact(p,["radius","edgeColor"])&&finite(p.radius,.01,2)&&Array.isArray(p.edgeColor)&&p.edgeColor.length===3&&p.edgeColor.every(v=>finite(v,0,1));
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
 if(f==="semantic-leaf")return leafBlade(p,material);
 if(f==="semantic-elytron")return elytron(p,material);
 if(f==="semantic-block"){const {width:w,height:h,depth:d}=p,profile=roundRing(w,d,0,.18).map(([x,,z])=>[x,z]);return loft(profile,[[-h/2,.89],[-h*.36,1],[h*.36,1],[h/2,.89]]);}
 if(f==="semantic-star"){const {width:w,height:h,depth:d}=p,profile=Array.from({length:8},(_,i)=>{const a=i*Math.PI/4,k=i%2?.36:1;return [w/2*k*Math.cos(a),d/2*k*Math.sin(a)]});return loft(profile,[[-h/2,.42],[-h*.14,1],[h*.14,1],[h/2,.42]]);}
 if(f==="semantic-crystal"){const {width:w,height:h,depth:d}=p,profile=Array.from({length:6},(_,i)=>[w/2*Math.cos(i*Math.PI/3),d/2*Math.sin(i*Math.PI/3)]);return loft(profile,[[-h/2,.42],[-h*.32,1],[h*.28,1],[h/2,.24]]);}
 if(f==="semantic-open-box"||f==="semantic-box-band")return box(p,f==="semantic-box-band");
 if(f==="semantic-vault")return vault(p,extrude);
 if(f==="semantic-icosahedron")return faceted(p,material);
 if(["semantic-crest","semantic-leaf","semantic-elytron"].includes(f))return crest(p,material);
 throw RangeError("Unknown semantic solid family");
}
