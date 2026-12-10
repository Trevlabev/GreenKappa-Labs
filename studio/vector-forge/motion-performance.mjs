// Record positional choreography only. Unrelated editable blocks and all source assets survive.
import {validateMotionScene,CHANNELS} from "./motion-scene.mjs";
import {programEdit} from "./motion-program.mjs";
import {blockEffect} from "./motion-language.mjs";
import {cameraFrameRect,cameraTransform} from "./motion-camera.mjs";
import {apply,inverse,multiply,IDENTITY} from "./transform-tools.mjs";
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
const xy=ch=>ch==="x"||ch==="y";
export const PERFORMANCE_LIMIT=240;
export function performanceTarget(raw,id){
 const s=validateMotionScene(raw),o=s.objects.find(o=>o.id===id);
 check(s.durationMs>=1000&&s.durationMs<=30000,"Perform supports clips of 1–30 seconds.");
 check(o?.kind==="layer"&&o.visible&&!s.links?.items.some(l=>l.follower===id),"Choose a visible layer without an incoming motion relationship.");
 const owned=(s.program?.blocks||[]).filter(b=>b.target===id&&blockEffect(b.effect).channels.some(xy));
 check(owned.every(b=>blockEffect(b.effect).channels.every(xy)),"This object's position shares a block with another property. Remove that block or explicitly bake to keyframes before recording.");
 return {scene:s,object:o,replaces:s.tracks.some(t=>t.objectId===id&&xy(t.channel))};
}
// Map CSS object-fit contain coordinates to the canvas backing store.
export function canvasPoint(rect,width,height,clientX,clientY){
 const scale=Math.min(rect.width/width,rect.height/height);
 check(scale>0&&Number.isFinite(scale),"Canvas is not visible.");
 return {x:(clientX-rect.left-(rect.width-width*scale)/2)/scale,y:(clientY-rect.top-(rect.height-height*scale)/2)/scale};
}
export function gesturePosition(scene,frames,target,width,height,ms,point,offset={x:0,y:0}){
 const o=scene.objects.find(o=>o.id===target),f=frames.find(f=>f.id===target);
 check(o&&f?.visible&&f.opacity>0,"The selected layer is not visible at this time.");
 const parent=o.parentId===null?IDENTITY:frames.find(f=>f.id===o.parentId).matrix;
 const camera=cameraTransform(scene,cameraFrameRect(scene,width,height),ms,scene.camera?.depth.find(d=>d.id===target)?.value||0),combined=multiply(camera,parent);
 const pivot=apply(multiply(camera,f.matrix),{x:o.pivot[0],y:o.pivot[1]}),desired={x:point.x-offset.x,y:point.y-offset.y};
 const inv=inverse(combined),a=apply(inv,pivot),b=apply(inv,desired),dx=b.x-a.x,dy=b.y-a.y;
 return {x:Math.max(CHANNELS.x[0],Math.min(CHANNELS.x[1],f.pose.x+dx)),y:Math.max(CHANNELS.y[0],Math.min(CHANNELS.y[1],f.pose.y+dy)),shift:{x:parent[0]*dx+parent[2]*dy,y:parent[1]*dx+parent[3]*dy},pivot};
}
export function recordPerformance(raw,target,samples,{smooth="gentle",replace=false}={}){
 const {scene:s,replaces}=performanceTarget(raw,target);
 check(!replaces||replace,"Confirm replacement of existing position motion.");
 check(["raw","gentle","strong"].includes(smooth)&&Array.isArray(samples)&&samples.length>=2&&samples.length<=1000,"Record a valid movement first.");
 let prev=-1;
 const points=samples.map(p=>{check(p&&Number.isInteger(p.ms)&&p.ms>prev&&p.ms<=s.durationMs&&["x","y"].every(ch=>typeof p[ch]==="number"&&Number.isFinite(p[ch])&&p[ch]>=CHANNELS[ch][0]&&p[ch]<=CHANNELS[ch][1]),"Invalid recorded position or time.");prev=p.ms;return {ms:p.ms,x:p.x,y:p.y};});
 check(points[0].ms===0&&points.at(-1).ms>=100,"Record at least 0.1 seconds of movement.");
 let reduced=points.length<=PERFORMANCE_LIMIT?points: Array.from({length:PERFORMANCE_LIMIT},(_,i)=>points[Math.round(i*(points.length-1)/(PERFORMANCE_LIMIT-1))]);
 for(let pass=0;pass<(smooth==="strong"?3:smooth==="gentle"?1:0);pass++)reduced=reduced.map((p,i)=>i===0||i===reduced.length-1?p:{ms:p.ms,x:(reduced[i-1].x+2*p.x+reduced[i+1].x)/4,y:(reduced[i-1].y+2*p.y+reduced[i+1].y)/4});
 const kept=(s.program?.blocks||[]).filter(b=>b.target!==target||!blockEffect(b.effect).channels.some(xy));
 const next=programEdit(s,kept);next.tracks=next.tracks.filter(t=>t.objectId!==target||!xy(t.channel));
 for(const channel of ["x","y"])next.tracks.push({objectId:target,channel,keys:reduced.map(p=>({ms:p.ms,value:p[channel],ease:"linear"}))});
 return validateMotionScene(next);
}
