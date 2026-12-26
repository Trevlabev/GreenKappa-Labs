// Affine transforms in artboard coordinates; SVG matrix convention [a,b,c,d,e,f].
export const IDENTITY=[1,0,0,1,0,0];
export function multiply(A,B){return [A[0]*B[0]+A[2]*B[1],A[1]*B[0]+A[3]*B[1],A[0]*B[2]+A[2]*B[3],A[1]*B[2]+A[3]*B[3],A[0]*B[4]+A[2]*B[5]+A[4],A[1]*B[4]+A[3]*B[5]+A[5]];}
export function inverse(m){const [a,b,c,d,e,f]=m,k=a*d-b*c;if(!Number.isFinite(k)||Math.abs(k)<1e-12)throw Error("Singular transform");return [d/k,-b/k,-c/k,a/k,(c*f-d*e)/k,(b*e-a*f)/k];}
export function apply(m,p){return {x:m[0]*p.x+m[2]*p.y+m[4],y:m[1]*p.x+m[3]*p.y+m[5]};}
export const translation=(x,y)=>[1,0,0,1,x,y];
export function about(m,p){return multiply(translation(p.x,p.y),multiply(m,translation(-p.x,-p.y)));}
export function bounds(points){if(!points.length)return null;const x=Math.min(...points.map(p=>p.x)),y=Math.min(...points.map(p=>p.y)),right=Math.max(...points.map(p=>p.x)),bottom=Math.max(...points.map(p=>p.y));return {x,y,width:right-x,height:bottom-y};}
export function corners(b){return [{x:b.x,y:b.y},{x:b.x+b.width,y:b.y},{x:b.x+b.width,y:b.y+b.height},{x:b.x,y:b.y+b.height}];}
export function transformInParent(rootDelta,parent,local){return multiply(inverse(parent),multiply(rootDelta,multiply(parent,local)));}
const clampScale=n=>Math.max(.01,Math.min(100,n));
export function gestureMatrix(kind,start,current,b,options={}){
 const snap=options.snap||0,grid=n=>snap?Math.round(n/snap)*snap:n;
 if(kind==="move")return translation(grid(current.x-start.x),grid(current.y-start.y));
 const center={x:b.x+b.width/2,y:b.y+b.height/2};
 if(kind==="rotate"){const a=Math.atan2(start.y-center.y,start.x-center.x),c=Math.atan2(current.y-center.y,current.x-center.x);let d=c-a;if(options.angleSnap){const step=Number.isFinite(options.angleStep)&&options.angleStep>0&&options.angleStep<=90?options.angleStep:15,rad=step*Math.PI/180;d=Math.round(d/rad)*rad;}return about([Math.cos(d),Math.sin(d),-Math.sin(d),Math.cos(d),0,0],center);}
 if(!/^(n|s|e|w|ne|nw|se|sw)$/.test(kind))throw Error("Invalid handle");
 const east=kind.includes("e"),west=kind.includes("w"),north=kind.includes("n"),south=kind.includes("s"),horizontal=east||west,vertical=north||south;
 const pivot=options.center?center:{x:east?b.x:west?b.x+b.width:center.x,y:south?b.y:north?b.y+b.height:center.y};
 // The hit area is deliberately bigger than the visual handle. Measure
 // displacement from the actual grab, but divide by the true edge-to-pivot
 // span; otherwise grabbing the inner/outer edge makes the artwork outrun
 // or lag behind the pointer. Center scaling still uses a half-span.
 const spanX=(east?1:-1)*b.width/(options.center?2:1),spanY=(south?1:-1)*b.height/(options.center?2:1);
 const x=horizontal?clampScale(1+grid(current.x-start.x)/(spanX||(!west?1:-1))):1,y=vertical?clampScale(1+grid(current.y-start.y)/(spanY||(!north?1:-1))):1;
 let sx=x,sy=y;if(options.lock&&horizontal&&vertical){const v=Math.abs(x-1)>=Math.abs(y-1)?x:y;sx=sy=v;}else if(options.lock){sx=sy=horizontal?x:y;}
 return about([sx,0,0,sy,0,0],pivot);
}
// Metrics describe the current gesture delta, not accumulated object transforms.
export function transformFeedback(kind,m){
 if(!Array.isArray(m)||m.length!==6||!m.every(Number.isFinite))throw Error("Invalid transform feedback matrix");
 if(kind==="move")return {kind,dx:m[4],dy:m[5]};
 if(kind==="rotate")return {kind,degrees:normalizeViewAngle(Math.atan2(m[1],m[0])*180/Math.PI)};
 return {kind:"scale",xPercent:Math.hypot(m[0],m[1])*100,yPercent:Math.hypot(m[2],m[3])*100};
}
export function transformHandleRadius(width,height,scale,coarse=false){
 if(![width,height,scale].every(Number.isFinite)||width<0||height<0||scale<=0)throw Error("Invalid handle geometry");
 // Cap overlapping adjacent hit areas, retaining a small usable minimum for tiny selections.
 const spacing=Math.min(width,height)*scale/2;
 return Math.min(coarse?22:12.5,Math.max(3,spacing*.46))/scale;
}
export function svgMatrix(m){if(m.length!==6||!m.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e9))throw Error("Transform outside supported range");return "matrix("+m.map(n=>Number(n.toFixed(9))).join(" ")+")";}
// Object-area selection deliberately tests source bounding-box centers, not pixel masks.
export function objectAreaContains(kind,points,b){
 if(!Array.isArray(points)||points.length<2||!points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y))||!b||![b.x,b.y,b.width,b.height].every(Number.isFinite))return false;
 const p={x:b.x+b.width/2,y:b.y+b.height/2},r=bounds(kind==="lasso"?points:[points[0],points.at(-1)]);
 if(kind==="rectangle")return p.x>=r.x&&p.x<=r.x+r.width&&p.y>=r.y&&p.y<=r.y+r.height;
 if(kind==="ellipse")return r.width>0&&r.height>0&&((p.x-r.x-r.width/2)/(r.width/2))**2+((p.y-r.y-r.height/2)/(r.height/2))**2<=1;
 if(kind!=="lasso"||points.length<3)return false;
 let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],c=points[j];if((a.y>p.y)!==(c.y>p.y)&&p.x<(c.x-a.x)*(p.y-a.y)/(c.y-a.y)+a.x)inside=!inside;}return inside;
}
export function combineObjectSelection(prior,hits,op){
 const result=new Set(op==="replace"?[]:prior);
 for(const id of hits)if(op==="remove")result.delete(id);else result.add(id);return [...result];
}
export function toolbarTransformMatrix(kind,b,viewBox){
 if(!b||![b.x,b.y,b.width,b.height].every(Number.isFinite)||b.width<0||b.height<0)throw Error("Invalid selection bounds");
 const pivot={x:b.x+b.width/2,y:b.y+b.height/2};
 if(kind==="flip-x"||kind==="flip-y")return flipMatrix(b,kind==="flip-x"?"x":"y");
 if(kind==="rotate45"){const a=Math.PI/4;return about([Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0],pivot);}
 if(kind==="fit"){
  if(!Array.isArray(viewBox)||viewBox.length!==4||!viewBox.every(Number.isFinite)||viewBox[2]<=0||viewBox[3]<=0||Math.max(b.width,b.height)<=0)throw Error("Cannot fit this selection.");
  const [x,y,w,h]=viewBox,s=Math.min(b.width?w/b.width:Infinity,b.height?h/b.height:Infinity);if(!Number.isFinite(s)||s<.0001||s>1000)throw Error("Fit scale outside supported range.");
  return multiply(translation(x+w/2,y+h/2),multiply([s,0,0,s,0,0],translation(-pivot.x,-pivot.y)));
 }
 throw Error("Unknown transform command");
}
// Precision is an affine edit in artboard coordinates, not a raster
// resample or a projective/perspective warp. Every caller uses this same
// delta with transformInParent and the existing selection/history contract.
export function precisionTransformMatrix(kind,b,options={}){
 if(!b||![b.x,b.y,b.width,b.height].every(Number.isFinite)||b.width<0||b.height<0)throw Error("Invalid selection bounds");
 const number=(value,min,max,label)=>{if(!Number.isFinite(value)||value<min||value>max)throw Error(label+" outside supported range");return value;};
 if(kind==="position")return translation(number(options.x,-1e8,1e8,"X")-b.x,number(options.y,-1e8,1e8,"Y")-b.y);
 const anchor=options.anchor??"center";
 const pivots={"center":{x:b.x+b.width/2,y:b.y+b.height/2},"top-left":{x:b.x,y:b.y},"bottom-right":{x:b.x+b.width,y:b.y+b.height}};
 if(!Object.hasOwn(pivots,anchor))throw Error("Invalid transform anchor");
 const pivot=pivots[anchor];
 if(kind==="size"){
  if(!(b.width>0&&b.height>0))throw Error("Choose a selection with nonzero width and height");
  const sx=number(options.width/b.width,.01,100,"Width scale"),sy=options.uniform?sx:number(options.height/b.height,.01,100,"Height scale");
  return about([sx,0,0,sy,0,0],pivot);
 }
 if(kind==="rotate"){
  const a=number(options.degrees,-360,360,"Rotation")*Math.PI/180;
  return about([Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0],pivot);
 }
 if(kind==="shear-x"||kind==="shear-y"){
  const a=Math.tan(number(options.degrees,-75,75,"Shear")*Math.PI/180);
  return about(kind==="shear-x"?[1,0,a,1,0,0]:[1,a,0,1,0,0],pivot);
 }
 throw Error("Unknown precision transform");
}
export function intersects(a,b){return a.x<=b.x+b.width&&a.x+a.width>=b.x&&a.y<=b.y+b.height&&a.y+a.height>=b.y;}

