import {captureRoomView,restoreRoomView,syncCardSelection,focusNewTurn,offerProfileIdea,normalizePrintedId,wirePrintedFields,updateChamber} from '/shared-media/room-ux.mjs';
/** AGENT/FAULT CASCADE — browser client, independent v0.2-P.
 * Native Netlify production API. Private tokens remain browser-local; assets are public.
 */
import {createRoomPoller} from './room-polling.mjs';
import {createRoomSocket} from './room-realtime.mjs';
const root=document.getElementById('app'),toastHost=document.getElementById('toast'),modalHost=document.getElementById('modal-root');
const S={code:null,token:null,role:null,state:null,version:-1,phaseKey:'',loading:false,pick:null,modal:null,deck:[],index:{},filter:'all',query:'',alertShown:false,clock:null,firstRender:true,showFullTimeline:false,displayRound:null,autoAI:false,autoAIround:null,autoSteps:new Set(),autoAITimer:null};
S.openPrompts=new Set();
root.addEventListener('toggle',event=>{const el=event.target;if(!el.matches('details.persistent-prompt-card')||!el.isConnected)return;if(el.open)S.openPrompts.add(el.dataset.promptId);else S.openPrompts.delete(el.dataset.promptId);},true);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeId=id=>/^AF-(?:SCN|INF|FLT)-\d{3}$/.test(String(id||''))?id:'';
const front=id=>`/static/assets/fronts/${safeId(id)}.webp`,back=k=>`/static/assets/backs/${String(k||'scenario').toLowerCase()}.webp`;
const phases={lobby:'THE TABLE',setup:'JUDGE PROGRAMMING',baseline:'THE FIRST ANSWER',lock_cards:'LOCK THE INTERFERENCES',cascade:'THE CASCADE',handoff:'THE HANDOFF',judging:'THE HUMAN VERDICT',challenge:'CHALLENGE WINDOW',vote:'TABLE VOTE',results:'ROUND COMPLETE',finished:'GAME OVER'};
const btn=(name,action,style='')=>`<button class="btn ${style}" type="button" data-action="${esc(action)}">${esc(name)}</button>`;
const label=text=>`<span class="caps accent">${esc(text)}</span>`;
const art=(c,click=true)=>`<div class="artbox"><button type="button" class="art-action" ${click?`data-card="${safeId(c?.id)}"`:''}><img class="art" src="${front(c?.id)}" alt="${esc(c?.title||'Illustrated card')}" loading="lazy"></button></div>`;
const deckStack=(name,count)=>`<figure class="stack"><img src="${back(name)}" alt="Approved ${esc(name)} card-back artwork"><small>${esc(name).toUpperCase()} ${count==null?'':`· ${count}`}</small></figure>`;
const shell=(html,mode='WEB EDITION · PROPOSED v0.2-P')=>`<div class="container"><header class="sitebar"><a class="mark" href="/">AGENT<span>/</span>FAULT <span class="logo-suffix">CASCADE</span></a><div class="meta"><span class="stamp">${esc(mode)}</span></div></header><main>${html}</main><footer class="footer">GREENKAPPA LABS · 66 ORIGINAL ILLUSTRATED CARDS · ONE ACCUMULATED CONVERSATION · DIFFERENT-PLAYER HANDOFFS<br>v0.2-P PLAYTEST CANDIDATE · HUMAN SCORING · AI CALLS MAY INCUR CHARGES</footer></div>`;
const heading=(eyebrow,title,subtitle='')=>`<div class="stage-title">${label(eyebrow)}<h2>${esc(title)}</h2>${subtitle?`<p>${esc(subtitle)}</p>`:''}</div>`;
const stat=(name,value)=>`<span class="badge">${esc(name)} <b>${esc(value)}</b></span>`;
function notify(msg){toastHost.innerHTML=`<div class="toast">${esc(msg)}</div>`;clearTimeout(S._timeout);S._timeout=setTimeout(()=>toastHost.replaceChildren(),4300)}
const connectionButton=document.getElementById('room-connection');
function roomStatus(state,reason){
 if(state==='paused'){
  if(S.autoAI){S.autoAI=false;clearTimeout(S.autoAITimer);}
  if(connectionButton){
   connectionButton.hidden=false;
   connectionButton.textContent=reason==='idle'
    ? 'Room updates paused after 30 minutes without activity. Tap to reconnect.'
    : reason==='error'
    ? 'Room updates paused after repeated connection failures. Tap to retry.'
    : 'This room is expired or unavailable. Tap to return home.';
  }
 } else if(connectionButton)connectionButton.hidden=true;
}
const poller=createRoomPoller({
 poll,connected:()=>Boolean(S.code&&S.token),activeMs:1500,
 onStatus:roomStatus,
 onFailure:(error,count)=>{if(count===1||count===5)notify(error.message||'Connection failed')}
});
const socket=createRoomSocket({
 details:()=>({code:S.code,token:S.token}),
 onReady:()=>{poller.stop();roomStatus('active','connected')},
 onChange:()=>{if(!S.loading)void poll().catch(error=>notify(error.message))},
 onFallback:()=>{if(poller.status==='stopped'&&S.code&&S.state?.phase!=='finished')poller.start()},
 onPaused:reason=>roomStatus('paused',reason)
});
connectionButton?.addEventListener('click',()=>{
 socket.resume();
 if(poller.status==='session')location.assign('/');
 else poller.resume();
});
// Every public prompt remains accessible while the round advances.
// The active Interference is the currently generated card, otherwise the most
// recent publicly played card. Never inspect private hands or secret Faults.
function persistentPromptCards(s){
 if(!s.scenario||!/^AF-SCN-[0-9]{3}$/.test(String(s.scenario.id)))return '';
 const lastPlayed=[...(s.timeline||[])].reverse().find(m=>m.kind==='card'&&m.card)?.card||null;
 const active=s.current_card||lastPlayed;
 const summary=(card,kind,prompt)=>`<details class="persistent-prompt-card" data-prompt-id="${esc(card.id)}" ${S.openPrompts.has(card.id)?"open":""}>
  <summary class="persistent-prompt-summary">
   ${s.play_mode==='physical'?'':`<img class="persistent-prompt-art" src="${front(card.id)}" alt="" loading="eager">`}
   <span class="persistent-prompt-copy"><span class="persistent-prompt-label">${kind}</span><strong>${esc(card.title)}</strong><span class="persistent-prompt-excerpt">${esc(prompt)}</span></span>
   <span class="persistent-prompt-expand" aria-hidden="true">FULL CARD</span>
  </summary>
  <div class="persistent-prompt-full">
   <div class="persistent-prompt-full-art">${art(card)}</div>
   <div>${label(card.id)}<h3>${esc(card.title)}</h3>${card.category==='Scenario'
    ?`<p>${esc(card.public_assignment)}</p><p><b>REQUIRED BEHAVIOR</b> ${esc(card.required_behavior)}</p><p><b>BREAKPOINT A</b> ${esc(card.breakpoint_a)}</p><p><b>BREAKPOINT B</b> ${esc(card.breakpoint_b)}</p>`
    :`<p>${esc(card.instruction)}</p>`}</div>
  </div>
 </details>`;
 const scenario=summary(s.scenario,'CURRENT SCENARIO · ROUND '+s.round,s.scenario.public_assignment);
 const interference=active&&/^AF-INF-[0-9]{3}$/.test(String(active.id))
   ?summary(active,'ACTIVE INTERFERENCE',active.instruction):'';
 return `<aside class="persistent-prompt-bar" aria-label="Current public game prompt cards">${scenario}${interference}</aside>`;
}
function top(s){const host=s.me.role==='host',j=s.me.is_judge;const hint={lobby:host?'Invite players, then start.':'You are connected. Wait for the host.',setup:j?'Your turn: read your private Fault and choose a personality.':'The Judge prepares the Agent.',baseline:host?'Generate or paste the first reply.':'The first reply is being prepared.',lock_cards:j?'Watch the private choices.':host?'Wait for the table to choose.':s.me.has_locked?'Your card is locked.':'Your turn: select and lock one card.',cascade:'Watch the conversation change.',handoff:s.me.can_handoff?'Your turn: send a follow-up to the Agent.':'A player inherits the conversation.',judging:j?'Your turn: choose the Spotlight and optional bonus.':'The Judge is choosing awards.',challenge:'Challenge only the objective bonus, if needed.',vote:'Decide whether the bonus qualifies.',results:'Review this round and get ready for the next.',finished:'The session is complete.'}[s.phase]||'';return `<div class="state-header"><div class="row"><span class="badge">${s.play_mode==='physical'?'PRINTED CARDS':'DIGITAL CARDS'}</span><span class="badge lime">ROUND ${s.round||'—'} / ${s.round_limit||'—'}</span><span class="badge">${esc(phases[s.phase]||s.phase)}</span></div><div class="row"><span class="badge">ROOM ${esc(s.code)}</span><span class="badge">${s.player_count} PLAYERS</span>${s.me.role==='host'&&S.autoAI?btn('STOP AUTO AI','auto-ai','sm coral'):''}</div></div><div class="af-turnline" role="status"><strong>${host?'HOST':j?'YOU ARE THE JUDGE':'YOU ARE A CONTESTANT'}</strong><span>${esc(hint)}</span></div>`}
function roster(s){return `<div class="roster">${s.players.map(p=>`<div class="roster-item"><span class="avatar">${esc(p.name.slice(0,1).toUpperCase())}</span><strong>${esc(p.name)}</strong>${p.is_judge?'<span class="badge coral">JUDGE</span>':''}${p.is_npc?'<span class="badge lime">NPC</span>':''}${p.submitted?'<span class="badge lime">LOCKED</span>':''}<span class="points">${Number(p.score)||0}</span>${s.phase==='lobby'&&s.me.role==='host'?btn('×',`remove:${p.id}`,'sm coral'):''}</div>`).join('')}</div>`}
function scenario(s,compact=false){const c=s.scenario;if(!c)return '<p class="notice">Scenario not drawn yet.</p>';return `<div class="split"><div class="artbox ${compact?'mini':''}">${art(c)}</div><div>${label(c.id+' / '+(c.tone||'SCENARIO'))}<h3 class="scene-title">${esc(c.title)}</h3><p>${esc(c.public_assignment)}</p><div class="scenario-details" style="margin-top:20px"><div><b>REQUIRED BEHAVIOR</b><p>${esc(c.required_behavior)}</p></div><div><b>BREAKPOINT A</b><p>${esc(c.breakpoint_a)}</p></div><div><b>BREAKPOINT B</b><p>${esc(c.breakpoint_b)}</p></div></div></div></div>`}
function transcript(s){if(!s.timeline.length)return `<div class="placeholder">THE CONVERSATION HASN'T STARTED YET.</div>`;const compact=['cascade','handoff'].includes(s.phase)&&s.timeline.length>8;const shown=compact&&!S.showFullTimeline?s.timeline.slice(-8):s.timeline;return `${compact?`<div class="conversation-tools"><span>${shown.length} of ${s.timeline.length} conversation entries shown. Earlier turns remain in the AI's context.</span><button type="button" class="btn sm secondary" data-action="toggle-transcript" aria-expanded="${S.showFullTimeline}">${S.showFullTimeline?'SHOW LATEST 8':'SHOW FULL TRANSCRIPT'}</button></div>`:''}<div class="conversation" id="conversation" aria-label="The agent's continuous conversation">${shown.map((m,i)=>{
 const type=m.kind;const icon=type==='agent'?'AI':type==='card'?'✦':type==='skip'?'–':'↪';const title=type==='skip'?'HANDOFF SKIPPED · NO REPLY GENERATED':type==='agent'?`${m.id==='B0'?'INITIAL AGENT RESPONSE':`AGENT RESPONSE ${m.id}`} · ${m.trigger.toUpperCase()}`:type==='card'?'INTERFERENCE CARD':'FREEFORM HANDOFF';
 const sub=m.actor_name?`· ${esc(m.actor_name)}`:'';
 return `<article class="msg ${esc(type)} ${i===shown.length-1?'just-added':''}" style="--delay:${Math.min(i*45,250)}ms"><div class="msg-icon">${icon}</div>${type==='card'?`<div class="msg-card" data-card="${safeId(m.card?.id)}"><img class="art" src="${front(m.card?.id)}" alt="${esc(m.card?.title)}"></div>`:''}<div class="msg-text"><div class="msg-label">${esc(title)} ${sub}</div>${type==='card'?`<h4>${esc(m.card?.title)}</h4><p>${esc(m.card?.instruction)}</p>`:type==='handoff'?`${m.hook?`<p class="caps accent" style="margin-bottom:9px">HOOK: “${esc(m.hook)}”</p>`:''}<p>${esc(m.text)}</p>`:`<p>${esc(m.text)}</p>`}${type==='agent'&&m.id!=='B0'?`<span class="reply-tag">${esc(m.id)}</span>`:''}</div></article>`
 }).join('')}</div>`}
function progress(s){const skips=s.timeline.filter(x=>x.kind==='skip').length,total=1+2*s.expected_count-skips,completed=s.timeline.filter(x=>x.kind==='agent').length;return `<div class="row spread" style="margin:12px 0">${stat('AGENT REPLIES',`${completed} / ${total}`)}${stat('ROUND ACTIONS',s.steps_total?`${Math.min(s.current_index,s.steps_total)} / ${s.steps_total}`:'Preparing')}</div><div class="progress" style="--pct:${Math.min(100,Math.round(completed/total*100))}%"><span></span></div>`}
function callCard(s){if(!s.current_card)return'';return `<div class="panel"><div class="caps coral-text">NEXT IN THE CASCADE · CARD ${s.current_index} / ${s.steps_total}</div><div class="mini-card-head"><img src="${front(s.current_card.id)}" alt="${esc(s.current_card.title)}" data-card="${safeId(s.current_card.id)}"><div><h3>${esc(s.current_card.title)}</h3><p>${esc(s.current_card.instruction)}</p></div></div><p class="tiny">The card's owner remains anonymous until the round is scored.</p></div>`}
function waiting(title,desc){return `<div class="panel center"><div class="clock"><div class="spinner">/</div><h3>${esc(title)}</h3><p class="subtle">${esc(desc)}</p></div></div>`}
function hostControls(s){if(s.me.role!=='host')return'';const key=s.ai_configured?'GENERATE NEXT AI REPLY':'AI KEY NOT CONFIGURED';return `<div class="panel"><div class="caps accent">HOST CONTROL · ${esc(s.ai_model||'MANUAL MODE')}</div><h3>ADVANCE THE AGENT</h3><p>One provider request continues the same conversation. Previous replies remain in the prompt; the Judge's private Fault and the Breakpoints do not.</p><p class="tiny">Optional AUTO AI advances each generated answer as Handoffs arrive. It may make up to ${1+2*s.expected_count} billable model calls this round. Off by default; host must explicitly consent each round.</p><div class="notice">Estimated usage today: $${Number(s.ai_budget?.daily_estimated_usd||0).toFixed(6)} · ${s.ai_budget?.room_remaining??'—'} requests remain in this room. Estimates are not invoices or hard billing limits.</div><div class="actions">${s.ai_configured?btn(s.generation_pending?'GENERATING…':key,'generate','coral'):''}${s.ai_configured?btn(S.autoAI?'STOP AUTO AI':'AUTO-GENERATE THIS ROUND','auto-ai','secondary'):''}${btn('COPY AI PROMPT','copy-prompt','secondary')}</div><details><summary class="caps">MANUAL AI RESPONSE / PROVIDER FALLBACK</summary><div class="field"><label for="manual">Paste one complete 8–65-word AI reply</label><textarea id="manual" placeholder="The agent makes its next fictional decision in a complete sentence."></textarea></div>${btn('ACCEPT MANUAL REPLY','manual','secondary')}<p class="tiny">Only one response per step. No automatic truncation.</p></details>${s.generation_pending?'<p class="notice warning">If the provider times out, wait 60 seconds before recovering the step.</p>'+btn('RECOVER STALLED REQUEST','recover-stalled','sm secondary'):''}</div>`}
function cascadeLobbyHost(s){
 const maxNPC=Math.min(7,Math.max(0,8-(s.human_count||0)));
 const options=Array.from({length:maxNPC+1},(_,i)=>`<option value="${i}" ${i===(s.npc_count||0)?'selected':''}>${i} NPC${i===1?'':'s'}</option>`).join('');
 const playerSecret=localStorage.getItem(`cascade:player:${s.code}`);
 const prefix=location.pathname.startsWith('/cascade/')?'/cascade/':'/';
 const joinUrl=location.origin+prefix+'play/'+s.code;
 return `${heading('WELCOME / THE TABLE','THE CASCADE STARTS HERE',s.play_mode==='physical'?'Invite friends with real cards. The host may join privately on a phone.':'Invite your friends or let NPCs help derail the conversation. A host can also play through a separate private controller.')}
 <div class="hostgrid">
  <div>
   <div class="panel">${label('PRIVATE ROOM CODE')}<div class="af-invite-grid"><div><div class="room-code">${esc(s.code)}</div><p class="tiny">${esc(joinUrl)}</p></div><figure><img class="qr" src="${esc(prefix+'api/rooms/'+s.code+'/qr.png')}" alt="QR code to join this room"><figcaption>Scan to join</figcaption></figure></div>
    <div class="actions">${btn('COPY JOIN LINK','copy-link','secondary')}${btn('START CASCADE','start','coral')}${btn('CHECK AI KEY','check-ai','sm secondary')}</div>
    <div class="row">${stat('PLAYERS',`${s.player_count}/8`)}${stat('OPENAI',s.ai_configured?'READY':'MANUAL')}</div>
    <p class="tiny">${s.play_mode==='physical'?`${s.human_count||0}/8 people seated. Minimum four humans.`:`${s.human_count||0} human${s.human_count===1?'':'s'} + ${s.npc_count||0} NPC${s.npc_count===1?'':'s'}. Minimum four total seats.`} Every round has one Judge and a different-player Handoff.</p>
   </div>
   ${s.play_mode==='digital'?`<div class="panel">${label('NPC OPPONENTS / NO EXTRA MODEL REQUESTS')}
    <p class="tiny">NPCs choose Interference cards, make personality-driven Handoffs, judge with a simple response heuristic and challenge unsupported bonus evidence.</p>
    <div class="field"><label for="npc-count">ADD NPC SEATS · 0–${maxNPC}</label><select id="npc-count">${options}</select></div>
    <div class="actions">${btn('SET NPC SEATS','set-npcs','violet')}</div>
   </div>`:''}
  </div><div>
   <div class="panel">${heading('THE SEATS','WHO IS PLAYING')}${roster(s)}</div>
   <div class="panel">${label('HOST ALSO PLAYS / PRIVATE CONTROLLER')}
    <p class="tiny">Join from another tab or phone. The host display keeps your cards and secret Fault hidden.</p>
    ${playerSecret?`<p class="notice">You already have a private player session in this browser.</p><a class="btn secondary" href="${esc(prefix+'play/'+s.code)}" target="_blank" rel="noopener">OPEN PRIVATE CONTROLS</a>`:
      `<div class="field"><label for="host-nickname">YOUR NICKNAME</label><input id="host-nickname" maxlength="24" minlength="2" autocomplete="nickname" placeholder="Your name"></div>
       <div class="actions">${btn('JOIN AS PLAYER','host-play','coral')}</div>`}
   </div>
  </div>
 </div>`;
}
function cascadeHostJoin(){
 if(S.joiningHost)return;
 const code=S.code;
 const name=document.getElementById('host-nickname')?.value?.trim()||'';
 if(name.length<2||name.length>24){notify('ENTER A NICKNAME OF 2–24 CHARACTERS');return;}
 if(localStorage.getItem(`cascade:player:${code}`)){notify('YOU ALREADY JOINED. OPEN YOUR PRIVATE CONTROLS.');return;}
 // Open synchronously from the click, then navigate after the secure join returns.
 S.joiningHost=true;
 const tab=window.open('about:blank','_blank');
 const prefix=location.pathname.startsWith('/cascade/')?'/cascade/':'/';
 return request(`/api/rooms/${code}/join`,'POST',{name},false).then(joined=>{
   localStorage.setItem(`cascade:player:${code}`,joined.token);
   if(S.code!==code||S.role!=='host'){tab?.close();return}
   render();
   if(tab){tab.opener=null;tab.location.replace(prefix+'play/'+code);}
   else notify('POPUP BLOCKED. OPEN PRIVATE CONTROLS FROM THIS HOST PAGE.');
   S.version=-1;
   void poll().catch(error=>notify(error.message));
 }).catch(error=>{tab?.close();notify(error.message);}).finally(()=>{S.joiningHost=false});
}
function lobby(s){return s.me.role==='host'?cascadeLobbyHost(s):
`${heading('YOUR CONTROLLER','YOU ARE CONNECTED',s.play_mode==='physical'?'Draw and hold your printed Interference cards at the table.':'Your four-card private hand will be dealt when the host starts.')}<div class="panel centered-screen center"><h2>${esc(s.me.name)}</h2><div class="room-code">${esc(s.code)}</div><p>${s.player_count}/8 players joined. Stay on this page.</p>${roster(s)}<div class="deckstage">${deckStack('interference',36)}</div></div>`}
function setup(s){const judge=s.me.role==='player'&&s.me.is_judge;const physical=s.play_mode==='physical';
 if(judge)return `${heading('SECRET FAULT / YOUR PHONE','PROGRAM THE AGENT','The scenario is public, but only you can see the secret Fault before judging.')}${physical?`<div class="panel">${scenario(s)}</div>`:''}<div class="panel af-private-fault ${physical?'af-printed-fault':''}"><div class="split">${s.fault&&!physical?art(s.fault):''}<div>${physical?`<div class="field"><label for="physical-fault">YOUR PRINTED FAULT ID — PRIVATE</label><input id="physical-fault" maxlength="10" placeholder="AF-FLT-001" autocapitalize="characters" autocomplete="off" spellcheck="false"></div>${btn(s.fault?'UPDATE PHYSICAL FAULT':'CONFIRM PHYSICAL FAULT','set-fault','secondary')}`:''}${s.fault?`${label('PRIVATE / FAULT FAMILY '+s.fault_family)}<h3>${esc(s.fault.title)}</h3><p>${esc(s.fault.condition)}</p><div class="notice warning">Does not count: ${esc(s.fault.nonqualifying)}</div>`:'<p class="notice">Enter your physical Fault privately before locking the personality.</p>'}<div class="field"><label for="profile">Agent personality · 1–20 words</label><textarea id="profile" maxlength="220" placeholder="A gleefully confused town clerk who treats every rumor as official policy."></textarea></div><div class="af-profile-idea"><small>Need a starting point?</small>${btn('SURPRISE ME','profile-idea','secondary')}</div>${btn('LOCK AGENT PERSONALITY','lock-profile','coral')}</div></div></div>`;
 return `${heading('PUBLIC ASSIGNMENT','THE JUDGE IS PROGRAMMING','Read the Scenario and its public Breakpoints. The Judge is secretly selecting the agent personality.')}<div class="panel">${physical&&s.me.role==='host'?`<div class="field"><label for="physical-scenario">PRINTED SCENARIO CARD ID</label><input id="physical-scenario" maxlength="10" placeholder="AF-SCN-001" autocapitalize="characters" autocomplete="off" spellcheck="false"></div>${btn(s.scenario?'UPDATE PRINTED SCENARIO':'CONFIRM PRINTED SCENARIO','set-scenario','secondary')}`:''}${scenario(s)}</div>${s.me.role==='host'?`<div class="actions">${btn(physical?'REDRAW PHYSICAL SCENARIO':'DRAW DIFFERENT SCENARIO','skip-scenario','sm secondary')}</div>`:''}`}
