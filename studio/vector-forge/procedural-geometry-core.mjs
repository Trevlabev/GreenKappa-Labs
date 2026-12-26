import {semanticSolidFamily,semanticSolidParameters,semanticSolidMesh,smoothSemanticFamily} from "./semantic-solids.mjs";
import {decodeProjectedTexture,validProjectedTexture} from "./geometry-texture.mjs";
import {normalizePathData} from "./svg-path.mjs";
// INKLITH Geometry Core GC-01-P: private research, not a document schema.
// Right-handed XYZ, +Y up, metres, triangular outward-oriented indexed solids.
const TAU=Math.PI*2,EPS=1e-10,MAX_PROFILE=128,MAX_SEGMENTS=96,MAX_VERTICES=12000,MAX_FACES=24000;
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const check=(condition,message)=>{if(!condition)throw new RangeError(message);};
const finite=(v,lo,hi)=>typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi;
const int=(v,lo,hi)=>Number.isSafeInteger(v)&&v>=lo&&v<=hi;
const abort=s=>s?.throwIfAborted();
const safe=f=>{try{return f();}catch{return null;}};
const cross2=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const mag=a=>Math.hypot(...a);
const area2=p=>p.reduce((s,a,i)=>s+a[0]*p[(i+1)%p.length][1]-a[1]*p[(i+1)%p.length][0],0);
const within=(a,b,p)=>p[0]>=Math.min(a[0],b[0])-EPS&&p[0]<=Math.max(a[0],b[0])+EPS&&p[1]>=Math.min(a[1],b[1])-EPS&&p[1]<=Math.max(a[1],b[1])+EPS;
function intersects(a,b,c,d){let x=cross2(a,b,c),y=cross2(a,b,d),z=cross2(c,d,a),w=cross2(c,d,b);return ((x>EPS&&y< -EPS||x< -EPS&&y>EPS)&&(z>EPS&&w< -EPS||z< -EPS&&w>EPS))||(Math.abs(x)<=EPS&&within(a,b,c))||(Math.abs(y)<=EPS&&within(a,b,d))||(Math.abs(z)<=EPS&&within(c,d,a))||(Math.abs(w)<=EPS&&within(c,d,b));}
export function normalizeProfile(raw,{signal}={}){check(Array.isArray(raw)&&int(raw.length,3,MAX_PROFILE),'Profile vertex budget');const p=raw.map(a=>{check(Array.isArray(a)&&a.length===2&&a.every(x=>finite(x,-100,100)),'Invalid profile coordinate');return [...a];});let area=area2(p);check(Math.abs(area)>EPS,'Zero profile area');for(let i=0;i<p.length;i++){abort(signal);check(mag(sub(p[i],p[(i+1)%p.length]))>1e-6,'Coincident profile vertices');check(Math.abs(cross2(p[(i+p.length-1)%p.length],p[i],p[(i+1)%p.length]))>EPS,'Collinear profile vertices unsupported');for(let j=i+1;j<p.length;j++){if(j===i+1||(i===0&&j===p.length-1))continue;check(!intersects(p[i],p[(i+1)%p.length],p[j],p[(j+1)%p.length]),'Self-crossing profile');}}return area>0?p:p.reverse();}
function triangulateCCW(p,signal){const left=p.map((_,i)=>i),faces=[];const contained=(q,a,b,c)=>cross2(a,b,q)>=-EPS&&cross2(b,c,q)>=-EPS&&cross2(c,a,q)>=-EPS;while(left.length>3){abort(signal);let ear=-1;for(let j=0;j<left.length;j++){let a=left[(j+left.length-1)%left.length],b=left[j],c=left[(j+1)%left.length];if(cross2(p[a],p[b],p[c])<=EPS||left.some(i=>i!==a&&i!==b&&i!==c&&contained(p[i],p[a],p[b],p[c])))continue;faces.push([a,b,c]);ear=j;break;}check(ear>=0,'Profile triangulation refused');left.splice(ear,1);}faces.push(left);return faces;}
function orient(mesh){const vol=mesh.faces.reduce((s,[i,j,k])=>s+dot(mesh.positions[i],cross(mesh.positions[j],mesh.positions[k]))/6,0);check(Math.abs(vol)>EPS,'Zero solid volume');if(vol<0)mesh.faces=mesh.faces.map(([i,j,k])=>[i,k,j]);return mesh;}
export function loftProfile(raw,rawLevels,{signal}={}){const p=normalizeProfile(raw,{signal});check(Array.isArray(rawLevels)&&int(rawLevels.length,2,32),'Loft level budget');const levels=rawLevels.map((a,i)=>{check(Array.isArray(a)&&a.length===2&&finite(a[0],-100,100)&&finite(a[1],.02,20)&&(i===0||a[0]-rawLevels[i-1][0]>1e-6),'Invalid loft level');return [...a];});const n=p.length;check(n*levels.length<=MAX_VERTICES,'Vertex budget');const positions=levels.flatMap(([y,s])=>p.map(([x,z])=>[x*s,y,-z*s])),faces=[];for(let l=0;l<levels.length-1;l++){abort(signal);for(let i=0;i<n;i++){let j=(i+1)%n,a=l*n+i,b=l*n+j,c=(l+1)*n+j,d=(l+1)*n+i;faces.push([a,b,c],[a,c,d]);}}let cap=triangulateCCW(p,signal),off=(levels.length-1)*n;for(const [i,j,k] of cap){faces.push([i,k,j],[off+i,off+j,off+k]);}return orient({positions,faces});}
export function extrudeProfile(p,depth,{signal}={}){check(finite(depth,.001,100),'Invalid depth');return loftProfile(p,[[-depth/2,1],[depth/2,1]],{signal});}
export function revolveProfile(raw,segments=48,{signal}={}){check(int(segments,8,MAX_SEGMENTS),'Revolution segment budget');const p=normalizeProfile(raw,{signal});check(p.every(([r])=>r>=0&&(r===0||r>=.0001)),'Invalid revolution radius');const zero=p.map(([r],i)=>r===0?i:-1).filter(i=>i>=0);check(zero.length===0||zero.length===2&&(zero[1]===zero[0]+1||zero[0]===0&&zero[1]===p.length-1),'Axis profile must have zero or two adjacent axis vertices');check(p.length*segments<=MAX_VERTICES,'Vertex budget');const positions=[],rings=[],faces=[];for(const [r,y] of p){abort(signal);const ring=[];if(r===0){ring.push(positions.push([0,y,0])-1);}else for(let j=0;j<segments;j++){let t=TAU*j/segments;ring.push(positions.push([r*Math.cos(t),y,-r*Math.sin(t)])-1);}rings.push(ring);}
 for(let i=0;i<rings.length;i++){abort(signal);const a=rings[i],b=rings[(i+1)%rings.length];if(a.length===1&&b.length===1)continue;for(let j=0;j<segments;j++){let k=(j+1)%segments;if(a.length===1)faces.push([a[0],b[k],b[j]]);else if(b.length===1)faces.push([a[j],a[k],b[0]]);else faces.push([a[j],a[k],b[k]],[a[j],b[k],b[j]]);}}return orient({positions,faces});}