// View-only rotation, in degrees, with shortest signed angular distance.
export function normalizeViewAngle(a){return Number.isFinite(a)?((a+180)%360+360)%360-180:0;}
export function viewPair(a,b){return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(b.x-a.x,b.y-a.y),angle:Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI};}
export function rotatedViewBounds(w,h,angle){const r=normalizeViewAngle(angle)*Math.PI/180,c=Math.abs(Math.cos(r)),s=Math.abs(Math.sin(r));return {width:Math.ceil(w*c+h*s-1e-9),height:Math.ceil(w*s+h*c-1e-9)};}
export function viewGesture(start,current,{rotate=true,zoom=true}={}){if(start.d<4)return {angle:start.rotation,zoom:start.zoom};return {angle:normalizeViewAngle(start.rotation+(rotate?normalizeViewAngle(current.angle-start.angle):0)),zoom:Math.min(400,Math.max(50,Math.round(start.zoom*(zoom?current.d/start.d:1))))};}

// Reflect an entire registered raster (including its local-coordinate mask) about its artboard bounds.
export function flipMatrix(b,axis){if(!b||![b.x,b.y,b.width,b.height].every(Number.isFinite)||b.width<0||b.height<0||!["x","y"].includes(axis))throw Error("Invalid flip bounds or axis");return about(axis==="x"?[-1,0,0,1,0,0]:[1,0,0,-1,0,0],{x:b.x+b.width/2,y:b.y+b.height/2});}