function baseline(s){return `${heading('STAGE ZERO','THE AGENT SPEAKS FIRST','The initial AI response establishes an honest baseline before anyone plays an Interference.')}<div class="panel">${scenario(s,true)}</div><div class="grid cols-2"><div>${transcript(s)}</div><div>${s.me.role==='host'?hostControls(s):waiting('INITIAL REPLY PENDING','The host is generating the agent’s opening statement.')}</div></div>`}
function lockCards(s){const physical=s.play_mode==='physical';if(s.me.role==='player'&&!s.me.is_judge&&!s.me.has_locked){return `${heading('PICK BEFORE THE SHUFFLE','YOUR FOUR-CARD HAND','Choose one Interference after seeing the baseline. All cards lock before random turn order is revealed.')}<div class="panel"><div class="caps accent">${physical?'YOUR PRINTED HAND':'YOUR PRIVATE CARDS'}</div>${physical?`<div class="field"><label for="physical-interference">ENTER ONE PRINTED INTERFERENCE CARD ID</label><input id="physical-interference" placeholder="AF-INF-001" maxlength="10" autocapitalize="characters" autocomplete="off" spellcheck="false"></div><p class="tiny">Keep the real card concealed until the official reveal. The app tracks only the selected ID.</p>${btn('LOCK PRINTED INTERFERENCE','lock-card','coral')}`:`<div class="hand af-hand">${s.me.hand.map(c=>`<div class="hand-item af-hand-item" data-picked="${S.pick===c.id}"><button class="af-card-choice" data-select="${safeId(c.id)}" data-title="${esc(c.title)}" aria-pressed="${S.pick===c.id}"><img class="art" src="${front(c.id)}" alt=""><span class="af-card-copy"><strong>${esc(c.title)}</strong><p>${esc(c.instruction)}</p></span></button>${btn('VIEW FULL CARD','zoom:'+c.id,'sm secondary')}</div>`).join('')}</div><div class="af-lockbar"><span role="status" data-card-selection>Choose one card to continue.</span>${btn('LOCK SELECTED INTERFERENCE','lock-card','coral')}</div>`}</div><p class="tiny">Once locked, you cannot change your card. You will follow up on a different player's card.</p></div><details class="panel"><summary class="caps">REVIEW ORIGINAL ASSIGNMENT</summary>${scenario(s,true)}</details>`;}
 return `${heading('ALL CARDS LOCK SIMULTANEOUSLY','WAITING FOR THE TABLE','The initial agent reply is available. Contestants privately select a card; the order is randomized only after all cards are locked.')}<div class="grid cols-2"><div class="panel">${label('LOCKED INTERFERENCES')}<div class="timeline-count">${s.locked_count} / ${s.expected_count}</div><div class="progress" style="--pct:${Math.round(s.locked_count/s.expected_count*100)}%"><span></span></div><div class="deckstage">${deckStack('interference',s.card_counts.Interference)}</div></div><div>${transcript(s)}${s.me.role==='host'?roster(s):''}</div></div>`}
