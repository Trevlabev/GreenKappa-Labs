import {cardModel,backModel,titanModel,boonModel,receiptModel,miracleModel} from './card-library-v07.js';
/* SGLD — Spatial tabletop v0.10-P. Presentation only; receives a filtered game-state projection and explicit resolution events. Original GLB bytes and candidate rules unchanged. */
import * as THREE from 'https://esm.sh/three@0.170.0';
import {GLTFLoader} from 'https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js';
import {OrbitControls} from 'https://esm.sh/three@0.170.0/examples/jsm/controls/OrbitControls.js';
import {referenceByName} from './reference-cards.js';
const N=['The Gap That Hungers','The First Unpaid Cause','The Future That Refused','The Wound Before Light','The Last Witness','The Geometry That Cannot Close','The Choir Without Voices','The Unfinished Constant'];
const D=cardModel;
const T=titanModel;
const M=cardModel;
const S=n=>'assets/seals/SGLD_'+n.toUpperCase()+'_PREMIUM_DIE_STRUCK_3D_v0.3-P.glb';
const BANK={x:7.2,z:3.8},RITUAL={x:0,z:2.15},DRAW={x:7.2,z:5.2},DISCARD={x:8.65,z:5.2};
const LEDGER='assets/ledger/SGLD_DIVINE_LEDGER_PREMIUM_PHYSICAL_BOARD_v0.3-P.glb';
const DIE='assets/die/SGLD_D8_DIE_OF_UNMAKING_v0.2-P_UNAPPROVED.glb';
const MODELS=new Set(Array.from({length:18},(_,i)=>'M'+String(i+1).padStart(2,'0')));
const $=id=>document.getElementById(id);
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const front=new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI/2,0,0));
const back=new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI/2,0,Math.PI));
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const cache=new Map(), entities=new Map(), tasks=new Map(), labels=new Map();
const loader=new GLTFLoader(), clock=new THREE.Clock();
let root,stage,info,renderer,scene,camera,orbit,resizeObserver,last,viewMode='table',runId=0,raf=0,init=false,rollSeq=0,latest=null,pendingRoll=null,rollQueue=[],visible=false,contextLost=false,activeEvent=null,eventQueue=[],lastFrame=0;const flights=new Set(),counters=new Map(),failed=new Set();
const ease=t=>1-Math.pow(1-t,3);
// Original procedural tabletop surface. No replacement of source card artwork.
function exchequerSurface(){
 const c=document.createElement('canvas');c.width=2048;c.height=1440;const g=c.getContext('2d'),W=c.width,H=c.height;
 const X=x=>W/2+x/20.3*W,Y=z=>H/2+z/14.3*H;
 const grad=g.createRadialGradient(W/2,H*.43,50,W/2,H*.48,W*.68);
 grad.addColorStop(0,'#29243a');grad.addColorStop(.42,'#151320');grad.addColorStop(.76,'#0c0c15');grad.addColorStop(1,'#07080f');g.fillStyle=grad;g.fillRect(0,0,W,H);
 let seed=14317;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<16000;i++){const x=rand()*W,y=rand()*H;g.fillStyle=i%2?'rgba(184,161,204,.035)':'rgba(0,0,0,.11)';g.fillRect(x,y,1+rand()*2,1+rand()*2)}
 const gold='rgba(193,153,101,.66)',faint='rgba(167,135,100,.19)',dim='rgba(123,104,143,.25)';
 function line(points,color=gold,width=2){g.strokeStyle=color;g.lineWidth=width;g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()}
 function frame(x,z,w,h,color=gold){const a=X(x-w/2),b=Y(z-h/2),d=X(x+w/2),e=Y(z+h/2),k=17;line([[a+k,b],[d-k,b],[d,b+k],[d,e-k],[d-k,e],[a+k,e],[a,e-k],[a,b+k],[a+k,b]],color,2)}
 function circle(x,z,r,color=faint,width=2){g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.ellipse(X(x),Y(z),r*W/20.3,r*H/14.3,0,0,Math.PI*2);g.stroke()}
 function label(x,z,t){g.fillStyle='#bca17e';g.font='600 20px Georgia';g.textAlign='center';g.fillText(t,X(x),Y(z))}
 frame(0,0,19.85,13.85,gold);frame(0,0,19.50,13.50,faint);
 for(const x of [-9.35,9.35])for(const z of [-6.55,6.55]){const a=X(x),b=Y(z);line([[a-18,b],[a,b-18],[a+18,b],[a,b+18],[a-18,b]],gold,3);circle(x,z,.08,gold,2)}
 for(const radius of [2.6,2.73,4.3,4.44])circle(0,-.15,radius,radius===2.73?gold:faint,radius===2.73?3:2);
 for(let j=0;j<16;j++){const a=j*Math.PI/8;line([[X(Math.cos(a)*4.3),Y(-.15+Math.sin(a)*4.3)],[X(Math.cos(a)*4.44),Y(-.15+Math.sin(a)*4.44)]],gold,2)}
 for(const x of [-2.55,0,2.55])frame(x,-.95,2.23,3.05,dim);
 frame(-6.8,1,3.8,2.6,gold);frame(6.8,1,2.3,2.1,gold);frame(0,4.95,7.4,2.65,faint);frame(7.85,5.2,2.8,2.6,faint);
 label(0,-2.75,'THE THREE SEALED THRONES');label(-6.8,-.52,'COVENANT REGISTER');label(6.8,-.28,'THE DIE OF UNMAKING');
 // Deliberately discontinuous gilded seams, not literal cracks in the source card art.
 for(const pts of [[[-9.6,-1],[-8.7,-.7],[-8.35,-1.0],[-7.6,-.55]],[[-9.6,3],[-8.9,2.9],[-8.4,3.45]],[[9.6,-2.5],[8.9,-2.1],[8.5,-2.35],[7.7,-1.8]],[[3.8,6.75],[4.1,6.2],[4.8,6.0]], [[-4.2,-6.75],[-3.8,-6.2],[-3.0,-6.1]]])line(pts.map(([x,z])=>[X(x),Y(z)]),faint,3);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return t
}
function proxyFace(title,caption,tint){
 const c=document.createElement('canvas');c.width=512;c.height=716;const g=c.getContext('2d');
 const card=referenceByName[String(title||'').toLowerCase()],family=card?.family||'Development reference',accent=family==='Good Boon'?'#b4dcb1':family==='Bad Boon'?'#eea3ad':family==='Covenant'?'#e0ba83':'#91e4ec';
 const gr=g.createLinearGradient(0,0,512,716);gr.addColorStop(0,'#30223d');gr.addColorStop(.5,'#12101d');gr.addColorStop(1,'#261d31');g.fillStyle=gr;g.fillRect(0,0,512,716);
 g.strokeStyle='#b99a71';g.lineWidth=4;g.strokeRect(20,20,472,676);g.strokeStyle='#755b6d';g.lineWidth=2;g.strokeRect(30,30,452,656);
 g.textAlign='center';g.fillStyle=accent;g.font='600 19px system-ui';g.fillText((card?.id?card.id+' · ':'')+family.toUpperCase(),256,67,430);
 g.save();g.translate(256,185);g.strokeStyle=accent;g.lineWidth=3;for(const r of [43,62,86]){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke()}g.rotate(Math.PI/4);g.fillStyle='#'+(tint||0x382642).toString(16).padStart(6,'0');g.fillRect(-44,-44,88,88);g.strokeRect(-44,-44,88,88);g.restore();
 function wrap(str,width){let lines=[],line='';for(const word of String(str).split(' ')){let n=line?line+' '+word:word;if(g.measureText(n).width>width&&line){lines.push(line);line=word}else line=n}if(line)lines.push(line);return lines}
 function fit(str,x,y,w,h,max,min,color,font){g.fillStyle=color;let lines,px;for(px=max;px>=min;px--){g.font='600 '+px+'px '+font;lines=wrap(str,w);if(lines.length*px*1.25<=h)break}const lineHeight=Math.max(min,px)*1.25;g.font='600 '+Math.max(min,px)+'px '+font;lines=wrap(str,w);lines.forEach((l,i)=>g.fillText(l,x,y+i*lineHeight,w))}
 fit(title||'Unknown artifact',256,304,410,94,34,22,'#f7d7ab','Georgia');
 g.fillStyle=accent;g.font='600 20px system-ui';g.fillText(caption||'REFERENCE CARD',256,409,425);
 fit(card?.effect||'See the original rules and controls.',256,447,410,183,25,15,'#ece0d7','system-ui');
 g.fillStyle='#c5a8a0';g.font='600 17px system-ui';g.fillText('UNAPPROVED DIGITAL REFERENCE',256,665,420);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t
}
const colors={Veshka:0xe954a7,Ravel:0xe76c55,Gilt:0xe4ba64,Riff:0xc964e6,Nulve:0x56c9f5,Tally:0xbade65,Keth:0x838aff,Noid:0xb3b3c9};
function fetchModel(url){if(!cache.has(url)){let p=loader.loadAsync(url).catch(e=>{cache.delete(url);throw e});cache.set(url,p)}return cache.get(url)}
function setStatus(x){if(info)info.textContent=x}
function diagnostics(){
 if(!root)return;
 const items=[...entities.values()],models=items.filter(e=>e.url);
 root.dataset.modelsPending=String(models.filter(e=>!e.loaded).length);
 root.dataset.modelsLoaded=String(models.filter(e=>e.loaded&&!e.fallback).length);
 root.dataset.modelsFailed=String(models.filter(e=>e.fallback).length);
 root.dataset.seats=String(latest?.players.length||0);
 root.dataset.webgl=contextLost?'lost':renderer?'ready':'unavailable';
 const state=$('spatial-model-status');if(state){const msg=Number(root.dataset.modelsFailed)?'Original model unavailable · neutral fallback':Number(root.dataset.modelsPending)?'Loading original artifacts…':'Original artifacts ready';if(state.textContent!==msg)state.textContent=msg}
}
function tween(key,ms,fn,done){if(reduced||!ms){fn(1);done?.();return}tasks.set(key,{begin:performance.now(),ms,fn,done})}
function move(e,pos,q,ms=500,lift=0){const start=e.position.clone(),initial=e.quaternion.clone();tween(e.uuid,ms,t=>{e.position.lerpVectors(start,pos,ease(t));e.position.y+=Math.sin(Math.PI*t)*lift;e.quaternion.slerpQuaternions(initial,q,ease(t))})}
function textLabel(id,txt,pos,color='#eee1cb',size=.34){let item=labels.get(id);if(item?.text===txt){item.sprite.position.copy(pos);return}if(item){scene.remove(item.sprite);item.sprite.material.map.dispose();item.sprite.material.dispose()}const c=document.createElement('canvas');c.width=768;c.height=128;let ctx=c.getContext('2d');ctx.font='bold 46px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#0b0817e8';ctx.beginPath();ctx.roundRect(8,8,752,112,19);ctx.fill();ctx.strokeStyle='#bd946b';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle=color;ctx.fillText(txt,384,64,720);const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,depthTest:false,transparent:true}));sprite.position.copy(pos);sprite.scale.set(size*6,size,1);sprite.renderOrder=20;scene.add(sprite);labels.set(id,{sprite,text:txt})}
function removeLabel(id){let a=labels.get(id);if(a){scene.remove(a.sprite);a.sprite.material.map.dispose();a.sprite.material.dispose();labels.delete(id)}}
function clean(key){
 const e=entities.get(key);if(!e)return;entities.delete(key);tasks.delete(e.group.uuid);scene.remove(e.group);e.owned?.forEach(x=>x.dispose());removeLabel(key)
}
async function ensure(key,url,width,pos,q,options={}){
 let e=entities.get(key);const mode=options.mode||'front',signature=String(url)+'|'+mode+'|'+width+'|'+(options.proxyTitle||'')+'|'+(options.proxyCaption||'');
 if(e&&e.signature===signature){
  e.group.userData.click=options.click;e.target={pos:pos.clone(),q:q.clone(),options};
  if(e.loaded&&(!e.positioned||e.dest.distanceTo(pos)>.02||e.destQ.angleTo(q)>.03)){
   e.dest=pos.clone();e.destQ=q.clone();move(e.group,pos,q,options.ms??440,options.lift??0);e.positioned=true
  }
  return e
 }
 if(e)clean(key);
 const group=new THREE.Group();group.position.copy(options.from||pos);group.quaternion.copy(options.initialQ||q);group.userData.click=options.click;scene.add(group);
 e={group,url,signature,loaded:false,target:{pos:pos.clone(),q:q.clone(),options},positioned:false,owned:[]};entities.set(key,e);
 try{
  if(url&&failed.has(signature))throw Error('Previously unavailable model');
  let model,size,center;
  if(!url){
   const geo=new THREE.BoxGeometry(1,1.4,.055),texture=proxyFace(options.proxyTitle,options.proxyCaption,options.tint),edge=new THREE.MeshStandardMaterial({color:0x271c32,roughness:.72,metalness:.2}),face=new THREE.MeshBasicMaterial({map:texture});
   e.owned.push(geo,texture,edge,face);model=new THREE.Mesh(geo,[edge,edge,edge,edge,face,edge]);
  }else{
   const gltf=await fetchModel(url);if(entities.get(key)!==e)return null;model=gltf.scene.clone(true);
   if(mode==='hidden'){
    const frontMeshes=[];model.traverse(o=>{if(o.isMesh&&(o.name+' '+(o.geometry?.name||'')).toUpperCase().includes('_FRONT'))frontMeshes.push(o)});
    if(!frontMeshes.length)throw Error('Concealed model front could not be isolated');frontMeshes.forEach(o=>{o.visible=false});
   }
  }
  const bounds=new THREE.Box3().setFromObject(model);center=bounds.getCenter(V(0,0,0));size=bounds.getSize(V(0,0,0));
  const inner=new THREE.Group();inner.add(model);model.position.sub(center);const k=width/Math.max(size.x,.0001);inner.scale.setScalar(k);group.add(inner);e.model=model;e.scale=k;e.loaded=true;
  const dest=e.target;e.dest=dest.pos.clone();e.destQ=dest.q.clone();move(group,dest.pos,dest.q,dest.options.ms??600,dest.options.lift??.3);e.positioned=true;return e;
 }catch(err){
  if(entities.get(key)===e){if(url)failed.add(signature);console.warn('SGLD spatial model unavailable',url,err);const geo=new THREE.BoxGeometry(width,width*1.25,.06),mat=new THREE.MeshStandardMaterial({color:0x382b43,roughness:.8});e.owned.push(geo,mat);group.add(new THREE.Mesh(geo,mat));e.loaded=true;e.fallback=true;const dest=e.target;e.dest=dest.pos.clone();e.destQ=dest.q.clone();move(group,dest.pos,dest.q,200,0);e.positioned=true;const label=labels.get(key);if(label)textLabel(key,label.text+' · MODEL UNAVAILABLE',label.sprite.position.clone(),'#ffb5c5',.26);setStatus('An original model is unavailable; the neutral placeholder and accessible text controls preserve gameplay.')}
  return null
 }
}

