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
 const eligible=state?.me?.role==='host'||solo;
 if(!eligible){section.hidden=true;if(chamberFrame){chamberFrame.remove();chamberFrame=null;}chamberKey='';return;}
 section.hidden=false;
 const nextKey=edition+':'+state.code;
 const desktopHost=state.me.role==='host'&&matchMedia('(min-width: 900px) and (min-height: 650px)').matches;
 if(nextKey!==chamberKey){chamberKey=nextKey;section.open=desktopHost&&state.phase!=='lobby';}
 else if(chamberPhase==='lobby'&&state.phase!=='lobby'&&desktopHost)section.open=true;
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