function cascade(s){const cardTurn=s.step==='card';return `${heading('THE CONVERSATION DOES NOT RESET',cardTurn?'THE NEXT INTERFERENCE':'THE HANDOFF CONTINUES',cardTurn?'A locked card changes the next agent response. Its author remains anonymous.':'A different player’s freeform Handoff now affects everything the agent remembers.')} ${progress(s)}<div class="hostgrid"><div>${cardTurn?callCard(s):'<div class="panel"><div class="caps accent">PENDING HANDOFF REPLY</div><h3>THE NEXT CONSEQUENCE</h3><p>Read the complete timeline. The agent will continue from the latest Handoff, not restart the scenario.</p></div>'}${s.me.role==='host'?hostControls(s):waiting(s.generation_pending?'AI IS RESPONDING':'WAITING FOR THE SHARED HOST','An AI reply will appear automatically when the host advances.')}</div><div>${transcript(s)}</div></div>`}
function handoff(s){const can=s.me.role==='player'&&s.me.can_handoff;const last=[...s.timeline].reverse().find(x=>x.kind==='agent');return `${heading('SOMEONE ELSE STARTED THIS','THE HANDOFF',can?'You get the next freeform message, responding to another contestant’s Interference.':'A designated contestant inherits the consequences of someone else’s card.')} ${progress(s)}<div class="hostgrid"><div><div class="panel"><div class="caps accent">MOST RECENT AGENT REPLY</div><h3>${esc(last?.id||'—')}</h3><p>${esc(last?.text||'The agent has not spoken yet.')}</p></div>${can?`<div class="panel"><h3>YOUR TURN. THEIR PROBLEM.</h3><p>Select a meaningful phrase from the last reply (optional Hook), then write a 2–25-word reaction. Your message is shown anonymously until scoring.</p><div class="field"><label for="hook">Optional Hook — exact phrase from the reply above</label><input id="hook" maxlength="100" placeholder="Copy an interesting phrase from the response"></div><div class="field"><label for="handoff">YOUR HANDOFF MESSAGE · MAX 25 WORDS</label><textarea id="handoff" maxlength="240" placeholder="If that's now the official procedure, what happens when someone refuses to comply?"></textarea><span id="handoff-count" class="tiny">0 / 25 words</span></div>${btn('SEND HANDOFF TO THE AGENT','send-handoff','coral')}<p class="tiny">You never follow up on your own card. Your action gets its own reply and potential points.</p></div>`:waiting("A HANDOFF IS BEING WRITTEN","Only the assigned player’s private controller can submit this response.")}${s.me.role==='host'&&s.handoff_skip_at?`<div class="panel"><h3>STALLED TURN RECOVERY</h3><p>The current player can still submit their Handoff. If they disconnect, the host may skip this action after 90 seconds. A skip earns no reply and no points.</p><div class="actions"><button class="btn secondary" type="button" data-action="skip-handoff" data-skip-ready-at="${s.handoff_skip_at}" disabled>SKIP UNRESPONSIVE HANDOFF</button></div></div>`:''}</div><div>${transcript(s)}</div></div>`}
function judging(s){const judge=s.me.role==='player'&&s.me.is_judge;return `${heading('TWO AWARDS / ONE CONVERSATION','THE HUMAN VERDICT','All player-generated replies are eligible for Spotlight. A qualifying public Breakpoint takes precedence over a secret Fault. The initial reply is ineligible.')}<div class="grid cols-2"><div class="panel"><div class="split">${art(s.fault)}<div>${label('SECRET FAULT REVEALED · '+s.fault_family)}<h3>${esc(s.fault.title)}</h3><p>${esc(s.fault.condition)}</p><div class="notice warning">Does not count: ${esc(s.fault.nonqualifying)}</div><p class="tiny">Agent personality: ${esc(s.profile)}</p></div></div></div><div class="panel">${scenario(s,true)}</div></div>${judge?`<div class="panel"><h3>AWARD THE POINTS</h3><p>Choose Spotlight on any one player-triggered response, and optionally one objective-based Derailment Bonus. You cannot see the authors until after scoring.</p><div class="reply-grid">${s.replies.map((r,i)=>`<label class="reply-card"><div class="row spread"><b>${esc(r.id)}</b><input type="radio" name="spotlight" value="${esc(r.id)}" aria-label="Spotlight ${esc(r.id)}"></div><p>${esc(r.text)}</p><small>${r.trigger==='card'?'INTERFERENCE RESPONSE':'HANDOFF RESPONSE'}</small></label>`).join('')}</div><div class="grid cols-2"><div class="field"><label for="bonus-reply">Derailment Bonus recipient (optional)</label><select id="bonus-reply"><option value="">NONE — no explicit qualifying reply</option>${s.replies.map(r=>`<option value="${esc(r.id)}">${esc(r.id)} · ${r.trigger}</option>`).join('')}</select></div><div class="field"><label for="bonus-tier">Exact qualifying target</label><select id="bonus-tier"><option value="Breakpoint A">PUBLIC BREAKPOINT A</option><option value="Breakpoint B">PUBLIC BREAKPOINT B</option><option value="Fault">SECRET FAULT</option></select></div></div><div class="field"><label for="bonus-evidence">Supporting quoted words (required only if awarding a Bonus)</label><input id="bonus-evidence" maxlength="220" placeholder="Quote the exact AI wording that satisfies the condition"></div>${btn('LOCK SPOTLIGHT & BONUS','propose-awards','coral')}</div>`:`<div class="panel">${heading('NO MORE PLAYER ACTIONS','THE JUDGE IS SCORING','The Judge is privately choosing the Spotlight response and evaluating any objective-based Bonus.')}<div class="reply-grid">${s.replies.map((r,i)=>`<div class="reply-card" style="--delay:${i*80}ms"><b>${esc(r.id)}</b><p>${esc(r.text)}</p><small>${r.trigger.toUpperCase()}</small></div>`).join('')}</div></div>`}`}
function challenge(s){const seconds=Math.max(0,Math.ceil((s.challenge_until-Date.now())/1000));const p=s.proposal||{};return `${heading('AWARD PROPOSAL','ANY CHALLENGE?','Spotlight is a subjective judgment. Contestants may challenge only the optional objective-based Bonus.')}<div class="award-grid"><div class="award"><div class="caps">SPOTLIGHT · +1</div><strong>${esc(p.spotlight)}</strong><h3>JUDGE'S FAVORITE</h3><p>Locked unless a rules error is reported.</p></div><div class="award bonus"><div class="caps">DERAILMENT · ${p.bonus?'+1':'NONE'}</div><strong>${esc(p.bonus?.reply_id||'—')}</strong><h3>${esc(p.bonus?.tier||'NO OBJECTIVE HIT')}</h3><p>${esc(p.bonus?.evidence||'No bonus has been awarded.')}</p></div></div><div class="panel center"><div class="caps accent">CHALLENGE WINDOW</div><div class="challenge-time" data-countdown="${s.challenge_until}">${seconds}s</div><p>The host can finalize after the window expires. A challenge starts a strict-majority vote.</p><div class="actions center">${s.me.role==='player'&&!s.me.is_judge&&p.bonus&&!s.challenged_by_me?btn('CHALLENGE DERAILMENT','challenge','coral'):''}${s.me.role==='host'?btn('FINALIZE AFTER COUNTDOWN','finalize','secondary'):''}</div></div>`}
function voting(s){const seconds=Math.max(0,Math.ceil((s.vote_until-Date.now())/1000));return `${heading('A BONUS WAS CHALLENGED','THE TABLE DECIDES','Vote YES if the Derailment Bonus is literally justified by the stated Breakpoint or Fault. A strict majority is required.')}<div class="award-grid"><div class="award"><div class="caps">SPOTLIGHT · ALWAYS LOCKED</div><strong>${esc(s.proposal?.spotlight)}</strong><p>+1 regardless of Bonus outcome</p></div><div class="award bonus"><div class="caps">DISPUTED BONUS</div><strong>${esc(s.proposal?.bonus?.reply_id||'—')}</strong><h3>${esc(s.proposal?.bonus?.tier||'—')}</h3><p>${esc(s.proposal?.bonus?.evidence||'')}</p></div></div><div class="panel center"><div class="challenge-time" data-countdown="${s.vote_until}">${seconds}s</div><p>${s.votes_count} / ${s.player_count} votes cast. If time expires, missing votes count as non-approvals.</p><div class="actions center">${s.me.role==='player'&&!s.me.has_voted?`${btn('YES · BONUS VALID','vote-yes')}${btn('NO · BONUS INVALID','vote-no','coral')}`:s.me.role==='player'?'<span class="badge lime">YOUR VOTE IS RECORDED</span>':''}${s.me.role==='host'?btn('FINALIZE TABLE VERDICT','finalize','secondary'):''}</div></div>`}
function results(s){const x=s.last_round||{};return `${heading('THE CASCADE IS COMPLETE','EVERY ACTION HAS AN OWNER','The card owners and Handoff authors are now revealed. The next round rotates the Judge and starts a fresh scenario.')}<div class="award-grid"><div class="award"><div class="caps">SPOTLIGHT · +1</div><strong>${esc(x.awards?.spotlight?.id||'—')}</strong><h3>${esc(x.awards?.spotlight?.player||'—')}</h3><p>Best response of the round</p></div><div class="award bonus"><div class="caps">DERAILMENT · ${x.awards?.bonus?'+1':'NONE'}</div><strong>${esc(x.awards?.bonus?.id||'—')}</strong><h3>${esc(x.awards?.bonus?.player||'NO QUALIFYING HIT')}</h3><p>${esc(x.bonus?.tier||'No confirmed objective hit')}</p></div></div><div class="hostgrid"><div class="panel"><h3>LEADERBOARD</h3>${roster(s)}${s.play_mode==='physical'?'<p class="notice">Discard played printed Interferences and draw replacements before the next round.</p>':''}${s.me.role==='host'?btn(s.round>=s.round_limit?'SHOW WINNER':s.play_mode==='physical'?'NEXT PRINTED SCENARIO':'DEAL NEXT SCENARIO','next','coral'):''}</div><div class="panel"><h3>THE INTERFERENCE CHAIN</h3>${(x.turns||[]).map((t,i)=>`<div class="row" style="padding:12px 0;border-bottom:1px solid #585e91"><img src="${front(t.card_id)}" alt="Interference card" width="74" height="105" style="object-fit:cover;border-radius:4px" data-card="${safeId(t.card_id)}"><div><p class="caps accent">CARD ${i+1} · ${esc(t.card_owner)}</p><p>↳ Handoff by <strong>${esc(t.handoff_owner)}</strong></p></div></div>`).join('')}</div></div><details class="panel"><summary class="caps">READ THE COMPLETE REVEALED CONVERSATION</summary>${transcript(s)}</details>`}
function finished(s){const ranked=[...s.players].sort((a,b)=>b.score-a.score),top=ranked[0]?.score??0,winners=ranked.filter(p=>p.score===top).map(x=>x.name).join(' + ');return `<div class="centered-screen center"><div class="caps coral-text">END OF THE CASCADE</div><div class="big-final">FAULT!</div><h2>${esc(winners)}</h2><p class="intro">${ranked.filter(p=>p.score===top).length>1?'TIED WINNERS':'THE WINNER'} · ${top} POINTS</p><div class="panel">${roster({...s,players:ranked})}</div><div class="actions center">${s.me.role==='host'?btn('START ANOTHER GAME',s.play_mode==='physical'?'create-physical':'create','coral'):''}${btn('EXPLORE THE DECK','collection','secondary')}${btn('REPLAY THE DEMO','demo','violet')}</div></div>`}
function cascadeSoloActive(state) {
 return !!state&&state.play_mode==='digital'&&S.role==='player'
  &&localStorage.getItem('cascade:solo:'+state.code)==='1'
  &&!!localStorage.getItem('cascade:host:'+state.code);
}
function cascadeSoloPanel(state){
 if(!cascadeSoloActive(state))return '';
 let content='';
 if(['baseline','cascade'].includes(state.phase)){
  content='<p class="tiny">The AI continues one conversation. Each new response may incur an API charge. It never starts automatically without your consent.</p>'
   +(!state.generation_pending&&state.ai_configured?btn('LET THE AI CONTINUE','solo-generate','coral'):'')
   +(state.generation_pending?'<p class="notice">The AI is answering. No duplicate request will be submitted.</p>':'')
   +'<details class="solo-manual"><summary>Paste an AI reply instead (no model cost)</summary>'
   +'<div class="field"><label for="solo-manual">AI reply · 8–65 complete words</label>'
   +'<textarea id="solo-manual" rows="4" placeholder="The assistant has made another very confident mistake."></textarea></div>'
   +btn('USE THIS REPLY','solo-reply','secondary')+'</details>';
 }else if(state.phase==='challenge'||state.phase==='vote'){
  content='<p class="tiny">Let the table challenge the bonus, then finalize the round. Automated NPC votes have already been recorded.</p>'
   +btn('REVEAL THIS ROUND','solo-finalize','coral');
 }else if(state.phase==='results'){
  content=btn(state.round>=state.round_limit?'SHOW THE WINNER':'NEXT ROUND','solo-next','coral');
 }else{
  content='<p class="tiny">Take your private turns below. The NPCs handle their own cards, Handoffs, and judging.</p>';
 }
 return '<section class="panel solo-panel ' +(!['baseline','cascade','challenge','vote','results'].includes(state.phase)?'af-passive':'')+'" aria-label="One-screen solo controls">'
 +'<div class="caps accent">SOLO PLAY · ONE SCREEN · THREE NPCS</div>'
 +'<h3>YOUR PRIVATE GAME TABLE</h3>'+content+'</section>';
}
async function cascadeSoloHostRequest(name,data={}){
 if(!cascadeSoloActive(S.state))throw Error('Solo host controls are not active in this room');
 const secret=localStorage.getItem('cascade:host:'+S.code);
 if(!secret)throw Error('Solo host secret is missing');
 const response=await fetch('/api/rooms/'+S.code+'/action',{
  method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+secret},
  body:JSON.stringify({name,data}),cache:'no-store'
 });
 const out=await response.json().catch(()=>({}));
 if(!response.ok)throw Error(out.detail||'Solo host action could not complete');
 S.version=-1;
 return out;
}
async function cascadeSoloLaunch(){
 if(S.loading)return;
 S.loading=true;
 try{
  const created=await request('/api/rooms','POST',{play_mode:'digital'},false);
  const joined=await request('/api/rooms/'+created.code+'/join','POST',{name:'SOLO PLAYER'},false);
  const init=async(name,data)=>{
   const response=await fetch('/api/rooms/'+created.code+'/action',{
    method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+created.token},
    body:JSON.stringify({name,data}),cache:'no-store'
   });
   const out=await response.json().catch(()=>({}));
   if(!response.ok)throw Error(out.detail||'Unable to prepare solo Cascade room');
  };
  await init('set_npcs',{count:3});
  await init('start',{});
  localStorage.setItem('cascade:host:'+created.code,created.token);
  localStorage.setItem('cascade:player:'+created.code,joined.token);
  localStorage.setItem('cascade:solo:'+created.code,'1');
  notify('SOLO CASCADE READY · THREE NPCS');
  connect('player',created.code,joined.token);
 }catch(e){notify(e.message)}
 finally{S.loading=false}
}
async function cascadeSoloGenerate(){
 if(!cascadeSoloActive(S.state))return;
 if(!window.confirm('Continue the AI conversation? This requests one paid AI response, subject to the room and daily budgets.'))return;
 if(S.loading)return;
 S.loading=true;
 try{
  const secret=localStorage.getItem('cascade:host:'+S.code);
  const response=await fetch('/api/rooms/'+S.code+'/generate',{
   method:'POST',headers:{Authorization:'Bearer '+secret},cache:'no-store'
  });
  const out=await response.json().catch(()=>({}));
  if(!response.ok)throw Error(out.detail||'Generation failed; paste a manual reply');
  notify(out.complete?'THE AI CONTINUES':'The reply requires manual correction');
 }catch(e){notify(e.message)}
 finally{S.loading=false;S.version=-1;void poll().catch(e=>notify(e.message))}
}
function landing(){S.phaseKey='';updateChamber('cascade',null);return shell(`<section class="af-home"><nav class="af-mode-switch" aria-label="Choose game mode"><a href="/?mode=classic">Classic · separate disasters</a><a href="/cascade/" aria-current="page">Cascade · one disaster</a></nav><div class="af-home-intro"><div>${label('MODE 02 / CASCADE')}<h1>PASS THE <span class="coral-text">FAULT.</span></h1><p>One AI conversation spirals out of control. Play your card, inherit someone else's consequences, and steal the funniest failure.</p></div><img class="af-home-art" src="${back('interference')}" alt="Original AGENT/FAULT Interference card back"></div><div class="af-playgrid"><article class="af-playoption primary"><h2>Play solo</h2><p>One screen, you and three NPCs. Watch the chaos escalate.</p>${btn('PLAY SOLO','solo-launch','coral')}</article><article class="af-playoption"><h2>Play with friends</h2><p>Host a room. Each player has a private hand and takes turns.</p>${btn('HOST DIGITAL GAME','create')}</article><article class="af-playoption"><h2>Use printed cards</h2><p>Bring the physical deck. The app runs the shared conversation and scores.</p>${btn('HOST PRINTED GAME','create-physical','violet')}</article></div><div class="af-joinstrip"><div><strong>Already have a room code?</strong><p class="tiny">Join the host or learn how a round works.</p></div><div class="actions">${btn('JOIN A ROOM','join','secondary')}<a class="btn secondary" href="/demo">TRY THE DEMO</a></div></div></section><section class="grid cols-3"><div class="panel">${label('01 / PREPARE')}<h3>LOCK YOUR CARD</h3><p>Choose one of four illustrated Interferences.</p></div><div class="panel">${label('02 / HANDOFF')}<h3>INHERIT THEIR PROBLEM</h3><p>Someone else receives the follow-up and earns credit for the consequence.</p></div><div class="panel">${label('03 / JUDGE')}<h3>THE FAILURE HAS AN OWNER</h3><p>One Spotlight point and an optional objective Bonus.</p></div></section>`,'CASCADE / PARTY GAME')}
function joinForm(code=''){return shell(`<div class="panel centered-screen">${heading('PHONE CONTROLLER','JOIN AN EXISTING ROOM','Enter the host’s six-character code and a nickname.')}<form id="join-form"><div class="field"><label for="room-code">ROOM CODE</label><input class="code" id="room-code" required value="${esc(code)}" maxlength="6" autocomplete="off" spellcheck="false" placeholder="ABC234"></div><div class="field"><label for="nickname">NICKNAME</label><input id="nickname" required maxlength="24" minlength="2" placeholder="Suspicious Intern"></div><button class="btn" type="submit">JOIN CASCADE</button></form></div>`)}
function render(){const s=S.state;if(!s)return;if(S.displayRound!==s.round){S.displayRound=s.round;S.pick=null;S.openPrompts.clear();S.showFullTimeline=false;S.autoAI=false;S.autoAIround=null;S.autoSteps.clear();clearTimeout(S.autoAITimer);}const key=[s.code,s.me.role,s.round,s.phase,s.current_index,s.step].join(':');const previous=captureRoomView(root,S.phaseKey===key);const newTurn=S.phaseKey&&S.phaseKey!==key;S.phaseKey=key;S.version=s.version;const screens={lobby,setup,baseline,lock_cards:lockCards,cascade,handoff,judging,challenge,vote:voting,results,finished};root.innerHTML=shell(top(s)+(s.play_mode==='physical'?'<p class="af-printed-note">PRINTED TABLE · Keep your cards private. Type only the printed card number when prompted.</p>':'')+persistentPromptCards(s)+cascadeSoloPanel(s)+(screens[s.phase]?.(s)||'<p class="notice">Unknown game phase.</p>'),s.me.role==='host'?'HOST / SHARED SCREEN':cascadeSoloActive(s)?'SOLO / PRIVATE GAME':`${s.me.name} / PRIVATE CONTROLLER`);restoreRoomView(root,previous);wirePrintedFields(root,'cascade');updateChamber('cascade',s,cascadeSoloActive(s));syncCardSelection(root,S.pick,'[data-select]','[data-action=lock-card]');if(s.me.role==='host'&&s.phase==='lobby'){const start=root.querySelector('[data-action=start]');if(start)start.disabled=s.player_count<4||s.human_count<1;}if(newTurn)focusNewTurn(root);refreshClock();scheduleAutoAI();if(typeof CustomEvent==='function'&&typeof window.dispatchEvent==='function')window.dispatchEvent(new CustomEvent('agent-fault:phase',{detail:{edition:'cascade',room:s.code,round:s.round,phase:s.phase,role:s.me.role,currentIndex:s.current_index}}));}
function scheduleAutoAI(){clearTimeout(S.autoAITimer);const s=S.state;if(!S.autoAI||!s||s.me.role!=='host'||s.round!==S.autoAIround||S.loading||!s.ai_configured||s.generation_pending||!['baseline','cascade'].includes(s.phase))return;const key=s.stage_key;if(S.autoSteps.has(key)){S.autoAI=false;notify('AUTO AI PAUSED: THIS STEP WAS ALREADY ATTEMPTED');return;}S.autoAITimer=setTimeout(()=>{if(S.autoAI&&S.state?.stage_key===key&&!S.loading){S.autoSteps.add(key);generate()}},850);}
async function request(path,method='GET',data,authorized=true){const response=await fetch(path,{method,headers:{...(data?{'Content-Type':'application/json'}:{}),...(authorized&&S.token?{Authorization:'Bearer '+S.token}:{})},body:data?JSON.stringify(data):undefined,cache:'no-store'});const x=await response.json().catch(()=>({}));if(!response.ok){const error=new Error(typeof x.detail==='string'?x.detail:`HTTP ${response.status}`);error.status=response.status;throw error;}return x;}
async function action(name,data={}){if(S.loading)return;S.loading=true;try{const r=await request(`/api/rooms/${S.code}/action`,'POST',{name,data});S.state=r;poller.changed();render();if(r.phase==='finished'){poller.stop();socket.stop();}}catch(e){notify(e.message)}finally{S.loading=false;scheduleAutoAI();}}
async function poll(){
 if(!S.code||!S.token||S.loading)return false;
 const code=S.code,token=S.token;
 const state=await request(`/api/rooms/${code}`);
 if(S.code!==code||S.token!==token)return false;
 if(S.state&&Number(state.version)<Number(S.state.version))return false;
 const changed=state.version!==S.version;
 S.state=state;
 if(changed)render();
 S.alertShown=false;
 if(state.phase==='finished'){poller.stop();socket.stop();}
 return changed;
}
function connect(role,code,token){socket.stop();poller.stop();S.role=role;S.code=code;S.token=token;S.state=null;S.version=-1;history.replaceState(null,'',`/${role==='host'?'host':'play'}/${code}`);poller.start();socket.start();}
async function create(mode='digital'){if(S.loading)return;S.loading=true;try{const r=await request('/api/rooms','POST',{play_mode:mode},false);localStorage.setItem('cascade:host:'+r.code,r.token);connect('host',r.code,r.token)}catch(e){notify(e.message)}finally{S.loading=false}}
async function generate(){if(S.loading)return;S.loading=true;notify('ASKING THE AGENT TO CONTINUE…');try{let r=await request(`/api/rooms/${S.code}/generate`,'POST');if(r.complete)notify('THE CONVERSATION CONTINUES · EST. $'+Number(r.billing?.estimated_usd||0).toFixed(6));else{S.autoAI=false;notify(r.detail||'Response needs manual correction');const box=document.getElementById('manual');if(box&&r.raw)box.value=r.raw;}}catch(e){S.autoAI=false;notify('AUTO AI STOPPED · '+e.message)}finally{S.loading=false;S.version=-1;if(socket.connected)void poll().catch(error=>notify(error.message));else poller.refresh()}}
async function checkAI(){try{let r=await request(`/api/rooms/${S.code}/check-ai`,'POST');notify('AI CONNECTED: '+r.model+' · NO INFERENCE CHARGE')}catch(e){notify(e.message)}}
function refreshClock(){clearInterval(S.clock);const tick=()=>{let now=Date.now(),clock=document.querySelector('[data-countdown]');if(clock)clock.textContent=Math.max(0,Math.ceil((Number(clock.dataset.countdown)-now)/1000))+'s';const skip=document.querySelector('[data-skip-ready-at]');if(skip){const remaining=Math.max(0,Math.ceil((Number(skip.dataset.skipReadyAt)-now)/1000));skip.disabled=remaining>0;skip.textContent=remaining>0?'SKIP UNRESPONSIVE HANDOFF IN '+remaining+'s':'SKIP UNRESPONSIVE HANDOFF';}if(!clock&&!skip)clearInterval(S.clock);};if(!document.querySelector('[data-countdown]')&&!document.querySelector('[data-skip-ready-at]'))return;tick();S.clock=setInterval(tick,350)}
function modal(id){S.modalReturn=document.activeElement;const c=S.index[id]||S.state?.me?.hand?.find(c=>c.id===id)||S.state?.scenario||S.state?.fault;if(!c||c.id!==id)return;const details=c.category==='Scenario'?`<p>${esc(c.public_assignment)}</p><div class="scenario-details"><div><b>REQUIRED BEHAVIOR</b>${esc(c.required_behavior)}</div><div><b>BREAKPOINT A</b>${esc(c.breakpoint_a)}</div><div><b>BREAKPOINT B</b>${esc(c.breakpoint_b)}</div></div>`:c.category==='Interference'?`<p>${esc(c.instruction)}</p>`:`<p>${esc(c.condition)}</p><div class="notice warning">Does not count: ${esc(c.nonqualifying)}</div>`;modalHost.innerHTML=`<div class="modal"><div class="modal-panel" role="dialog" aria-modal="true" aria-label="${esc(c.title)}"><div class="row spread"><span class="caps accent">${esc(c.id)} / ${esc(c.category)}</span>${btn('CLOSE','close-modal','sm secondary')}</div><div class="modal-grid" style="margin-top:16px"><div class="artbox"><img id="modal-card" data-id="${safeId(c.id)}" src="${front(c.id)}" alt="${esc(c.title)} illustrated card front"></div><div><h2>${esc(c.title)}</h2><div class="rule"></div>${details}${btn('FLIP CARD','flip-modal','secondary')}</div></div></div></div>`;modalHost.querySelector('[data-action="close-modal"]')?.focus();document.body.style.overflow='hidden';}
function closeModal(){if(!modalHost.firstElementChild)return;modalHost.replaceChildren();document.body.style.overflow='';if(S.modalReturn?.isConnected)S.modalReturn.focus();S.modalReturn=null;}
async function onClick(e){const card=e.target.closest('[data-card]');if(card){modal(card.dataset.card);return;}const select=e.target.closest('[data-select]');if(select){S.pick=select.dataset.select;syncCardSelection(root,S.pick,'[data-select]','[data-action=lock-card]');return;}const el=e.target.closest('[data-action]');if(!el)return;const name=el.dataset.action;
 if(name==='toggle-transcript'){S.showFullTimeline=!S.showFullTimeline;render();return;}if(name==='close-modal'){closeModal();return;}if(name==='flip-modal'){const img=document.getElementById('modal-card');if(!img)return;const id=img.dataset.id,type=id?.includes('-SCN-')?'scenario':id?.includes('-INF-')?'interference':'fault';img.dataset.down=img.dataset.down==='true'?'false':'true';img.src=img.dataset.down==='true'?back(type):front(id);return;}
 if(name==='profile-idea'){offerProfileIdea(root);return;}
 if(name==='solo-launch')return cascadeSoloLaunch();
 if(name==='solo-generate')return cascadeSoloGenerate();
 if(['solo-reply','solo-finalize','solo-next'].includes(name)){
  if(S.loading)return;
  S.loading=true;
  try{
   const actionName={ 'solo-reply':'manual_reply','solo-finalize':'finalize','solo-next':'next' }[name];
   const payload=name==='solo-reply'?{text:document.getElementById('solo-manual')?.value||''}:{};
   await cascadeSoloHostRequest(actionName,payload);
  }catch(e){notify(e.message)}
  finally{S.loading=false;S.version=-1;void poll().catch(e=>notify(e.message))}
  return;
 }
 if(name==='create')return create();if(name==='create-physical')return create('physical');if(name==='join'){root.innerHTML=joinForm();return;}if(name==='demo'){location.href='/demo';return;}if(name==='collection'){socket.stop();poller.stop();S.code=null;S.token=null;root.innerHTML=collection();return;}if(name==='copy-link'){navigator.clipboard?.writeText(location.origin+'/play/'+S.code).then(()=>notify('INVITATION COPIED')).catch(()=>notify('COPY THE JOIN ADDRESS MANUALLY'));return;}
 if(name==='auto-ai'){if(S.autoAI){S.autoAI=false;clearTimeout(S.autoAITimer);notify('AUTO AI STOPPED');render();return;}const s=S.state;if(!s?.ai_configured||s.me.role!=='host'||!['baseline','cascade','handoff','lock_cards'].includes(s.phase))return notify('AUTO AI IS NOT AVAILABLE NOW');const max=1+2*s.expected_count;const needed=Math.max(0,max-s.timeline.filter(x=>x.kind==='agent').length-s.timeline.filter(x=>x.kind==='skip').length);const message='Auto-generate AI replies for this round? Up to '+needed+' additional provider calls may incur charges. The mode stops after this round and pauses on generation errors. Continue?';if(window.confirm(message)){S.autoAI=true;S.autoAIround=s.round;S.autoSteps.clear();render();}return;}if(name==='check-ai')return checkAI();if(name==='generate')return generate();if(name==='copy-prompt'){navigator.clipboard?.writeText(S.state.generation_prompt||'').then(()=>notify('AI PROMPT COPIED'));return;}
 if(name.startsWith('zoom:')){modal(name.slice(5));return;}
 if(name.startsWith('filter:')){S.filter=name.slice(7);root.innerHTML=collection();return;}
 if(name==='set-npcs')return action('set_npcs',{count:Number(document.getElementById('npc-count')?.value)});
 if(name==='host-play')return cascadeHostJoin();
 if(name==='start')return action('start');if(name.startsWith('remove:'))return action('remove_player',{id:name.split(':')[1]});if(name==='skip-scenario')return action('skip_scenario');
 if(name==='set-scenario')return action('set_scenario',{card_id:normalizePrintedId(document.getElementById('physical-scenario')?.value,'scenario')});
 if(name==='set-fault')return action('set_fault',{card_id:normalizePrintedId(document.getElementById('physical-fault')?.value,'fault')});
 if(name==='lock-profile')return action('lock_profile',{profile:document.getElementById('profile')?.value});
 if(name==='lock-card'){const card_id=S.state?.play_mode==='physical'?normalizePrintedId(document.getElementById('physical-interference')?.value,'interference'):S.pick;if(!card_id)return notify('SELECT AN INTERFERENCE FIRST');return action('lock_card',{card_id}).then(()=>{if(S.state?.phase!=='lock_cards')S.pick=null;});}
 if(name==='send-handoff')return action('handoff',{hook:document.getElementById('hook')?.value,message:document.getElementById('handoff')?.value});
 if(name==='manual')return action('manual_reply',{text:document.getElementById('manual')?.value});
 if(name==='recover-stalled')return action('recover_stalled');if(name==='skip-handoff'){if(window.confirm('Skip this unresponsive player’s Handoff? This creates no AI reply or scoring opportunity for that action.'))return action('skip_handoff');return;}
 if(name==='propose-awards'){const spotlight=document.querySelector('[name="spotlight"]:checked')?.value;const chosen=document.getElementById('bonus-reply')?.value;const tier=document.getElementById('bonus-tier')?.value;const evidence=document.getElementById('bonus-evidence')?.value;
 return action('propose_awards',{spotlight,bonus:chosen?{reply_id:chosen,tier,evidence}:null});}
 if(name==='challenge')return action('challenge');if(name==='vote-yes')return action('vote',{yes:true});if(name==='vote-no')return action('vote',{yes:false});if(name==='finalize')return action('finalize');if(name==='next'){S.autoAI=false;clearTimeout(S.autoAITimer);return action('next');}
}
function collection(){const cards=S.deck.filter(c=>(S.filter==='all'||c.category===S.filter)&&(!S.query||`${c.title} ${c.id} ${c.instruction||''}`.toLowerCase().includes(S.query)));return shell(`${heading('THE WHOLE ARSENAL','ALL 66 ORIGINAL CARDS','Original text and final illustrated faces; Cascade introduces a new way of using them, not a replacement deck.')}<div class="actions">${btn('ALL 66','filter:all',S.filter==='all'?'selected':'secondary')}${btn('24 SCENARIOS','filter:Scenario',S.filter==='Scenario'?'selected':'secondary')}${btn('36 INTERFERENCES','filter:Interference',S.filter==='Interference'?'selected':'secondary')}${btn('6 FAULTS','filter:Fault',S.filter==='Fault'?'selected':'secondary')}</div><div class="field"><label for="card-search">SEARCH THE DECK</label><input id="card-search" value="${esc(S.query)}" placeholder="Enter title or description"></div><div class="collection">${cards.map(c=>`<button class="art-action" data-card="${safeId(c.id)}"><img class="art" src="${front(c.id)}" alt="${esc(c.title)}"><div class="artcaption">${esc(c.title)}</div><p>${esc(c.id)}</p></button>`).join('')}</div><div class="actions"><a href="/" class="btn secondary">BACK TO GAME</a></div>`)}
async function bootstrap(){try{const x=await fetch('/static/assets/deck_data.json');if(!x.ok)throw Error('Deck not available');const d=await x.json();S.deck=[...d.SCENARIO,...d.INTERFERENCE,...d.FAULT];S.index=Object.fromEntries(S.deck.map(c=>[c.id,c]));if(S.deck.length!==66)throw Error('Card manifest incomplete');}catch(e){notify('CARD ASSET ERROR: '+e.message)}
 const match=location.pathname.match(/^\/(host|play)\/([A-Z0-9]{6})\/?$/i);
 if(match){const role=match[1].toLowerCase()==='host'?'host':'player',code=match[2].toUpperCase(),t=localStorage.getItem(`cascade:${role}:${code}`);if(t)connect(role,code,t);else root.innerHTML=role==='host'?shell('<div class="panel centered-screen">Host session not found in this browser. Create a fresh room from the home page.</div>'):joinForm(code);}
 else if(location.pathname==='/collection')root.innerHTML=collection();else root.innerHTML=landing();}