function layout(){
 const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
 renderer.setSize(w,h,false);const aspect=w/h;const frame={table:[10.55,6.25],overhead:[10.55,7.45],ritual:[4.2,3.9],hand:[4.1,3.15],ledger:[2.55,3.0],die:[2.15,2.6]}[viewMode]||[10.55,6.25],halfY=Math.max(frame[1],frame[0]/aspect);camera.left=-halfY*aspect;camera.right=halfY*aspect;camera.top=halfY;camera.bottom=-halfY;camera.updateProjectionMatrix()
}
function setCamera(mode='table'){
 viewMode=mode;const top=mode==='overhead';const [x,z]=({table:[0,0],overhead:[0,0],ritual:[0,-.6],hand:[0,5.0],ledger:[-6.8,1.0],die:[6.8,1.0]})[mode]||[0,0];
 orbit.target.set(x,0,z);camera.position.set(x,top?23:17.8,z+(top?2.5:12.4));camera.zoom=1;layout();orbit.update();root.dataset.view=mode;
 const heading=$('spatial-view-title');if(heading)heading.textContent=({table:'Full table',overhead:'Overhead plan',ritual:'Titan sanctuary',hand:'Your private hand',ledger:'Covenant register',die:'Die of Unmaking'})[mode];
 for(const b of root.querySelectorAll('[data-table-view]'))b.setAttribute('aria-pressed',String(b.dataset.tableView===mode));
}
function resetCamera(){setCamera('table')}
// Player 0 remains at the near edge; every other seat is unique.
export function seatPlan(count){
 const rivals={
  3:[[-5.7,-4.3],[5.7,-4.3]],
  4:[[-6.0,-4.0],[0,-5.15],[6.0,-4.0]],
  5:[[-8.0,-2.3],[-3.5,-5.0],[3.5,-5.0],[8.0,-2.3]],
  6:[[-8.1,-2.15],[-4.3,-4.9],[0,-5.25],[4.3,-4.9],[8.1,-2.15]]
 }[count];
 if(!rivals)throw Error('Expected 3–6 gods');
 return [[-6.4,5.0],...rivals].map(([x,z])=>({x,z}));
}
function seat(id){return seatPlan(latest?.players.length||3)[id]||BANK}
function byName(name){const i=latest?.players.findIndex(x=>x.name===name)??-1;return i>=0?seat(i):BANK}
function tokenFlight(from,to,count,kind='devotion'){
 if(!count||reduced||!visible||!scene)return;
 const color=kind==='glory'?0xffc66a:0x6ad9ff;
 for(let i=0;i<Math.min(count,10);i++){
  const material=new THREE.MeshStandardMaterial({color,emissive:kind==='glory'?0x8d5717:0x194b8d,metalness:.68,roughness:.23});
  const geometry=new THREE.CylinderGeometry(.14,.14,.065,20),mesh=new THREE.Mesh(geometry,material);scene.add(mesh);flights.add(mesh);
  const a=V(from.x,.42,from.z),b=V(to.x,.42,to.z);mesh.position.copy(a);
  tween('flight-'+mesh.uuid,680+i*75,t=>{mesh.position.lerpVectors(a,b,ease(t));mesh.position.y+=Math.sin(Math.PI*t)*(1.1+i*.1);mesh.rotation.z=t*6;mesh.rotation.x=t*8},()=>{disposeFlight(mesh)})
 }
}
function disposeFlight(mesh){scene.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();flights.delete(mesh)}
function clearCounters(){for(const c of counters.values()){scene.remove(c.group);c.geo.dispose();c.dev.dispose();c.glory.dispose();c.marker.geometry.dispose();c.marker.material.dispose()}counters.clear()}
function counterStack(p,i){
 const a=seat(i),signature=[p.name,p.dev,p.glory,latest.turn===i].join('|');let entry=counters.get(i);
 if(entry?.signature===signature)return;
 if(entry){scene.remove(entry.group);entry.geo.dispose();entry.dev.dispose();entry.glory.dispose();entry.marker.geometry.dispose();entry.marker.material.dispose()}
 const group=new THREE.Group(),geo=new THREE.CylinderGeometry(.13,.13,.055,18),dev=new THREE.MeshStandardMaterial({color:0x53c7dd,metalness:.55,roughness:.3}),glory=new THREE.MeshStandardMaterial({color:0xe2af5e,metalness:.7,roughness:.25});
 // Display up to ten physical counters in each color. Exact signed balances remain in the label.
 for(const [n,mat,dx] of [[p.dev,dev,-.19],[p.glory,glory,.19]])for(let j=0;j<Math.max(0,Math.min(10,n));j++){const m=new THREE.Mesh(geo,mat);m.position.set(a.x+1.19+dx,.07+j*.06,a.z+.5);group.add(m)}
 const marker=new THREE.Mesh(new THREE.RingGeometry(.96,1.02,64),new THREE.MeshBasicMaterial({color:latest.turn===i?0xffd08f:(colors[p.name]||0x69516b),side:THREE.DoubleSide,transparent:true,opacity:latest.turn===i?.95:.45}));marker.rotation.x=-Math.PI/2;marker.position.set(a.x,.014,a.z);group.add(marker);scene.add(group);counters.set(i,{group,geo,dev,glory,marker,signature})
}