// Touch intent is classified only after all contacts have lifted. Distances use CSS pixels.
export const TOUCH_TAP_TRAVEL=10,TOUCH_TAP_MS=350,TOUCH_HOLD_MS=650,TOUCH_REPEAT_MS=200;
// The QuickMenu assignment owns three-finger holds, but never three-finger taps.
export function touchHistoryHoldAction({peak,contacts,travel,cancelled=false,released=false,enabled=true,quickHold=false}){
 if(!enabled||cancelled||released||!Number.isFinite(travel)||travel<0||travel>TOUCH_TAP_TRAVEL||contacts!==peak)return null;
 return peak===2?"undo":peak===3&&!quickHold?"redo":null;
}
export function touchGestureAction({peak,travel,elapsed,cancelled=false,quickHold=false}){
 if(cancelled||!Number.isFinite(travel)||travel<0||travel>TOUCH_TAP_TRAVEL||!Number.isFinite(elapsed)||elapsed<0)return null;
 if(elapsed<=TOUCH_TAP_MS)return peak===2?"undo":peak===3?"redo":peak===4?"focus":null;
 if(peak===3&&quickHold&&elapsed>=TOUCH_HOLD_MS&&elapsed<=2500)return "quick";
 return null;
}

// Shared spatial contract v1: axis-aligned envelopes, not contours.
export const SPATIAL_CONTRACT_VERSION=1;
export function transformedBounds(b,m){
 if(!b||![b.x,b.y,b.width,b.height].every(Number.isFinite)||b.width<0||b.height<0||!Array.isArray(m)||m.length!==6||!m.every(Number.isFinite))throw Error("Invalid spatial bounds or transform");
 const p=corners(b).map(q=>apply(m,q)),out=bounds(p);
 if(![out.x,out.y,out.width,out.height].every(Number.isFinite))throw Error("Nonfinite spatial bounds");
 return out;
}
export function boundsOverlapFraction(a,b){
 for(const v of [a,b])if(!v||![v.x,v.y,v.width,v.height].every(Number.isFinite)||v.width<0||v.height<0)throw Error("Invalid spatial bounds");
 const area=Math.min(a.width*a.height,b.width*b.height);
 if(!Number.isFinite(area))throw Error("Spatial bounds exceed numeric range");
 if(!area)return 0;
 const w=Math.max(0,Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x)),h=Math.max(0,Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y));
 const fraction=w*h/area;if(!Number.isFinite(fraction))throw Error("Spatial bounds exceed numeric range");return Math.min(1,fraction);
}
// Exact immutable-source targeting; operation-specific validation stays in the executor.
export function preflightCreativeTargets(operations,sourceIds,only){
 if(!Array.isArray(operations)||operations.length>160||!(sourceIds instanceof Set))throw Error("Invalid AI operation.");
 const removed=new Set();
 for(const o of operations){
  if(!o||typeof o.target!=="string"||typeof o.action!=="string")throw Error("Invalid AI operation.");
  if(only&&(o.target!==only||o.action==="add_path"))throw Error("Proposal attempts to change a protected region.");
  if(o.action!=="add_path"&&(!sourceIds.has(o.target)||removed.has(o.target)))throw Error("Proposal targets an unknown or noneditable region. Select the intended lettering or shape; no changes applied and no automatic paid retry.");
  if(o.action==="delete")removed.add(o.target);
 }
}