export function validateMesh(mesh,{signal}={}){check(mesh&&Array.isArray(mesh.positions)&&Array.isArray(mesh.faces)&&int(mesh.positions.length,4,MAX_VERTICES)&&int(mesh.faces.length,4,MAX_FACES),'Mesh budget');const {positions:p,faces:f}=mesh;check(p.every(v=>Array.isArray(v)&&v.length===3&&v.every(x=>finite(x,-2000,2000))),'Nonfinite or invalid vertex');const edges=new Map(),facesSeen=new Set(),used=new Set(),adj=Array.from({length:p.length},()=>[]);let degenerate=0,duplicateFaces=0,volume=0,area=0;for(let n=0;n<f.length;n++){if(n%64===0)abort(signal);const face=f[n];check(Array.isArray(face)&&face.length===3&&face.every(i=>int(i,0,p.length-1)),'Invalid face index');const [a,b,c]=face;const key=[...face].sort((x,y)=>x-y).join(',');if(facesSeen.has(key))duplicateFaces++;facesSeen.add(key);const norm=cross(sub(p[b],p[a]),sub(p[c],p[a])),m=mag(norm);if(new Set(face).size!==3||m<=EPS)degenerate++;area+=m/2;volume+=dot(p[a],cross(p[b],p[c]))/6;for(const [i,j] of [[a,b],[b,c],[c,a]]){used.add(i);const k=i<j?`${i},${j}`:`${j},${i}`,e=edges.get(k)??[0,0];e[0]++;e[1]+=i<j?1:-1;edges.set(k,e);adj[i].push(j);adj[j].push(i);}}
 let boundary=0,nonManifold=0,winding=0;for(const [count,direction] of edges.values()){if(count===1)boundary++;if(count>2)nonManifold++;if(count===2&&direction!==0)winding++;}let components=0,seen=new Set();for(const i of used){if(seen.has(i))continue;components++;let stack=[i];while(stack.length){let v=stack.pop();if(seen.has(v))continue;seen.add(v);stack.push(...adj[v].filter(x=>!seen.has(x)));}}const bounds=[0,1,2].map(i=>[Math.min(...p.map(v=>v[i])),Math.max(...p.map(v=>v[i]))]);const report={vertexCount:p.length,faceCount:f.length,edgeCount:edges.size,boundaryEdgeCount:boundary,nonManifoldEdgeCount:nonManifold,inconsistentWindingEdges:winding,degenerateFaceCount:degenerate,duplicateFaces,unusedVertices:p.length-used.size,components,euler:p.length-edges.size+f.length,signedVolumeM3:volume,surfaceAreaM2:area,bounds,valid:boundary===0&&nonManifold===0&&winding===0&&degenerate===0&&duplicateFaces===0&&used.size===p.length&&components===1&&volume>EPS};return report;}
