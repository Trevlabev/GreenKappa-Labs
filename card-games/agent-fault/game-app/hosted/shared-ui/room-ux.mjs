// In-memory continuity on live room snapshots. Never persist private drafts,
// replay commands, overwrite server data or carry a form into another turn.
const fieldKey = el => el.id ? 'id:'+el.id : el.dataset?.qlabel
  ? 'claim:'+el.dataset.qlabel+':'+el.dataset.qtype : el.dataset?.quote
  ? 'quote:'+el.dataset.quote : el.name ? 'name:'+el.name+':'+el.value : '';
const fieldSelector='input:not([type=hidden]),textarea,select';
const detailKey = el => el.id || (el.className+'|'+(el.querySelector('summary')?.textContent||'').trim());
export function captureRoomView(root, sameTurn) {
  if(!sameTurn || !root.querySelectorAll) return null;
  const fields=new Map(), details=new Map();
  const focused=root.contains?.(document.activeElement)?document.activeElement:null;
  for(const el of root.querySelectorAll(fieldSelector)){
    const k=fieldKey(el);if(!k)continue;
    const dirty=el.type==='radio'||el.type==='checkbox' ? el.checked!==el.defaultChecked
      : el.tagName==='SELECT' ? el.value!==([...el.options].find(o=>o.defaultSelected)||el.options[0])?.value
      : el.value!==el.defaultValue;
    if(!dirty&&el!==focused)continue;
    fields.set(k,{value:el.value,checked:el.checked,selectionStart:el.selectionStart,selectionEnd:el.selectionEnd});
  }
  for(const el of root.querySelectorAll('details:not(.persistent-prompt):not(.persistent-prompt-card)')) details.set(detailKey(el),el.open);
  const active=focused?fieldKey(focused):'';
  const hand=root.querySelector('.hand');
  return {fields,details,active,handScroll:hand?.scrollLeft||0};
}
export function restoreRoomView(root, previous) {
  if(!previous)return;
  for(const el of root.querySelectorAll(fieldSelector)){
    const k=fieldKey(el),v=previous.fields.get(k);if(!v)continue;
    if(el.type==='radio'||el.type==='checkbox')el.checked=v.checked;
    else if(el.tagName!=='SELECT'||[...el.options].some(o=>o.value===v.value))el.value=v.value;
    if(k===previous.active){
      el.focus({preventScroll:true});
      if(v.selectionStart!=null&&el.setSelectionRange)el.setSelectionRange(v.selectionStart,v.selectionEnd);
    }
  }
  for(const el of root.querySelectorAll('details:not(.persistent-prompt):not(.persistent-prompt-card)')){
    const k=detailKey(el);if(previous.details.has(k))el.open=previous.details.get(k);
  }
  const hand=root.querySelector('.hand');if(hand)hand.scrollLeft=previous.handScroll;
}
export function syncCardSelection(root, pick, selector, submitSelector) {
  const cards=[...root.querySelectorAll(selector)];
  if(!cards.length)return;
  let chosen=null;
  for(const c of cards){
    const selected=(c.dataset.pick||c.dataset.select)===pick;
    c.setAttribute('aria-pressed',String(selected));
    c.classList.toggle('selected',selected);
    if(c.closest('.hand-item'))c.closest('.hand-item').dataset.picked=String(selected);
    if(selected)chosen=c;
  }
  const submit=root.querySelector(submitSelector);
  if(submit)submit.disabled=!chosen;
  const status=root.querySelector('[data-card-selection]');
  if(status)status.textContent=chosen?'Selected: '+chosen.dataset.title+' · Ready to lock':'Choose one card to continue.';
}
export function focusNewTurn(root) {
  if(typeof window.scrollTo==='function')window.scrollTo({top:0,behavior:'instant'});
}

const ideas=[
 'An overconfident disaster consultant who turns every problem into a celebration.',
 'A nervous intern who treats every suggestion as an official emergency.',
 'A theatrical bureaucrat who thinks every request deserves a dramatic speech.',
 'A cheerful assistant who thinks all deadlines are optional and glitter solves everything.',
 'A deeply literal town clerk obsessed with unnecessary approval forms.',
 'A perfectionist robot who is accidentally very petty.'
];
export function offerProfileIdea(root) {
 const input=root.querySelector('#profile');if(!input)return;
 const pool=ideas.filter(x=>x!==input.value);input.value=pool[Math.floor(Math.random()*pool.length)];
 input.focus({preventScroll:true});
}