// SOI-03 v1: measured AABB evidence, never semantic classification or actual occlusion.
export const SEMANTIC_SPATIAL_VERSION=1;
const validSpatialId=id=>typeof id==="string"&&/^vf-[\w-]{1,150}$/.test(id);
function spatialBox(b){
 if(!b||![b.x,b.y,b.width,b.height].every(v=>Number.isFinite(v)&&Math.abs(v)<=1e9)||b.width<0||b.height<0)throw Error("Invalid semantic spatial envelope.");
 return {x:b.x,y:b.y,width:b.width,height:b.height};
}
function rgb(value){
 if(typeof value!=="string")return null;
 if(/^#[0-9a-f]{3}$/i.test(value))value="#"+value.slice(1).split("").map(c=>c+c).join("");
 return /^#[0-9a-f]{6}$/i.test(value)?[1,3,5].map(i=>parseInt(value.slice(i,i+2),16)):null;
}
function spatialRecord(r){
 if(!r||!validSpatialId(r.id)||!Number.isSafeInteger(r.paintIndex)||r.paintIndex<0||r.paintIndex>100000||typeof r.type!=="string"||r.type.length>32||r.owner!==null&&(typeof r.owner!=="string"||!/^soi-[\w-]{1,100}$/.test(r.owner)))throw Error("Invalid semantic spatial source.");
 return {id:r.id,paintIndex:r.paintIndex,type:r.type,owner:r.owner,bounds:spatialBox(r.bounds),fill:typeof r.fill==="string"?r.fill.slice(0,100):null,material:typeof r.material==="string"?r.material.slice(0,100):null};
}
export function semanticSpatialRelation(anchor,other){
 return spatialRelationValidated(spatialRecord(anchor),spatialRecord(other));
}
// Internal only: callers must validate records and unique identities at their input boundary.
function spatialRelationValidated(a,b){
 if(a.id===b.id||a.paintIndex===b.paintIndex)throw Error("Distinct source regions required.");
 const x=a.bounds,y=b.bounds,ar=x.width*x.height,br=y.width*y.height;
 const iw=Math.max(0,Math.min(x.x+x.width,y.x+y.width)-Math.max(x.x,y.x)),ih=Math.max(0,Math.min(x.y+x.height,y.y+y.height)-Math.max(x.y,y.y)),intersection=iw*ih;
 const dx=Math.max(0,x.x-y.x-y.width,y.x-x.x-x.width),dy=Math.max(0,x.y-y.y-y.height,y.y-x.y-x.height);
 const gap=Math.hypot(dx,dy),scale=Math.max(1,Math.hypot(x.width,x.height),Math.hypot(y.width,y.height));
 const ac=rgb(a.fill),bc=rgb(b.fill);
 const contains=(p,q)=>p.x<=q.x&&p.y<=q.y&&p.x+p.width>=q.x+q.width&&p.y+p.height>=q.y+q.height;
 return {id:b.id,paintIndex:b.paintIndex,owner:b.owner,relativePaintOrder:b.paintIndex>a.paintIndex?"above":"below",bounds:b.bounds,
  envelopeOverlap:boundsOverlapFraction(x,y),anchorCoverage:ar?intersection/ar:null,otherCoverage:br?intersection/br:null,
  envelopeContainment:contains(x,y)?contains(y,x)?"equal":"anchor-contains":contains(y,x)?"other-contains":"none",
  gap,normalizedGap:gap/scale,centroidOffset:[y.x+y.width/2-x.x-x.width/2,y.y+y.height/2-x.y-x.height/2],
  areaRatio:Math.max(ar,br)?Math.min(ar,br)/Math.max(ar,br):null,
  solidColorSimilarity:ac&&bc?1-Math.hypot(...ac.map((v,i)=>v-bc[i]))/Math.hypot(255,255,255):null,
  sameShapeType:a.type===b.type,sameMaterial:a.material&&b.material?a.material===b.material:null};
}
// Bounded O(n log n) anchor query. Ranking is by geometry only, not probability of same object.
export function analyzeSemanticNeighborhood(records,anchorId,{limit=16}={}){
 if(!Array.isArray(records)||records.length>4096||!validSpatialId(anchorId)||!Number.isInteger(limit)||limit<1||limit>64)throw Error("Semantic neighborhood budget or anchor invalid.");
 const sources=records.map(spatialRecord),ids=new Set(sources.map(r=>r.id)),paint=new Set(sources.map(r=>r.paintIndex));
 if(ids.size!==sources.length||paint.size!==sources.length)throw Error("Duplicate semantic source identity or paint index.");
 const anchor=sources.find(r=>r.id===anchorId);if(!anchor)throw Error("Select a measurable source region.");
 const relations=sources.filter(r=>r.id!==anchorId).map(r=>spatialRelationValidated(anchor,r));
 relations.sort((a,b)=>a.normalizedGap-b.normalizedGap||b.envelopeOverlap-a.envelopeOverlap||Math.abs(a.paintIndex-anchor.paintIndex)-Math.abs(b.paintIndex-anchor.paintIndex)||a.paintIndex-b.paintIndex);
 return {version:SEMANTIC_SPATIAL_VERSION,method:"transformed-aabb",anchor,sourceCount:sources.length,relationshipCount:relations.length,complete:relations.length<=limit,neighbors:relations.slice(0,limit)};
}
// Candidate review uses a captured proposal subset, not the global neighborhood.
export function analyzeSemanticCandidate(records,memberIds,anchorId){
 if(!Array.isArray(records)||records.length>512||!Array.isArray(memberIds)||memberIds.length<2||memberIds.length>32||memberIds.some(id=>!validSpatialId(id))||new Set(memberIds).size!==memberIds.length||!memberIds.includes(anchorId))throw Error("Choose 2–32 unique candidate members and an anchor.");
 const wanted=new Set(memberIds),selected=records.filter(r=>wanted.has(r?.id));
 if(selected.length!==memberIds.length||new Set(selected.map(r=>r.id)).size!==wanted.size||selected.some(r=>r.owner!==null||!r.bounds||r.bounds.width<=0||r.bounds.height<=0))throw Error("Candidate source changed or is not eligible.");
 return analyzeSemanticNeighborhood(selected,anchorId,{limit:SEMANTIC_FILL_NEIGHBORS});
}
// Browser adapter: inspect source SVG in a connected isolated host. No computed visual or raster claims.
export function measureSemanticSources(svg,elements,owners=new Map(),materials={}){
 if(!svg?.isConnected||!Array.isArray(elements)||elements.length>4096)throw Error("Connect source artwork; maximum 4096 regions.");
 const root=svg.getScreenCTM();if(!root)throw Error("Source coordinate system unavailable.");
 const arr=m=>[m.a,m.b,m.c,m.d,m.e,m.f],base=inverse(arr(root)),records=[],excluded=[];
 for(const [paintIndex,el] of elements.entries()){
  if(!svg.contains(el)||!validSpatialId(el.id))throw Error("Invalid source region.");
  let fill=null,reason=null;
  for(let p=el;p;p=p.parentElement){
   if(p.hasAttribute("data-vf-owner"))reason="generated";
   if(p.hasAttribute("mask")||p.hasAttribute("clip-path")||p.hasAttribute("filter"))reason=reason||"clipped-masked-filtered";
   if(p.getAttribute("display")==="none"||["hidden","collapse"].includes(p.getAttribute("visibility"))||Number(p.getAttribute("opacity")??1)<=0)reason=reason||"hidden";
   if(fill===null&&p.hasAttribute("fill"))fill=p.getAttribute("fill");
   if(p===svg)break;
  }
  if(!reason)try{
   const matrix=el.getScreenCTM();if(!matrix)throw Error("No transform");
   const b=transformedBounds(el.getBBox(),multiply(base,arr(matrix)));
   records.push(spatialRecord({id:el.id,paintIndex,type:el.localName,owner:owners.get(el.id)??null,bounds:b,fill:fill??"#000000",material:materials[el.id]?.type??null}));
  }catch{reason="unmeasurable";}
  if(reason)excluded.push({id:el.id,reason});
 }
 return {records,excluded};
}

// Read-only source-fill evidence. Sample each operand in its own artboard envelope;
// zero hits are not proof of disjoint contours or visibility. No stroke/alpha/compositing inference.
export const SEMANTIC_FILL_GRID=16,SEMANTIC_FILL_NEIGHBORS=16,SEMANTIC_FILL_COMPLEXITY=4000;
export function sampleSemanticFillPair(a,b){
 const A=spatialBox(a?.bounds),B=spatialBox(b?.bounds);
 if(typeof a?.contains!=="function"||typeof b?.contains!=="function"||!A.width||!A.height||!B.width||!B.height)throw Error("Positive fill envelopes required.");
 const n=SEMANTIC_FILL_GRID;
 function direction(box,own,other,otherBox){
  let inside=0,shared=0,calls=0;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const p={x:box.x+(x+.5)*box.width/n,y:box.y+(y+.5)*box.height/n};
   calls++;if(!own(p))continue;inside++;
   if(p.x>=otherBox.x&&p.x<=otherBox.x+otherBox.width&&p.y>=otherBox.y&&p.y<=otherBox.y+otherBox.height){calls++;if(other(p))shared++;}
  }
  return {inside,shared,coverage:inside?shared/inside:null,calls};
 }
 return {method:"sampled-source-fill",grid:n,anchor:direction(A,a.contains,b.contains,B),neighbor:direction(B,b.contains,a.contains,A)};
}
// A sampled occupancy contour, not the actual vector boundary. Each occupied cell
// represents a 16×16 artboard-envelope sample; retain bounded edge midpoints.
export const SEMANTIC_BOUNDARY_SAMPLES=64;
export function sampleSemanticBoundaryGrid(operand){
 const box=spatialBox(operand?.bounds),n=SEMANTIC_FILL_GRID;
 if(!box.width||!box.height||typeof operand?.contains!=="function")throw Error("Positive fill envelope required.");
 const dx=box.width/n,dy=box.height/n,cells=new Uint8Array(n*n);
 if(!dx||!dy)throw Error("Boundary grid resolution unavailable.");
 let occupied=0;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const v=Number(Boolean(operand.contains({x:box.x+(x+.5)*dx,y:box.y+(y+.5)*dy})));
  cells[y*n+x]=v;occupied+=v;
 }
 const has=(x,y)=>x>=0&&x<n&&y>=0&&y<n&&cells[y*n+x]===1;
 const edges=[];
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(has(x,y)){
  const px=box.x+x*dx,py=box.y+y*dy;
  if(!has(x-1,y))edges.push({x:px,y:py+dy/2});
  if(!has(x+1,y))edges.push({x:px+dx,y:py+dy/2});
  if(!has(x,y-1))edges.push({x:px+dx/2,y:py});
  if(!has(x,y+1))edges.push({x:px+dx/2,y:py+dy});
 }
 const count=Math.min(edges.length,SEMANTIC_BOUNDARY_SAMPLES);
 const points=Array.from({length:count},(_,i)=>edges[Math.floor(i*edges.length/count)]);
 return {grid:n,cellWidth:dx,cellHeight:dy,occupied,edgeCount:edges.length,points};
}
export function sampleSemanticBoundaryPair(a,b){
 const valid=grid=>grid&&grid.grid===SEMANTIC_FILL_GRID&&Number.isFinite(grid.cellWidth)&&grid.cellWidth>0&&Number.isFinite(grid.cellHeight)&&grid.cellHeight>0&&Array.isArray(grid.points)&&Number.isInteger(grid.occupied)&&grid.occupied>=0&&grid.occupied<=SEMANTIC_FILL_GRID**2&&Number.isInteger(grid.edgeCount)&&grid.edgeCount>=0&&grid.edgeCount<=4*SEMANTIC_FILL_GRID**2&&(grid.occupied===0)===(grid.edgeCount===0)&&grid.points.length===Math.min(grid.edgeCount,SEMANTIC_BOUNDARY_SAMPLES)&&grid.points.every(p=>p&&[p.x,p.y].every(v=>Number.isFinite(v)&&Math.abs(v)<=2e9));
 if(!valid(a)||!valid(b))throw Error("Invalid boundary sample budget.");
 let min=Infinity;
 for(const p of a.points)for(const q of b.points){const dx=p.x-q.x,dy=p.y-q.y;min=Math.min(min,dx*dx+dy*dy);}
 return {method:"sampled-fill-edge-proximity",distance:Number.isFinite(min)?Math.sqrt(min):null,grid:SEMANTIC_FILL_GRID,anchor:{samples:a.points.length,edgeCount:a.edgeCount,cellWidth:a.cellWidth,cellHeight:a.cellHeight},neighbor:{samples:b.points.length,edgeCount:b.edgeCount,cellWidth:b.cellWidth,cellHeight:b.cellHeight},comparisons:a.points.length*b.points.length};
}

