/* Shared arrival controller. Each curated marketing page supplies its own identity. */
(()=>{
'use strict';
const tag=document.currentScript,id=tag?.dataset.arrival,title=tag?.dataset.title,clip=tag?.dataset.clip||'';
const reduce=matchMedia('(prefers-reduced-motion: reduce)'),net=navigator.connection;
if(!id||!title||!document.body||reduce.matches||net?.saveData||/^(slow-2g|2g)$/.test(net?.effectiveType||'')||document.hidden||location.hash||location.search||performance.getEntriesByType('navigation')[0]?.type==='back_forward')return;
const key='gkl-page-arrival-v1:'+id;
try{if(sessionStorage.getItem(key))return;}catch{return;}
const dialog=document.createElement('dialog');if(typeof dialog.showModal!=='function')return;
dialog.className='gkl-page-arrival';dialog.id='gkl-page-arrival';dialog.setAttribute('aria-label',title+' opening animation');
let video=null,done=false,deadline=0,fade=0;
const skip=document.createElement('button');skip.type='button';skip.className='gkl-page-arrival-skip';skip.textContent='Skip intro';skip.autofocus=true;
if(clip){video=document.createElement('video');video.muted=true;video.defaultMuted=true;video.playsInline=true;video.preload='none';video.width=768;video.height=576;video.setAttribute('aria-hidden','true');dialog.append(video);}
else{const stage=document.createElement('div');stage.className='gkl-page-arrival-title';const img=document.createElement('img');img.src='/assets/brand/GK-BR-005_Emblem.svg';img.alt='';img.width=104;img.height=104;const small=document.createElement('small');small.textContent='GreenKappa Labs';const label=document.createElement('strong');label.textContent=title;stage.append(img,small,label);dialog.append(stage);}
dialog.append(skip);document.body.prepend(dialog);
function close(){clearTimeout(deadline);clearTimeout(fade);if(dialog.open)dialog.close();if(video){video.pause();video.removeAttribute('src');video.load();}dialog.remove();}
function finish(now=false){if(done){if(now)close();return;}done=true;clearTimeout(deadline);if(now||reduce.matches){close();return;}dialog.classList.add('gkl-page-arrival-exit');fade=setTimeout(close,260);}
skip.addEventListener('click',()=>finish(true));dialog.addEventListener('cancel',e=>{e.preventDefault();finish(true);});dialog.addEventListener('close',()=>{if(!done){done=true;close();}});
reduce.addEventListener?.('change',e=>{if(e.matches)finish(true);});document.addEventListener('visibilitychange',()=>{if(document.hidden)finish(true);});window.addEventListener('pagehide',()=>finish(true),{once:true});
try{dialog.showModal();sessionStorage.setItem(key,'1');deadline=setTimeout(()=>finish(Boolean(clip)),clip?3600:1350);if(video){video.addEventListener('ended',()=>finish());video.addEventListener('error',()=>finish(true));video.src='/assets/motion/arrival/'+clip+'-arrival.mp4';Promise.resolve(video.play()).catch(()=>finish(true));}}catch{finish(true);}
})();