function showRoll(result){
 const seq=++rollSeq;const dieEntity=entities.get('die');
 if(!result||!dieEntity?.loaded){if(result)pendingRoll=result;return}pendingRoll=null;
 const die=dieEntity.group;tasks.delete(die.uuid);const face=dieEntity.model?.getObjectByName('FACE_'+String(result).padStart(2,'0')+'_TEXTURED');
 if(!face){setStatus('D8 '+result+' (face geometry unavailable)');textLabel('roll-result','NATURAL '+result,V(6.8,.8,2.0),'#f7cb88',.39);if(rollQueue.length)showRoll(rollQueue.shift());return;}
 // Verified from all eight actual named triangular face meshes in the source GLB.
 const faceNormals=[[1,1,1],[-1,1,1],[-1,1,-1],[1,1,-1],[1,-1,1],[-1,-1,1],[-1,-1,-1],[1,-1,-1]];
 const normal=V(...faceNormals[result-1]).normalize();
 const target=new THREE.Quaternion().setFromUnitVectors(normal,V(0,1,0));
 const origin=V(6.8,.53,1.0);
 tween('die-spin',1050,t=>{die.position.copy(origin);die.position.y+=Math.sin(Math.PI*t)*1.25;if(t<.72){die.quaternion.setFromEuler(new THREE.Euler(t*19,t*24,t*16))}else{const pivot=new THREE.Quaternion().setFromEuler(new THREE.Euler(.72*19,.72*24,.72*16));die.quaternion.slerpQuaternions(pivot,target,ease((t-.72)/.28))}},()=>{if(seq!==rollSeq)return;die.quaternion.copy(target);die.position.copy(origin);if(latest?.roll===result)textLabel('roll-result','NATURAL '+result+(latest.resolvedRoll&&latest.resolvedRoll!==result?' / KETH '+latest.resolvedRoll:''),V(6.8,.8,2.0),'#f7cb88',.39);setStatus('The Die of Unmaking lands on '+result+'.');if(rollQueue.length)showRoll(rollQueue.shift())});
}
function newSession(){
 runId++;for(const key of [...entities.keys()])clean(key);for(const key of [...labels.keys()])removeLabel(key);
 for(const f of [...flights])disposeFlight(f);clearCounters();tasks.clear();pendingRoll=null;rollQueue=[];eventQueue=[];activeEvent=null;rollSeq++;last=null;latest=null;showEvent('AWAKENING TABLE','A new reckoning begins.');setStatus('Loading original 3D game pieces…')
}
function isActionAllowed(){return !!latest?.ready&&!latest.over&&!$('modal')?.classList.contains('open')}
function activate(selector,index,prefix){
 if(!isActionAllowed())return;
 const host=document.querySelectorAll(selector)[index];if(!host)return;
 const target=prefix?[...host.querySelectorAll('button')].find(b=>b.textContent.startsWith(prefix)):host;
 if(target&&!target.disabled)target.click();
}
function renderTurn(){
 const p=latest.players[latest.turn],self=latest.players[0],debt=latest.loans.find(l=>l.borrower===0);
 const phase=latest.over?'Reckoning complete':latest.usedMove?'Settlement':latest.phase==='worship'?'Worship':latest.phase==='move'?'Resolving Miracle':'Powers & one Move';
 $('spatial-round').textContent='ROUND '+latest.round+' / '+latest.maxRounds;
 $('spatial-turn').textContent=latest.over?'Final Reckoning':p.name+(latest.turn===0?' · your turn':' · rival turn');
 $('spatial-phase').textContent=phase;
 $('spatial-debt').textContent=debt?'Owe 3 D · '+(debt.due>latest.maxRounds?'Final Reckoning':'round '+debt.due):'No outstanding debt';
 $('spatial-debt').classList.toggle('due',!!debt&&debt.due<=latest.round);
 const selected=latest.hand[latest.selected],original=document.querySelectorAll('#hand .miracle')[latest.selected],panel=$('spatial-selection');panel.replaceChildren();
 const name=document.createElement('strong'),effect=document.createElement('p'),funding=document.createElement('span');
 name.textContent=selected?selected.name+' · '+selected.cost+' D':'Select a Miracle';
 effect.textContent=selected?(original?.querySelector('small')?.textContent||'Read the original hand below.'):'Review the exact effect and available funding before committing your Move.';
 funding.textContent=selected?(original?.querySelector('.funding')?.textContent||'Check the legal funding controls.'):'';
 funding.className='spatial-funding'+(original?.querySelector('.funding.short')?' short':'');
 panel.append(name,effect,funding);
}
function renderDock(){
 const host=$('spatial-actions');if(!host)return;
 const originals=[...document.querySelectorAll('#controls button')].map(b=>({b,label:b.textContent,group:'move'}));
 document.querySelectorAll('#actions button').forEach(b=>{if(!b.textContent.startsWith('View my deity')&&!b.textContent.startsWith('Awaken Titan'))originals.push({b,label:b.textContent,group:'powers'})});
 document.querySelectorAll('#titans .titan').forEach((t,i)=>{const b=[...t.querySelectorAll('button')].find(x=>/^(Awaken|Invoke)/.test(x.textContent));if(b)originals.push({b,label:(latest.titans[i].awake?'Invoke · '+latest.titans[i].name:'Awaken · Sealed Titan '+(i+1)),group:'powers'})});
 // Local hand controls provide an equivalent keyboard/touch target even when the board is zoomed out.
 const hand=$('spatial-hand');if(hand){const was=document.activeElement?.dataset?.handId;
 hand.replaceChildren(...latest.hand.map((c,i)=>{const b=document.createElement('button');b.className='spatial-hand-card';b.dataset.handId=c.id;b.setAttribute('aria-pressed',String(latest.selected===i));b.disabled=!latest.ready;
 const title=document.createElement('strong');title.textContent=c.name;const price=document.createElement('span');price.textContent=c.cost+' DEVOTION';b.append(title,price);b.onclick=()=>activate('#hand .miracle',i);return b}));
 if(was){const b=[...hand.children].find(x=>x.dataset.handId===was);if(b&&!b.disabled)b.focus({preventScroll:true})}}
 const score=$('spatial-scores');if(score){
 score.replaceChildren(...latest.players.map((p,i)=>{const d=document.createElement('div');d.className='spatial-score'+(latest.turn===i?' active':'');d.style.setProperty('--deity','#'+(colors[p.name]||0x846a8b).toString(16).padStart(6,'0'));if(latest.turn===i)d.setAttribute('aria-current','true');const n=document.createElement('strong');n.textContent=p.name+(i===0?' · YOU':'');const a=document.createElement('span');a.textContent=p.dev+' D · '+p.glory+' G';d.append(n,a);return d}))}
 const oldFocus=document.activeElement?.dataset?.actionLabel;
 const groups=[['move','YOUR MOVE & SETTLEMENT'],['powers','DIVINE POWERS & TITANS']].map(([key,label])=>{
 const section=document.createElement('section');section.className='spatial-action-group';section.setAttribute('aria-label',label);
 const h=document.createElement('h3');h.textContent=label;const body=document.createElement('div');body.className='spatial-action-grid';
 for(const {b,label:caption} of originals.filter(x=>x.group===key)){const copy=document.createElement('button');copy.textContent=caption;copy.dataset.actionLabel=caption;copy.disabled=b.disabled;copy.className=b.className;copy.onclick=()=>{if(!b.disabled&&!$('modal')?.classList.contains('open'))b.click()};body.append(copy)}
 section.append(h,body);return section});
 host.replaceChildren(...groups);if(oldFocus){const b=[...host.querySelectorAll('button')].find(x=>x.dataset.actionLabel===oldFocus);if(b&&!b.disabled)b.focus({preventScroll:true})}
 renderTurn();
}
function syncState(next){
 if(!init||!renderer||!visible||!next)return;
 const prev=last;last=next;latest=next;
 const currentKeys=new Set(['ledger','die']);
 ensure('ledger',LEDGER,3.0,V(-6.8,.13,1.0),front,{ms:550});
 if(!entities.has('die'))ensure('die',DIE,1.15,V(6.8,.53,1),new THREE.Quaternion(),{ms:250,lift:0}).then(e=>{if(e&&pendingRoll)showRoll(pendingRoll);else if(e&&latest?.roll)showRoll(latest.roll)});
 if(next.roll)textLabel('roll-result','NATURAL '+next.roll+(next.resolvedRoll&&next.resolvedRoll!==next.roll?' / KETH '+next.resolvedRoll:''),V(6.8,.8,2.0),'#f7cb88',.4);
 else if(!tasks.has('die-spin'))removeLabel('roll-result');
 next.players.forEach((p,i)=>{
  const a=seat(i),key='deity-'+i;currentKeys.add(key);
  ensure(key,D(p.name),1.38,V(a.x,.12,a.z),front,{from:V(0,.4,-.1),lift:.35});
  const labelZ=a.z+(i===0?-1.63:-1.57);
  textLabel('player-'+i,(next.turn===i?'▶ ':'')+p.name+(i===0?' · YOU':'')+'   '+p.dev+' D / '+p.glory+' G',V(a.x,.56,labelZ),next.turn===i?'#ffd694':'#e8dfd0',.43);
  counterStack(p,i);
  if(i>0)for(let j=0;j<p.handCount;j++){
   const k='rival-'+i+'-'+j;currentKeys.add(k);ensure(k,backModel('miracles'),.68,V(a.x+(j-(p.handCount-1)/2)*.36,.13+j*.018,a.z+1.47),back,{mode:'hidden',from:prev?V(a.x,.3,a.z):V(DRAW.x,.35,DRAW.z),ms:430,lift:.28});
  }
 });
 next.titans.forEach((t,i)=>{
  const key='titan-'+i,x=(i-1)*2.55;currentKeys.add(key);
  const changed=!!prev&&!prev.titans[i]?.awake&&t.awake;
  ensure(key,t.awake?T(t.id):backModel('titans'),2.03,V(x,.13,-.95),t.awake?front:back,{mode:t.awake?'front':'hidden',initialQ:changed?back:t.awake?front:back,from:V(x,changed?.65:.15,-.95),ms:changed?900:450,lift:changed?.75:.1,click:()=>activate('#titans .titan',i,t.awake?'Invoke':'Awaken')});
  textLabel(key,t.awake?t.name:'SEALED TITAN '+(i+1),V(x,.42,.79),'#f5d5ad',.32);
 });
 next.hand.forEach((c,i)=>{
  const key='hand-'+c.id,exact=MODELS.has(c.id),x=(i-(next.hand.length-1)/2)*1.95;currentKeys.add(key);
  const pos=V(x,next.selected===i?.5:.13,5.0);
  ensure(key,exact?M(c.id):null,1.62,pos,front,{mode:exact?'front':'proxy',tint:0x382642,proxyTitle:c.name,proxyCaption:c.cost+' DEVOTION',from:prev?V(x,.35,5.0):V(DRAW.x,.34,DRAW.z),initialQ:exact?back:front,ms:530,lift:.45,click:()=>activate('#hand .miracle',i)});
  textLabel(key,c.name+' · '+c.cost+'D'+(exact?'':' · PROXY'),V(x,.55,6.35),next.selected===i?'#ffd18f':'#e4d4cb',.30);
 });
 for(const [id,count,pos] of [['draw',next.drawCount,DRAW],['discard',next.discardCount,DISCARD]]){
  for(let j=0;j<Math.min(5,count);j++){const key=id+'-'+j;currentKeys.add(key);ensure(key,backModel('miracles'),1.02,V(pos.x,.1+j*.035,pos.z),back,{mode:'hidden',ms:150,lift:0})}
  textLabel(id+'-count',id.toUpperCase()+' '+count,V(pos.x,.42,pos.z+1),'#e1c6aa',.26);
 }
 for(const [family,count,x] of [['goodBoons',next.goodCount,5.5],['badBoons',next.badCount,7.1]]){
  for(let j=0;j<Math.min(5,count||0);j++){const key=family+'-'+j;currentKeys.add(key);ensure(key,backModel(family),.88,V(x,.1+j*.035,-3.7),back,{mode:'hidden',ms:150,lift:0})}
  textLabel(family+'-count',(family==='goodBoons'?'GOOD':'BAD')+' '+(count||0),V(x,.42,-2.8),'#e1c6aa',.24);
 }
 next.loans.forEach((l,i)=>{
  const key='debt-'+l.borrower+'-'+l.lender;currentKeys.add(key);const borrower=next.players[l.borrower],lender=next.players[l.lender];
  const x=-7.6+(i%3)*.82,z=.48+Math.floor(i/3)*.92;
  ensure(key,S(borrower.name),.5,V(x,.36,z),front,{from:V(seat(l.borrower).x,.6,seat(l.borrower).z),ms:550,lift:.38});
  textLabel(key+'-label',borrower.name+' · 3D',V(x,.75,z+.28),'#efcba6',.13);
 });
 for(const key of [...entities.keys()])if(!currentKeys.has(key)&&!key.startsWith('event-'))clean(key);
 for(const key of [...labels.keys()])if(key.startsWith('debt-')&&key.endsWith('-label')&&!currentKeys.has(key.slice(0,-6)))removeLabel(key);
 textLabel('ledger-title','DIVINE LEDGER · '+next.loans.length+' ACTIVE',V(-6.8,.65,2.7),'#f3d5a7',.37);
 if(next.over)textLabel('final','THE FINAL RECKONING',V(0,.75,-2.75),'#ffda99',.58);else removeLabel('final');
 renderDock();diagnostics();
}
function showEvent(kicker,title){
 const label=$('spatial-event-kind'),body=$('spatial-event-copy');if(label)label.textContent=kicker;if(body)body.textContent=title;
}
function queueEvent(kind,data){
 if(!visible||!renderer||contextLost||!latest)return;eventQueue.push({kind,data});
 if(!activeEvent)advanceEvent(performance.now())
}
function advanceEvent(now){
 if(!eventQueue.length){activeEvent=null;return}
 const {kind,data}=eventQueue.shift();activeEvent={until:now+(reduced?350:eventQueue.length>4?480:1200)};
 for(const k of [...entities.keys()])if(k.startsWith('event-'))clean(k);
 removeLabel('event-copy');let title='',kicker='RESOLUTION';
 if(kind==='played'){
  kicker='MIRACLE';const [actor,card,hidden,cost,glory]=data;title=actor+' · '+(hidden?'Concealed Miracle':card.name)+' · '+cost+'D / +'+glory+'G';
  const exact=!hidden&&MODELS.has(card.id),key='event-card';ensure(key,hidden?backModel('miracles'):exact?M(card.id):null,1.25,V(0,.28,2.15),hidden?back:front,{mode:hidden?'hidden':exact?'front':'proxy',proxyTitle:hidden?'':card.name,proxyCaption:hidden?'':cost+' D · +'+glory+' G',from:V(byName(actor).x,.45,byName(actor).z),initialQ:hidden?back:front,ms:650,lift:.6});
  if(!hidden&&!exact)title+=' · PROXY';
 }else if(kind==='boon'){
  kicker='TITAN BOON';const [actor,name,good]=data,model=boonModel(name,good);title=actor+' · '+(good?'GOOD':'BAD')+' BOON · '+name+(model?'':' · PROXY');
  ensure('event-boon',model,1.2,V(0,.25,2.15),front,{mode:model?'front':'proxy',proxyTitle:name,proxyCaption:good?'GOOD BOON':'BAD BOON',tint:good?0x64502a:0x49233f,initialQ:back,from:V(good?5.5:7.1,.3,-3.7),ms:650,lift:.55});
 }else if(kind==='covenant'){
  kicker='COVENANT · BORROW';const [borrower,lender]=data;title=lender+' sponsors '+borrower+' · 2D toward Miracle · 3D owed';tokenFlight(byName(lender),RITUAL,2);ensure('event-receipt',receiptModel(),1.2,V(0,.25,2.15),front,{from:V(-6.8,.3,1),initialQ:back,ms:650,lift:.55});
 }else if(kind==='settlement'){
  kicker='COVENANT · REPAY';const [borrower,lender,paid,loss]=data;title=borrower+' pays '+paid+'/3D to '+lender+(loss?' · −'+loss+'G':'')+' · recipient cap applies';tokenFlight(byName(borrower),byName(lender),paid);ensure('event-receipt',receiptModel(),1.2,V(0,.25,2.15),front,{from:V(-6.8,.3,1),ms:450,lift:.3});
 }else if(kind==='basic'){
  const [actor,move,dev,glory]=data;kicker='ONE MOVE';title=actor+(move==='petition'?' petitions · 4 D → 1 G':' gathers · +'+dev+' D (after cap)');if(dev<0)tokenFlight(byName(actor),BANK,-dev);else tokenFlight(BANK,byName(actor),dev);if(glory)tokenFlight(RITUAL,byName(actor),glory,'glory');
 }else if(kind==='awakening'){
  const [actor,name,cost]=data;kicker='TITAN AWAKENED';title=actor+' awakens '+name+(cost?' · −'+cost+' D':' · free awakening');if(cost)tokenFlight(byName(actor),RITUAL,cost);
 }else if(kind==='worship'){
  kicker='WORSHIP';
  const [actor,n]=data;title=actor+' worships · +'+n+'D (after cap)';tokenFlight(BANK,byName(actor),n);
 }else if(kind==='draw'){
  const [actor,n]=data;title=actor+' draws '+n+' concealed Miracle'+(n===1?'':'s');
  for(let j=0;j<n;j++)ensure('event-draw-'+j,backModel('miracles'),.8,V(byName(actor).x+j*.25,.36,byName(actor).z),back,{mode:'hidden',from:V(DRAW.x,.45,DRAW.z),ms:650+j*80,lift:.65});
 }else if(kind==='exchange'){
  const [a,b]=data;title=a+' and '+b+' exchange concealed Miracles';
  for(const [i,from,to] of [[0,a,b],[1,b,a]])ensure('event-exchange-'+i,backModel('miracles'),.8,V(byName(to).x,.42,byName(to).z),back,{mode:'hidden',from:V(byName(from).x,.45,byName(from).z),ms:720,lift:1});
 }else if(kind==='discard'){
  const [actor,n]=data;title=actor+' discards '+n+' concealed Miracle'+(n===1?'':'s');
  ensure('event-discard',backModel('miracles'),.82,V(DISCARD.x,.42,DISCARD.z),back,{mode:'hidden',from:V(byName(actor).x,.45,byName(actor).z),ms:650,lift:.6});
 }else if(kind==='victory'){
  const [winner,instant]=data;title=(instant?'THE UNFINISHED CONSTANT':'FINAL RECKONING')+' · '+winner+' wins';activeEvent.until=now+2200;
 }
 if(title){showEvent(kicker,title);setStatus(title);textLabel('event-copy',title,V(0,.8,3.18),'#f5d5ad',.43)}
}