// Reuse the existing measured source list and affine convention; never measure excluded sources.
export function measureSemanticFillEvidence(svg,elements,neighborhood,shapePath){
 if(!svg?.isConnected||typeof shapePath!=="function"||!Array.isArray(elements)||elements.length>4096||!Array.isArray(neighborhood?.neighbors)||neighborhood.neighbors.length>SEMANTIC_FILL_NEIGHBORS)throw Error("Source-fill evidence budget or adapter unavailable.");
 const canvas=document.createElement("canvas");canvas.width=canvas.height=1;const context=canvas.getContext("2d");if(!context)throw Error("Source-fill canvas unavailable.");
 const root=svg.getScreenCTM(),arr=m=>[m.a,m.b,m.c,m.d,m.e,m.f];
 if(!root)throw Error("Source coordinate system unavailable.");
 const base=inverse(arr(root)),byId=new Map(elements.map(el=>[el.id,el])),cache=new Map();
 function operand(record){
  if(cache.has(record.id))return cache.get(record.id);
  let out={reason:"unsupported-source-fill"};
  try{
   const el=byId.get(record.id);
   if(!el||!svg.contains(el)||!["path","rect","circle","ellipse","polygon"].includes(el.localName))throw Error("unsupported-geometry");
   if(!record.bounds.width||!record.bounds.height)throw Error("degenerate-envelope");
   if((el.getAttribute("d")||"").length>SEMANTIC_FILL_COMPLEXITY||(el.getAttribute("points")||"").length>SEMANTIC_FILL_COMPLEXITY)throw Error("complexity-budget");
   let fill=null,fillOpacity=null,fillRule=null;
   for(let p=el;p;p=p.parentElement){
    if(p.hasAttribute("mask")||p.hasAttribute("clip-path")||p.hasAttribute("filter")||p.hasAttribute("data-vf-owner")||p.getAttribute("display")==="none"||["hidden","collapse"].includes(p.getAttribute("visibility"))||Number(p.getAttribute("opacity")??1)<=0)throw Error("excluded-source");
    if(fill===null&&p.hasAttribute("fill"))fill=p.getAttribute("fill").trim();
    if(fillOpacity===null&&p.hasAttribute("fill-opacity"))fillOpacity=Number(p.getAttribute("fill-opacity"));
    if(fillRule===null&&p.hasAttribute("fill-rule"))fillRule=p.getAttribute("fill-rule").trim();
    if(p===svg)break;
   }
   if(!rgb(fill??"#000000")||fillOpacity!==null&&(!Number.isFinite(fillOpacity)||fillOpacity<=0))throw Error("non-solid-or-invisible-fill");
   const screen=el.getScreenCTM();if(!screen)throw Error("unmeasurable-transform");
   const local=inverse(multiply(base,arr(screen)));
   if(!local.every(Number.isFinite))throw Error("unmeasurable-transform");
   if(fillRule!==null&&!["nonzero","evenodd"].includes(fillRule))throw Error("unsupported-fill-rule");
   let path;try{path=new Path2D(shapePath(el));}catch{throw Error("unsupported-source-path");}
   out={bounds:record.bounds,contains:p=>{const q=apply(local,p);return context.isPointInPath(path,q.x,q.y,fillRule??"nonzero");}};
   // Cache each operand once. Boundary measurement failure must not erase fill evidence.
   try{out.boundary=sampleSemanticBoundaryGrid(out);}catch{out.boundaryReason="boundary-grid-unavailable";}
  }catch(e){out={reason:e.message||"unsupported-source-fill"};}
  cache.set(record.id,out);return out;
 }
 const anchor=operand(neighborhood.anchor);
 return neighborhood.neighbors.map(item=>{
  const other=operand(item);
  if(anchor.reason||other.reason)return {id:item.id,reason:anchor.reason?"anchor: "+anchor.reason:"neighbor: "+other.reason};
  try{
   const fill=sampleSemanticFillPair(anchor,other);let boundary={reason:anchor.boundaryReason||other.boundaryReason||"boundary-grid-unavailable"};
   if(anchor.boundary&&other.boundary)try{boundary=sampleSemanticBoundaryPair(anchor.boundary,other.boundary);}catch{boundary={reason:"boundary-sampling-unavailable"};}
   return {id:item.id,...fill,boundary};
  }catch(e){return {id:item.id,reason:"fill-sampling-unavailable: "+String(e?.name||"Error").slice(0,60)};}
 });
}

