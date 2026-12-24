// Parent sends only an edition and public phase. No room code, prompts, cards,
// private player information, scores or credentials are passed to the visual.
(()=>{
 const classic={lobby:0,setup:1,submit:2,generate:3,spotlight:4,adjudicate:6,review:6,results:7,finished:8};
 const cascade={lobby:0,setup:0,baseline:1,lock_cards:2,cascade:3,handoff:4,judging:7,challenge:7,vote:7,results:8,finished:9};
 let state={edition:'classic',phase:'lobby',progress:0},ready=false,frame=0,last=null;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const canvas=document.querySelector('canvas'),still=document.getElementById('flat');
 let lost=false;
 function fallback(){canvas.hidden=true;still.hidden=false;still.src=state.edition==='cascade'?'interference.webp':'scenario.webp'}
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;cancelAnimationFrame(frame);fallback()});
 canvas.addEventListener('webglcontextrestored',()=>{lost=false;canvas.hidden=false;still.hidden=true;draw()});
 reduced.addEventListener?.('change',()=>draw());
 function draw(){if(lost){fallback();return}if(!ready)return;cancelAnimationFrame(frame);const t0=performance.now(),isCascade=state.edition==='cascade',event=!isCascade&&state.phase==='spotlight'?4+state.progress%2:isCascade&&state.phase==='cascade'?(state.progress>=3?6:state.progress>=2?5:3):((isCascade?cascade:classic)[state.phase]??0);
  const tick=now=>{if(document.hidden)return;const time=reduced.matches?1.4:Math.min(2.9,(now-t0)/1000);let webgl;try{webgl=window.frameAt(isCascade?1:0,event,time)}catch{fallback();return}if(webgl&&!reduced.matches&&time<2.9)frame=requestAnimationFrame(tick)};
  tick(t0);
 }
 window.addEventListener('af-chamber-ready',()=>{ready=true;draw();parent.postMessage({type:'af-chamber-ready'},location.origin)});
 window.addEventListener('message',e=>{if(e.source!==parent||e.origin!==location.origin||e.data?.type!=='af-chamber-phase')return;accept(e.data)});
 function accept(data){
  const {edition,phase}=data;
  const progress=Math.min(8,Math.max(0,Math.trunc(Number(data.progress)||0)));
  if(!['classic','cascade'].includes(edition)||!Object.hasOwn(edition==='classic'?classic:cascade,phase))return;
  const key=edition+':'+phase+':'+progress;if(key===last)return;
  last=key;state={edition,phase,progress};draw();
 }
 // The window that opened the TV is not this frame's parent. Read only
 // the three public cue fields from our own same-origin iframe element.
 const owner=window.frameElement;
 if(owner?.id==='stage'){
  function sync(){
   try{const [edition,phase,progress]=JSON.parse(owner.dataset.performance);accept({edition,phase,progress})}catch{}
  }
  new MutationObserver(sync).observe(owner,{attributes:true,attributeFilter:['data-performance']});
  sync();
 }
 ;
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelAnimationFrame(frame);else draw()});
 window.addEventListener('resize',draw);
})();
