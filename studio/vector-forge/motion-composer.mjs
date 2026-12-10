// Artist-facing three-phase choreography, compiled into the existing motion scene.
import {validateMotionScene,CHANNELS,detachProgram} from "./motion-scene.mjs";
import {wholeArtwork} from "./motion-presets.mjs";
export const ENTRANCES=Object.freeze([["none","Already visible"],["fade","Soft fade"],["slide","Slide in"],["rise","Rise into view"],["pop","Pop into place"],["unfold","Turn into place"]]);
export const MOVEMENTS=Object.freeze([["none","Hold still"],["float","Float"],["pulse","Breathe"],["sway","Sway"],["orbit","Orbit"],["spin","Spin"],["living","Float + breathe"]]);
export const EXITS=Object.freeze([["none","Stay visible"],["fade","Fade away"],["slide","Slide away"],["sink","Sink away"],["shrink","Shrink away"]]);
export const PACING=Object.freeze({quick:[.15,.15],balanced:[.23,.23],cinematic:[.33,.25]});
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const has=(opts,id)=>opts.some(([k])=>k===id);
const assert=(ok,msg)=>{if(!ok)throw Error(msg);};
export function compositionPlan(raw,options){
 const s=detachProgram(validateMotionScene(raw));
 const {entrance="fade",movement="living",exit="fade",pacing="balanced",repeats=1,direction="right",strength=50,target="whole",stagger=false}=options||{};
 assert(has(ENTRANCES,entrance)&&has(MOVEMENTS,movement)&&has(EXITS,exit)&&Object.hasOwn(PACING,pacing)&&[1,2,3,4].includes(repeats)&&["left","right"].includes(direction)&&Number.isFinite(strength)&&strength>=10&&strength<=100&&typeof stagger==="boolean","Invalid composition choices.");
 assert(s.durationMs>=1000,"Composition requires at least one second.");
 let scene=s,targets;
 if(target==="whole"){const group=wholeArtwork(s);scene=group.scene;targets=[group.target];}
 else if(target==="layers"){
  const byId=new Map(s.objects.map(o=>[o.id,o]));const visible=o=>o.visible&&(o.parentId===null||visible(byId.get(o.parentId)));
  targets=s.objects.filter(o=>o.kind==="layer"&&visible(o)).map(o=>o.id);
 }else targets=s.objects.some(o=>o.id===target)?[target]:[];
 assert(targets.length,"Choose at least one visible artwork layer.");
 const conflicts=scene.tracks.filter(t=>targets.includes(t.objectId)).length;
 return {scene,targets,conflicts,options:{entrance,movement,exit,pacing,repeats,direction,strength,stagger:stagger&&target==="layers"}};
}
export function composeMotion(raw,options){
 const plan=compositionPlan(raw,options),{scene,targets}=plan;
 assert(!plan.conflicts||options?.replace===true,"This composition replaces existing animation on its targets. Confirm replacement first.");
 const {entrance,movement,exit,pacing,repeats,direction,strength,stagger}=plan.options;
 const d=scene.durationMs,[a,z]=PACING[pacing],intro=entrance==="none"?0:Math.round(d*a),outro=exit==="none"?0:Math.round(d*z),middleEnd=d-outro;
 const sign=direction==="right"?1:-1,k=strength/50,edge=Math.min(scene.source.width,scene.source.height),amp=edge*.055*k,slide=edge*.22*k;
 const tracks=[];
 for(const [idx,id] of targets.entries()){
  const o=scene.objects.find(o=>o.id===id),p=o.pose;
  // Cascade within allocated entrance/exit windows, never extending the clip.
  const fraction=stagger&&targets.length>1?idx/(targets.length-1):0;
  const start=Math.round(intro*.5*fraction),inEnd=intro?Math.round(intro*(stagger?.5+.5*fraction:1)):0;
  const outStart=outro?middleEnd+Math.round(outro*.5*fraction):d,outEnd=outro?middleEnd+Math.round(outro*(stagger?.5+.5*fraction:1)):d;
  const map=new Map(),used=new Set();
  const put=(ch,ms,value,ease="ease-in-out")=>{const [lo,hi]=CHANNELS[ch];if(!map.has(ch))map.set(ch,new Map());map.get(ch).set(ms,{ms,value:clamp(value,lo,hi),ease});};
  const span=(ch,from,to,first,last,ease="ease-in-out")=>{used.add(ch);put(ch,from,first,ease);put(ch,to,last);};
  const enter=(ch,v,ease="ease-out")=>{put(ch,0,v,"hold");span(ch,start,inEnd,v,p[ch],ease);};
  const endPose={...p};
  if(entrance!=="none")enter("opacity",0);
  if(entrance==="slide")enter("x",p.x-sign*slide);
  if(entrance==="rise")enter("y",p.y+slide*.65);
  if(entrance==="pop"){for(const ch of ["scaleX","scaleY"]){enter(ch,p[ch]*Math.max(.2,1-.28*k));const peak=Math.round(start+(inEnd-start)*.75);if(peak>start&&peak<inEnd)put(ch,peak,p[ch]*(1+.06*k),"ease-in-out");}}
  if(entrance==="unfold"){enter("rotation",p.rotation-sign*35*k);enter("scaleX",p.scaleX*.4);}
  const cycle=(ch,base,values)=>{used.add(ch);for(let i=0;i<repeats;i++){const t0=intro+(middleEnd-intro)*i/repeats,t1=intro+(middleEnd-intro)*(i+1)/repeats;for(const [f,v] of values)put(ch,Math.round(t0+(t1-t0)*f),base+v);}endPose[ch]=base;};
  if(movement==="float"||movement==="living")cycle("y",p.y,[[0,0],[.5,-amp],[1,0]]);
  if(movement==="pulse"||movement==="living")for(const ch of ["scaleX","scaleY"])cycle(ch,p[ch],[[0,0],[.5,p[ch]*.1*k],[1,0]]);
  if(movement==="sway")cycle("rotation",p.rotation,[[0,0],[.25,sign*12*k],[.75,-sign*12*k],[1,0]]);
  if(movement==="orbit"){cycle("x",p.x,[[0,0],[.25,sign*amp],[.5,0],[.75,-sign*amp],[1,0]]);cycle("y",p.y,[[0,0],[.25,-amp],[.5,-2*amp],[.75,-amp],[1,0]]);}
  if(movement==="spin"){endPose.rotation=p.rotation+sign*360*repeats;span("rotation",intro,middleEnd,p.rotation,endPose.rotation,"linear");}
  const leave=(ch,v)=>{span(ch,outStart,outEnd,endPose[ch],v,"ease-in");put(ch,d,v);};
  if(exit!=="none")leave("opacity",0);
  if(exit==="slide")leave("x",p.x+sign*slide);
  if(exit==="sink")leave("y",p.y+slide*.65);
  if(exit==="shrink")for(const ch of ["scaleX","scaleY"])leave(ch,p[ch]*Math.max(.15,1-.45*k));
  for(const ch of used){
   const m=map.get(ch);if(!m.has(0))put(ch,0,p[ch]);if(!m.has(d))put(ch,d,endPose[ch]);
   tracks.push({objectId:id,channel:ch,keys:[...m.values()].sort((a,b)=>a.ms-b.ms)});
  }
 }
 scene.tracks=scene.tracks.filter(t=>!targets.includes(t.objectId)).concat(tracks);
 return {scene:validateMotionScene(scene),targets,trackCount:tracks.length,phases:[intro,middleEnd-intro,outro]};
}
