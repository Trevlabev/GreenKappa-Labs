// Friendly, deterministic 2D motions. Generate ordinary editable scene tracks.
// No AI, external runtime, raster mutation or executable expressions.
import {validateMotionScene,CHANNELS,LIMITS,detachProgram} from "./motion-scene.mjs";
export const PRESETS=Object.freeze([
 {id:"float",label:"Float",hint:"Gentle up and down",symbol:"↕"},
 {id:"pulse",label:"Pulse",hint:"Breathe in and out",symbol:"◉"},
 {id:"sway",label:"Sway",hint:"Rock side to side",symbol:"↔"},
 {id:"spin",label:"Spin",hint:"Full rotation",symbol:"⟳"},
 {id:"bounce",label:"Bounce",hint:"Playful lift and land",symbol:"⤒"},
 {id:"reveal",label:"Reveal",hint:"Fade into view",symbol:"◐"},
 {id:"slide",label:"Slide in",hint:"Arrive from the left",symbol:"→"},
 {id:"orbit",label:"Orbit",hint:"Small circular movement",symbol:"◎"},
 {id:"logo-reveal",label:"Logo reveal",hint:"Arrive, hold, fade out",symbol:"✦"},
 {id:"living-art",label:"Living artwork",hint:"Float and breathe",symbol:"◇"},
 {id:"showcase",label:"Showcase",hint:"Reveal, gently sway, exit",symbol:"◈"}
]);
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
export function presetChannels(id){
 switch(id){case"float":case"bounce":return ["y"];case"pulse":return ["scaleX","scaleY"];case"sway":case"spin":return ["rotation"];case"reveal":return ["opacity"];case"slide":return ["x","opacity"];case"orbit":return ["x","y"];case"logo-reveal":return ["opacity","scaleX","scaleY"];case"living-art":return ["y","scaleX","scaleY"];case"showcase":return ["opacity","rotation"];default:throw Error("Choose a motion.");}
}
export function applyPreset(raw,{id,target,strength=50,replace=false}){
 const s=detachProgram(validateMotionScene(raw)),channels=presetChannels(id),object=s.objects.find(o=>o.id===target);
 if(!object||!Number.isFinite(strength)||strength<10||strength>100||s.durationMs<4)throw Error("Invalid motion target or strength.");
 const conflicts=s.tracks.filter(t=>t.objectId===target&&channels.includes(t.channel));
 if(conflicts.length&&!replace)throw Error("This motion overlaps existing properties. Choose Replace to continue.");
 const p=object.pose,d=s.durationMs,k=strength/50,edge=Math.min(s.source.width,s.source.height),amp=edge*.055*k,rotation=12*k,scale=1+.09*k;
 const tracks=[];
 function track(channel,values,ease="ease-in-out"){
  const [lo,hi]=CHANNELS[channel],keys=values.map(([fraction,value,outgoing])=>({ms:Math.round(d*fraction),value:clamp(value,lo,hi),ease:outgoing||ease}));
  tracks.push({objectId:target,channel,keys});
 }
 switch(id){
 case"float":track("y",[[0,p.y],[.5,p.y-amp],[1,p.y]]);break;
 case"pulse":for(const ch of ["scaleX","scaleY"])track(ch,[[0,p[ch]],[.5,p[ch]*scale],[1,p[ch]]]);break;
 case"sway":track("rotation",[[0,p.rotation],[.25,p.rotation+rotation],[.75,p.rotation-rotation],[1,p.rotation]]);break;
 case"spin":track("rotation",[[0,p.rotation],[1,p.rotation+360]],"linear");break;
 case"bounce":track("y",[[0,p.y,"ease-out"],[.23,p.y-amp*1.7,"ease-in"],[.48,p.y,"ease-out"],[.61,p.y-amp*.55,"ease-in"],[.78,p.y],[1,p.y]]);break;
 case"reveal":track("opacity",[[0,0],[.65,p.opacity],[1,p.opacity]]);break;
 case"slide":track("x",[[0,p.x-edge*.22*k,"ease-out"],[.65,p.x],[1,p.x]]);track("opacity",[[0,0],[.5,p.opacity],[1,p.opacity]]);break;
 case"logo-reveal":track("opacity",[[0,0],[.2,p.opacity],[.8,p.opacity],[1,0]]);for(const ch of ["scaleX","scaleY"])track(ch,[[0,p[ch]*.85],[.2,p[ch]],[.8,p[ch]],[1,p[ch]*.96]]);break;
 case"living-art":track("y",[[0,p.y],[.5,p.y-amp],[1,p.y]]);for(const ch of ["scaleX","scaleY"])track(ch,[[0,p[ch]],[.5,p[ch]*scale],[1,p[ch]]]);break;
 case"showcase":track("opacity",[[0,0],[.2,p.opacity],[.8,p.opacity],[1,0]]);track("rotation",[[0,p.rotation-rotation],[.35,p.rotation+rotation*.5],[.7,p.rotation-rotation*.5],[1,p.rotation]]);break;
 case"orbit":track("x",[[0,p.x],[.25,p.x+amp],[.5,p.x],[.75,p.x-amp],[1,p.x]]);track("y",[[0,p.y],[.25,p.y-amp],[.5,p.y-amp*2],[.75,p.y-amp],[1,p.y]]);break;
 }
 s.tracks=s.tracks.filter(t=>t.objectId!==target||!channels.includes(t.channel)).concat(tracks);return validateMotionScene(s);
}
// A single identity parent keeps existing layer registration and local motion intact.
export function wholeArtwork(raw){
 const s=validateMotionScene(raw),existing=s.objects.find(o=>o.id==="artwork-motion-root");
 if(existing){if(existing.kind!=="group"||existing.parentId!==null||s.objects.some(o=>o!==existing&&o.parentId===null))throw Error("Whole artwork group has changed; select an individual object.");return {scene:s,target:existing.id};}
 if(s.objects.length>=LIMITS.objects)throw Error("No room for a whole-artwork group; select a layer.");
 const id="artwork-motion-root";s.objects.forEach(o=>{if(o.parentId===null)o.parentId=id;});
 s.objects.push({id,name:"Whole artwork",kind:"group",parentId:null,origin:[0,0],pivot:[s.source.width/2,s.source.height/2],asset:null,pose:{},visible:true});
 return {scene:validateMotionScene(s),target:id};
}
export function presetScene(raw,{id,target,strength,replace}){
 const base=target==="whole"?wholeArtwork(raw):{scene:raw,target};
 return applyPreset(base.scene,{id,target:base.target,strength,replace});
}

// Retime all tracks together; reject collisions rather than silently dropping keys.
export function retimeMotion(raw,durationMs){const s=detachProgram(validateMotionScene(raw));if(!Number.isInteger(durationMs)||durationMs<1000||durationMs>30000)throw Error("Choose a clip duration from 1–30 seconds.");const ratio=durationMs/s.durationMs;for(const t of s.tracks)for(const k of t.keys)k.ms=Math.round(k.ms*ratio);s.durationMs=durationMs;return validateMotionScene(s);}
