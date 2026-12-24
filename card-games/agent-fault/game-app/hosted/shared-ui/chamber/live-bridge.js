import {timeline} from './stage-timeline.mjs';
// Parent sends only public edition,phase,progress. No room/private player data.
const director=timeline(),reduced=matchMedia('(prefers-reduced-motion: reduce)');
const canvas=document.querySelector('canvas'),still=document.getElementById('flat');
let ready=false,lost=false,frame=0,lastRender=-Infinity;
function cancel(){cancelAnimationFrame(frame);frame=0;director.pause();lastRender=-Infinity}
function fallback(){canvas.hidden=true;still.hidden=false;still.src=director.cue.edition==='cascade'?'interference.webp':'scenario.webp'}
function draw(now){
 frame=0;if(!ready||lost||document.hidden)return;
 if(now-lastRender>=1000/24||reduced.matches){
  const {cue,age,ambient}=director.sample(now,reduced.matches);let result=false;
  try{result=window.frameAt(cue.edition==='cascade'?1:0,cue.event,age,ambient)}catch{fallback();return}
  if(!result){fallback();return}
  canvas.hidden=false;still.hidden=true;lastRender=now;
 }
 if(!reduced.matches)frame=requestAnimationFrame(draw);
}
function restart(){cancel();if(ready&&!lost&&!document.hidden){frame=requestAnimationFrame(draw)}}
function accept(data){if(director.accept(data)){if(reduced.matches||!frame)restart()}}
function onReady(){if(ready)return;ready=true;restart();parent.postMessage({type:'af-chamber-ready'},location.origin)}
window.addEventListener('af-chamber-ready',onReady);if(window.afStageReady)onReady();
window.addEventListener('message',e=>{if(e.source!==parent||e.origin!==location.origin||e.data?.type!=='af-chamber-phase')return;accept(e.data)});
const owner=window.frameElement;
if(owner?.id==='stage'){
 function sync(){try{const [edition,phase,progress]=JSON.parse(owner.dataset.performance);accept({edition,phase,progress})}catch{}}
 new MutationObserver(sync).observe(owner,{attributes:true,attributeFilter:['data-performance']});sync();
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;cancel();fallback()});
canvas.addEventListener('webglcontextrestored',()=>{lost=false;restart()});
reduced.addEventListener?.('change',restart);
document.addEventListener('visibilitychange',restart);window.addEventListener('resize',()=>{if(reduced.matches||!frame)restart()});
