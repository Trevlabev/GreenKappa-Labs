// Derived from the recovered, founder-authored Aperture show runtime.
// Three.js is bundled at the existing r188 revision. No private game data.
import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
const canvas=document.querySelector('canvas'),flat=document.querySelector('#flat');
const labels=[['ON AIR','THE JOB','LOCK IT IN','THINKING','THE REVEAL','NEXT REPLY','THE VERDICT','SPOTLIGHT','WINNER'],['ON AIR','FIRST REPLY','LOCK IT IN','INTERFERENCE','HANDOFF','OVERLOAD','MAYDAY','THE VERDICT','REBOOT','WINNER']];
const moods=[[2,1,2,4,3,5,7,2,3],[2,1,5,4,5,8,9,10,11,3]];
const clamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x));
const ping=(t,d)=>{const p=t%(2*d);return Math.min(p,2*d-p)};
const ease=t=>1-(1-clamp(t))**3;
const actionSet=g=>{const mixer=new T.AnimationMixer(g.scene);return {model:g.scene,mixer,actions:g.animations.map(clip=>({name:clip.name,duration:clip.duration,action:mixer.clipAction(clip)}))}};
function sample(entry,time){entry.action.time=clamp(time,0,Math.max(0,entry.duration-.0001))}
async function mount(){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
 const loader=new GLTFLoader(),stage=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.1,100);
 stage.background=new T.Color(0x141736);
 const [testing,containment,...robots]=await Promise.all(['aperture','chamber','scenario','interference','fault'].map(n=>loader.loadAsync(n+'.glb')));
 const rooms=[testing,containment].map(g=>{const x=actionSet(g);stage.add(x.model);for(const a of x.actions){a.action.play();a.action.paused=true}return x});
 const players=robots.map(g=>{const x=actionSet(g);stage.add(x.model);x.active=-1;return x});
 const bulbs=[],meters=[],blades=[],leds=[];
 testing.scene.traverse(o=>{if(!o.isMesh||Array.isArray(o.material))return;for(const [n,a] of Object.entries({Bulb:bulbs,Meter:meters,IrisBlade:blades,Strip:leds}))if(o.name.startsWith(n)){o.material=o.material.clone();o.userData.base=o.rotation.z;a.push(o)}});
 const key=new T.DirectionalLight(0xffe7cc,2.5);key.position.set(3,5,6);
 const rim=new T.PointLight(0x75ffe4,60);rim.position.set(-3,2,2);const other=new T.DirectionalLight(0x96b8ff,1.0);other.position.set(-7,3,-3);
 stage.add(new T.HemisphereLight(0xffedff,0x8865cc,1.36),key,rim,other);
 const label=document.createElement('canvas');label.width=1024;label.height=150;
 const tex=new T.CanvasTexture(label);tex.colorSpace=T.SRGBColorSpace;
 function plate(map,w,h){return new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))}
 const sign=plate(tex,4.55,.69);stage.add(sign);const housing=new T.Mesh(new T.BoxGeometry(4.85,.82,.15),new T.MeshStandardMaterial({color:0x181636}));stage.add(housing);
 // Approved card backs only, attached to real authored lift objects in each room.
 const textureLoader=new T.TextureLoader();
 for(let side=0;side<2;side++){
  const map=textureLoader.load('/static/assets/backs/'+(side?'interference':'scenario')+'.webp');map.colorSpace=T.SRGBColorSpace;
  for(let mode=0;mode<2;mode++){
   const tray=rooms[mode].model.getObjectByName(mode?(side?'CardLift1':'CardLift-1'):(side?'LiftR':'LiftL'));
   if(tray){const card=plate(map,mode?1.4:2.42,mode?1.96:3.39);tray.add(card);card.position.z=.24;}
  }
 }
 let prev='',lastMode=-1,frame=0;
 window.frameAt=(mode,event,age,ambient=age)=>{
  mode=mode?1:0;const c=mode===1,e=clamp(Math.trunc(event),0,labels[mode].length-1),words=labels[mode][e];
  const reaction=moods[mode][e],stress=c?Math.min(1,e/7)*(e>=8?.12:1):e===6?.6:0;
  const i=c?(e>=6&&e<=7?2:e>=2&&e<6?1:0):(e===6?2:e===3||e===5?1:0);
  const w=innerWidth,h=innerHeight;if(!w||!h)return false;
  const scale=Math.min(1,1200/w,740/h);if(canvas.width!==Math.floor(w*scale)||canvas.height!==Math.floor(h*scale))renderer.setSize(Math.floor(w*scale),Math.floor(h*scale),false);
  const rise=ease(age*1.3),bounce=Math.sin(age*8)*Math.exp(-age*2.5);
  camera.aspect=w/h;
  const distance=Math.max(c?21:21.5,(c?29:34)/camera.aspect);
  camera.position.set((1-rise)*1.6+.72*Math.sin(ambient*.42),c?1.2+.33*Math.cos(ambient*.56):.8+.38*Math.cos(ambient*.56),distance-(e>=4?.95:0)*rise);
  camera.lookAt(0,c?-.55:-.25,0);camera.updateProjectionMatrix();
  rooms.forEach((r,k)=>r.model.visible=k===mode);
  const room=rooms[mode],up=e>0&&e<(c?8:7);
  for(const a of room.actions){
   const lift=/lift/i.test(a.name);
   // Authored lifts rise then settle while meters, dial, scopes and plinth continue.
   sample(a,lift?(up?Math.min(a.duration*.5,age):0):ping(ambient*(.55+stress*.45),a.duration));
  }
  room.mixer.update(0);
  if(mode!==lastMode||words!==prev){lastMode=mode;prev=words;const ctx=label.getContext('2d');ctx.clearRect(0,0,1024,150);ctx.fillStyle=c?'#ff927b':'#f7ff44';ctx.font='900 112px system-ui';ctx.textAlign='center';ctx.fillText(words,512,115,990);tex.needsUpdate=true;document.querySelector('#classic').setAttribute('aria-pressed',c?'false':'true');document.querySelector('#cascade').setAttribute('aria-pressed',c?'true':'false')}
  housing.position.set(0,c?-3.1:-2.24,c?3.5:3.75);sign.position.copy(housing.position);sign.position.z+=.10;
  players.forEach(({model},k)=>model.visible=k===i);
  const actor=players[i],{model,mixer,actions}=actor;
  if(actor.active!==reaction){if(actor.active>=0)actions[actor.active].action.stop();actor.active=reaction;actions[reaction].action.reset().play();actions[reaction].action.paused=true}
  const act=actions[reaction];sample(act,ping(age+ambient*.12,act.duration));mixer.update(0);
  model.position.set(.15*Math.sin(ambient*1.4),.24+.13*Math.sin(ambient*2)+.32*bounce,c?1.7:1.12);
  model.rotation.set(-.04+.12*bounce,.14*Math.sin(ambient*.8)-.08,.06*Math.sin(ambient*1.5)+stress*.10*Math.sin(ambient*7));model.scale.setScalar((c?1.12:1.06)+.08*bounce);
  rim.color.set(c?0xff475e:0x75ffe4);rim.intensity=46+stress*40+6*Math.sin(ambient*1.3);
  bulbs.forEach((o,k)=>{o.material.emissiveIntensity=.35+Math.max(0,Math.sin(k*.52-3*ambient))**3*3;o.material.emissive.set(c?0xff594f:0xffc548)});
  meters.forEach((o,k)=>{o.material.emissiveIntensity=(k%10)<3+stress*6+2*Math.sin(ambient*3+k*.2)?2:.08});
  blades.forEach((o,k)=>{o.rotation.z=o.userData.base+.12*Math.sin(ambient*.9+k*.17)+stress*.4});
  leds.forEach(o=>o.material.emissive.set(c?0xff586a:0x59ffe4));
  canvas.dataset.room=c?'containment':'testing';canvas.dataset.nativeAnimationCount=String(room.actions.length);canvas.dataset.frame=String(++frame);
  const tray=room.model.getObjectByName(c?'CardLift-1':'LiftL');canvas.dataset.cue=words+' '+(tray?.position.y??0);
  renderer.render(stage,camera);return true;
 };
 window.afStageReady=true;window.dispatchEvent(new Event('af-chamber-ready'));
}
mount().catch(error=>{console.warn('Stage initialization failed',error);canvas.hidden=true;flat.hidden=false;flat.src='scenario.webp';window.frameAt=(mode,e)=>{flat.src=e===6?'fault.webp':mode?'interference.webp':'scenario.webp';return false};window.afStageReady=true;window.dispatchEvent(new Event('af-chamber-ready'))});
