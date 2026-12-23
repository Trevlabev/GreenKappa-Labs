// Parent sends only an edition and public phase. No room code, prompts, cards,
// private player information, scores or credentials are passed to the visual.
(()=>{
 const classic={lobby:0,setup:1,submit:2,generate:3,spotlight:4,adjudicate:6,review:6,results:7,finished:8};
 const cascade={lobby:0,setup:0,baseline:1,lock_cards:2,cascade:3,handoff:4,judging:7,challenge:7,vote:7,results:8,finished:9};
 let state={edition:'classic',phase:'lobby',progress:0},ready=false,frame=0,last=null;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function draw(){if(!ready)return;cancelAnimationFrame(frame);const t0=performance.now(),isCascade=state.edition==='cascade',event=isCascade&&state.phase==='cascade'?(state.progress>=3?6:state.progress>=2?5:3):((isCascade?cascade:classic)[state.phase]??0);
  const tick=now=>{if(document.hidden)return;const time=reduced.matches?1.4:Math.min(2.9,(now-t0)/1000);const webgl=window.frameAt(isCascade?1:0,event,time);if(webgl&&!reduced.matches&&time<2.9)frame=requestAnimationFrame(tick)};
  tick(t0);
 }
 window.addEventListener('af-chamber-ready',()=>{ready=true;draw();parent.postMessage({type:'af-chamber-ready'},location.origin)});
 window.addEventListener('message',e=>{if(e.source!==parent||e.origin!==location.origin||e.data?.type!=='af-chamber-phase')return;const {edition,phase}=e.data;const progress=Math.min(8,Math.max(0,Number(e.data.progress)||0));if(!['classic','cascade'].includes(edition)||!(phase in (edition==='classic'?classic:cascade)))return;const key=edition+':'+phase+':'+progress;if(key===last)return;last=key;state={edition,phase,progress};draw();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelAnimationFrame(frame);else draw()});
 window.addEventListener('resize',draw);
})();