function initTable(){
 if(init)return !!renderer&&!contextLost;
 root=$('tabletop-host');if(!root)return false;
 root.innerHTML='<div class="live-head"><div><div class="eyebrow">DIVINE EXCHEQUER · v0.11-P</div><strong>THE AWAKENING TABLE</strong></div><div class="spatial-views" role="group" aria-label="Camera views"><button id="tableReset" data-table-view="table" aria-pressed="true" class="ghost">Table</button><button data-table-view="overhead" aria-pressed="false" class="ghost">Overhead</button><button data-table-view="ritual" aria-pressed="false" class="ghost">Titans</button><button data-table-view="hand" aria-pressed="false" class="ghost">My hand</button><button data-table-view="ledger" aria-pressed="false" class="ghost">Ledger</button><button data-table-view="die" aria-pressed="false" class="ghost">D8</button></div></div><div id="spatial-turnbar" aria-label="Current turn"><div><span id="spatial-round"></span><strong id="spatial-turn"></strong></div><div><span id="spatial-phase"></span><strong id="spatial-debt"></strong></div></div><div id="spatial-scores" aria-label="Public scores"></div><div id="liveStage" aria-label="Live 3D tabletop. Accessible controls follow."><span class="spatial-view-title" id="spatial-view-title">Full table</span><span class="spatial-stage-note" id="spatial-model-status" role="status">Preparing original models…</span></div><div id="spatial-event" role="status" aria-live="polite"><span id="spatial-event-kind">AWAKENING TABLE</span><strong id="spatial-event-copy">Your actions shape the reckoning.</strong></div><div id="liveStatus" role="status" aria-live="polite">Preparing original models…</div><div class="spatial-hand-head">YOUR PRIVATE MIRACLES <span>· select a card</span></div><div id="spatial-hand" role="group" aria-label="Select a private Miracle"></div><div id="spatial-selection" aria-label="Selected Miracle details"></div><div id="spatial-actions" aria-label="Game actions"></div><p class="live-tip">Drag to orbit · scroll or pinch to zoom · Table resets the camera. All original controls remain below.</p>';
 const css='#tabletop-host{padding:.7rem;border:1px solid #ac855d;border-radius:15px;background:#0c0915;box-shadow:0 15px 35px #0008}.live-head{display:flex;justify-content:space-between;align-items:center;padding:.35rem .5rem .75rem}.live-head strong{font:1.2rem Georgia,serif;color:#f2cea3}#liveStage{height:clamp(420px,49vw,660px);position:relative;border-radius:8px;overflow:hidden;background:radial-gradient(ellipse,#41283d,#080710 76%)}#liveStage canvas{display:block;width:100%;height:100%;touch-action:none}#liveStatus{font-size:.85rem;min-height:2.8rem;padding:.65rem .5rem;color:#e6caa4}#spatial-actions{display:flex;flex-wrap:wrap;gap:.45rem;padding:.4rem .25rem}#spatial-actions button{min-height:44px}.live-tip{margin:.15rem .5rem;font-size:.72rem;color:#b9a5c4}@media(max-width:550px){#liveStage{height:clamp(290px,86vw,430px)}.live-head strong{font-size:1rem}#spatial-actions button{flex:1 1 43%;font-size:.78rem}}.live-head{flex-wrap:wrap;gap:.6rem}.spatial-views{display:flex;gap:.3rem;flex-wrap:wrap}.spatial-views button{font-size:.72rem;min-height:44px;padding:.45rem .65rem}.spatial-views button[aria-pressed=true]{border-color:#e7c08b;background:#473144;color:#fff2cf}#spatial-scores{display:grid;grid-template-columns:repeat(auto-fit,minmax(100px,1fr));gap:.35rem;margin-bottom:.55rem}.spatial-score{min-width:0;background:#1b1426;border:1px solid #6b526c;border-radius:6px;padding:.4rem .55rem;display:flex;flex-direction:column;gap:.15rem;font-size:.72rem}.spatial-score strong{color:#ead5bd;overflow-wrap:anywhere}.spatial-score span{color:#b4e7e9;font-variant-numeric:tabular-nums}.spatial-score.active{border-color:#f6cf91;box-shadow:inset 0 -2px #cf9e61}.spatial-stage-note{position:absolute;left:.55rem;bottom:.55rem;z-index:1;background:#100d18e8;color:#e6caa4;padding:.3rem .5rem;font-size:.7rem;border-radius:4px;pointer-events:none}.spatial-hand-head{font-size:.7rem;letter-spacing:.12em;color:#edcda3;margin:.3rem .25rem}.spatial-hand-head span{color:#aa9ab3;letter-spacing:0}#spatial-hand{display:flex;flex-wrap:wrap;gap:.45rem;padding:.25rem}#spatial-hand button{flex:1 1 120px;min-width:0;min-height:48px;text-align:left;display:flex;flex-direction:column;gap:.3rem;background:#251c32;border:1px solid #92758f}#spatial-hand button[aria-pressed=true]{border:2px solid #f5ca95;background:#46304b}#spatial-hand button strong{font:1rem Georgia,serif;color:#ffe5bd}#spatial-hand button span{font-size:.65rem;letter-spacing:.07em;color:#99e7e7}@media(max-width:550px){.spatial-views{width:100%;display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}.spatial-views button{min-width:0}.spatial-score{padding:.3rem .45rem}#spatial-hand button{flex-basis:42%}#spatial-scores{grid-template-columns:repeat(3,minmax(0,1fr))}.spatial-score strong{font-size:.68rem}}';
 document.head.append(Object.assign(document.createElement('style'),{textContent:css+`#tabletop-host{background:linear-gradient(155deg,#181324,#0a0912 42%);border-color:#ac8a65;box-shadow:0 18px 44px #0008,inset 0 0 0 3px #171220}.live-head{border-bottom:1px solid #8a6b4e55;margin-bottom:.6rem}.spatial-score{background:linear-gradient(135deg,#231a30,#12101b);border-left:3px solid var(--deity,#846a8b)}.spatial-score.active{border-color:#f6cf91;border-left-color:var(--deity,#f6cf91);background:linear-gradient(135deg,#342338,#16111e)}#liveStage{background:radial-gradient(ellipse at 50% 45%,#272137,#07070e 76%);border:1px solid #725a4866;box-shadow:inset 0 0 28px #0009}.spatial-view-title{position:absolute;top:.55rem;left:.55rem;z-index:1;font-size:.68rem;text-transform:uppercase;letter-spacing:.12em;color:#dfc9a5;background:#0b0915d9;padding:.32rem .45rem;border:1px solid #9e805544;border-radius:3px;pointer-events:none}#spatial-hand button{background:linear-gradient(140deg,#332442,#161321);border-color:#9c806d}#spatial-actions button.major{background:linear-gradient(125deg,#a66a72,#5d437d)}#spatial-actions button:focus-visible,#spatial-hand button:focus-visible,.spatial-views button:focus-visible{outline:2px solid #f1cc8c;outline-offset:2px}@media(max-width:550px){#tabletop-host{padding:.55rem}.spatial-views button{padding:.35rem .25rem}.spatial-stage-note{font-size:.62rem}#liveStatus{min-height:0;font-size:.77rem}}` }));document.head.append(Object.assign(document.createElement('style'),{textContent:`#spatial-turnbar{display:flex;justify-content:space-between;gap:.7rem;padding:.6rem .7rem;margin:0 0 .55rem;background:#15111f;border:1px solid #76583d;border-radius:6px}#spatial-turnbar>div{min-width:0;display:flex;flex-direction:column;gap:.2rem}#spatial-turnbar>div:last-child{text-align:right}#spatial-turnbar span,#spatial-event-kind{font-size:.64rem;letter-spacing:.1em;color:#cba97b;text-transform:uppercase}#spatial-turnbar strong{font-size:.85rem;color:#f4dfbf}#spatial-debt.due{color:#ffa8b5}#spatial-event{display:flex;flex-direction:column;gap:.3rem;padding:.7rem .85rem;background:linear-gradient(105deg,#35243b,#191423);border-left:3px solid #d2ae77;border-radius:5px;margin-top:.5rem}#spatial-event strong{font:1rem Georgia,serif;color:#ffe7bc;line-height:1.35}#liveStatus{font-size:.7rem;min-height:0;color:#b5a9b7;padding:.4rem .2rem}#spatial-selection{margin:.5rem .25rem;padding:.65rem .8rem;border:1px solid #8b6a5866;border-radius:6px;background:#171323}#spatial-selection strong{font:1.05rem Georgia,serif;color:#f6d3a7}#spatial-selection p{font-size:.82rem;line-height:1.4;margin:.35rem 0;color:#e2d8e5}.spatial-funding{font-size:.73rem;color:#96e7da}.spatial-funding.short{color:#ffa6b9}#spatial-actions{display:grid;grid-template-columns:1fr 1fr;gap:.6rem}.spatial-action-group{min-width:0;background:#15101e;border:1px solid #76586d66;border-radius:7px;padding:.5rem}.spatial-action-group h3{font:600 .66rem system-ui;letter-spacing:.1em;color:#d7b98f;margin:.2rem .15rem .5rem}.spatial-action-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.35rem}.spatial-action-grid button{min-width:0;overflow-wrap:anywhere;font-size:.8rem;padding:.5rem}.spatial-action-grid button:disabled{opacity:.44}@media(max-width:550px){#spatial-actions{grid-template-columns:1fr}.spatial-action-grid button{font-size:.76rem}#spatial-turnbar strong{font-size:.74rem}#spatial-turnbar span{font-size:.59rem}#spatial-event strong{font-size:.95rem}}`}));
 stage=$('liveStage');info=$('liveStatus');
 try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.35));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping;stage.append(renderer.domElement)}catch(e){setStatus('WebGL unavailable. Use the illustrated controls below.');renderer=null;diagnostics();return false}
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();contextLost=true;eventQueue=[];activeEvent=null;diagnostics();setStatus('3D context interrupted; text controls remain available.')});
 renderer.domElement.addEventListener('webglcontextrestored',()=>{contextLost=false;diagnostics();setStatus('3D context restored.');if(latest)syncState(latest)});
 scene=new THREE.Scene();camera=new THREE.OrthographicCamera(-10.8,10.8,7.1,-7.1,.01,100);orbit=new OrbitControls(camera,renderer.domElement);orbit.enableDamping=true;orbit.enablePan=false;orbit.minZoom=.7;orbit.maxZoom=2.4;orbit.minPolarAngle=.07;orbit.maxPolarAngle=Math.PI*.38;setCamera(matchMedia('(max-width: 550px)').matches?'ritual':'table');
 scene.add(new THREE.HemisphereLight(0xece1ff,0x57334d,2.6));const key=new THREE.DirectionalLight(0xffe0b6,3);key.position.set(-4,9,5);scene.add(key);const rim=new THREE.DirectionalLight(0xab9cff,1.8);rim.position.set(5,4,-7);scene.add(rim);
 const baseMaterial=new THREE.MeshStandardMaterial({color:0x15101d,roughness:.6,metalness:.2}),surface=new THREE.MeshBasicMaterial({map:exchequerSurface()});
 const floor=new THREE.Mesh(new THREE.BoxGeometry(20.3,.28,14.3),[baseMaterial,baseMaterial,surface,baseMaterial,baseMaterial,baseMaterial]);floor.position.y=-.19;scene.add(floor);
 const lip=new THREE.Mesh(new THREE.BoxGeometry(20.55,.14,14.55),new THREE.MeshStandardMaterial({color:0x6f5138,metalness:.55,roughness:.35}));lip.position.y=-.37;scene.add(lip);
 resizeObserver=new ResizeObserver(()=>layout());resizeObserver.observe(stage);for(const b of root.querySelectorAll('[data-table-view]'))b.onclick=()=>setCamera(b.dataset.tableView);
 const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();let down=null;
 renderer.domElement.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});
 renderer.domElement.addEventListener('pointercancel',()=>{down=null});
 renderer.domElement.addEventListener('pointerup',e=>{const start=down;down=null;if(!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>8||!isActionAllowed())return;const r=renderer.domElement.getBoundingClientRect();if(!r.width||!r.height)return;pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);const hits=ray.intersectObjects([...entities.values()].filter(x=>x.group.userData.click).map(x=>x.group),true);for(const h of hits){let n=h.object;while(n&&!n.userData.click)n=n.parent;if(n?.userData?.click){n.userData.click();break}}});
 function animate(time){raf=requestAnimationFrame(animate);if(!visible||contextLost||document.hidden||!root.isConnected||stage.clientWidth===0||time-lastFrame<33)return;lastFrame=time;
  for(const [key,t] of [...tasks]){const p=Math.min(1,(time-t.begin)/t.ms);if(p<0)continue;t.fn(p);if(p>=1&&tasks.get(key)===t){tasks.delete(key);t.done?.()}}
  if(activeEvent&&time>=activeEvent.until){if(eventQueue.length)advanceEvent(time);else{activeEvent=null;for(const k of [...entities.keys()])if(k.startsWith('event-'))clean(k);removeLabel('event-copy')}}
  orbit.update();renderer.render(scene,camera);diagnostics()
 }
 init=true;layout();diagnostics();raf=requestAnimationFrame(animate);setStatus('Live spatial scene ready. Original models load progressively.');return true
}