// SOI-04 v1: conservative complete-link proposals. Scores are heuristic affinities, not probabilities.
export const SEMANTIC_GROUPING_VERSION=1;
export function semanticAffinity(a,b){
 return affinityFromRelation(semanticSpatialRelation(a,b),a,b);
}
function affinityFromRelation(p,a,b){
 const proximity=Math.max(0,1-p.normalizedGap*5);
 const order=1/(1+Math.abs(a.paintIndex-b.paintIndex)/5);
 const color=p.solidColorSimilarity??.5;
 const score=Math.max(0,Math.min(1,.52*p.envelopeOverlap+.22*proximity+.16*order+.10*color-(p.areaRatio!==null&&p.areaRatio<.015?.12:0)));
 return {score,evidence:{envelopeOverlap:p.envelopeOverlap,normalizedGap:p.normalizedGap,solidColorSimilarity:p.solidColorSimilarity,paintDistance:Math.abs(a.paintIndex-b.paintIndex),areaRatio:p.areaRatio}};
}
export function proposeSemanticGroups(records,{threshold=.70,maxGroups=64,method="complete-link"}={}){
 if(!["complete-link","multi-scale"].includes(method))throw Error("Unknown grouping method.");
 if(!Array.isArray(records)||records.length>512||!Number.isFinite(threshold)||threshold<.55||threshold>.95||!Number.isInteger(maxGroups)||maxGroups<1||maxGroups>64)throw Error("Grouping requires at most 512 measured regions; use a smaller batch.");
 const source=records.map(spatialRecord).sort((a,b)=>a.paintIndex-b.paintIndex);
 if(new Set(source.map(r=>r.id)).size!==source.length||new Set(source.map(r=>r.paintIndex)).size!==source.length)throw Error("Duplicate semantic source identity or paint index.");
 const eligible=source.filter(r=>r.owner===null&&r.bounds.width>0&&r.bounds.height>0);
 const n=eligible.length,matrix=new Float64Array(n*n),edges=[];
 for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
  const {score}=affinityFromRelation(spatialRelationValidated(eligible[i],eligible[j]),eligible[i],eligible[j]);matrix[i*n+j]=matrix[j*n+i]=score;
  if(score>=threshold)edges.push({i,j,score});
 }
 edges.sort((a,b)=>b.score-a.score||a.i-b.i||a.j-b.j);
 const clusters=Array.from({length:n},(_,i)=>[i]),owner=Array.from({length:n},(_,i)=>i);
 for(const {i,j} of edges){
  const x=owner[i],y=owner[j];if(x===y)continue;
  const a=clusters[x],b=clusters[y];
  if(a.length+b.length>32||!a.every(u=>b.every(v=>matrix[u*n+v]>=threshold)))continue;
  const keep=Math.min(x,y),drop=Math.max(x,y);
  clusters[keep]=[...a,...b].sort((u,v)=>u-v);clusters[drop]=[];for(const k of clusters[keep])owner[k]=keep;
 }
 // SOI-04B: seed complete-link groups, then bounded average-link assembly.
 // Require distributed support across both fragments; a single bridge cannot merge them.
 if(method==="multi-scale"){
  const scene=bounds(eligible.flatMap(r=>corners(r.bounds))),backdrops=new Set();
  if(scene&&scene.width>0&&scene.height>0)for(let i=0;i<n;i++){
   const r=eligible[i],b=r.bounds;
   if(r.type==="rect"&&i===0&&b.width*b.height>=.90*scene.width*scene.height)backdrops.add(i);
  }
  for(let pass=0;pass<2;pass++)for(const {i,j} of edges){
   const x=owner[i],y=owner[j];if(x===y)continue;
   const a=clusters[x],b=clusters[y];if(a.length+b.length>32||a.some(k=>backdrops.has(k))||b.some(k=>backdrops.has(k)))continue;
   let sum=0,min=1,as=0,bs=0;const supported=new Set();
   for(const u of a){let best=0;for(const v of b){const score=matrix[u*n+v];sum+=score;min=Math.min(min,score);best=Math.max(best,score);if(score>=threshold-.15)supported.add(v);}if(best>=threshold-.15)as++;}
   bs=supported.size;
   if(sum/(a.length*b.length)<threshold-.21||min<.18||as/a.length<.6||bs/b.length<.6)continue;
   const keep=Math.min(x,y),drop=Math.max(x,y);
   clusters[keep]=[...a,...b].sort((u,v)=>u-v);clusters[drop]=[];for(const k of clusters[keep])owner[k]=keep;
  }
 }
 const groups=[];
 for(const indices of clusters.filter(c=>c.length>1)){
  let min=1,external=0;const set=new Set(indices);
  for(const i of indices)for(let j=0;j<n;j++)if(i!==j){if(set.has(j))min=Math.min(min,matrix[i*n+j]);else external=Math.max(external,matrix[i*n+j]);}
  const first=indices[0],members=indices.map(i=>eligible[i].id);
  groups.push({members,minimumAffinity:min,competingAffinity:external,ambiguous:external>=threshold||min-external<.08,firstPaintIndex:eligible[first].paintIndex});
 }
 groups.sort((a,b)=>Number(a.ambiguous)-Number(b.ambiguous)||b.minimumAffinity-a.minimumAffinity||a.firstPaintIndex-b.firstPaintIndex);
 const proposals=groups.slice(0,maxGroups),included=new Set(proposals.flatMap(g=>g.members));
 return {version:SEMANTIC_GROUPING_VERSION,method:method==="multi-scale"?"multi-scale-aabb-affinity":"complete-link-aabb-affinity",threshold,sourceCount:source.length,eligibleCount:n,protectedCount:source.filter(r=>r.owner!==null).length,degenerateCount:source.filter(r=>r.owner===null&&(r.bounds.width===0||r.bounds.height===0)).length,omittedGroups:groups.length-proposals.length,proposals,unassigned:eligible.filter(r=>!included.has(r.id)).map(r=>r.id)};
}

