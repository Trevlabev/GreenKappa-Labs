/* Branded video opening. Failure must never prevent page access. */
(()=> {
"use strict";
const tag=document.currentScript, id=tag?.dataset.intro, src=tag?.dataset.src, seconds=Number(tag?.dataset.seconds);
if(!id||!src||!Number.isFinite(seconds)||seconds<=0||seconds>30||!document.body)return;
const reduce=matchMedia("(prefers-reduced-motion: reduce)"), net=navigator.connection;
const navigation=performance.getEntriesByType("navigation")[0]?.type;
if(reduce.matches||document.hidden||net?.saveData||/^(slow-2g|2g)$/.test(net?.effectiveType||"")||navigation==="back_forward"||location.hash.length>1)return;
const key="gkl-branded-intro-v1:"+id;
try{if((tag.dataset.once==="true"||navigation!=="reload")&&sessionStorage.getItem(key))return}catch{}
const dialog=document.createElement("dialog");
if(typeof dialog.showModal!=="function")return;
dialog.className="gkl-branded-intro";dialog.dataset.intro=id;dialog.setAttribute("aria-label",(tag.dataset.title||id)+" opening animation");
const video=document.createElement("video");video.muted=true;video.defaultMuted=true;video.playsInline=true;video.preload="auto";video.setAttribute("aria-hidden","true");
const controls=document.createElement("div");controls.className="gkl-intro-controls";
const sound=document.createElement("button");sound.type="button";sound.textContent="Enable sound";sound.setAttribute("aria-pressed","false");
const skip=document.createElement("button");skip.type="button";skip.textContent="Skip intro";skip.autofocus=true;
controls.append(sound,skip);dialog.append(video,controls);document.body.prepend(dialog);
const rate=Math.min(3,Math.max(1,Number(tag.dataset.rate)||1)),maxMs=Math.min(30000,Math.max(0,Number(tag.dataset.maxMs)||0));
let done=false, closed=false, timer=0, fade=0, hard=0;
function cleanup(){if(closed)return;closed=true;clearTimeout(timer);clearTimeout(fade);clearTimeout(hard);reduce.removeEventListener?.("change",motion);document.removeEventListener("visibilitychange",visibility);window.removeEventListener("pagehide",leave);if(dialog.open)dialog.close();video.pause();video.removeAttribute("src");video.load();dialog.remove()}
function finish(immediate=false){if(done){if(immediate)cleanup();return}done=true;clearTimeout(timer);if(immediate||reduce.matches){cleanup();return}dialog.classList.add("gkl-intro-exit");fade=setTimeout(cleanup,220)}
function motion(e){if(e.matches)finish(true)}
function visibility(){if(document.hidden)finish(true)}
function leave(){finish(true)}
skip.addEventListener("click",()=>finish(true));sound.addEventListener("click",()=>{video.muted=!video.muted;sound.textContent=video.muted?"Enable sound":"Mute sound";sound.setAttribute("aria-pressed",String(!video.muted))});
dialog.addEventListener("cancel",e=>{e.preventDefault();finish(true)});dialog.addEventListener("close",()=>finish(true));
video.addEventListener("ended",()=>finish());video.addEventListener("error",()=>finish(true));
video.addEventListener("playing",()=>{if(done)return;clearTimeout(timer);timer=setTimeout(()=>finish(true),seconds*1000/rate+2000)},{once:true});
reduce.addEventListener?.("change",motion);document.addEventListener("visibilitychange",visibility);window.addEventListener("pagehide",leave,{once:true});
try{dialog.showModal();try{sessionStorage.setItem(key,"1")}catch{}if(maxMs)hard=setTimeout(()=>finish(true),maxMs);timer=setTimeout(()=>finish(true),maxMs?Math.min(1200,maxMs):3000);video.src=src;video.playbackRate=rate;Promise.resolve(video.play()).catch(()=>finish(true))}catch{finish(true)}
})();