export function setup(){return initTable()}
export function show(on){
 visible=!!on;if(!visible){eventQueue=[];activeEvent=null;for(const k of [...entities.keys()])if(k.startsWith('event-'))clean(k);if(scene)removeLabel('event-copy');return}
 if(!initTable())return false;layout();if(latest)syncState(latest);return true
}
export function reset(){if(renderer)newSession();else latest=null}
export function roll(actor,name,value){
 if(!visible||!renderer||contextLost)return;
 showEvent('TITAN INVOCATION',actor+' invokes '+name+' · natural D8 '+value);setStatus(actor+' invokes '+name+' · natural D8 '+value);
 if(tasks.has('die-spin')||pendingRoll!==null)rollQueue.push(value);else showRoll(value)
}
export function played(actor,card,hidden,cost,glory){queueEvent('played',[actor,hidden?null:card,hidden,cost,glory])}
export function boon(...a){queueEvent('boon',a)}
export function covenant(...a){queueEvent('covenant',a)}
export function settlement(...a){queueEvent('settlement',a)}
export function worship(...a){queueEvent('worship',a)}
export function basic(...a){queueEvent('basic',a)}
export function awakening(...a){queueEvent('awakening',a)}
export function draw(...a){queueEvent('draw',a)}
export function exchange(...a){queueEvent('exchange',a)}
export function discard(...a){queueEvent('discard',a)}
export function victory(...a){queueEvent('victory',a)}
export function sync(state){latest=state;if(visible&&renderer&&!contextLost)syncState(state)}
