/* SGLD — Spatial tabletop v0.9.1-P. Presentation only; receives a filtered game-state projection and explicit resolution events. Original GLB bytes and candidate rules unchanged. */
import * as THREE from 'https://esm.sh/three@0.170.0';
import {GLTFLoader} from 'https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js';
import {OrbitControls} from 'https://esm.sh/three@0.170.0/examples/jsm/controls/OrbitControls.js';
const N=['The Gap That Hungers','The First Unpaid Cause','The Future That Refused','The Wound Before Light','The Last Witness','The Geometry That Cannot Close','The Choir Without Voices','The Unfinished Constant'];
const D=n=>'assets/deities/SGLD_'+n.toUpperCase()+'_TACTILE_TAROT_CARD_3D_v1.2-P.glb';
const T=n=>'assets/titans/SGLD_OG'+String(n+1).padStart(2,'0')+'_'+N[n].replaceAll(' ','_')+'_3D_Card_v0.1-P_UNAPPROVED.glb';
const M=n=>'assets/miracles/SGLD_'+n+'_MIRACLE_POKER_CARD_3D_v0.2-P.glb';
const S=n=>'assets/seals/SGLD_'+n.toUpperCase()+'_PREMIUM_DIE_STRUCK_3D_v0.3-P.glb';
const BANK={x:7.2,z:3.8},RITUAL={x:0,z:2.15},DRAW={x:7.2,z:5.2},DISCARD={x:8.65,z:5.2};
const LEDGER='assets/ledger/SGLD_DIVINE_LEDGER_PREMIUM_PHYSICAL_BOARD_v0.3-P.glb';
const DIE='assets/die/SGLD_D8_DIE_OF_UNMAKING_v0.2-P_UNAPPROVED.glb';
const MODELS=new Set(['M01','M02','M03','M04','M05','M07','M08','M09','M10']);
const $=id=>document.getElementById(id);
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const front=new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI/2,0,0));
const back=new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI/2,0,Math.PI));
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const cache=new Map(), entities=new Map(), tasks=new Map(), labels=new Map();
const loader=new GLTFLoader(), clock=new THREE.Clock();
let root,stage,info,renderer,scene,camera,orbit,resizeObserver,last,viewMode='table',runId=0,raf=0,init=false,rollSeq=0,latest=null,pendingRoll=null,rollQueue=[],visible=false,contextLost=false,activeEvent=null,eventQueue=[],lastFrame=0;const flights=new Set(),counters=new Map(),failed=new Set();
const ease=t=>1-Math.pow(1-t,3);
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
 let e=entities.get(key);const mode=options.mode||'front',signature=String(url)+'|'+mode+'|'+width;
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
   const geo=new THREE.BoxGeometry(1,1.4,.055),mat=new THREE.MeshStandardMaterial({color:options.tint||0x322239,roughness:.72,metalness:.2});
   e.owned.push(geo,mat);model=new THREE.Mesh(geo,mat);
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
 renderer.setSize(w,h,false);const aspect=w/h,halfX=viewMode==='hand'?5.25:10.8,halfY=Math.max(viewMode==='hand'?3.2:7.1,halfX/aspect);camera.left=-halfY*aspect;camera.right=halfY*aspect;camera.top=halfY;camera.bottom=-halfY;camera.updateProjectionMatrix()
}
function setCamera(mode='table'){
 viewMode=mode;const near=mode==='hand',top=mode==='overhead';
 orbit.target.set(0,0,near?4.65:0);camera.position.set(0,top?23:17.8,near?13.0:top?2.5:12.4);camera.zoom=1;layout();orbit.update();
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
 const a=seat(i),signature=[p.dev,p.glory,latest.turn===i].join('|');let entry=counters.get(i);
 if(entry?.signature===signature)return;
 if(entry){scene.remove(entry.group);entry.geo.dispose();entry.dev.dispose();entry.glory.dispose();entry.marker.geometry.dispose();entry.marker.material.dispose()}
 const group=new THREE.Group(),geo=new THREE.CylinderGeometry(.13,.13,.055,18),dev=new THREE.MeshStandardMaterial({color:0x53c7dd,metalness:.55,roughness:.3}),glory=new THREE.MeshStandardMaterial({color:0xe2af5e,metalness:.7,roughness:.25});
 // Display up to ten physical counters in each color. Exact signed balances remain in the label.
 for(const [n,mat,dx] of [[p.dev,dev,-.19],[p.glory,glory,.19]])for(let j=0;j<Math.max(0,Math.min(10,n));j++){const m=new THREE.Mesh(geo,mat);m.position.set(a.x+1.05+dx,.07+j*.06,a.z+.5);group.add(m)}
 const marker=new THREE.Mesh(new THREE.RingGeometry(.77,.82,48),new THREE.MeshBasicMaterial({color:latest.turn===i?0xffd08f:0x69516b,side:THREE.DoubleSide,transparent:true,opacity:latest.turn===i?.9:.28}));marker.rotation.x=-Math.PI/2;marker.position.set(a.x,.014,a.z);group.add(marker);scene.add(group);counters.set(i,{group,geo,dev,glory,marker,signature})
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
 for(const f of [...flights])disposeFlight(f);clearCounters();tasks.clear();pendingRoll=null;rollQueue=[];eventQueue=[];activeEvent=null;rollSeq++;last=null;latest=null;setStatus('Loading original 3D game pieces…')
}
function isActionAllowed(){return !!latest?.ready&&!latest.over&&!$('modal')?.classList.contains('open')}
function activate(selector,index,prefix){
 if(!isActionAllowed())return;
 const host=document.querySelectorAll(selector)[index];if(!host)return;
 const target=prefix?[...host.querySelectorAll('button')].find(b=>b.textContent.startsWith(prefix)):host;
 if(target&&!target.disabled)target.click();
}
function renderDock(){
 const host=$('spatial-actions');if(!host)return;
 const originals=[...document.querySelectorAll('#controls button'),...document.querySelectorAll('#actions button')].filter(b=>!b.textContent.startsWith('View my deity')).map(b=>({b,label:b.textContent}));
 document.querySelectorAll('#titans .titan').forEach((t,i)=>{const b=[...t.querySelectorAll('button')].find(x=>/^(Awaken|Invoke)/.test(x.textContent));if(b)originals.push({b,label:(latest.titans[i].awake?'Invoke · '+latest.titans[i].name:'Awaken · Sealed Titan '+(i+1))})});
 // Local hand controls provide an equivalent keyboard/touch target even when the board is zoomed out.
 const hand=$('spatial-hand');if(hand){const was=document.activeElement?.dataset?.handId;
 hand.replaceChildren(...latest.hand.map((c,i)=>{const b=document.createElement('button');b.className='spatial-hand-card';b.dataset.handId=c.id;b.setAttribute('aria-pressed',String(latest.selected===i));b.disabled=!latest.ready;
 const title=document.createElement('strong');title.textContent=c.name;const price=document.createElement('span');price.textContent=c.cost+' DEVOTION';b.append(title,price);b.onclick=()=>activate('#hand .miracle',i);return b}));
 if(was){const b=[...hand.children].find(x=>x.dataset.handId===was);if(b&&!b.disabled)b.focus({preventScroll:true})}}
 const score=$('spatial-scores');if(score){
 score.replaceChildren(...latest.players.map((p,i)=>{const d=document.createElement('div');d.className='spatial-score'+(latest.turn===i?' active':'');if(latest.turn===i)d.setAttribute('aria-current','true');const n=document.createElement('strong');n.textContent=p.name+(i===0?' · YOU':'');const a=document.createElement('span');a.textContent=p.dev+' D · '+p.glory+' G';d.append(n,a);return d}))}
 const oldFocus=[...host.children].indexOf(document.activeElement);
 const buttons=originals.map(({b,label})=>{const copy=document.createElement('button');copy.textContent=label;copy.disabled=b.disabled;copy.className=b.className;copy.onclick=()=>{if(!b.disabled&&!$('modal')?.classList.contains('open'))b.click()};return copy});
 host.replaceChildren(...buttons);if(oldFocus>=0&&buttons[oldFocus]&&!buttons[oldFocus].disabled)buttons[oldFocus].focus({preventScroll:true});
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
  ensure(key,D(p.name),1.16,V(a.x,.12,a.z),front,{from:V(0,.4,-.1),lift:.35});
  const labelZ=a.z+(i===0?-1.5:-1.38);
  textLabel('player-'+i,(next.turn===i?'▶ ':'')+p.name+(i===0?' · YOU':'')+'   '+p.dev+' D / '+p.glory+' G',V(a.x,.56,labelZ),next.turn===i?'#ffd694':'#e8dfd0',.43);
  counterStack(p,i);
  if(i>0)for(let j=0;j<p.handCount;j++){
   const k='rival-'+i+'-'+j;currentKeys.add(k);ensure(k,M('M01'),.68,V(a.x+(j-(p.handCount-1)/2)*.36,.13+j*.018,a.z+1.12),back,{mode:'hidden',from:prev?V(a.x,.3,a.z):V(DRAW.x,.35,DRAW.z),ms:430,lift:.28});
  }
 });
 next.titans.forEach((t,i)=>{
  const key='titan-'+i,x=(i-1)*2.55;currentKeys.add(key);
  const changed=!!prev&&!prev.titans[i]?.awake&&t.awake;
  ensure(key,t.awake?T(t.id):T(0),1.88,V(x,.13,-.95),t.awake?front:back,{mode:t.awake?'front':'hidden',initialQ:changed?back:t.awake?front:back,from:V(x,changed?.65:.15,-.95),ms:changed?900:450,lift:changed?.75:.1,click:()=>activate('#titans .titan',i,t.awake?'Invoke':'Awaken')});
  textLabel(key,t.awake?t.name:'SEALED TITAN '+(i+1),V(x,.42,.69),'#f5d5ad',.32);
 });
 next.hand.forEach((c,i)=>{
  const key='hand-'+c.id,exact=MODELS.has(c.id),x=(i-(next.hand.length-1)/2)*1.78;currentKeys.add(key);
  const pos=V(x,next.selected===i?.5:.13,5.0);
  ensure(key,exact?M(c.id):null,1.42,pos,front,{mode:exact?'front':'proxy',tint:0x382642,from:prev?V(x,.35,5.0):V(DRAW.x,.34,DRAW.z),initialQ:exact?back:front,ms:530,lift:.45,click:()=>activate('#hand .miracle',i)});
  textLabel(key,c.name+' · '+c.cost+'D'+(exact?'':' · PROXY'),V(x,.55,6.20),next.selected===i?'#ffd18f':'#e4d4cb',.30);
 });
 for(const [id,count,pos] of [['draw',next.drawCount,DRAW],['discard',next.discardCount,DISCARD]]){
  for(let j=0;j<Math.min(5,count);j++){const key=id+'-'+j;currentKeys.add(key);ensure(key,M('M01'),1.02,V(pos.x,.1+j*.035,pos.z),back,{mode:'hidden',ms:150,lift:0})}
  textLabel(id+'-count',id.toUpperCase()+' '+count,V(pos.x,.42,pos.z+1),'#e1c6aa',.26);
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
function queueEvent(kind,data){
 if(!visible||!renderer||contextLost||!latest)return;eventQueue.push({kind,data});
 if(!activeEvent)advanceEvent(performance.now())
}
function advanceEvent(now){
 if(!eventQueue.length){activeEvent=null;return}
 const {kind,data}=eventQueue.shift();activeEvent={until:now+(reduced?350:eventQueue.length>4?480:1200)};
 for(const k of [...entities.keys()])if(k.startsWith('event-'))clean(k);
 removeLabel('event-copy');let title='';
 if(kind==='played'){
  const [actor,card,hidden,cost,glory]=data;title=actor+' · '+(hidden?'Concealed Miracle':card.name)+' · '+cost+'D / +'+glory+'G';
  const exact=!hidden&&MODELS.has(card.id),key='event-card';ensure(key,hidden?M('M01'):exact?M(card.id):null,1.25,V(0,.28,2.15),hidden?back:front,{mode:hidden?'hidden':exact?'front':'proxy',from:V(byName(actor).x,.45,byName(actor).z),initialQ:hidden?back:front,ms:650,lift:.6});
  if(!hidden&&!exact)title+=' · PROXY';
 }else if(kind==='boon'){
  const [actor,name,good]=data;title=actor+' · '+(good?'GOOD':'BAD')+' BOON · '+name+' · PROXY';
  ensure('event-boon',null,1.2,V(0,.25,2.15),front,{mode:'proxy',tint:good?0x64502a:0x49233f,ms:450,lift:.25});
 }else if(kind==='covenant'){
  const [borrower,lender]=data;title=lender+' sponsors '+borrower+' · 2D toward Miracle · 3D owed';tokenFlight(byName(lender),RITUAL,2);
 }else if(kind==='settlement'){
  const [borrower,lender,paid,loss]=data;title=borrower+' pays '+paid+'/3D to '+lender+(loss?' · −'+loss+'G':'')+' · recipient cap applies';tokenFlight(byName(borrower),byName(lender),paid);
 }else if(kind==='worship'){
  const [actor,n]=data;title=actor+' worships · +'+n+'D (after cap)';tokenFlight(BANK,byName(actor),n);
 }else if(kind==='draw'){
  const [actor,n]=data;title=actor+' draws '+n+' concealed Miracle'+(n===1?'':'s');
  for(let j=0;j<n;j++)ensure('event-draw-'+j,M('M01'),.8,V(byName(actor).x+j*.25,.36,byName(actor).z),back,{mode:'hidden',from:V(DRAW.x,.45,DRAW.z),ms:650+j*80,lift:.65});
 }else if(kind==='exchange'){
  const [a,b]=data;title=a+' and '+b+' exchange concealed Miracles';
  for(const [i,from,to] of [[0,a,b],[1,b,a]])ensure('event-exchange-'+i,M('M01'),.8,V(byName(to).x,.42,byName(to).z),back,{mode:'hidden',from:V(byName(from).x,.45,byName(from).z),ms:720,lift:1});
 }else if(kind==='discard'){
  const [actor,n]=data;title=actor+' discards '+n+' concealed Miracle'+(n===1?'':'s');
  ensure('event-discard',M('M01'),.82,V(DISCARD.x,.42,DISCARD.z),back,{mode:'hidden',from:V(byName(actor).x,.45,byName(actor).z),ms:650,lift:.6});
 }else if(kind==='victory'){
  const [winner,instant]=data;title=(instant?'THE UNFINISHED CONSTANT':'FINAL RECKONING')+' · '+winner+' wins';activeEvent.until=now+2200;
 }
 if(title){setStatus(title);textLabel('event-copy',title,V(0,.8,3.18),'#f5d5ad',.43)}
}

function initTable(){
 if(init)return !!renderer&&!contextLost;
 root=$('tabletop-host');if(!root)return false;
 root.innerHTML='<div class="live-head"><div><div class="eyebrow">SPATIAL TABLETOP · v0.9.1-P</div><strong>THE AWAKENING TABLE</strong></div><div class="spatial-views" role="group" aria-label="Camera views"><button id="tableReset" data-table-view="table" aria-pressed="true" class="ghost">Table</button><button data-table-view="overhead" aria-pressed="false" class="ghost">Overhead</button><button data-table-view="hand" aria-pressed="false" class="ghost">My hand</button></div></div><div id="spatial-scores" aria-label="Public scores"></div><div id="liveStage" aria-label="Live 3D tabletop. Accessible controls follow."><span class="spatial-stage-note" id="spatial-model-status" role="status">Preparing original models…</span></div><div id="liveStatus" role="status" aria-live="polite">Preparing original models…</div><div class="spatial-hand-head">YOUR PRIVATE MIRACLES <span>· select a card</span></div><div id="spatial-hand" role="group" aria-label="Select a private Miracle"></div><div id="spatial-actions" aria-label="Game actions"></div><p class="live-tip">Drag to orbit · scroll or pinch to zoom · Table resets the camera. All original controls remain below.</p>';
 const css='#tabletop-host{padding:.7rem;border:1px solid #ac855d;border-radius:15px;background:#0c0915;box-shadow:0 15px 35px #0008}.live-head{display:flex;justify-content:space-between;align-items:center;padding:.35rem .5rem .75rem}.live-head strong{font:1.2rem Georgia,serif;color:#f2cea3}#liveStage{height:clamp(420px,53vw,700px);position:relative;border-radius:8px;overflow:hidden;background:radial-gradient(ellipse,#41283d,#080710 76%)}#liveStage canvas{display:block;width:100%;height:100%;touch-action:none}#liveStatus{font-size:.85rem;min-height:2.8rem;padding:.65rem .5rem;color:#e6caa4}#spatial-actions{display:flex;flex-wrap:wrap;gap:.45rem;padding:.4rem .25rem}#spatial-actions button{min-height:44px}.live-tip{margin:.15rem .5rem;font-size:.72rem;color:#b9a5c4}@media(max-width:550px){#liveStage{height:350px}.live-head strong{font-size:1rem}#spatial-actions button{flex:1 1 43%;font-size:.78rem}}.live-head{flex-wrap:wrap;gap:.6rem}.spatial-views{display:flex;gap:.3rem;flex-wrap:wrap}.spatial-views button{font-size:.72rem;min-height:44px;padding:.45rem .65rem}.spatial-views button[aria-pressed=true]{border-color:#e7c08b;background:#473144;color:#fff2cf}#spatial-scores{display:grid;grid-template-columns:repeat(auto-fit,minmax(100px,1fr));gap:.35rem;margin-bottom:.55rem}.spatial-score{min-width:0;background:#1b1426;border:1px solid #6b526c;border-radius:6px;padding:.4rem .55rem;display:flex;flex-direction:column;gap:.15rem;font-size:.72rem}.spatial-score strong{color:#ead5bd;overflow-wrap:anywhere}.spatial-score span{color:#b4e7e9;font-variant-numeric:tabular-nums}.spatial-score.active{border-color:#f6cf91;box-shadow:inset 0 -2px #cf9e61}.spatial-stage-note{position:absolute;left:.55rem;bottom:.55rem;z-index:1;background:#100d18e8;color:#e6caa4;padding:.3rem .5rem;font-size:.7rem;border-radius:4px;pointer-events:none}.spatial-hand-head{font-size:.7rem;letter-spacing:.12em;color:#edcda3;margin:.3rem .25rem}.spatial-hand-head span{color:#aa9ab3;letter-spacing:0}#spatial-hand{display:flex;flex-wrap:wrap;gap:.45rem;padding:.25rem}#spatial-hand button{flex:1 1 120px;min-width:0;min-height:48px;text-align:left;display:flex;flex-direction:column;gap:.3rem;background:#251c32;border:1px solid #92758f}#spatial-hand button[aria-pressed=true]{border:2px solid #f5ca95;background:#46304b}#spatial-hand button strong{font:1rem Georgia,serif;color:#ffe5bd}#spatial-hand button span{font-size:.65rem;letter-spacing:.07em;color:#99e7e7}@media(max-width:550px){.spatial-views{width:100%}.spatial-views button{flex:1}.spatial-score{padding:.3rem .45rem}#spatial-hand button{flex-basis:42%}#spatial-scores{grid-template-columns:repeat(3,minmax(0,1fr))}.spatial-score strong{font-size:.68rem}}';
 document.head.append(Object.assign(document.createElement('style'),{textContent:css}));stage=$('liveStage');info=$('liveStatus');
 try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.35));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping;stage.append(renderer.domElement)}catch(e){setStatus('WebGL unavailable. Use the illustrated controls below.');renderer=null;diagnostics();return false}
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();contextLost=true;eventQueue=[];activeEvent=null;diagnostics();setStatus('3D context interrupted; text controls remain available.')});
 renderer.domElement.addEventListener('webglcontextrestored',()=>{contextLost=false;diagnostics();setStatus('3D context restored.');if(latest)syncState(latest)});
 scene=new THREE.Scene();camera=new THREE.OrthographicCamera(-10.8,10.8,7.1,-7.1,.01,100);orbit=new OrbitControls(camera,renderer.domElement);orbit.enableDamping=true;orbit.enablePan=false;orbit.minZoom=.7;orbit.maxZoom=2.4;orbit.minPolarAngle=.07;orbit.maxPolarAngle=Math.PI*.38;resetCamera();
 scene.add(new THREE.HemisphereLight(0xece1ff,0x57334d,2.6));const key=new THREE.DirectionalLight(0xffe0b6,3);key.position.set(-4,9,5);scene.add(key);const rim=new THREE.DirectionalLight(0xab9cff,1.8);rim.position.set(5,4,-7);scene.add(rim);
 const floor=new THREE.Mesh(new THREE.BoxGeometry(20.3,.28,14.3),new THREE.MeshStandardMaterial({color:0x201328,roughness:.85,metalness:.1}));floor.position.y=-.19;scene.add(floor);
 const ringMat=new THREE.MeshBasicMaterial({color:0xa17b5d,transparent:true,opacity:.28,side:THREE.DoubleSide});for(const r of [2.75,2.9,5.4]){const ring=new THREE.Mesh(new THREE.RingGeometry(r,r+.025,96),ringMat);ring.rotation.x=-Math.PI/2;ring.position.y=-.04;scene.add(ring)}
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
 setStatus(actor+' invokes '+name+' · natural D8 '+value);
 if(tasks.has('die-spin')||pendingRoll!==null)rollQueue.push(value);else showRoll(value)
}
export function played(actor,card,hidden,cost,glory){queueEvent('played',[actor,hidden?null:card,hidden,cost,glory])}
export function boon(...a){queueEvent('boon',a)}
export function covenant(...a){queueEvent('covenant',a)}
export function settlement(...a){queueEvent('settlement',a)}
export function worship(...a){queueEvent('worship',a)}
export function draw(...a){queueEvent('draw',a)}
export function exchange(...a){queueEvent('exchange',a)}
export function discard(...a){queueEvent('discard',a)}
export function victory(...a){queueEvent('victory',a)}
export function sync(state){latest=state;if(visible&&renderer&&!contextLost)syncState(state)}