const printedFamilies={scenario:['SCN',24],fault:['FLT',6],interference:['INF',36]};
export function normalizePrintedId(raw,family){
 const [prefix,max]=printedFamilies[family]||[];if(!prefix)return '';
 const value=String(raw||'').trim().toUpperCase();
 const match=value.match(new RegExp('^(?:AF-'+prefix+'-)?#?(\\d{1,3})$'));
 const id=Number(match?.[1]||0);return id>=1&&id<=max?'AF-'+prefix+'-'+String(id).padStart(3,'0'):'';
}
let libraryPromise;
export function wirePrintedFields(root,edition){
 for(const el of root.querySelectorAll('[id^=physical-]')){
  if(el.tagName!=='INPUT')continue;
  const family=el.id.slice(9);if(!printedFamilies[family])continue;
  el.setAttribute('inputmode','numeric');el.placeholder='Enter card number (e.g. 001)';
  const result=document.createElement('small');result.className='af-printed-preview';result.id=el.id+'-preview';result.setAttribute('role','status');
  el.setAttribute('aria-describedby',result.id);el.insertAdjacentElement('afterend',result);
  const update=()=>{
   const id=normalizePrintedId(el.value,family);
   result.textContent=el.value&&!id?'Enter a number from 1 to '+printedFamilies[family][1]+'.':id?'Card '+id+' · checking title…':'Type just the number printed on your card, or paste its full ID.';
   if(!id)return;
   libraryPromise??=fetch((edition==='cascade'?'/cascade':'')+'/static/assets/deck_data.json').then(r=>{if(!r.ok)throw Error('Unavailable');return r.json()}).then(d=>Object.fromEntries(Object.values(d).flat().map(c=>[c.id,c.title]))).catch(()=>({}));
   libraryPromise.then(titles=>{if(result.isConnected&&normalizePrintedId(el.value,family)===id)result.textContent=id+(titles[id]?' · '+titles[id]:'')+' · check against your physical card';});
  };
  el.addEventListener('input',update);update();
 }
}

