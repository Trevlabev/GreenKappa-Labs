// Artist-drawn routes use parent-local positions, not screen pixels.
// Uniform arc-length travel; persistent paired linear tracks are the editable representation.
import {recordPerformance,performanceTarget} from "./motion-performance.mjs";
export const ROUTE_LIMIT=24;
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
const valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Math.abs(p.x)<=100000&&Math.abs(p.y)<=100000;
export function routeWaypoints(raw,count=16){
 check(Array.isArray(raw)&&raw.length>=2&&raw.length<=1000&&raw.every(valid)&&Number.isInteger(count)&&count>=2&&count<=ROUTE_LIMIT,"Draw a valid route first.");
 const points=[{x:raw[0].x,y:raw[0].y}];for(const p of raw.slice(1)){const q=points.at(-1);if(Math.hypot(p.x-q.x,p.y-q.y)>1e-6)points.push({x:p.x,y:p.y});}
 check(points.length>=2,"Draw a route with measurable movement.");
 if(points.length<=count)return points;
 const distances=[0];for(let i=1;i<points.length;i++)distances.push(distances.at(-1)+Math.hypot(points[i].x-points[i-1].x,points[i].y-points[i-1].y));
 let j=1;return Array.from({length:count},(_,i)=>{const d=distances.at(-1)*i/(count-1);while(j<points.length-1&&distances[j]<d)j++;const a=points[j-1],b=points[j],u=(d-distances[j-1])/(distances[j]-distances[j-1]);return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u};});
}
export function routeSamples(raw,durationMs,closed=false){
 check(Array.isArray(raw)&&raw.length>=2&&raw.length<=ROUTE_LIMIT&&raw.every(valid)&&Number.isInteger(durationMs)&&durationMs>=1000&&durationMs<=30000&&typeof closed==="boolean","Invalid route or clip duration.");
 const points=raw.map(p=>({x:p.x,y:p.y}));if(closed&&(points.at(-1).x!==points[0].x||points.at(-1).y!==points[0].y))points.push({...points[0]});
 const clean=points.filter((p,i)=>i===0||p.x!==points[i-1].x||p.y!==points[i-1].y);
 const distances=[0];for(let i=1;i<clean.length;i++)distances.push(distances.at(-1)+Math.hypot(clean[i].x-clean[i-1].x,clean[i].y-clean[i-1].y));
 const total=distances.at(-1);check(total>1e-6,"Route has no movement.");
 const samples=clean.map((p,i)=>({...p,ms:Math.round(durationMs*distances[i]/total)}));
 // Reject unrepresentable tiny segments instead of silently dropping an edited point.
 check(samples.every((p,i)=>i===0||p.ms>samples[i-1].ms),"Two waypoints are too close for this clip duration.");
 return samples;
}
export function applyRoute(scene,target,points,{closed=false,replace=false}={}){
 return recordPerformance(scene,target,routeSamples(points,scene.durationMs,closed),{smooth:"raw",replace});
}
export function readRoute(scene,target){
 const s=performanceTarget(scene,target).scene,x=s.tracks.find(t=>t.objectId===target&&t.channel==="x"),y=s.tracks.find(t=>t.objectId===target&&t.channel==="y");
 check(x&&y&&x.keys.length===y.keys.length&&x.keys.length>=2&&x.keys.every((k,i)=>k.ms===y.keys[i].ms&&k.ease==="linear"&&y.keys[i].ease==="linear"),"No paired linear position tracks to edit. Draw a new route.");
 const raw=x.keys.map((k,i)=>({x:k.value,y:y.keys[i].value}));const closed=raw.length>2&&Math.hypot(raw[0].x-raw.at(-1).x,raw[0].y-raw.at(-1).y)<1e-6;
 return {points:routeWaypoints(closed?raw.slice(0,-1):raw),closed};
}