// Resolve explicit layer changes without silently continuing to paint a previous raster target.
export function layerEditingMode(mode,target){
 if(target==="raster"){
  if(["draw","brush","raster-paint"].includes(mode))return "raster-paint";
  if(["erase","raster-erase"].includes(mode))return "raster-erase";
  if(["select","move","pan"].includes(mode))return mode;
  return "select";
 }
 if(target==="vector"){
  if(mode==="raster-paint")return "brush";
  if(mode==="raster-erase")return "erase";
 }
 return mode;
}

// Reserved IDs produced by drawingLayerId: timestamp, counter, random suffix.
export function isDrawingLayerId(id){return typeof id==="string"&&/^vf-drawing-layer-[a-z0-9]+-[a-z0-9]+-[a-z0-9]+$/.test(id);}


// Layer swipes are intentionally horizontal; vertical movement belongs to scrolling.
export function layerRowGesture(dx,dy){
 if(!Number.isFinite(dx)||!Number.isFinite(dy))return "none";
 if(Math.abs(dy)>8&&Math.abs(dy)>=Math.abs(dx)/1.5)return "scroll";
 return Math.abs(dx)>=40&&Math.abs(dx)>=1.5*Math.abs(dy)?dx<0?"actions":"secondary":"none";
}
// Plan a reorder in source paint order. Never cross an unsupported or locked boundary.
export function wholeLayerMoveIndex(entries,from,to,side){
 if(!Array.isArray(entries)||!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=entries.length||to>=entries.length||!["above","below"].includes(side))return null;
 if(entries.slice(Math.min(from,to),Math.max(from,to)+1).some(e=>!e?.eligible||e.locked))return null;
 if(from===to)return null;
 const index=to+(side==="above"?1:0)-(from<to?1:0);
 return index===from?null:index;
}