// The chamber is a sibling of the replaced app view, so ordinary room updates
// do not destroy or reload the 3D renderer. Only the public phase is forwarded.
let chamberEdition='',chamberPhase='',chamberProgress=0,chamberKey='',chamberFrame=null;
export function updateChamber(edition,state,solo=false){
 const section=document.getElementById('af-chamber');
 if(!section||!section.querySelector?.('[data-chamber-name]'))return;
 try{directShow(section,edition,state,solo)}catch(error){console.warn("TV display unavailable",error.name)}
 const eligible=state?.me?.role==='host'||solo;
 if(!eligible){section.hidden=true;if(chamberFrame){chamberFrame.remove();chamberFrame=null;}chamberKey='';return;}
 section.hidden=false;
 const nextKey=edition+':'+state.code;
 const desktopHost=state.me.role==='host'&&matchMedia('(min-width: 900px) and (min-height: 650px)').matches;
 if(nextKey!==chamberKey){chamberKey=nextKey;section.open=desktopHost&&state.phase!=='lobby';}
 else if(chamberPhase==='lobby'&&state.phase!=='lobby'&&desktopHost&&!tv)section.open=true;
 chamberEdition=edition;chamberPhase=state.phase;chamberProgress=Math.min(8,Math.max(0,Number(state.current_index)||0));
 section.querySelector('[data-chamber-name]').textContent=edition==='classic'?'Testing Chamber':'Containment Chamber';
 section.dataset.phase=state.phase;section.querySelector('[data-chamber-phase]').textContent=state.phase.replaceAll('_',' ');
 const send=()=>chamberFrame?.contentWindow?.postMessage({type:'af-chamber-phase',edition:chamberEdition,phase:chamberPhase,progress:chamberProgress},location.origin);
 const toggle=()=>{
  if(!section.open){chamberFrame?.remove();chamberFrame=null;return;}
  if(!chamberFrame){
   chamberFrame=document.createElement('iframe');chamberFrame.title='Animated AGENT/FAULT chamber';chamberFrame.referrerPolicy='no-referrer';chamberFrame.src='/shared-media/chamber/index.html';
   chamberFrame.addEventListener('load',send);section.querySelector('.af-chamber-frame').append(chamberFrame);
  }else send();
 };
 section.ontoggle=toggle;toggle();
 if(!section.dataset.listening){section.dataset.listening='true';window.addEventListener('message',e=>{if(e.origin===location.origin&&e.source===chamberFrame?.contentWindow&&e.data?.type==='af-chamber-ready')send()});}
}
// Public display only. Never forward a room snapshot to the second window.
const cues={
 lobby:['Take your seats','Join on a private device. Keep this screen in sight.'],
 setup:['Give the AI a job','Judge, choose a personality and keep your Fault secret.'],
 submit:['Ruin the assignment','Pick one Interference. Keep it face down.'],
 generate:['What could go wrong?','Waiting for the answers.'],
 spotlight:['Pick the funniest','Judge, choose an answer on your screen.'],
 adjudicate:['Did it break?','Judge, check the Breakpoints first.'],
 review:['Does the table agree?','Vote on your own screen.'],
 baseline:['Before the sabotage','One answer starts the conversation.'],
 lock_cards:['Choose your sabotage','Lock in one card. Everyone inherits the mess.'],
 cascade:['The plot thickens','Same conversation. New consequences.'],
 handoff:['Pass it on','The next writer adds a Handoff of 2–25 words.'],
 judging:['Who did it best?','Judge, pick a reply for Spotlight.'],
 challenge:['Last objections','Check the proposed awards on your device.'],
 vote:['Settle it','Vote on the proposed bonus.'],
 results:['Points are in','Check the scores before the next round.'],
 finished:['Final scores','']
};
export function publicShow(edition,s){
 if(s?.me?.role!=='host'||!Object.hasOwn(cues,s.phase))return null;
 const cas=edition==='cascade', end=['results','finished'].includes(s.phase);
 const [title,hint]=cues[s.phase],physical=s.play_mode==='physical';
 const rows=[];
 if(cas && !['lobby','setup','baseline'].includes(s.phase)){
  for(const m of s.timeline||[]){
   if(m.kind==='agent'||m.kind==='handoff')rows.push([m.kind==='agent'?'AI reply':'Handoff',m.text]);
   if(m.kind==='card')rows.push(['Interference',m.card?.title]);
   if(m.kind==='skip')rows.push(['Turn skipped','']);
  }
 }else if(!cas&&['spotlight','adjudicate','review','results','finished'].includes(s.phase)){
  for(const c of s.candidates||[])rows.push(['Answer '+c.label,c.valid?c.response:'Skipped']);
 }
 const scores=s.players.map(p=>[p.name,p.score]).sort((a,b)=>b[1]-a[1]);
 const snap=end?s.last_round:null;
 const star=cas?snap?.awards?.spotlight?.player:snap?.owners?.[snap?.spotlight];
 const bonus=cas?snap?.awards?.bonus?.player:snap?.owners?.[snap?.bonus];
 const progress=cas?s.current_index:0;
 const count=['submit','lock_cards'].includes(s.phase)?(cas?s.locked_count:s.submitted)+' / '+(cas?s.expected_count:s.expected)+' locked':'';
 const winner=s.phase==='finished'?scores.filter(v=>v[1]===scores[0][1]).map(v=>v[0]).join(' & '):'';
 const highlight=!star?-1:cas?s.timeline.findIndex(m=>m.kind==='agent'&&m.id===snap.spotlight):s.candidates.findIndex(c=>c.label===snap.spotlight);
 return {highlight,edition,phase:s.phase,round:s.round,physical,progress,title:winner?'Top score · '+winner:title,
 hint:star?'Spotlight +1 · '+star+(bonus?'    /    Bonus +1 · '+bonus:''):s.phase==='setup'&&physical&&!s.scenario?'Host, enter the Scenario number.':hint,
 scene:s.scenario?.title,job:s.scenario?.public_assignment,card:/^AF-SCN-\d{3}$/.test(s.scenario?.id)?s.scenario.id:null,
 rows,scores,count,join:s.phase==='lobby'?s.code:''};
}
let tv,model,identity,active=-1,previous='',controls;
function stop(){
 if(tv&&!tv.closed)tv.close();
 tv=null;model=null;previous='';active=-1;
 controls?.remove();controls=null;
}
function move(step){
 if(!model)return;
 active=Math.max(0,Math.min(model.rows.length-1,active+step));paint();
}
function paint(){
 if(!tv||tv.closed||!model)return;
 const d=tv.document,get=id=>d.getElementById(id),m=model;if(!get('stage')||!get('board'))return;
 const write=(id,value)=>{get(id).textContent=value||''};
 d.body.className=m.edition;
 write('edition',m.edition==='classic'?'Testing Chamber':'Containment Chamber');
 write('round',(m.physical?'Printed deck':'Digital deck')+'   /   '+(m.round?'Round '+m.round:'Lobby'));
 write('title',m.title);write('job',m.job||(m.join?(m.physical?'Split the three decks. Keep your hand and the Judge’s Fault private. Enter only the numbers when asked.':'Keep your cards on your phone. Watch this screen for the answers.') : ''));write('scene',m.scene||'DRIVE THE AI INSANE.');
 write('hint',m.hint);write('count',m.join||m.count);
 const card=get('card');card.hidden=!m.card||!!m.rows.length;
 if(!card.hidden)card.src='/static/assets/fronts/'+m.card+'.webp';
 const row=m.rows[active];
 write('cue',row?row[0]+'   ·   '+(active+1)+' / '+m.rows.length:'');
 write('answer',row?.[1]);write('previous',active>0?m.rows[active-1].join('   /   '):'');
 get('previous').hidden=m.edition!=='cascade'||active<1;
 get('copy').scrollTop=0;
 get('board').replaceChildren(...m.scores.map(([name,n])=>{
  const p=d.createElement('span'),b=d.createElement('b');p.textContent=name+' ';b.textContent=n;p.append(b);return p;
 }));
 const frame=get('stage');
 frame.dataset.performance=JSON.stringify([m.edition,m.phase,m.edition==='classic'?Math.max(0,active):m.progress||0]);
 for(const b of controls.querySelectorAll('[data-step]'))b.disabled=!row||(b.dataset.step==='1'?active===m.rows.length-1:active<=0);
 if(!tv.matchMedia('(prefers-reduced-motion: reduce)').matches)get('answer').animate?.([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:300});
}
function openTV(){
 if(tv&&!tv.closed){tv.focus();return}
 const displayURL=new URL('/shared-media/broadcast.html',location.origin);
 const opened=window.open(displayURL.href,'_blank','popup,width=1280,height=720');
 if(!opened){controls.querySelector('small').textContent='Allow a pop-up for the TV, or keep playing here.';return}
 tv=opened;opened.opener=null;
 document.getElementById('af-chamber').open=false;
 // Use an actual same-origin document (not an about:blank document assembled
 // with relative resources): the browser independently loads its stylesheet.
 // Only the existing public model is painted across the window boundary.
 let attempts=0;
 const ready=()=>{
  if(tv!==opened||opened.closed)return;
  let d;try{d=opened.document}catch{return;}
  if(opened.location.pathname!==displayURL.pathname||!d.getElementById('stage')){
   if(++attempts<150)setTimeout(ready,100);else controls?.querySelector('small')?.replaceChildren('TV did not load. Close it and reopen the display.');return;
  }
  const stage=d.getElementById('stage');stage.addEventListener('load',paint);
  d.getElementById('fullscreen').onclick=()=>{if(d.fullscreenElement)void d.exitFullscreen().catch(()=>{});else void d.documentElement.requestFullscreen().catch(()=>{});};
  opened.onkeydown=e=>{if(e.key==='ArrowRight')move(1);if(e.key==='ArrowLeft')move(-1)};
  opened.onpagehide=()=>{if(tv===opened)tv=null};paint();
 };
 ready();
}

export function directShow(section,edition,state,solo){
 const next=solo?null:publicShow(edition,state);
 const key=edition+':'+state?.code;
 if(!next||key!==identity){stop();identity=key}
 if(!next)return;
 if(!controls){
  controls=document.createElement('div');controls.className='af-broadcast';
  controls.innerHTML='<button type="button">Open TV display ↗</button><button type="button" data-step="-1">← Previous</button><button type="button" data-step="1">Next reveal →</button><small>Share only the TV window. Keep host controls here.</small>';
  section.before(controls);controls.firstElementChild.onclick=openTV;
  for(const b of controls.querySelectorAll('[data-step]'))b.onclick=()=>move(Number(b.dataset.step));
  window.addEventListener('pagehide',stop,{once:true});
 }
 const signature=JSON.stringify(next);if(signature===previous)return;
 previous=signature;
 if(next.round!==model?.round||next.phase!==model?.phase||next.rows.length!==model?.rows.length)
  active=next.highlight>=0?next.highlight:next.edition==='cascade'?next.rows.length-1:0;
 model=next;
 try{paint()}catch{stop()}
}
