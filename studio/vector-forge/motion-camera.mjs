// Independent 2D camera: output framing, normalized clip time, and optional layer parallax.
// Registration, layer ordering, and animation tracks never change.
import {multiply,translation} from "./transform-tools.mjs";
export const CAMERA_MOVES=Object.freeze([["still","Still frame"],["push","Slow push in"],["pull","Pull back"],["pan","Horizontal pan"],["rise","Vertical sweep"],["tilt","Gentle rotation"],["drift","Looping cinematic drift"]].map(Object.freeze));
export const CAMERA_FRAMES=Object.freeze([["source","Original artwork",0,0],["square","Square · 1:1",1,1],["wide","Landscape · 16:9",16,9],["portrait","Portrait · 9:16",9,16],["social","Social portrait · 4:5",4,5]].map(Object.freeze));
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
const exact=(v,keys)=>v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const num=(v,a,b)=>typeof v==="number"&&Number.isFinite(v)&&v>=a&&v<=b;
export function defaultCamera(){return {version:1,frame:"source",move:"still",strength:40,direction:"right",focus:[.5,.5],depth:[]};}
export function validateCamera(raw,objects){
 check(exact(raw,["version","frame","move","strength","direction","focus","depth"])&&raw.version===1&&CAMERA_FRAMES.some(a=>a[0]===raw.frame)&&CAMERA_MOVES.some(a=>a[0]===raw.move)&&Number.isInteger(raw.strength)&&num(raw.strength,0,100)&&["left","right"].includes(raw.direction)&&Array.isArray(raw.focus)&&raw.focus.length===2&&raw.focus.every(v=>num(v,0,1)),"Invalid camera configuration.");
 check(Array.isArray(raw.depth)&&raw.depth.length<=256,"Invalid camera depth.");
 const ids=new Set(objects.filter(o=>o.kind==="layer").map(o=>o.id)),seen=new Set();
 const depth=raw.depth.map(d=>{check(exact(d,["id","value"])&&ids.has(d.id)&&!seen.has(d.id)&&[-1,0,1].includes(d.value),"Invalid or duplicate depth layer.");seen.add(d.id);return {id:d.id,value:d.value};}).filter(d=>d.value!==0).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 return {version:1,frame:raw.frame,move:raw.move,strength:raw.strength,direction:raw.direction,focus:[...raw.focus],depth};
}
export function sceneVersion(scene){return scene.links?5:scene.camera?4:scene.artwork?3:scene.program?2:1;}
export function editCamera(raw,changes){
 const s=structuredClone(raw),c=validateCamera({...defaultCamera(),...s.camera,...changes},s.objects);
 s.camera=c;s.version=sceneVersion(s);return s;
}
export function clearCamera(raw){const s=structuredClone(raw);delete s.camera;s.version=sceneVersion(s);return s;}
export function setCameraDepth(raw,id,value){
 const c=raw.camera||defaultCamera();
 return editCamera(raw,{depth:c.depth.filter(d=>d.id!==id).concat({id,value})});
}
export function cameraFrameDimensions(scene){
 const {width:W,height:H}=scene.source,c=scene.camera||defaultCamera(),f=CAMERA_FRAMES.find(a=>a[0]===c.frame);
 if(f[0]==="source")return [W,H];
 const edge=Math.max(W,H),r=f[2]/f[3];return r>=1?[edge,Math.max(1,Math.round(edge/r))]:[Math.max(1,Math.round(edge*r)),edge];
}
export function cameraFrameRect(scene,width,height){
 const [fw,fh]=cameraFrameDimensions(scene),scale=Math.min(width/fw,height/fh),w=fw*scale,h=fh*scale;
 return {x:(width-w)/2,y:(height-h)/2,width:w,height:h};
}
export function cameraPose(scene,ms){
 const c=scene.camera||defaultCamera(),t=Math.max(0,Math.min(1,ms/scene.durationMs)),u=t*t*(3-2*t),k=c.strength/100,sign=c.direction==="left"?-1:1;
 let zoom=1,dx=0,dy=0,angle=0;
 switch(c.move){
 case "push":zoom=1+.65*k*u;break;
 case "pull":zoom=1+.65*k*(1-u);break;
 case "pan":dx=sign*.18*k*(2*u-1);zoom=1+.3*k;break;
 case "rise":dy=-sign*.18*k*(2*u-1);zoom=1+.3*k;break;
 case "tilt":angle=sign*10*k*(2*u-1);zoom=1+.18*k;break;
 case "drift":dx=sign*.09*k*Math.sin(2*Math.PI*t);dy=.05*k*(1-Math.cos(2*Math.PI*t));zoom=1+.22*k;break;
 }
 // A focal point becomes the center of the zoom, not an object transform.
 dx+=(c.focus[0]-.5)*(1-1/zoom);dy+=(c.focus[1]-.5)*(1-1/zoom);
 return {zoom,dx,dy,angle};
}
export function cameraTransform(scene,frame,ms,depth=0){
 const {width:W,height:H}=scene.source,p=cameraPose(scene,ms),base=Math.min(frame.width/W,frame.height/H),scale=base*p.zoom;
 const rad=p.angle*Math.PI/180,a=Math.cos(rad)*scale,b=Math.sin(rad)*scale;
 // Depth changes translation only; no z-sort, perspective, or synthetic missing pixels.
 const factor=1+.35*depth;
 const cx=W/2+p.dx*W*factor,cy=H/2+p.dy*H*factor;
 return multiply(translation(frame.x+frame.width/2,frame.y+frame.height/2),multiply([a,b,-b,a,0,0],translation(-cx,-cy)));
}