// Explicit recipe families. Values in metres, all bounded; no generic executable expression language.
const paramDefs=Object.freeze({
 plate:{width:[.05,4],length:[.05,4],depth:[.01,1],chamfer:[.02,.4],bevel:[0,.25]},
 gear:{radius:[.05,2],root:[.55,.94],depth:[.01,.5],teeth:[8,24,'int']},
 crystal:{radius:[.05,2],height:[.1,4],sides:[4,12,'int'],tip:[.05,.5]},
 cylinder:{radius:[.05,2],height:[.05,4],segments:[12,96,'int']},
 torus:{radius:[.1,2],tube:[.015,.7],segments:[16,96,'int'],profileSegments:[8,32,'int']},
 vessel:{radius:[.1,2],height:[.1,4],wall:[.005,.3],segments:[16,96,'int']}
});
// Bounded local approximation of one closed path. Use transformed control
// points and a segment distance (not an infinite line) so a reversing curve
// cannot be mistaken for a flat, forward segment.
function sampledOutline(path,m){
 const project=([x,y])=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];
 let current=[0,0],start=null,segments=[];
 for(const token of path.slice(0,-1)){
  const raw=token[0],kind=raw.toUpperCase(),relative=raw!==kind,v=token.slice(1).split(" ").map(Number);
  const point=(x,y)=>[x+(relative?current[0]:0),y+(relative?current[1]:0)];
  let controls;
  if(kind==="M"){current=point(v[0],v[1]);start=project(current);continue;}
  if(kind==="H")controls=[[v[0]+(relative?current[0]:0),current[1]]];
  else if(kind==="V")controls=[[current[0],v[0]+(relative?current[1]:0)]];
  else {controls=[];for(let i=0;i<v.length;i+=2)controls.push(point(v[i],v[i+1]));}
  segments.push([project(current),...controls.map(project)]);current=controls.at(-1);
 }
 const hull=segments.flat(),width=Math.max(...hull.map(p=>p[0]))-Math.min(...hull.map(p=>p[0]));
 check(width>1e-8&&Number.isFinite(width),"Outline has no width.");
 const tolerance=width*.0015,points=[start];
 const distance=(p,a,b)=>{const d=sub(b,a),v=sub(p,a),den=dot(d,d),t=den?Math.max(0,Math.min(1,dot(v,d)/den)):0;return mag(sub(v,d.map(x=>x*t)));};
 function append(p){if(mag(sub(p,points.at(-1)))<=width*1e-10)return;check(points.length<MAX_PROFILE+1,"Sampled contour exceeds 128 vertices. Simplify the selected outline.");points.push(p);}
 function flatten(c,depth=0){
  const a=c[0],b=c.at(-1);
  if(c.length===2||c.slice(1,-1).every(p=>distance(p,a,b)<=tolerance)){append(b);return;}
  check(depth<12,"Curve approximation did not converge.");
  const l=[a],r=[b];let row=c;
  while(row.length>1){row=row.slice(0,-1).map((p,i)=>p.map((x,k)=>(x+row[i+1][k])/2));l.push(row[0]);r.unshift(row.at(-1));}
  flatten(l,depth+1);flatten(r,depth+1);
 }
 for(const segment of segments)flatten(segment);
 if(points.length>3&&mag(sub(points[0],points.at(-1)))<=width*1e-10)points.pop();
 // Remove only numerical exact-line vertices inside the segment; ignore neither
 // reversals nor self-intersections. The existing mesh validator remains final.
 let again=true;while(again&&points.length>3){again=false;for(let i=0;i<points.length;i++){
  const a=points[(i+points.length-1)%points.length],p=points[i],b=points[(i+1)%points.length];
  if(distance(p,a,b)<=width*1e-10&&dot(sub(p,a),sub(b,p))>=0){points.splice(i,1);again=true;break;}
 }}
 check(points.length<=MAX_PROFILE,"Sampled contour exceeds 128 vertices.");
 return points;
}
// Convert one explicit planar contour. No inferred surfaces, holes or baked effects.
export function artworkOutlineSample({d,matrix:m},{sampleCurves=false}={}){
 check(typeof d==="string"&&d.length<=12000&&Array.isArray(m)&&m.length===6&&m.every(x=>finite(x,-1e6,1e6))&&Math.abs(m[0]*m[3]-m[1]*m[2])>=1e-12,"Invalid outline or transform.");
 let path;try{path=normalizePathData(d).split(/ (?=[MmLlHhVvCcSsQqTtAaZz])/u);}catch{throw new RangeError("Invalid outline.");}
 const curved=sampleCurves===true&&path?.some(t=>/^[CcQq]/.test(t));
 check(path.length>=(curved?3:4)&&path.length<=MAX_PROFILE+2&&/^[Mm]/.test(path[0])&&/^[Zz]$/.test(path.at(-1))&&path.slice(1,-1).every(t=>(curved?/^[LlHhVvCcQq]/:/^[LlHhVv]/).test(t)),curved?"Select a single closed outline with lines, quadratic or cubic curves (no holes or arcs).":"Select a single closed straight-edged outline without holes or curves.");
 let x=0,y=0;
 const points=curved?sampledOutline(path,m):path.slice(0,-1).map(t=>{
  const cmd=t[0],kind=cmd.toUpperCase(),rel=cmd!==kind,[a,b]=t.slice(1).split(" ").map(Number);
  if(kind!=="V")x=(rel?x:0)+a;if(kind!=="H")y=(rel?y:0)+(kind==="V"?a:b);
  return [m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];
 });
 if(points.length>3&&points.at(-1).every((v,i)=>v===points[0][i]))points.pop();
 const ends=[0,1].map(i=>[Math.min(...points.map(p=>p[i])),Math.max(...points.map(p=>p[i]))]);
 const span=ends[0][1]-ends[0][0];
 check(span>1e-8&&Number.isFinite(span),"Outline has no width.");
 return {points,ends,span,center:ends.map(([a,b])=>(a+b)/2)};
}
export function artworkExtrusionRecipe(outline,{width,depth,material,sampleCurves=false}){
 check(finite(width,.01,4)&&finite(depth,.001,1),"Width or depth is outside the allowed range.");
 const {points,ends,span}=artworkOutlineSample(outline,{sampleCurves}),scale=width/span;
 check(span>1e-8&&Number.isFinite(scale),"Outline has no width.");
 const profile=normalizeProfile(points.map(p=>p.map((v,i)=>(v-(ends[i][0]+ends[i][1])/2)*scale)));
 return {version:1,id:"studio-artwork-extrusion",family:"artwork-extrusion",parameters:{profile,depth},material};
}
// Explicit artist-selected symmetry assumption: a full 2D silhouette with one
// contiguous span at each sampled height becomes a closed lathed volume.
// This is not recovered unseen geometry and refuses off-axis or separated forms.
export function artworkRevolutionRecipe(outline,{height,segments=48,material}){
 check(finite(height,.02,4)&&int(segments,12,96),"Height or resolution outside allowed range.");
 const {points,ends,span,center}=artworkOutlineSample(outline,{sampleCurves:true});
 normalizeProfile(points.map(([x,y])=>[(x-center[0])/span,(y-center[1])/span]));
 const lo=ends[1][0],hi=ends[1][1],h=hi-lo;check(h>1e-8,"Silhouette needs height.");
 const scale=height/h;
 const rows=[];
 function radiusAt(y){
  const hits=[];for(let i=0;i<points.length;i++){const [x0,y0]=points[i],[x1,y1]=points[(i+1)%points.length];if((y0<=y&&y<y1)||(y1<=y&&y<y0))hits.push(x0+(x1-x0)*(y-y0)/(y1-y0));}
  hits.sort((a,b)=>a-b);check(hits.length===2,"Silhouette must have one continuous span at every sampled height.");
  check(Math.abs((hits[0]+hits[1])/2-center[0])<=span*.035,"Silhouette is not sufficiently symmetric about its vertical center.");
  return (hits[1]-hits[0])*scale/2;
 }
 // Check every vertex interval as well as uniform samples so narrow concavities
 // and branches cannot be hidden between reconstruction rows.
 const levels=[...new Set(points.map(p=>p[1]))].sort((a,b)=>a-b);
 for(let i=1;i<levels.length;i++)if(levels[i]-levels[i-1]>h*1e-9)radiusAt((levels[i]+levels[i-1])/2);
 for(let i=0;i<=32;i++){const y=lo+h*i/32,r=radiusAt(Math.min(hi-h*1e-7,Math.max(lo+h*1e-7,y)));rows.push([Math.abs(r)<.0001?0:r,(center[1]-y)*scale]);}
 // Axis endpoints are explicit; avoid repeated or numerically degenerate tips.
 let profile=[[0,rows[0][1]],...rows.filter(p=>p[0]>=.0001),[0,rows.at(-1)[1]]];
 let changed=true;while(changed&&profile.length>3){changed=false;for(let i=1;i<profile.length-1;i++){if(Math.abs(cross2(profile[i-1],profile[i],profile[i+1]))<1e-10){profile.splice(i,1);changed=true;break;}}}
 profile=normalizeProfile(profile);
 return {version:1,id:"studio-artwork-revolution",family:"artwork-revolution",parameters:{profile,segments},material};
}
// Artist-defined lower/upper section loft. Each measured planar silhouette is
// centered separately and sampled at matching angles; relative section widths
// are retained. Only one radial boundary hit is accepted at each sampled ray.
const loftAngle=(i,n)=>TAU*i/n+.013;
function sectionRadii(sampled,scale,segments){
 const p=normalizeProfile(sampled.points.map(a=>a.map((x,i)=>(x-sampled.center[i])/scale)));
 return Array.from({length:segments},(_,i)=>{
  const a=loftAngle(i,segments),d=[Math.cos(a),Math.sin(a)],hits=[];
  for(let j=0;j<p.length;j++){const q=p[j],r=p[(j+1)%p.length],e=sub(r,q),cross=(a,b)=>a[0]*b[1]-a[1]*b[0],den=cross(d,e);if(Math.abs(den)<1e-12)continue;
   const t=cross(q,e)/den,u=cross(q,d)/den;
   if(t>1e-8&&u>=-1e-8&&u<=1+1e-8&&!hits.some(x=>Math.abs(x-t)<1e-8))hits.push(t);
  }
  check(hits.length===1,"Each section must be a centered single radial silhouette; split deep concavities or select simpler sections.");
  check(finite(hits[0],.001,2),"Section radii outside construction budget.");return Number(hits[0].toFixed(8));
 });
}
export function artworkSectionLoftRecipe(lower,upper,{width,height,segments=48,levels=8,material}){
 check(finite(width,.01,4)&&finite(height,.01,4)&&int(segments,12,96)&&int(levels,2,16),"Section loft dimensions or sampling settings outside allowed range.");
 const a=artworkOutlineSample(lower,{sampleCurves:true}),b=artworkOutlineSample(upper,{sampleCurves:true}),span=Math.max(a.span,b.span,a.ends[1][1]-a.ends[1][0],b.ends[1][1]-b.ends[1][0]);check(span>1e-8,"Sections have no usable extent.");
 return {version:1,id:"studio-artwork-loft",family:"artwork-loft",parameters:{lower:sectionRadii(a,span,segments),upper:sectionRadii(b,span,segments),width,height,levels},material};
}
export function resampleSectionRadii(values,segments){
 check(validSections(values,values)&&int(segments,12,96),"Invalid section resampling.");
 return Array.from({length:segments},(_,i)=>{const at=i*values.length/segments,j=Math.floor(at),t=at-j;return Number((values[j]*(1-t)+values[(j+1)%values.length]*t).toFixed(8));});
}
function validSections(a,b){return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&int(a.length,12,96)&&[...a,...b].every(r=>finite(r,.001,2));}
function sectionLoft(p,{signal}={}){
 const n=p.lower.length,positions=[],faces=[];
 for(let ring=0;ring<p.levels;ring++){abort(signal);const t=ring/(p.levels-1),y=(t-.5)*p.height;for(let i=0;i<n;i++){const r=p.width*(p.lower[i]*(1-t)+p.upper[i]*t),a=loftAngle(i,n);positions.push([r*Math.cos(a),y,-r*Math.sin(a)]);}}
 for(let ring=0;ring<p.levels-1;ring++)for(let j=0;j<n;j++){const k=(j+1)%n,a=ring*n+j,b=ring*n+k,c=(ring+1)*n+k,d=(ring+1)*n+j;faces.push([a,b,c],[a,c,d]);}
 const bottom=positions.push([0,-p.height/2,0])-1,top=positions.push([0,p.height/2,0])-1,last=(p.levels-1)*n;
 for(let j=0;j<n;j++){const k=(j+1)%n;faces.push([bottom,k,j],[top,last+j,last+k]);}
 return orient({positions,faces});
}
// Distance-to-contour thickness field. Unlike scaled ring lofting, the
// surface retains the planar silhouette at a shared seam and inflates local
// interior areas based on their actual clearance from the boundary.
export function inflatedProfile(raw,depth,subdivisions,{signal}={}){
 const p=normalizeProfile(raw,{signal}),points=p.map(q=>[...q]);let tris=triangulateCCW(p,signal),boundary=new Set(p.map((_,i)=>i)),boundaryEdges=new Set(p.map((_,i)=>[i,(i+1)%p.length].sort((a,b)=>a-b).join(":")));
 for(let level=0;level<subdivisions;level++){
  abort(signal);const mids=new Map(),next=[],edgeNext=new Set();
  function mid(a,b){const key=[a,b].sort((x,y)=>x-y).join(":");if(mids.has(key))return mids.get(key);const id=points.push(points[a].map((v,i)=>(v+points[b][i])*.5))-1;mids.set(key,id);if(boundaryEdges.has(key)){boundary.add(id);edgeNext.add([a,id].sort((x,y)=>x-y).join(":"));edgeNext.add([b,id].sort((x,y)=>x-y).join(":"));}return id;}
  for(const [a,b,c] of tris){const ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);next.push([a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]);}
  tris=next;boundaryEdges=edgeNext;check(points.length<=MAX_VERTICES/2,"Inflation subdivision budget");
 }
 // At a sharp boundary corner, a triangle can have three seam vertices.
 // Add a strictly interior centroid rather than duplicating a zero-volume face.
 const fixed=[],interiorMids=new Map();
 for(const tri of tris){
  const ring=[];for(let i=0;i<3;i++){const a=tri[i],b=tri[(i+1)%3],key=[a,b].sort((x,y)=>x-y).join(":");ring.push(a);if(boundary.has(a)&&boundary.has(b)&&!boundaryEdges.has(key)){if(!interiorMids.has(key))interiorMids.set(key,points.push(points[a].map((v,k)=>(v+points[b][k])*.5))-1);ring.push(interiorMids.get(key));}}
  if(ring.length>3||tri.every(i=>boundary.has(i))){const q=points.push([0,1].map(k=>tri.reduce((s,i)=>s+points[i][k],0)/3))-1;for(let i=0;i<ring.length;i++)fixed.push([ring[i],ring[(i+1)%ring.length],q]);}else fixed.push(tri);
 }
 const dist=points.map((q,i)=>{if(boundary.has(i))return 0;let d=Infinity;for(let j=0;j<p.length;j++){const a=p[j],b=p[(j+1)%p.length],e=sub(b,a),t=Math.max(0,Math.min(1,dot(sub(q,a),e)/dot(e,e)));d=Math.min(d,mag(sub(q,a.map((v,k)=>v+e[k]*t))));}return d;});
 const max=Math.max(...dist);check(max>1e-7,"No interior thickness field.");
 const positions=[],front=[],back=[];for(let i=0;i<points.length;i++){const [x,z]=points[i],height=depth/2*Math.sqrt(dist[i]/max);front[i]=positions.push([x,height,-z])-1;back[i]=boundary.has(i)?front[i]:positions.push([x,-height,-z])-1;}
 const faces=[];for(const [a,b,c] of fixed){faces.push([front[a],front[b],front[c]],[back[c],back[b],back[a]]);}check(positions.length<=MAX_VERTICES&&faces.length<=MAX_FACES,"Inflated mesh budget");return orient({positions,faces});
}
// Bounded mask topology: foreground is four-connected; diagonal-only corner
// contact is refused (it would create a non-manifold vertex). Background
// connectivity counts enclosed cutouts without pretending to recover depth.
export function regionMaskTopology(mask){
 const {w,h,bits}=mask??{};check(int(w,1,320)&&int(h,1,320)&&typeof bits==="string"&&bits.length===w*h&&/^[01]+$/.test(bits),"Invalid region mask");
 const at=(x,y)=>x>=0&&x<w&&y>=0&&y<h&&bits[y*w+x]==="1";
 let ambiguous=0;for(let y=0;y<h-1;y++)for(let x=0;x<w-1;x++){const a=at(x,y),b=at(x+1,y),c=at(x,y+1),d=at(x+1,y+1);if(a===d&&b===c&&a!==b)ambiguous++;}
 const seen=new Uint8Array(w*h);let components=0,holes=0;
 for(let i=0;i<bits.length;i++){if(seen[i])continue;const value=bits[i];seen[i]=1;const queue=[i];let edge=false;
  for(let j=0;j<queue.length;j++){const n=queue[j],x=n%w,y=Math.floor(n/w);if(x===0||x===w-1||y===0||y===h-1)edge=true;
   for(const q of [x?n-1:-1,x+1<w?n+1:-1,y?n-w:-1,y+1<h?n+w:-1])if(q>=0&&!seen[q]&&bits[q]===value){seen[q]=1;queue.push(q);}
  }if(value==="1")components++;else if(!edge)holes++;
 }
 return {components,holes,ambiguous};
}
// A perforated, rounded double surface over artist-reviewed occupied cells.
// Separate front/back at the rim, rounded local thickness inward, closed walls
// around every exterior and interior boundary. No cap ever spans a cutout.
function inflatedMaskProfile(raw,mask,depth,subdivisions,signal){
 check((fields(mask,["w","h","bits"])||fields(mask,["w","h","bits","guides"])||(fields(mask,["w","h","bits","guides","kind"])&&mask.kind==="solid"))&&int(mask.w,1,64)&&int(mask.h,1,64),"Invalid perforated recipe mask");const profile=normalizeProfile(raw,{signal}),topology=regionMaskTopology(mask);check(topology.components===1&&(mask.kind==="solid"?topology.holes===0:topology.holes>0)&&!topology.ambiguous,"Unsupported perforated mask topology");
 const factor=subdivisions===3?2:1,w=mask.w*factor,h=mask.h*factor,at=(x,y)=>x>=0&&x<w&&y>=0&&y<h&&mask.bits[Math.floor(y/factor)*mask.w+Math.floor(x/factor)]==="1";
 // Preflight actual occupied-cell and boundary topology before expensive
 // distance fields. This permits sparse fine structural contours without
 // raising the existing vertex or triangle limits.
 const occupied=mask.bits.split("1").length-1;if(occupied*factor*factor*4>MAX_FACES)throw Error("Perforated mesh budget");
 if(mask.w>32||mask.h>32){let faces=0;const corners=new Set();for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(at(x,y)){faces+=4+2*([at(x,y-1),at(x+1,y),at(x,y+1),at(x-1,y)].filter(v=>!v).length);for(const [u,v] of [[x,y],[x+1,y],[x+1,y+1],[x,y+1]])corners.add(v*(w+1)+u);}check(corners.size*2<=MAX_VERTICES&&faces<=MAX_FACES,"Fine perforated mesh budget");}
 const min=[0,1].map(k=>Math.min(...profile.map(p=>p[k]))),max=[0,1].map(k=>Math.max(...profile.map(p=>p[k]))),sx=(max[0]-min[0])/w,sz=(max[1]-min[1])/h;
 const boundary=[],cells=[],rawCorner=(x,y)=>[min[0]+x*sx,min[1]+y*sz],key=(x,y)=>y*(w+1)+x,neighbors=new Map(),smoothed=new Map();
 const corner=(x,y)=>smoothed.get(key(x,y))||rawCorner(x,y);
 for(let y=0;y<h;y++){abort(signal);for(let x=0;x<w;x++)if(at(x,y)){const corners=[[x,y],[x+1,y],[x+1,y+1],[x,y+1]],outside=[!at(x,y-1),!at(x+1,y),!at(x,y+1),!at(x-1,y)];cells.push({corners,outside});for(let i=0;i<4;i++)if(outside[i]){const a=corners[i],b=corners[(i+1)%4];boundary.push([a,b]);for(const [v,q] of [[a,b],[b,a]]){const k=key(...v),list=neighbors.get(k)||[];list.push(q);neighbors.set(k,list);}}}}
 // Soften grid right angles by at most an eighth cell per axis, never bridging
 // across a cutout. Every planar triangle must retain its orientation.
 for(const [k,list] of neighbors){if(list.length!==2)continue;const x=k%(w+1),y=Math.floor(k/(w+1)),p=rawCorner(x,y),a=rawCorner(...list[0]),b=rawCorner(...list[1]);smoothed.set(k,p.map((v,i)=>v*.75+(a[i]+b[i])*.125));}
 if(cells.some(({corners})=>{const [a,b,c,d]=corners.map(v=>corner(...v));return cross2(a,b,c)<=EPS||cross2(a,c,d)<=EPS;}))smoothed.clear();
 if(own(mask,"guides")){
  check(Array.isArray(mask.guides)&&mask.guides.length===topology.holes+1&&mask.guides.length<=8&&mask.guides.every(loop=>Array.isArray(loop)&&int(loop.length,3,48)&&loop.every(q=>Array.isArray(q)&&q.length===2&&q.every(v=>finite(v,0,1)))),"Invalid source contour guides");
  const segments=mask.guides.flatMap(loop=>loop.map((q,i)=>[q,loop[(i+1)%loop.length]].map(([x,y])=>[min[0]+x*(max[0]-min[0]),min[1]+y*(max[1]-min[1])])));
  const saved=new Map(smoothed);for(const [k] of neighbors){const x=k%(w+1),y=Math.floor(k/(w+1)),p=rawCorner(x,y);let best=null,d=Infinity;
   for(const [a,b] of segments){const e=sub(b,a),den=dot(e,e);if(den<=EPS)continue;const t=Math.max(0,Math.min(1,dot(sub(p,a),e)/den)),q=a.map((v,i)=>v+e[i]*t),distance=mag(sub(p,q));if(distance<d){best=q;d=distance;}}
   if(best){const delta=sub(best,p),factor=Math.min(1,.30/Math.max(Math.abs(delta[0])/sx,Math.abs(delta[1])/sz,1e-12));smoothed.set(k,p.map((v,i)=>v+factor*delta[i]));}
  }
  // Local displacement is strictly below one third of a cell per axis and
  // all triangles retain orientation; otherwise keep the old safe rim.
  if(cells.some(({corners})=>{const [a,b,c,d]=corners.map(v=>corner(...v));return cross2(a,b,c)<=EPS||cross2(a,c,d)<=EPS;})){smoothed.clear();for(const [k,v] of saved)smoothed.set(k,v);}
 }
 const boundarySegments=boundary.map(([a,b])=>[corner(...a),corner(...b)]);
 const distances=new Map();for(const {corners} of cells)for(const [x,y] of corners){const k=key(x,y);if(distances.has(k))continue;const p=corner(x,y);let d=Infinity;for(const [a,b] of boundarySegments){const e=sub(b,a),t=Math.max(0,Math.min(1,dot(sub(p,a),e)/dot(e,e)));d=Math.min(d,mag(sub(p,a.map((v,i)=>v+t*e[i]))));}distances.set(k,d);}
 const peak=Math.max(...distances.values(),Math.min(sx,sz)*.5),positions=[],faces=[],vertices=new Map();
 const get=(x,y)=>{const k=key(x,y);if(vertices.has(k))return vertices.get(k);const [a,b]=corner(x,y),height=depth/2*(.12+.88*Math.sqrt(Math.min(1,distances.get(k)/peak))),id=positions.push([a,height,-b])-1;positions.push([a,-height,-b]);vertices.set(k,id);return id;};
 for(const {corners,outside} of cells){const ids=corners.map(p=>get(...p)),[a,b,c,d]=ids;faces.push([a,b,c],[a,c,d],[a+1,c+1,b+1],[a+1,d+1,c+1]);for(let i=0;i<4;i++)if(outside[i]){const u=ids[i],v=ids[(i+1)%4];faces.push([v,u,u+1],[v,u+1,v+1]);}}
 check(positions.length<=MAX_VERTICES&&faces.length<=MAX_FACES,"Perforated mesh budget");const mesh=orient({positions,faces});return mesh;
}
const artworkFamily="artwork-extrusion";
const reliefFamily="artwork-relief";
const revolutionFamily="artwork-revolution";
const loftFamily="artwork-loft",roundFamily="artwork-rounded-volume",inflateFamily="artwork-inflated-volume",axialFamily="artwork-axial-volume";
const geometryFamily=f=>semanticSolidFamily(f)||f===axialFamily||f===inflateFamily||f===roundFamily||f===loftFamily||f===artworkFamily||f===reliefFamily||f===revolutionFamily||own(paramDefs,f);
function fields(o,keys){return o&&typeof o==='object'&&!Array.isArray(o)&&Object.getPrototypeOf(o)===Object.prototype&&Reflect.ownKeys(o).length===keys.length&&keys.every(k=>own(o,k)&&Object.getOwnPropertyDescriptor(o,k)?.get===undefined&&Object.getOwnPropertyDescriptor(o,k)?.set===undefined);}
function validColorField(f){return fields(f,["grid","rgb"])&&int(f.grid,2,16)&&typeof f.rgb==="string"&&f.rgb.length===f.grid*f.grid*6&&/^[a-f0-9]+$/i.test(f.rgb);}
function colorFields(p,keys){return fields(p,keys)||(fields(p,[...keys,"colorField"])&&validColorField(p.colorField));}
// Artist-selected front/back redistribution and optional tone-modulated front
// relief. The planar coordinates, indexed connectivity, seam and back profile
// are preserved. Tone is a local sculpt guide, never recovered depth.
function validSculptSurface(surface){
 if(!surface||!finite(surface.frontShare,.15,.85)||!finite(surface.relief,-1,1))return false;
 const keys=["frontShare","relief",...(own(surface,"heightField")?["heightField"]:[]),...(own(surface,"thicknessProfile")?["thicknessProfile"]:[])];
 if(!fields(surface,keys))return false;
 const profile=surface.thicknessProfile;if(own(surface,"thicknessProfile")&&(!fields(profile,["axis","weights"])||!["horizontal","vertical"].includes(profile.axis)||!Array.isArray(profile.weights)||profile.weights.length!==5||profile.weights.some(x=>!finite(x,.25,2))))return false;
 if(!own(surface,"heightField"))return surface.relief===0;
 const h=surface.heightField;return fields(h,["grid","gray"])&&int(h.grid,2,16)&&typeof h.gray==="string"&&h.gray.length===h.grid*h.grid*2&&/^[a-f0-9]+$/i.test(h.gray);
}
function inflatedFields(p){
 const keys=["profile","depth","subdivisions",...(own(p??{},"mask")?["mask"]:[]),...(own(p??{},"surface")?["surface"]:[])];
 const {projectedField,...rest}=p??{};
 return colorFields(rest,keys)&&(!own(p,"surface")||validSculptSurface(p.surface))&&(!own(p,"projectedField")||validProjectedTexture(projectedField));
}
function axialTextureFields(p){
 const {projectedField,...rest}=p??{};
 return colorFields(rest,["profile","depth","segments"])&&(!own(p,"projectedField")||validProjectedTexture(projectedField));
}
// The native axial volume is an explicit, bounded symmetry assumption. It
// checks every source vertex interval in artworkRevolutionRecipe; rotated or
// separated asymmetric outlines are refused rather than inventing a back.
// X/Z remain the exact illustration plane, local Y is generated thickness.
export function artworkAxialMesh(profile,depth,segments=48,{signal}={}){
 const points=normalizeProfile(profile,{signal}),ends=[0,1].map(k=>[Math.min(...points.map(p=>p[k])),Math.max(...points.map(p=>p[k]))]),spanX=ends[0][1]-ends[0][0],spanY=ends[1][1]-ends[1][0],cx=(ends[0][0]+ends[0][1])/2,cy=(ends[1][0]+ends[1][1])/2;
 check(finite(depth,.001,1)&&int(segments,12,64)&&spanX>1e-6&&spanY>=.02,"Axial volume requires a usable vertical symmetric source.");
 const d=points.map(([x,y],i)=>(i?"L":"M")+x+" "+y).join(" ")+" Z",radial=artworkRevolutionRecipe({d,matrix:[1,0,0,1,0,0]},{height:spanY,segments,material:[.5,.5,.5,1]});
 const mesh=revolveProfile(radial.parameters.profile,segments,{signal});
 mesh.positions=mesh.positions.map(([x,y,z])=>[x+cx,-z*depth/spanX,y-cy]);
 return mesh;
}
function sculptFrontSurface(mesh,profile,surface){
 const field=surface.heightField,min=[0,1].map(i=>Math.min(...profile.map(p=>p[i]))),max=[0,1].map(i=>Math.max(...profile.map(p=>p[i]))),grid=field?.grid||0,
 values=grid?field.gray.match(/../g).map(s=>parseInt(s,16)/255):[];
 const tone=(x,z)=>{if(!grid)return .5;const u=Math.max(0,Math.min(grid-1,(x-min[0])/(max[0]-min[0])*(grid-1))),v=Math.max(0,Math.min(grid-1,(-z-min[1])/(max[1]-min[1])*(grid-1))),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=Math.min(grid-1,i+1),l=Math.min(grid-1,j+1);return (1-b)*((1-a)*values[j*grid+i]+a*values[j*grid+k])+b*((1-a)*values[l*grid+i]+a*values[l*grid+k]);};
 const thickness=(x,z)=>{const p=surface.thicknessProfile;if(!p)return 1;const k=p.axis==="horizontal"?0:1,q=k===0?x:-z,t=Math.max(0,Math.min(1,(q-min[k])/(max[k]-min[k])))*4,i=Math.min(3,Math.floor(t)),f=t-i,e=f*f*(3-2*f);return p.weights[i]+(p.weights[i+1]-p.weights[i])*e;};
 // Positive, continuous artist-defined thickness modulation. X/Z positions,
 // seam, cutout topology, UV registration, and front/back correspondence
 // are preserved; both surfaces are shaped in their existing local frame.
 mesh.positions=mesh.positions.map(([x,y,z])=>[x,y*(y>0?2*surface.frontShare*(1+.5*surface.relief*(2*tone(x,z)-1)):2*(1-surface.frontShare))*thickness(x,z),z]);
}
function geometryProvenance(recipe){
 const f=recipe?.family,p=recipe?.parameters;
 return f===inflateFamily?(p?.surface?(p.mask&&!p.mask.kind?"perforated-artist-tone-sculpted-volume":"artist-tone-sculpted-inflated-silhouette"):p?.mask?(p.mask.kind==="solid"?"guided-silhouette-distance-field-volume":"perforated-mask-distance-field-volume"):"contour-distance-field-inflated-silhouette"):f===axialFamily?"axial-volume-under-validated-source-symmetry-assumption":f===roundFamily?"symmetrically-rounded-from-artist-selected-silhouette":f===loftFamily?"lofted-between-artist-selected-radial-sections":f===artworkFamily?"extruded-from-planar-outline":f===reliefFamily?"lofted-from-planar-outline":f===revolutionFamily?"revolved-under-axial-symmetry":"procedurally-constructed-not-recovered";
}
function paintGeometryField(mesh,recipe){
 const f=recipe.parameters.colorField;if(!f)return;
 const profile=recipe.parameters.profile,min=[0,1].map(i=>Math.min(...profile.map(p=>p[i]))),max=[0,1].map(i=>Math.max(...profile.map(p=>p[i]))),cells=f.rgb.match(/.{6}/g).map(s=>[0,2,4].map(i=>parseInt(s.slice(i,i+2),16)/255));
 check(max[0]>min[0]&&max[1]>min[1],"Invalid color projection extents");
 mesh.vertexColors=mesh.positions.map(([x,y,z])=>{const u=Math.max(0,Math.min(f.grid-1,(x-min[0])/(max[0]-min[0])*(f.grid-1))),v=Math.max(0,Math.min(f.grid-1,(-z-min[1])/(max[1]-min[1])*(f.grid-1))),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=Math.min(f.grid-1,i+1),l=Math.min(f.grid-1,j+1);return [0,1,2].map(c=>(1-b)*((1-a)*cells[j*f.grid+i][c]+a*cells[j*f.grid+k][c])+b*((1-a)*cells[l*f.grid+i][c]+a*cells[l*f.grid+k][c]));});
}
// The preview uses averaged sRGB vertex samples. glTF exports all per-vertex
// samples in linear color; no claim of full texture or unseen surface recovery.
export function geometryFaceColor(asset,face){const colors=asset.mesh.vertexColors;if(!colors)return asset.recipe.material;return [0,1,2].map(c=>face.reduce((sum,i)=>sum+colors[i][c],0)/face.length).concat(1);}
export function evaluateRecipe(input,{signal,diagnostics,revision=null,parent=null}={}){const token=safe(()=>diagnostics?.begin('recipe.evaluate',{revision,parent}));let child=null;try{abort(signal);check(fields(input,['version','id','family','parameters','material'])&&input.version===1&&typeof input.id==='string'&&/^[a-z][a-z0-9-]{0,39}$/.test(input.id)&&geometryFamily(input.family),'Invalid geometry recipe');const defs=paramDefs[input.family],p=input.parameters;check(semanticSolidFamily(input.family)?semanticSolidParameters(input.family,p):input.family===axialFamily?axialTextureFields(p)&&finite(p.depth,.001,1)&&int(p.segments,12,64):input.family===inflateFamily?inflatedFields(p)&&finite(p.depth,.001,1)&&int(p.subdivisions,2,3):input.family===roundFamily?colorFields(p,["profile","depth","rings"])&&finite(p.depth,.001,1)&&int(p.rings,3,15)&&p.rings%2===1:input.family===loftFamily?fields(p,["lower","upper","width","height","levels"])&&validSections(p.lower,p.upper)&&finite(p.width,.01,4)&&finite(p.height,.01,4)&&int(p.levels,2,16):input.family===artworkFamily?fields(p,['profile','depth'])&&finite(p.depth,.001,1):input.family===reliefFamily?fields(p,['profile','depth','taper'])&&finite(p.depth,.001,1)&&finite(p.taper,.5,1):input.family===revolutionFamily?fields(p,["profile","segments"])&&int(p.segments,12,96):fields(p,Object.keys(defs))&&Object.entries(defs).every(([k,[lo,hi,type]])=>type==='int'?int(p[k],lo,hi):finite(p[k],lo,hi)),'Invalid recipe parameters');check(Array.isArray(input.material)&&input.material.length===4&&input.material.every(x=>finite(x,0,1))&&input.material[3]===1,'Only opaque RGBA material supported');child=safe(()=>diagnostics?.begin('geometry.build',{revision,parent:token??parent}));let mesh;
 switch(input.family){
 case "semantic-panel":case "semantic-dome":case "semantic-ellipsoid":case "semantic-open-box":case "semantic-box-band":case "semantic-vault":case "semantic-icosahedron":case "semantic-block":case "semantic-crystal":case "semantic-crest":case "semantic-star":case "semantic-leaf":case "semantic-fin":case "semantic-elytron":mesh=orient(semanticSolidMesh(input.family,p,input.material,(profile,depth)=>extrudeProfile(profile,depth,{signal}),(profile,levels)=>loftProfile(profile,levels,{signal})));break;
 case axialFamily:mesh=artworkAxialMesh(p.profile,p.depth,p.segments,{signal});break;
 case inflateFamily:mesh=own(p,"mask")?inflatedMaskProfile(p.profile,p.mask,p.depth,p.subdivisions,signal):inflatedProfile(p.profile,p.depth,p.subdivisions,{signal});if(p.surface)sculptFrontSurface(mesh,p.profile,p.surface);break;
 case roundFamily:{const levels=Array.from({length:p.rings},(_,i)=>{const theta=-Math.PI/2+Math.PI*i/(p.rings-1);return [Math.sin(theta)*p.depth/2,Math.max(.04,Math.cos(theta))];});mesh=loftProfile(p.profile,levels,{signal});break;}
 case loftFamily:mesh=sectionLoft(p,{signal});break;
 case artworkFamily:mesh=extrudeProfile(p.profile,p.depth,{signal});break;
 case revolutionFamily:mesh=revolveProfile(p.profile,p.segments,{signal});break;
 case reliefFamily:mesh=loftProfile(p.profile,[[-p.depth/2,1],[-p.depth*.15,1],[p.depth/2,p.taper]],{signal});break;
 case 'plate':{const x=p.width/2,z=p.length/2,c=Math.min(x,z)*p.chamfer,profile=[[-x+c,-z],[x-c,-z],[x,-z+c],[x,z-c],[x-c,z],[-x+c,z],[-x,z-c],[-x,-z+c]];if(p.bevel===0)mesh=extrudeProfile(profile,p.depth,{signal});else{const a=p.depth/2,h=p.depth*p.bevel;mesh=loftProfile(profile,[[-a,1-p.bevel],[-a+h,1],[a-h,1],[a,1-p.bevel]],{signal});}break;}
 case 'gear':{const profile=Array.from({length:p.teeth*4},(_,i)=>{const t=TAU*i/(p.teeth*4),r=p.radius*([1,2].includes(i%4)?1:p.root);return [r*Math.cos(t),r*Math.sin(t)];});mesh=extrudeProfile(profile,p.depth,{signal});break;}
 case 'crystal':{const profile=Array.from({length:p.sides},(_,i)=>[p.radius*Math.cos(TAU*i/p.sides),p.radius*Math.sin(TAU*i/p.sides)]),h=p.height/2;mesh=loftProfile(profile,[[-h,p.tip],[-h*.55,1],[h*.35,1],[h,p.tip]],{signal});break;}
 case 'cylinder':mesh=revolveProfile([[0,-p.height/2],[p.radius,-p.height/2],[p.radius,p.height/2],[0,p.height/2]],p.segments,{signal});break;
 case 'torus':check(p.tube<p.radius*.8,'Torus tube must be smaller than major radius');mesh=revolveProfile(Array.from({length:p.profileSegments},(_,i)=>[p.radius+p.tube*Math.cos(TAU*i/p.profileSegments),p.tube*Math.sin(TAU*i/p.profileSegments)]),p.segments,{signal});break;
 case 'vessel':check(p.wall<Math.min(p.radius*.8,p.height*.8),'Vessel wall must fit');mesh=revolveProfile([[0,0],[p.radius,0],[p.radius,p.height],[p.radius-p.wall,p.height],[p.radius-p.wall,p.wall],[0,p.wall]],p.segments,{signal});break;
 }
 if(child)safe(()=>diagnostics?.finish(child,{metrics:{vertexCount:mesh.positions.length,faceCount:mesh.faces.length}}));child=null;
 const val=safe(()=>diagnostics?.begin('geometry.validate',{revision,parent:token??parent}));let report;try{report=validateMesh(mesh,{signal});if(val)safe(()=>diagnostics?.record(val,{kind:'validation',severity:'DEBUG',code:report.valid?'OK':'VALIDATION_FAILED',metrics:{vertexCount:report.vertexCount,faceCount:report.faceCount,boundaryEdgeCount:report.boundaryEdgeCount,nonManifoldEdgeCount:report.nonManifoldEdgeCount,degenerateFaceCount:report.degenerateFaceCount,validationCount:1}}));check(report.valid,'Solid validation failed');if(input.family===inflateFamily&&p.mask)check(report.euler===2-2*regionMaskTopology(p.mask).holes,'Perforated solid topology mismatch');if(val)safe(()=>diagnostics?.finish(val));}catch(e){if(val)safe(()=>diagnostics?.finish(val,{status:e.name==='AbortError'?'cancelled':'failed',code:e.name==='AbortError'?'CANCELLED':'VALIDATION_FAILED'}));throw e;}
 const recipe=JSON.parse(JSON.stringify(input));if(recipe.parameters.colorField)paintGeometryField(mesh,recipe);if(recipe.parameters.projectedField){const f=recipe.parameters.projectedField,profile=recipe.parameters.profile,min=[0,1].map(i=>Math.min(...profile.map(p=>p[i]))),max=[0,1].map(i=>Math.max(...profile.map(p=>p[i])));mesh.vertexUVs=mesh.positions.map(([x,y,z])=>[x,-z].map((v,i)=>Math.max(0,Math.min(1,(v-min[i])/(max[i]-min[i])))));mesh.faceTextures=mesh.faces.map(()=>f);}const out={format:'inklith-geometry-research',version:1,units:'metres',coordinateSystem:'right-handed-y-up',recipe,mesh,report,pivot:[0,0,0],attachments:[{id:'base',position:[0,report.bounds[1][0],0]},{id:'top',position:[0,report.bounds[1][1],0]}],provenance:geometryProvenance(recipe)};if(token)safe(()=>diagnostics?.finish(token,{metrics:{vertexCount:report.vertexCount,faceCount:report.faceCount,validationCount:1}}));return out;
 }catch(e){const status=e.name==='AbortError'?'cancelled':e instanceof RangeError?'rejected':'failed',code=status==='cancelled'?'CANCELLED':status==='rejected'?'INVALID_INPUT':'INTERNAL';if(child)safe(()=>diagnostics?.finish(child,{status,code}));if(token)safe(()=>diagnostics?.finish(token,{status,code}));throw e;}}
