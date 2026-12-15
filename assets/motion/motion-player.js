/* GreenKappa Labs Motion Layer v0.1. No dependencies; original artwork derivatives. */
(() => {
'use strict';
const root='/assets/motion/v03/';
const assetUrl=name=>root+name;
const assets=new Map((window.GKL_MOTION_ASSETS||[]).map(a=>[a.id,a]));
if(!assets.size)return;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const saveData=()=>Boolean(navigator.connection?.saveData);
const players=new Set();let active=null;
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;};
const add=(parent,...children)=>{parent.append(...children);return parent;};
const button=(label,fn)=>{const b=el('button','',label);b.type='button';b.addEventListener('click',fn);return b;};
const link=(label,url)=>{const a=el('a','',label);a.href=url;return a;};
const seen=new Set();try{JSON.parse(sessionStorage.getItem('gkl-motion-seen')||'[]').forEach(x=>seen.add(x));}catch{}
function remember(id){seen.add(id);try{sessionStorage.setItem('gkl-motion-seen',JSON.stringify([...seen]));}catch{}}
function pauseOthers(p){for(const q of players)if(q!==p)q.pause();active=p;}
const observer='IntersectionObserver' in window?new IntersectionObserver(entries=>{for(const e of entries){const p=e.target._gmPlayer;if(!p)continue;p.visible=e.isIntersecting&&e.intersectionRatio>=.25;if(!p.visible)p.pause();else p.auto();}},{threshold:[0,.25,.6]}):null;
function player(id,options={}){
 let a=assets.get(id);if(!a)throw Error('Unknown motion asset '+id);
 const node=el('div','gm-player'),media=el('div','gm-media'),img=el('img'),video=el('video'),actions=el('div','gm-actions'),status=el('p','gm-status','Ready to play.');status.setAttribute('role','status');
 img.src=assetUrl(a.poster);img.alt=a.title+' — final artwork';img.width=640;img.height=360;img.loading='lazy';img.decoding='async';
 video.playsInline=true;video.preload='none';video.muted=true;video.defaultMuted=true;video.hidden=true;video.controls=!!options.sound;video.setAttribute('aria-label',a.title);video.setAttribute('disablepictureinpicture','');
 let loaded=false,started=false,disposed=false,manualPaused=false,attempt=0;const playBtn=button('Play animation',()=>{if(!video.paused){manualPaused=true;pause();}else play(true);});playBtn.className='gm-primary';
 const direct=link('Open MP4',assetUrl(a.video));direct.hidden=true;const replay=button('Replay',()=>play(true,true));replay.hidden=true;replay.className='gm-replay';
 const audio=options.sound?button('Play with sound',()=>play(true,false,true)):null;
 add(media,img,video);add(actions,playBtn,replay);if(audio)actions.append(audio);actions.append(direct);add(node,media,actions,status);
 function resetDisplay(){img.hidden=false;video.hidden=true;}
 function fail(){if(disposed)return;resetDisplay();direct.hidden=false;status.textContent='Video unavailable. Static artwork retained.';playBtn.textContent='Retry animation';loaded=false;video.removeAttribute('src');video.load();}
 function pause(){attempt++;if(!video.paused)video.pause();if(active===api)active=null;}
 async function play(user=false,fromStart=false,sound=false){if(disposed||(!user&&(reduce.matches||saveData()||document.hidden||!api.visible||manualPaused)))return;const seq=++attempt;pauseOthers(api);if(!loaded){video.src=assetUrl(a.video);loaded=true;}
  if(fromStart||video.ended){try{video.currentTime=0;}catch{}}
  video.muted=!sound; if(options.sound&&user&&!sound)video.muted=true;video.poster=assetUrl(a.poster);video.hidden=false;try{await video.play();if(disposed||seq!==attempt)return;started=true;direct.hidden=true;remember(a.id);img.hidden=true;video.hidden=false;playBtn.textContent='Pause animation';replay.hidden=false;status.textContent='Playing.';}catch{if(disposed||seq!==attempt)return;resetDisplay();status.textContent='Playback did not start. Use Play to retry.';playBtn.textContent='Play animation';}
 }
 video.addEventListener('playing',()=>{if(disposed)return;img.hidden=true;video.hidden=false;playBtn.textContent='Pause animation';});video.addEventListener('pause',()=>{if(disposed)return;playBtn.textContent=video.ended?'Play again':'Play animation';if(!video.ended&&started)status.textContent='Paused.';});video.addEventListener('ended',()=>{resetDisplay();playBtn.textContent='Play again';status.textContent='Complete. Replay whenever you like.';if(active===api)active=null;});video.addEventListener('error',fail);
 const api={node,video,visible:false,pause,play,auto(){if(options.auto&&!started&&!seen.has(a.id)&&!active&&!manualPaused&&!node.closest('[hidden],[aria-hidden="true"],[inert]'))play(false);},dispose(){disposed=true;attempt++;pause();observer?.unobserve(node);video.removeAttribute('src');video.load();players.delete(api);},set(next){if(!assets.has(next)||next===a.id)return;attempt++;pause();video.removeAttribute('src');video.load();loaded=false;started=false;manualPaused=false;a=assets.get(next);img.src=assetUrl(a.poster);img.alt=a.title+' — final artwork';video.setAttribute('aria-label',a.title);direct.href=assetUrl(a.video);direct.hidden=true;resetDisplay();replay.hidden=true;playBtn.textContent='Play animation';status.textContent='Ready to play.';}};
 node._gmPlayer=api;players.add(api);observer?.observe(node);return api;
}
function panel(kicker,title,desc){const s=el('section','gkl-motion');const h=el('h2','',title);add(s,el('p','gm-kicker',kicker),h,el('p','gm-hero-copy',desc));return s;}
function after(target,node){if(target)target.after(node);return node;}
function ident(id,kicker,title,desc,auto=true){const s=panel(kicker,title,desc);const p=player(id,{auto,sound:id==='inklith-trailer'});s.append(p.node);return s;}
function home(){
 const gallery=document.querySelector('[data-showcase]'),viewport=gallery?.querySelector('.gkl-showcase-viewport'),controls=gallery?.querySelector('.gkl-showcase-controls');if(!viewport||!controls)return;
 const slides=[...gallery.querySelectorAll('[data-showcase-slide]')],routes={'/tablearc/':'tablearc','/tools/inklith/':'inklith','/card-games/agent-fault/':'happy','/tools/kappadex/':'kappadex','https://agentfault.site/':'happy','https://kappadex.site/':'kappadex'};
 const layer=el('div','gm-slide-motion'),video=el('video'),toggle=button('Animate logo',()=>{if(!layer.hidden){stop();return;}const asset=assets.get(current);if(!asset)return;const rotation=gallery.querySelector('[data-showcase-pause]');if(rotation?.getAttribute('aria-label')==='Pause automatic gallery rotation')rotation.click();layer.hidden=false;toggle.textContent='Back to project';toggle.setAttribute('aria-pressed','true');video.src=assetUrl(asset.video);video.muted=true;video.playsInline=true;Promise.resolve(video.play()).catch(stop);});
 toggle.className='gm-slide-motion-toggle';toggle.setAttribute('aria-pressed','false');toggle.hidden=true;layer.hidden=true;video.preload='none';video.muted=true;video.playsInline=true;video.setAttribute('aria-label','Project identity animation');layer.append(video);viewport.append(layer);controls.append(toggle);
 let current='';function stop(){layer.hidden=true;video.pause();video.removeAttribute('src');video.load();toggle.textContent='Animate logo';toggle.setAttribute('aria-pressed','false');}
 function sync(){const slide=slides.find(x=>x.getAttribute('aria-hidden')==='false');const href=slide?.querySelector('.gkl-slide-cover-link')?.href;const url=href?new URL(href,location.href):null;const route=url?(url.origin===location.origin?url.pathname:url.origin+url.pathname):'';const next=routes[route]||'';if(next!==current){stop();current=next;}toggle.hidden=!current;toggle.setAttribute('aria-label',current?'Animate '+assets.get(current).title:'Animate logo');}
 video.addEventListener('ended',stop);video.addEventListener('error',()=>{if(!layer.hidden)stop();});document.addEventListener('visibilitychange',()=>{if(document.hidden&&!layer.hidden)stop();});reduce.addEventListener?.('change',()=>{if(reduce.matches&&!layer.hidden)stop();});gallery.addEventListener('keydown',e=>{if(e.key==='Escape'&&!layer.hidden){stop();toggle.focus();}});new MutationObserver(sync).observe(gallery,{subtree:true,attributes:true,attributeFilter:['aria-hidden']});sync();
}

/* Place identity motion inside the product's existing artwork, not a new section. */
function inlineIdentity(host,id,label,anchor=host,before=false){
 if(!host||!anchor||!assets.has(id))return;
 const asset=assets.get(id),layer=el('div','gm-inline-film'),v=el('video'),bar=el('div','gm-inline-actions'),status=el('span','gm-sr-only','');status.setAttribute('role','status');
 host.classList.add('gm-inline-host');layer.hidden=true;v.preload='none';v.playsInline=true;v.muted=true;v.setAttribute('aria-label',asset.title);layer.append(v);host.append(layer);
 let generation=0;
 function restore(){generation++;layer.hidden=true;v.pause();v.removeAttribute('src');v.load();b.textContent=label;b.setAttribute('aria-pressed','false');}
 const b=button(label,()=>{if(!layer.hidden){restore();return;}const seq=++generation;for(const q of players)q.pause();layer.hidden=false;b.textContent='Return to artwork';b.setAttribute('aria-pressed','true');v.src=assetUrl(asset.video);v.muted=true;Promise.resolve(v.play()).catch(()=>{if(seq===generation){restore();status.textContent='Animation unavailable. Original visual retained.';}});});
 b.className='gm-inline-toggle';b.setAttribute('aria-pressed','false');add(bar,b,status);if(before)anchor.before(bar);else anchor.after(bar);
 v.addEventListener('ended',restore);v.addEventListener('error',()=>{if(!layer.hidden)restore();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&!layer.hidden)restore();});
 reduce.addEventListener?.('change',e=>{if(e.matches&&!layer.hidden)restore();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!layer.hidden){restore();b.focus();}});
 if('IntersectionObserver' in window)new IntersectionObserver(entries=>{if(entries.some(e=>!e.isIntersecting)&&!layer.hidden)restore();}).observe(host);
}
function studies(){
 const s=panel('INKLITH / ARTWORK STUDIES','From still image to motion.','Explore the construction of two original illustrations.');s.classList.add('gm-study-workspace');s.id='artwork-studies';
 const records=[['prism','Prism Knot',71,'Interlocking ribbon, faceted geometry and crystalline surfaces.'],['revenant','Revenant of the Blue Knot',91,'Spectral forms, layered armor and luminous energy.']];
 const selector=el('div','gm-actions gm-study-selector'),workspace=el('article','gm-study-layout'),visual=el('div','gm-study-visual'),copy=el('div','gm-study-copy'),heading=el('h3','','Prism Knot'),count=el('p','gm-kicker'),desc=el('p'),mode=el('p','gm-caption'),controls=el('div','gm-actions gm-study-modes'),art=el('img','gm-art-image'),p=player('prism'),note=el('p','gm-note','Motion studies were rendered separately from exported INKLITH components.');
 let chosen=0,view='art';const selectButtons=[],modeButtons=[];art.loading='lazy';art.decoding='async';p.node.hidden=true;
 function refresh(){const [id,title,n,summary]=records[chosen];heading.textContent=title;count.textContent=n+' exported components';desc.textContent=summary;for(const [i,b] of selectButtons)b.setAttribute('aria-pressed',String(i===chosen));for(const [k,b] of modeButtons)b.setAttribute('aria-pressed',String(k===view));p.set(id);p.node.hidden=view!=='motion';art.hidden=view==='motion';if(view!=='motion'){p.pause();art.src=assetUrl(id+(view==='groups'?'-groups.webp':'-art.webp'));art.alt=title+(view==='groups'?' — isolated component groups':' — original artwork');}mode.textContent=view==='groups'?'Registered component groups. Hidden surfaces remain unconstructed.':view==='motion'?'Motion study · original artwork and articulated components.':'Original registered composition.';}
 records.forEach((r,i)=>{const b=button(r[1],()=>{if(chosen!==i){p.pause();chosen=i;view='art';refresh();}});selectButtons.push([i,b]);selector.append(b);});
 for(const [k,label] of [['art','Artwork'],['groups','Components'],['motion','Motion']]){const b=button(label,()=>{view=k;refresh();if(k==='motion')p.play(true,true);});modeButtons.push([k,b]);controls.append(b);}
 selector.setAttribute('role','group');selector.setAttribute('aria-label','Choose an illustration');controls.setAttribute('role','group');controls.setAttribute('aria-label','View artwork or animation');add(visual,art,p.node);add(copy,count,heading,desc,controls,mode,note);add(workspace,visual,copy);add(s,selector,workspace);refresh();return s;
}
function mascot(target){
 const head=target.querySelector('.af-demo-head');if(!head)return;
 const s=el('div','gkl-motion gm-af-reaction'),p=player('happy'),status=el('p','gm-caption','System ready.'),controls=el('div','gm-actions'),label=el('p','gm-kicker','AI RESPONSE / SCRIPTED DEMO');status.setAttribute('role','status');let current='happy';const bs=[];
 function set(k,playNow=false){const changed=k!==current;current=k;p.set(k);for(const [id,b] of bs)b.setAttribute('aria-pressed',String(k===id));status.textContent={happy:'System ready.',alert:'Interference detected.',fault:'Illustrative fault reaction.'}[k];if(playNow&&(changed||p.video.paused)&&!reduce.matches&&!saveData())p.play(true,true);}
 for(const [k,l] of [['happy','Ready'],['alert','Interference'],['fault','Fault']]){const b=button(l,()=>set(k,true));bs.push([k,b]);controls.append(b);}
 controls.setAttribute('role','group');controls.setAttribute('aria-label','Preview mascot reactions');p.node.querySelector('.gm-actions').hidden=true;p.node.querySelector('.gm-status').hidden=true;add(s,p.node,add(el('div','gm-af-copy'),label,status,controls));head.after(s);set('happy');
 const classic=document.getElementById('agent-fault-demo'),cascade=document.getElementById('agent-fault-cascade-demo');
 function sync(playNow=false){const isCascade=document.getElementById('af-tab-cascade')?.getAttribute('aria-selected')==='true';const root=isCascade?cascade:classic;const dot=root?.querySelector('[aria-current="step"][data-afd-step],[aria-current="step"][data-jump]');if(!dot)return;const step=Number(isCascade?dot.dataset.jump:dot.dataset.afdStep);set(step>=4?'fault':step>=1?'alert':'happy',playNow);}
 for(const root of [classic,cascade])if(root)new MutationObserver(()=>sync(false)).observe(root,{childList:true,subtree:true});
 target.querySelector('.af-demo-tabs')?.addEventListener('click',()=>queueMicrotask(()=>sync(true)));
 for(const root of [classic,cascade])root?.addEventListener('click',e=>{if(e.target.closest('[data-afd-step],[data-afd-action],[data-afd-card],[data-jump],[data-next],[data-prev],[data-reaction]'))queueMicrotask(()=>sync(true));});sync(false);
}
function gallery(){const host=document.querySelector('[data-motion-gallery]');if(!host)return;for(const n of host.querySelectorAll('[data-motion-asset]')){const id=n.dataset.motionAsset;if(!assets.has(id))continue;const p=player(id,{sound:id==='showcase'||id==='inklith-trailer'});n.append(p.node);n.querySelector('.gm-nojs')?.remove();}}
function init(){
 const path=location.pathname.replace(/index\.html$/,'').replace(/\/$/,'')||'/';
 if(path==='/')home();
 else if(path==='/tools/inklith'){const hero=document.querySelector('.gkl-fp-hero'),figure=hero?.querySelector('.gkl-fp-hero-art'),img=figure?.querySelector('img');if(img){const wrap=el('div','gm-inline-art');img.before(wrap);wrap.append(img);inlineIdentity(wrap,'inklith','Animate INKLITH identity');}const actions=hero?.querySelector('.gkl-fp-actions');if(actions){const a=link('Watch capabilities film','/media/motion/#capabilities');a.className='gm-text-link';actions.after(a);}if(hero){const workspace=studies();hero.after(workspace);const jump=link('Explore the artwork','#artwork-studies');jump.className='gm-text-link gm-artwork-jump';hero.querySelector('.gkl-fp-actions')?.append(jump);}}
 else if(path==='/work/inklith'){const target=[...document.querySelectorAll('main .lab-section')].find(s=>s.querySelector('h2')?.textContent==='Inspect the work');if(target)target.after(studies());}
 else if(path==='/card-games/agent-fault'){const target=document.getElementById('animated-demo');if(target)mascot(target);}
 else if(path==='/tablearc')inlineIdentity(document.querySelector('.tablearc-hero-visual .visual-frame'),'tablearc','Animate TableArc identity');
 else if(path==='/tools/kappadex')inlineIdentity(document.getElementById('kd-stage'),'kappadex','Preview broadcast stinger',document.querySelector('#preview .kd-demo'),true);
 else if(path==='/media'){const hero=document.querySelector('.lab-hero');if(hero){const a=link('Explore Kappa Motion ↗','/media/motion/');a.className='lab-action';hero.append(a);}}
 else if(path==='/media/motion')gallery();
}
function stop(){for(const p of players)p.pause();}document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});reduce.addEventListener?.('change',()=>{if(reduce.matches)stop();});if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
