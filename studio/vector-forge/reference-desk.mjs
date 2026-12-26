// A view-only companion. It never owns artwork, reference data or project
// persistence: the registered local reference and canonical document do.
export function installReferenceDesk({ viewport, reference, panel, trigger, projectTrigger, artwork, getRevision }) {
 const q=id=>document.getElementById(id),photo=q("reference-desk-photo"),preview=q("reference-desk-image"),empty=q("reference-desk-empty"),frame=q("reference-desk-frame"),source=q("reference-desk-source"),zoom=q("reference-desk-zoom"),opacity=q("reference-desk-underlay"),feedback=q("reference-desk-feedback");
 let opened=false,corner="right",position=null,drag=null,panDrag=null,pan={x:0,y:0},artURL=null,lastRevision=null,scheduled=0,currentPhoto="",loadRequested=false;
 const clamp=(v,min,max)=>Math.min(Math.max(v,min),Math.max(min,max));
 function showFeedback(text){feedback.textContent=text;}
 function releaseArt(){if(artURL){URL.revokeObjectURL(artURL);artURL=null;}lastRevision=null;}
 function available(){const r=viewport.getBoundingClientRect();return r.width>80&&r.height>100&&viewport.getClientRects().length>0&&getComputedStyle(viewport).display!=="none";}
 function place(){
  if(!opened)return;
  const visible=available();panel.hidden=!visible;if(!visible)return;
  const r=viewport.getBoundingClientRect(),w=panel.offsetWidth,h=panel.offsetHeight,gap=8;
  let x=position?.x??(corner==="right"?r.right-w-gap:r.left+gap),y=position?.y??(window.innerWidth<=760?r.bottom-h-gap:r.top+gap);
  x=clamp(x,Math.max(gap,r.left+gap),Math.min(window.innerWidth-w-gap,r.right-w-gap));y=clamp(y,Math.max(gap,r.top+gap),Math.min(window.innerHeight-h-gap,r.bottom-h-gap));
  panel.style.left=x+"px";panel.style.top=y+"px";
 }
 function syncUnderlay(){reference.classList.toggle("reference-desk-underlay-off",opened&&available()&&!opacity.checked);}
 function fit(){pan={x:0,y:0};zoom.value="100";transform();}
 function transform(){
  const z=Number(zoom.value)/100,box=frame.getBoundingClientRect();pan.x=clamp(pan.x,-box.width*(z-1)/2,box.width*(z-1)/2);pan.y=clamp(pan.y,-box.height*(z-1)/2,box.height*(z-1)/2);
  const t="translate("+pan.x+"px,"+pan.y+"px) scale("+z+")";photo.style.transform=t;preview.style.transform=t;q("reference-desk-zoom-label").textContent=Math.round(z*100)+"%";
 }
 function refresh(){
  scheduled=0;if(!opened)return;place();syncUnderlay();if(panel.hidden)return;
  const url=!reference.hidden?reference.getAttribute("src")||"":"",hasPhoto=!!url;
  if(loadRequested&&hasPhoto&&url!==currentPhoto){loadRequested=false;source.value="photo";fit();}
  const mode=source.value;
  q("reference-desk-photo-option").disabled=!hasPhoto;opacity.disabled=!hasPhoto;
  if(mode==="photo"){
   releaseArt();preview.hidden=true;preview.removeAttribute("src");empty.hidden=hasPhoto;photo.hidden=!hasPhoto;
   if(currentPhoto!==url){currentPhoto=url;if(hasPhoto)photo.src=url;else photo.removeAttribute("src");fit();}
   showFeedback(hasPhoto?"Local image · not part of artwork exports.":"Load a photo in Project settings, or view your artwork.");return;
  }
  photo.hidden=true;empty.hidden=true;preview.hidden=false;
  const revision=getRevision();if(revision===lastRevision&&artURL)return;
  try{
   const svg=artwork();if(!svg)throw Error("No artwork available");const newURL=URL.createObjectURL(new Blob([svg],{type:"image/svg+xml;charset=utf-8"}));const old=artURL;artURL=newURL;lastRevision=revision;preview.src=newURL;if(old)URL.revokeObjectURL(old);
   showFeedback("Live whole-artwork view · independent of canvas zoom.");
  }catch{preview.hidden=true;empty.hidden=false;showFeedback("Artwork overview unavailable. Your source is unchanged.");}
 }
 function request(){if(opened&&!scheduled)scheduled=requestAnimationFrame(refresh);}
 function setOpen(next){
  opened=next;trigger.setAttribute("aria-pressed",String(next));projectTrigger.setAttribute("aria-pressed",String(next));
  if(!next){panel.hidden=true;syncUnderlay();releaseArt();preview.removeAttribute("src");photo.removeAttribute("src");currentPhoto="";loadRequested=false;return;}
  source.value=!reference.hidden&&reference.getAttribute("src")?"photo":"artwork";opacity.checked=false;position=null;panel.hidden=false;fit();refresh();q("reference-desk-source").focus({preventScroll:true});
 }
 trigger.onclick=()=>setOpen(!opened);projectTrigger.onclick=()=>setOpen(!opened);
 q("reference-desk-close").onclick=()=>{setOpen(false);if(trigger.getClientRects().length)trigger.focus({preventScroll:true});};
 q("reference-desk-dock").onclick=()=>{corner=corner==="right"?"left":"right";position=null;place();};
 q("reference-desk-fit").onclick=fit;zoom.oninput=transform;opacity.onchange=syncUnderlay;
 source.onchange=()=>{fit();refresh();};
 q("reference-desk-load").onclick=()=>{currentPhoto=!reference.hidden?reference.getAttribute("src")||"":"";loadRequested=true;q("import-reference").click();};
 q("reference-desk-header").addEventListener("pointerdown",e=>{if(e.target.closest("button")||e.button!==0)return;const r=panel.getBoundingClientRect();drag={id:e.pointerId,x:e.clientX-r.left,y:e.clientY-r.top};e.currentTarget.setPointerCapture(e.pointerId);e.preventDefault();});
 q("reference-desk-header").addEventListener("pointermove",e=>{if(drag?.id!==e.pointerId)return;position={x:e.clientX-drag.x,y:e.clientY-drag.y};place();});
 for(const event of ["pointerup","pointercancel","lostpointercapture"])q("reference-desk-header").addEventListener(event,()=>drag=null);
 frame.addEventListener("pointerdown",e=>{if(Number(zoom.value)===100||e.button!==0)return;panDrag={id:e.pointerId,x:e.clientX-pan.x,y:e.clientY-pan.y};frame.setPointerCapture(e.pointerId);e.preventDefault();});
 frame.addEventListener("pointermove",e=>{if(panDrag?.id!==e.pointerId)return;pan={x:e.clientX-panDrag.x,y:e.clientY-panDrag.y};transform();});
 for(const event of ["pointerup","pointercancel","lostpointercapture"])frame.addEventListener(event,()=>panDrag=null);
 frame.addEventListener("keydown",e=>{const d={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-12],ArrowDown:[0,12]}[e.key];if(!d)return;e.preventDefault();pan.x+=d[0];pan.y+=d[1];transform();});
 panel.addEventListener("keydown",e=>{if(e.key==="Escape"){e.preventDefault();e.stopPropagation();setOpen(false);}});
 new MutationObserver(request).observe(reference,{attributes:true,attributeFilter:["src","hidden"]});
 new ResizeObserver(request).observe(viewport);window.addEventListener("resize",request);window.addEventListener("scroll",request,true);
 return {refresh:request,close:()=>setOpen(false)};
}