// Independent drawing-layer copy planning. Only local SVG references are accepted.
export function localReference(attribute,value){
 if(typeof value!=="string")return null;
 if(attribute==="data-vf-owner")return value||null;
 if(attribute==="href")return value.startsWith("#")?value.slice(1):null;
 if(!["fill","stroke","mask","clip-path"].includes(attribute))return null;
 return /^url\(#([A-Za-z_][\w:.-]*)\)$/.exec(value)?.[1]||null;
}
export function planLayerCopy({layerIds,references,definitionRoots,allocate,sourceLayerId}){
 const selected=new Set(layerIds);
 if(!selected.has(sourceLayerId))throw Error("Missing source drawing layer");
 const ownerOf=new Map();
 for(const [root,members] of definitionRoots){
  if(!members.includes(root))throw Error("Invalid definition root");
  for(const id of members){if(ownerOf.has(id)||selected.has(id))throw Error("Overlapping SVG identities");ownerOf.set(id,root);}
 }
 const roots=new Set(),pending=[...selected];
 while(pending.length){
  const id=pending.pop();
  for(const dependency of references.get(id)||[]){
   if(selected.has(dependency))continue;
   const root=ownerOf.get(dependency);if(!root)throw Error("Reference outside independently copyable artwork: "+dependency);
   if(roots.has(root))continue;roots.add(root);
   for(const member of definitionRoots.get(root)){selected.add(member);pending.push(member);}
  }
 }
 const used=new Set([...references.keys(),...ownerOf.keys(),...layerIds]),idMap=new Map();
 for(const id of selected){
  const fresh=allocate(id,id===sourceLayerId);
  if(typeof fresh!=="string"||!/^vf-[A-Za-z0-9_.:-]+$/.test(fresh)||used.has(fresh))throw Error("Invalid or duplicate replacement ID");
  used.add(fresh);idMap.set(id,fresh);
 }
 return {definitionRoots:[...roots],idMap};
}
export function remapLocalReference(attribute,value,idMap){
 const id=localReference(attribute,value);if(!id||!idMap.has(id))return value;
 const next=idMap.get(id);return attribute==="data-vf-owner"?next:attribute==="href"?"#"+next:"url(#"+next+")";
}
export function externalLayerReferences(layerIds,references){
 const removed=new Set(layerIds),blockers=[];
 for(const [owner,ids] of references){if(removed.has(owner))continue;for(const target of ids)if(removed.has(target))blockers.push({owner,target});}
 return blockers;
}

 // Whole-layer marks are independent of editable component selection and the active paint target.
// Stable, unique hit order; no guessed overlaps or implicit selection of unsupported layers.
export function orderedLayerHits(hits,available){const allowed=new Set(available);return [...new Set(hits)].filter(id=>allowed.has(id));}
export function reconcileSecondaryLayers(marked,available,primary){
 const valid=new Set(available);return [...new Set(marked)].filter(id=>valid.has(id)&&id!==primary);
}

// Fit the unrotated artboard to actual viewport content; rotation remains scrollable.
export function fitViewportSize(viewportWidth,viewportHeight,artWidth,artHeight,zoom,padding){
 if(![viewportWidth,viewportHeight,artWidth,artHeight,zoom].every(n=>Number.isFinite(n)&&n>0)||!Array.isArray(padding)||padding.length!==4||!padding.every(n=>Number.isFinite(n)&&n>=0))return null;
 const [top,right,bottom,left]=padding,availableWidth=viewportWidth-left-right,availableHeight=viewportHeight-top-bottom;
 if(availableWidth<1||availableHeight<1)return null;
 const factor=Math.min(availableWidth/artWidth,availableHeight/artHeight)*zoom;
 return {width:Math.max(1,Math.floor(artWidth*factor)),height:Math.max(1,Math.floor(artHeight*factor))};
}
