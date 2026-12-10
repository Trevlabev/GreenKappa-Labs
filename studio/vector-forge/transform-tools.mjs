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
 if(kind==="rotate"){const a=Math.atan2(start.y-center.y,start.x-center.x),c=Math.atan2(current.y-center.y,current.x-center.x);let d=c-a;if(options.angleSnap)d=Math.round(d/(Math.PI/12))*Math.PI/12;return about([Math.cos(d),Math.sin(d),-Math.sin(d),Math.cos(d),0,0],center);}
 if(!/^(n|s|e|w|ne|nw|se|sw)$/.test(kind))throw Error("Invalid handle");
 const east=kind.includes("e"),west=kind.includes("w"),north=kind.includes("n"),south=kind.includes("s"),horizontal=east||west,vertical=north||south;
 const pivot=options.center?center:{x:east?b.x:west?b.x+b.width:center.x,y:south?b.y:north?b.y+b.height:center.y};
 const x=horizontal?clampScale(1+grid(current.x-start.x)/(start.x-pivot.x||1)):1,y=vertical?clampScale(1+grid(current.y-start.y)/(start.y-pivot.y||1)):1;
 let sx=x,sy=y;if(options.lock&&horizontal&&vertical){const v=Math.abs(x-1)>=Math.abs(y-1)?x:y;sx=sy=v;}else if(options.lock){sx=sy=horizontal?x:y;}
 return about([sx,0,0,sy,0,0],pivot);
}
export function svgMatrix(m){if(m.length!==6||!m.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e9))throw Error("Transform outside supported range");return "matrix("+m.map(n=>Number(n.toFixed(9))).join(" ")+")";}
export function intersects(a,b){return a.x<=b.x+b.width&&a.x+a.width>=b.x&&a.y<=b.y+b.height&&a.y+a.height>=b.y;}

// View-only rotation, in degrees, with shortest signed angular distance.
export function normalizeViewAngle(a){return Number.isFinite(a)?((a+180)%360+360)%360-180:0;}
export function viewPair(a,b){return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(b.x-a.x,b.y-a.y),angle:Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI};}
export function rotatedViewBounds(w,h,angle){const r=normalizeViewAngle(angle)*Math.PI/180,c=Math.abs(Math.cos(r)),s=Math.abs(Math.sin(r));return {width:Math.ceil(w*c+h*s-1e-9),height:Math.ceil(w*s+h*c-1e-9)};}
export function viewGesture(start,current,{rotate=true,zoom=true}={}){if(start.d<4)return {angle:start.rotation,zoom:start.zoom};return {angle:normalizeViewAngle(start.rotation+(rotate?normalizeViewAngle(current.angle-start.angle):0)),zoom:Math.min(400,Math.max(50,Math.round(start.zoom*(zoom?current.d/start.d:1))))};}

// Reflect an entire registered raster (including its local-coordinate mask) about its artboard bounds.
export function flipMatrix(b,axis){if(!b||![b.x,b.y,b.width,b.height].every(Number.isFinite)||b.width<0||b.height<0||!["x","y"].includes(axis))throw Error("Invalid flip bounds or axis");return about(axis==="x"?[-1,0,0,1,0,0]:[1,0,0,-1,0,0],{x:b.x+b.width/2,y:b.y+b.height/2});}

// Touch intent is classified only after all contacts have lifted. Distances use CSS pixels.
export const TOUCH_TAP_TRAVEL=10,TOUCH_TAP_MS=350,TOUCH_HOLD_MS=650;
export function touchGestureAction({peak,travel,elapsed,cancelled=false,quickHold=false}){
 if(cancelled||!Number.isFinite(travel)||travel<0||travel>TOUCH_TAP_TRAVEL||!Number.isFinite(elapsed)||elapsed<0)return null;
 if(elapsed<=TOUCH_TAP_MS)return peak===2?"undo":peak===3?"redo":null;
 if(peak===3&&quickHold&&elapsed>=TOUCH_HOLD_MS&&elapsed<=2500)return "quick";
 return null;
}