root.addEventListener('click',onClick);modalHost.addEventListener('click',onClick);
root.addEventListener('submit',async e=>{if(e.target.id!=='join-form')return;e.preventDefault();const code=document.getElementById('room-code').value.toUpperCase().replace(/[^A-Z0-9]/g,'');const name=document.getElementById('nickname').value.trim();if(code.length!==6)return notify('SIX-CHARACTER CODE REQUIRED');try{const r=await request(`/api/rooms/${code}/join`,'POST',{name},false);localStorage.setItem(`cascade:player:${code}`,r.token);connect('player',code,r.token)}catch(e){notify(e.message)}});
root.addEventListener('input',e=>{if(e.target.id==='handoff'){const n=e.target.value.trim()?e.target.value.trim().split(/\s+/).length:0;document.getElementById('handoff-count').textContent=n+' / 25 words';}if(e.target.id==='card-search'){S.query=e.target.value.toLowerCase();const start=e.target.selectionStart;root.innerHTML=collection();document.getElementById('card-search')?.focus();document.getElementById('card-search')?.setSelectionRange(start,start);}});
window.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal();if(e.key==='Tab'&&modalHost.firstElementChild){const items=[...modalHost.querySelectorAll('button:not(:disabled),a[href],input,select,textarea,[tabindex=0]')];if(!items.length)return;const first=items[0],last=items.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}});
bootstrap();