export function supportedFamilies(){return Object.keys(paramDefs);}
// Area-weighted normals for deliberately rounded surfaces. Flat face
// normals remain authoritative for mechanical and planar constructions.
export function vertexNormals(positions,faces){
 const normals=positions.map(()=>[0,0,0]);
 for(const [i,j,k] of faces){const n=cross(sub(positions[j],positions[i]),sub(positions[k],positions[i]));for(const a of [i,j,k])for(let c=0;c<3;c++)normals[a][c]+=n[c];}
 return normals.map(n=>{const m=mag(n);return m>1e-12?n.map(v=>v/m):[0,1,0];});
}
// Self-contained glTF 2.0 GLB export. Flat triangle normals + disjoint per-triangle UV tiles.
// Intentional seam expansion for render attributes; editable topology stays indexed in source JSON.
// A bounded embedded PNG retains per-pixel color independently of triangulation.
function projectedPNG(field){
 const {width:w,height:h,rgb}=decodeProjectedTexture(field),raw=new Uint8Array(h*(1+w*3));for(let y=0;y<h;y++)raw.set(rgb.subarray(y*w*3,(y+1)*w*3),y*(1+w*3)+1);
 const be=n=>[(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255],crc=bytes=>{let v=0xffffffff;for(const b of bytes){v^=b;for(let i=0;i<8;i++)v=(v>>>1)^((v&1)?0xedb88320:0);}return (v^0xffffffff)>>>0;};
 const chunk=(type,data)=>{const b=[...type].map(c=>c.charCodeAt(0)).concat([...data]);return [...be(data.length),...b,...be(crc(b))];};
 let a=1,b=0;for(const v of raw){a=(a+v)%65521;b=(b+a)%65521;}
 const z=[0x78,1];for(let i=0;i<raw.length;i+=65535){const len=Math.min(65535,raw.length-i);z.push(i+len===raw.length?1:0,len&255,len>>>8,(~len)&255,((~len)>>>8)&255);for(let j=i;j<i+len;j+=8192)z.push(...raw.subarray(j,Math.min(i+len,j+8192)));}z.push(...be((b<<16)|a));
 return new Uint8Array([137,80,78,71,13,10,26,10,...chunk("IHDR",[...be(w),...be(h),8,2,0,0,0]),...chunk("IDAT",z),...chunk("IEND",[])]);
}
export function exportGLB(asset,{signal,diagnostics,revision=null,parent=null}={}){const token=safe(()=>diagnostics?.begin('geometry.export',{revision,parent}));try{abort(signal);check(asset?.format==='inklith-geometry-research'&&asset.version===1&&asset.units==='metres'&&asset.coordinateSystem==='right-handed-y-up'&&asset.provenance===geometryProvenance(asset.recipe),'Invalid asset contract');const report=validateMesh(asset.mesh,{signal});check(report.valid&&geometryFamily(asset.recipe?.family)&&asset.recipe?.material?.length===4&&asset.recipe.material.every(x=>finite(x,0,1))&&asset.recipe.material[3]===1&&typeof asset.recipe.id==='string'&&/^[a-z][a-z0-9-]{0,39}$/.test(asset.recipe.id),'Invalid export asset');const pivot=asset.pivot,anchors=asset.attachments;check(Array.isArray(pivot)&&pivot.length===3&&pivot.every(x=>finite(x,-2000,2000))&&Array.isArray(anchors)&&anchors.length===2&&anchors.every((a,i)=>fields(a,['id','position'])&&a.id===(i===0?'base':'top')&&Array.isArray(a.position)&&a.position.length===3&&a.position.every(x=>finite(x,-2000,2000))),'Invalid attachment contract');const p=asset.mesh.positions,f=asset.mesh.faces,smooth=([roundFamily,inflateFamily,axialFamily].includes(asset.recipe.family)||smoothSemanticFamily(asset.recipe.family)||asset.mesh.smooth===true)?vertexNormals(p,f):null,positions=[],normals=[],uv=[],colors=[],projection=asset.recipe.parameters?.projectedField,vertexColors=projection?null:asset.mesh.vertexColors,grid=Math.ceil(Math.sqrt(f.length)),pad=.08;if(vertexColors)check(Array.isArray(vertexColors)&&vertexColors.length===p.length&&vertexColors.every(c=>Array.isArray(c)&&c.length===3&&c.every(v=>finite(v,0,1))),"Invalid vertex colors");for(let i=0;i<f.length;i++){if(i%64===0)abort(signal);const a=f[i].map(j=>p[j]),n=cross(sub(a[1],a[0]),sub(a[2],a[0])),m=mag(n);let col=i%grid,row=Math.floor(i/grid);for(let j=0;j<3;j++){positions.push(...a[j]);normals.push(...(smooth?smooth[f[i][j]]:n.map(x=>x/m)));const q=[[pad,pad],[1-pad,pad],[pad,1-pad]][j];if(projection)uv.push(...asset.mesh.vertexUVs[f[i][j]]);else uv.push((col+q[0])/grid,(row+q[1])/grid);if(vertexColors)colors.push(...vertexColors[f[i][j]].map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4));}}
 const arrays=[positions,normals,uv,...(vertexColors?[colors]:[])].map(a=>new Float32Array(a)),views=[];let byteLength=0;for(let a of arrays){views.push({buffer:0,byteOffset:byteLength,byteLength:a.byteLength,target:34962});byteLength+=a.byteLength;}const count=positions.length/3,png=projection?projectedPNG(projection):null;let pngOffset=byteLength;if(png)byteLength+=Math.ceil(png.length/4)*4;const bin=new Uint8Array(byteLength);if(png)bin.set(png,pngOffset);for(let i=0;i<arrays.length;i++){const a=arrays[i],dv=new DataView(bin.buffer);for(let j=0;j<a.length;j++)dv.setFloat32(views[i].byteOffset+j*4,a[j],true);}
 const g={asset:{version:'2.0',generator:'INKLITH GC-01-P'},scene:0,scenes:[{nodes:[0]}],nodes:[{name:asset.recipe.id,mesh:0,extras:{semanticId:asset.recipe.id,constructionFamily:asset.recipe.family,pivot:asset.pivot,attachments:asset.attachments,provenance:asset.provenance}}],meshes:[{name:asset.recipe.id,primitives:[{attributes:{POSITION:0,NORMAL:1,TEXCOORD_0:2},material:0,mode:4}]}],materials:[{pbrMetallicRoughness:{baseColorFactor:vertexColors?[1,1,1,1]:asset.recipe.material,metallicFactor:vertexColors?0:.15,roughnessFactor:.55}}],buffers:[{byteLength}],bufferViews:views,accessors:[{bufferView:0,componentType:5126,count,type:'VEC3',min:report.bounds.map(b=>b[0]),max:report.bounds.map(b=>b[1])},{bufferView:1,componentType:5126,count,type:'VEC3'},{bufferView:2,componentType:5126,count,type:'VEC2'}]};
 if(png){const index=views.length;views.push({buffer:0,byteOffset:pngOffset,byteLength:png.length});g.images=[{mimeType:"image/png",bufferView:index}];g.textures=[{source:0,sampler:0}];g.samplers=[{wrapS:33071,wrapT:33071,magFilter:9729,minFilter:9729}];Object.assign(g.materials[0].pbrMetallicRoughness,{baseColorFactor:[1,1,1,1],baseColorTexture:{index:0},metallicFactor:0});g.nodes[0].extras.colorProvenance="source-region texture projection on assumed volume; reverse is not recovered";}
 if(asset.recipe.parameters?.surface)g.nodes[0].extras.sculptProvenance="artist-selected front/back profile and optional local tone relief; not measured or inferred depth";
 if(vertexColors){g.meshes[0].primitives[0].attributes.COLOR_0=3;g.accessors.push({bufferView:3,componentType:5126,count,type:"VEC3"});g.nodes[0].extras.colorProvenance=semanticSolidFamily(asset.recipe.family)?"procedural material palette on constructed native geometry":asset.recipe.parameters?.colorField?(asset.recipe.parameters?.surface?"source-region planar vertex color projection; same projection on unknown reverse":"source-region planar vertex color projection; symmetric unknown back"):"artist-editable native vertex material field; interpreted surface, not recovered hidden color";}
 // Bounds must describe Float32 values actually written, not the double source.
 const fp=arrays[0];g.accessors[0].min=[Infinity,Infinity,Infinity];g.accessors[0].max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<fp.length;i++){const k=i%3;g.accessors[0].min[k]=Math.min(g.accessors[0].min[k],fp[i]);g.accessors[0].max[k]=Math.max(g.accessors[0].max[k],fp[i]);}
 const j=new TextEncoder().encode(JSON.stringify(g)),jlen=Math.ceil(j.length/4)*4,total=12+8+jlen+8+byteLength,out=new Uint8Array(total),dv=new DataView(out.buffer);dv.setUint32(0,0x46546c67,true);dv.setUint32(4,2,true);dv.setUint32(8,total,true);dv.setUint32(12,jlen,true);dv.setUint32(16,0x4e4f534a,true);out.fill(32,20,20+jlen);out.set(j,20);dv.setUint32(20+jlen,byteLength,true);dv.setUint32(24+jlen,0x004e4942,true);out.set(bin,28+jlen);if(token)safe(()=>diagnostics?.finish(token,{metrics:{vertexCount:report.vertexCount,faceCount:report.faceCount,byteCount:out.byteLength,validationCount:1}}));return out;
 }catch(e){const status=e.name==='AbortError'?'cancelled':e instanceof RangeError?'rejected':'failed',code=status==='cancelled'?'CANCELLED':status==='rejected'?'INVALID_INPUT':'INTERNAL';if(token)safe(()=>diagnostics?.finish(token,{status,code}));throw e;}}
