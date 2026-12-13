
"use strict";
function validate(a){const fail=m=>{throw Error(m)};const str=x=>typeof x==="string"&&x.trim()&&x.length<=20000;const mins=x=>Number.isInteger(x)&&x>0&&x<=720;const obj=x=>x&&typeof x==="object"&&!Array.isArray(x);const ids=new Set();function id(x){if(!str(x)||x.length>100||ids.has(x)||Object.hasOwn(Object.prototype,x)||["prototype"].includes(x))fail("Missing or duplicate ID: "+String(x));ids.add(x)}function list(x,max){return Array.isArray(x)&&x.length>0&&x.length<=max}if(!obj(a)||a.type!=="finite.adventure"||a.version!==1||!str(a.title)||!str(a.id)||!str(a.author)||!str(a.premise)||!mins(a.duration)||a.duration<30||!Number.isInteger(a.reserve)||a.reserve<0||a.reserve>=a.duration||!list(a.beats,30))fail("Invalid FINITE package metadata or duration.");const order=a.beats.map(b=>b.kind);if(order[0]!=="opening"||order.at(-1)!=="closure"||order.filter(k=>k==="opening").length!==1||order.filter(k=>k==="finale").length!==1||order.filter(k=>k==="closure").length!==1||order.at(-2)!=="finale"||order.slice(1,-2).some(k=>k!=="elastic"))fail("Expected opening, optional elastic beats, finale, closure.");let total=0;for(const b of a.beats){id(b.id);if(!str(b.title)||!mins(b.minutes)||!list(b.scenes,60))fail("Invalid beat "+b.id);total+=b.minutes;let sc=0;for(const s of b.scenes){id(s.id);if(!str(s.title)||!mins(s.minutes)||!str(s.purpose)||typeof s.location!=="string"||typeof s.readAloud!=="string"||!list(s.encounters,60))fail("Invalid scene "+s.id);if(s.production!==undefined)FiniteProduction.validateScene(s.production);sc+=s.minutes;let ec=0;for(const e of s.encounters){id(e.id);if(!str(e.title)||!str(e.kind)||!mins(e.minutes)||typeof e.required!=="boolean"||!str(e.situation)||!str(e.resolution)||!Array.isArray(e.approaches)||!e.approaches.every(str)||!list(e.outcomes,20)||!e.outcomes.every(o=>obj(o)&&str(o.label)&&str(o.effect)))fail("Invalid encounter "+e.id);if(b.kind==="elastic"&&e.required)fail("Elastic encounters must be optional; move indispensable events to an anchor.");if(e.profiles!==undefined){if(!list(e.profiles,3)||new Set(e.profiles.map(p=>p.id)).size!==e.profiles.length||!e.profiles.some(p=>p.id==="standard"&&p.minutes===e.minutes)||!e.profiles.every(p=>obj(p)&&["brief","standard","expanded"].includes(p.id)&&str(p.label)&&mins(p.minutes)&&str(p.procedure)&&(p.id!=="brief"||p.minutes<=e.minutes)&&(p.id!=="expanded"||p.minutes>=e.minutes)))fail("Invalid resolution profiles for "+e.title)}ec+=e.minutes}if(ec>s.minutes)fail("Encounter budgets exceed scene "+s.title)}if(sc>b.minutes)fail("Scene budgets exceed beat "+b.title);if(b.kind!=="elastic"&&!b.scenes.some(s=>s.encounters.some(e=>e.required)))fail("Anchor beat must include a required encounter: "+b.title)}if(total+a.reserve>a.duration)fail("Beat budgets plus reserve exceed session duration.");validateDependencies(a);validateMethod(a);validateNarrativeState(a);return validateRouteConditions(a)}
function adaptTableArc(p){
 const fail=m=>{throw Error(m)},text=x=>typeof x==="string"?x.trim().slice(0,12000):"",list=x=>Array.isArray(x)?x:x==null?[]:[x],display=x=>typeof x==="string"?x:JSON.stringify(x),a=p.adventure;
 if(p.type!=="tablearc.adventure-package"||p.version!==1||!a||!p.metadata||!text(p.metadata.title)||!text(p.metadata.author)||!text(p.metadata.sourceVersion)||!["personal","redistribution-reviewed"].includes(p.metadata.distribution)||p.metadata.rulesBaseline!=="SRD 5.1")fail("Expected TableArc authored adventure package v1 with supported metadata.");
 if(!Array.isArray(a.scenes)||a.scenes.length<2||a.scenes.length>20)fail("TableArc conversion supports 2–20 explicit scenes. Split larger stories before conversion.");
 const byId=new Map();for(const s of a.scenes){if(!text(s.id)||!text(s.name||s.title)||byId.has(s.id))fail("TableArc scene IDs and names must be unique and present.");byId.set(s.id,s)}
 let scenes=a.scenes;if(Array.isArray(a.sceneOrder)&&a.sceneOrder.length){if(a.sceneOrder.length!==scenes.length||new Set(a.sceneOrder).size!==scenes.length||a.sceneOrder.some(id=>!byId.has(id)))fail("TableArc scene order is incomplete or invalid. Review the source.");scenes=a.sceneOrder.map(id=>byId.get(id))}
 const total=240,reserve=15,middle=145,n=scenes.length-2;
 const packet=(s,i,minutes,required)=>{const name=text(s.name||s.title), refs={};for(const k of ["visibleElements","informationSources","npcsPresent","immediateTension","relevantChecks","passiveCheckInformation","spellFeatureInteractions","exitRoutes","stateUpdates","transitionConditions"]){if(s[k]!=null)refs[k]=list(s[k]).slice(0,30).map(display).join("\n").slice(0,12000)}return {id:"ta-scene-"+i,title:name,minutes,location:text(s.location)||"Location not provided",purpose:text(s.purpose||s.objective)||"GM review required: scene purpose not supplied.",readAloud:text(s.initialSummary||s.currentSituation)||"No read-aloud text provided.",references:refs,encounters:[{id:"ta-enc-"+i,title:name,kind:text(s.type||s.sceneType)||"Imported scene",minutes,required,situation:text(s.currentSituation||s.initialSummary||s.raw)||"GM review required: opening situation not supplied.",approaches:list(s.obviousApproaches||s.possibleApproaches).slice(0,30).map(display).filter(Boolean),resolution:"Draft fallback: ask for one final approach, apply established rules and consequences, and record the actual result. Author must review this before play.",outcomes:[...["successOutcomes","partialSuccessOutcomes","failureOutcomes"].flatMap(k=>list(s[k]).slice(0,5).map((v,j)=>({label:k.replace("Outcomes","")+" "+(j+1),effect:display(v).slice(0,12000)}))).filter(o=>o.effect),{label:"Other resolution",effect:"Record the actual consequences in the custom outcome field."}]}]}}
 const beats=[{id:"ta-opening",title:"Opening (proposed)",kind:"opening",minutes:20,scenes:[packet(scenes[0],0,20,true)]}];
 if(n){beats.push({id:"ta-elastic",title:"Development (proposed)",kind:"elastic",minutes:middle,scenes:scenes.slice(1,-1).map((s,j)=>packet(s,j+1,Math.floor(middle/n),false))})}
 beats.push({id:"ta-finale",title:"Finale (proposed)",kind:"finale",minutes:45,scenes:[packet(scenes.at(-1),scenes.length-1,45,true)]},{id:"ta-closure",title:"Closure (added)",kind:"closure",minutes:15,scenes:[{id:"ta-aftermath",title:"Aftermath",minutes:15,location:"GM determines",purpose:"Record the consequences of the central conflict.",readAloud:"",encounters:[{id:"ta-reflection",title:"Final reflections",kind:"Epilogue",minutes:15,required:true,situation:"Describe what changed because of the characters' choices.",approaches:["Invite each player to describe their character's aftermath."],resolution:"Summarize established consequences and close with one reflection per player.",outcomes:[{label:"Story concluded",effect:"Record the actual aftermath in the session notes."}]}]}]});
 return {type:"finite.adventure",version:1,id:"ta-import",title:text(p.metadata.title),author:text(p.metadata.author),premise:text(a.premise||a.overview)||"Imported TableArc adventure; review the original premise.",duration:total,reserve,beats,source:{format:"tablearc.adventure-package",sourceVersion:text(p.metadata.sourceVersion),distribution:p.metadata.distribution,conversion:"draft",limitations:"Scene order mapped to proposed anchors; timing and bounded resolution are unvalidated. Separate encounters, actor registry, clocks, state triggers, maps, and routes are not executed."}};
}
function profiles(e){return e.profiles||[{id:"standard",label:"Standard",minutes:e.minutes,procedure:e.situation}]}
function profileFor(e,id){return profiles(e).find(p=>p.id===id)||profiles(e).find(p=>p.id==="standard")||profiles(e)[0]}
function selectedProfile(st,e){return profileFor(e,st.profiles?.[e.id])}
function groupLeft(st,x,now){const rows=flatten(st.adventure);return Math.min(x.b.minutes*60-rows.filter(r=>r.b.id===x.b.id).reduce((v,r)=>v+timeUsed(st,r.e.id,now)/1000,0),x.s.minutes*60-rows.filter(r=>r.s.id===x.s.id).reduce((v,r)=>v+timeUsed(st,r.e.id,now)/1000,0))}
function changeProfile(st,id,mode,now){const x=flatten(st.adventure).find(r=>r.e.id===id);if(!x||st.closed||Object.hasOwn(st.results,id)||!profiles(x.e).some(p=>p.id===mode))return false;const old=selectedProfile(st,x.e),next=profileFor(x.e,mode);if(st.active===id&&next.minutes>old.minutes)return false;st.profiles=st.profiles||{};st.profiles[id]=mode;return true}
function nextEligible(st,now){const rows=flatten(st.adventure),priority=x=>x.b.kind==="opening"||x.b.kind==="closure"?0:x.b.kind==="elastic"?1:2;const options=[];for(const x of rows){if(canStart(st,x.e.id,now)){options.push({...x,recommendedProfile:selectedProfile(st,x.e).id});continue}if(x.b.kind!=="elastic"||st.active||st.closed||Object.hasOwn(st.results,x.e.id))continue;for(const p of profiles(x.e).filter(p=>p.minutes<selectedProfile(st,x.e).minutes).sort((a,b)=>b.minutes-a.minutes)){const probe={...st,profiles:{...st.profiles,[x.e.id]:p.id}};if(canStart(probe,x.e.id,now)){options.push({...x,recommendedProfile:p.id});break}}}return options.sort((a,b)=>priority(a)-priority(b))[0]||null}
function report(st,now){const rows=flatten(st.adventure),resolved=rows.filter(x=>Object.hasOwn(st.results,x.e.id)),planned=resolved.reduce((sum,x)=>sum+selectedProfile(st,x.e).minutes*60,0),actual=resolved.reduce((sum,x)=>sum+(st.results[x.e.id].seconds||0),0);return {total:rows.length,resolved:resolved.length,required:rows.filter(x=>x.e.required).length,requiredResolved:resolved.filter(x=>x.e.required).length,elapsedSeconds:Math.round(elapsed(st,now)/1000),plannedEncounterSeconds:planned,actualEncounterSeconds:actual,overruns:resolved.filter(x=>st.results[x.e.id].seconds>selectedProfile(st,x.e).minutes*60).length,interventions:st.log.filter(l=>/Consulted bounded-resolution|Changed profile/.test(l.text)).length,closed:st.closed,onTime:st.closed&&elapsed(st,now)<=st.adventure.duration*60000}}
function validateDependencies(a){const rows=flatten(a),by=new Map(rows.map(x=>[x.e.id,x])),visiting=new Set(),done=new Set();for(const x of rows){const req=x.e.requires;if(req===undefined)continue;if(x.b.kind!=="elastic"||x.e.required||!Array.isArray(req)||req.length>30)throw Error("Only optional elastic encounters may have prerequisites: "+x.e.title);for(const r of req){const target=by.get(r?.encounter);if(!target||target.e.id===x.e.id||!["opening","elastic"].includes(target.b.kind)||r.outcome!==undefined&&!target.e.outcomes.some(o=>o.label===r.outcome))throw Error("Invalid prerequisite for "+x.e.title)}}function visit(x){if(visiting.has(x.e.id))throw Error("Circular encounter prerequisites");if(done.has(x.e.id))return;visiting.add(x.e.id);for(const r of x.e.requires||[])visit(by.get(r.encounter));visiting.delete(x.e.id);done.add(x.e.id)}rows.forEach(visit);return a}
function unmet(st,e){return (e.requires||[]).filter(r=>!Object.hasOwn(st.results,r.encounter)||r.outcome!==undefined&&st.results[r.encounter].label!==r.outcome)}
function encounterStatus(st,x,now){if(Object.hasOwn(st.results,x.e.id))return "Resolved";if(st.active===x.e.id)return "Live";if(st.closed)return "Not played";if(unmet(st,x.e).length||routeUnmet(st,x.e.id).length)return "Prerequisite unmet";const probe={...st,active:null};if(canStart(probe,x.e.id,now))return "Available";if(x.b.kind==="elastic"&&profiles(x.e).some(p=>canStart({...probe,profiles:{...probe.profiles,[x.e.id]:p.id}},x.e.id,now)))return "Shorter profile available";return "Unavailable";}
function flatten(a){return a.beats.flatMap(b=>b.scenes.flatMap(s=>s.encounters.map(e=>({b,s,e}))))}
function blank(a){return {version:2,adventure:a,elapsed:0,started:null,active:null,spent:{},profiles:{},results:{},selected:flatten(a)[0].e.id,notes:"",log:[],closed:false}}
function elapsed(st,now){return st.elapsed+(st.started===null?0:Math.max(0,now-st.started))}
function timeUsed(st,id,now){return (st.spent[id]||0)+(st.active===id&&st.started!==null?Math.max(0,now-st.activeSince):0)}
function timing(st,now){const a=st.adventure,rows=flatten(a),rem=a.duration*60- elapsed(st,now)/1000;const open=rows.filter(x=>x.b.kind==="opening"&&x.e.required&&!Object.hasOwn(st.results,x.e.id));const finale=rows.filter(x=>x.b.kind==="finale"&&x.e.required&&!Object.hasOwn(st.results,x.e.id));const closure=rows.filter(x=>x.b.kind==="closure"&&x.e.required&&!Object.hasOwn(st.results,x.e.id));const due=rows.find(x=>x.e.id===st.active);const remainingBeat=k=>{const b=a.beats.find(x=>x.kind===k);return b?Math.max(0,b.minutes*60-rows.filter(x=>x.b.id===b.id).reduce((n,x)=>n+timeUsed(st,x.e.id,now)/1000,0)):0};const protectedSeconds=(finale.length?remainingBeat("finale"):0)+(closure.length?remainingBeat("closure"):0)+a.reserve*60;const elastic=rem-protectedSeconds;const current=due?selectedProfile(st,due.e).minutes*60-timeUsed(st,due.e.id,now)/1000:null;return {rem,elastic,current,open,finale,closure,due}}
function canStart(st,id,now){const x=flatten(st.adventure).find(x=>x.e.id===id);if(!x||st.closed||st.active||Object.hasOwn(st.results,id)||unmet(st,x.e).length||routeUnmet(st,id).length)return false;const t=timing(st,now);if(x.b.kind!=="opening"&&t.open.length)return false;if(x.b.kind==="opening"&&!t.open.length)return false;if(x.b.kind==="elastic")return t.finale.length>0&&!flatten(st.adventure).some(r=>(r.b.kind==="finale"||r.b.kind==="closure")&&Object.hasOwn(st.results,r.e.id))&&Math.min(t.elastic,groupLeft(st,x,now))>=selectedProfile(st,x.e).minutes*60;if(x.b.kind==="closure"&&t.finale.length)return false;if(x.b.kind==="finale"&&!t.finale.length)return false;return true}
function advice(st,now){const t=timing(st,now);if(st.closed)return ["closed","Session complete."];if(t.rem<=0)return ["urgent","Deadline reached. Resolve the current commitment and remaining anchors with the agreed abbreviated procedure; record actual consequences."];if(t.due){if(t.current<=0||groupLeft(st,t.due,now)<=0||(t.due.b.kind==="elastic"&&t.elastic<=0)||(t.due.b.kind==="finale"&&t.rem<=st.adventure.beats.at(-1).minutes*60))return ["urgent",t.due.e.resolution];const left=Math.min(t.current,groupLeft(st,t.due,now),t.due.b.kind==="elastic"?t.elastic:Infinity);if(left<=120)return ["warn","Two minutes or less in this encounter budget. Prepare the authored resolution."];if(left<=300)return ["warn","Five minutes or less. Ask players to settle on an approach, then use the authored shorter profile if useful."];return ["normal","Run the encounter; record the result when the table reaches a decision."]}if(t.open.length)return ["normal","Establish the opening anchor."];if(t.finale.length&&t.elastic<=0)return ["urgent","Protected finale window reached. Open a finale encounter now."];if(!t.finale.length&&t.closure.length)return ["warn","Complete the epilogue and record the consequences."];return ["normal","Select the next eligible encounter, or move to the finale when ready."]}
function settle(st,now){if(st.started!==null){st.elapsed+=Math.max(0,now-st.started);st.started=null;if(st.active){st.spent[st.active]=(st.spent[st.active]||0)+Math.max(0,now-st.activeSince);st.activeSince=null}}}
function begin(st,now){if(st.started===null){st.started=now;if(st.active)st.activeSince=now}}
function startEncounter(st,id,now){if(!canStart(st,id,now))return false;st.active=id;st.selected=id;st.activeSince=st.started===null?null:now;return true}
function resolveEncounter(st,label,effect,now){if(!st.active||!label.trim())return false;const id=st.active;const x=flatten(st.adventure).find(x=>x.e.id===id);st.spent[id]=timeUsed(st,id,now);st.results[id]={label,effect,seconds:Math.round(st.spent[id]/1000)};st.active=null;st.activeSince=null;return true}

const methodFunctions=["inciting","exploration","transformation","culmination","consequence"];
function validateMethod(a){
 const m=a.method;if(m===undefined)return a;
 const str=(v,n=4000)=>typeof v==="string"&&v.trim().length>0&&v.length<=n;
 const rows=flatten(a),by=new Map(rows.map(r=>[r.e.id,r]));
 if(!m||m.version!==1||!str(m.archetype,100)||!str(m.theme)||!Array.isArray(m.units)||m.units.length!==rows.length||!str(m.terminal))throw Error("Invalid FINITE Method metadata.");
 const seen=new Set(),coverage=new Set();
 for(const u of m.units){if(!u||!by.has(u.encounter)||seen.has(u.encounter)||!Array.isArray(u.functions)||!u.functions.length||u.functions.some(k=>!methodFunctions.includes(k))||new Set(u.functions).size!==u.functions.length||!str(u.essential)||!str(u.alternative)||!str(u.protected))throw Error("Invalid narrative unit: "+u?.encounter);seen.add(u.encounter);u.functions.forEach(k=>coverage.add(k))}
 if(methodFunctions.some(k=>!coverage.has(k)))throw Error("Narrative function lacks authored coverage.");
 if(!Array.isArray(m.opportunities)||!m.opportunities.length||m.opportunities.length>30||!m.opportunities.some(o=>Array.isArray(o?.requires)&&!o.requires.length))throw Error("At least one unconditional culmination opportunity required.");
 for(const o of m.opportunities){if(!str(o?.title,200)||!str(o.detail)||!Array.isArray(o.requires)||o.requires.length>20)throw Error("Invalid culmination opportunity.");for(const r of o.requires){const x=by.get(r?.encounter);if(!x||!["opening","elastic"].includes(x.b.kind)||!x.e.outcomes.some(v=>v.label===r.outcome))throw Error("Unknown opportunity condition: "+r?.encounter)}}
 return a
}
function methodReadiness(st){return methodFunctions.map(id=>({id,confirmed:st.methodConfirmed?.[id]===true}))}
function methodSetReadiness(st,id,value){if(st.closed||!st.adventure.method||!methodFunctions.includes(id)||typeof value!=="boolean")return false;st.methodConfirmed={...st.methodConfirmed,[id]:value};return true}
function methodOpportunities(st){return (st.adventure.method?.opportunities||[]).map(o=>({...o,available:o.requires.every(r=>st.results[r.encounter]?.label===r.outcome)}))}
function methodEstimate(st,now){
 const t=timing(st,now);if(st.closed)return {remaining:t.rem,minimum:0,closure:0,flexibility:t.rem,mode:"closed"};
 const rows=[...t.open,...t.finale,...t.closure];if(t.due&&!rows.some(r=>r.e.id===t.due.e.id))rows.push(t.due);
 const need=x=>Math.max(0,Math.min(...profiles(x.e).map(p=>p.minutes*60))-timeUsed(st,x.e.id,now)/1000);
 const minimum=rows.filter(x=>x.b.kind!=="closure").reduce((s,x)=>s+need(x),0),closure=rows.filter(x=>x.b.kind==="closure").reduce((s,x)=>s+need(x),0),flexibility=t.rem-minimum-closure;
 return {remaining:t.rem,minimum,closure,flexibility,mode:flexibility<0?"terminal":flexibility<=300?"converge":flexibility<=900?"compress":"continue"}
}

/* Method state extension: authored outcomes, explicit discovery, append-only GM record. */
const narrativeDimensions=["knowledge","relationships","assets","threat","commitments","world","character"];
function validateNarrativeState(a){
 const spec=a.method?.state;if(spec===undefined)return a;
 const str=(v,n=4000)=>typeof v==="string"&&v.trim().length>0&&v.length<=n;
 const validId=x=>typeof x==="string"&&/^[a-z][a-z0-9-]{0,79}$/.test(x)&&!Object.hasOwn(Object.prototype,x);
 const rows=new Map(flatten(a).map(x=>[x.e.id,x]));
 if(!spec||spec.version!==1||!Array.isArray(spec.variables)||spec.variables.length>50||!Array.isArray(spec.facts)||spec.facts.length>50)throw Error("Invalid narrative state specification.");
 const ids=new Set();
 for(const v of spec.variables){
  if(!v||!validId(v.id)||ids.has(v.id)||!narrativeDimensions.includes(v.dimension)||!str(v.title,200)||!str(v.initial,200)||!Array.isArray(v.values)||!v.values.length||v.values.length>20||!v.values.every(x=>str(x,200))||new Set(v.values).size!==v.values.length||!v.values.includes(v.initial)||!rows.has(v.encounter)||!Array.isArray(v.effects)||v.effects.length>20)throw Error("Invalid narrative variable: "+v?.id);
  ids.add(v.id);const labels=new Set();
  for(const e of v.effects){if(!e||labels.has(e.outcome)||!rows.get(v.encounter).e.outcomes.some(o=>o.label===e.outcome)||!v.values.includes(e.value))throw Error("Invalid state effect: "+v.id);labels.add(e.outcome)}
 }
 for(const fact of spec.facts){
  if(!fact||!validId(fact.id)||ids.has(fact.id)||!str(fact.title,200)||!str(fact.statement)||typeof fact.essential!=="boolean"||!Array.isArray(fact.sources)||!fact.sources.length||fact.sources.length>20)throw Error("Invalid information item: "+fact?.id);
  ids.add(fact.id);const sources=new Set();
  for(const source of fact.sources){if(!source||!rows.has(source.encounter)||sources.has(source.encounter)||!str(source.delivery))throw Error("Invalid information source: "+fact.id);sources.add(source.encounter)}
  if(fact.essential&&(sources.size<2||!fact.sources.some(s=>rows.get(s.encounter).b.kind==="finale"&&rows.get(s.encounter).e.required)))throw Error("Essential information needs two distinct sources including a required finale fallback: "+fact.id);
 }
 return a;
}
function narrativeState(st){
 const spec=st.adventure.method?.state;if(!spec)return null;
 return {variables:spec.variables.map(v=>{const result=st.results[v.encounter],effect=v.effects.find(e=>e.outcome===result?.label);return {id:v.id,dimension:v.dimension,title:v.title,value:effect?.value??v.initial,source:effect?v.encounter:null,unmapped:!!result&&!effect}}),
 facts:spec.facts.map(f=>({...f,discovery:st.narrativeDiscoveries?.[f.id]??null})),
 ledger:(st.narrativeLedger||[]).map(x=>({...x}))};
}
function confirmNarrativeFact(st,id,encounter,now){
 if(st.closed||st.active!==encounter||!Number.isFinite(now))return false;
 const f=st.adventure.method?.state?.facts.find(f=>f.id===id);
 if(!f||!f.sources.some(s=>s.encounter===encounter)||Object.hasOwn(st.narrativeDiscoveries||{},id))return false;
 st.narrativeDiscoveries={...st.narrativeDiscoveries,[id]:{encounter,at:now}};return true;
}
function recordNarrativeEntry(st,dimension,value,now){
 if(st.closed||!st.adventure.method?.state||!narrativeDimensions.includes(dimension)||typeof value!=="string"||!value.trim()||value.trim().length>1000||!Number.isFinite(now)||(st.narrativeLedger||[]).length>=200)return false;
 st.narrativeLedger=[...(st.narrativeLedger||[]),{dimension,text:value.trim(),encounter:st.active||null,at:now}];return true;
}

/* Advisory planner, no projected outcomes or disclosures. */
function validateRouteConditions(a){
 const spec=a.method?.state, rows=new Map(flatten(a).map(x=>[x.e.id,x]));
 for(const u of a.method?.units||[]){
  if(u.conditions===undefined)continue;
  const row=rows.get(u.encounter);
  if(!Array.isArray(u.conditions)||u.conditions.length>10||row.e.required||row.b.kind!=="elastic")throw Error("Conditions require an optional elastic unit: "+u.encounter);
  for(const c of u.conditions){
   if(c?.type==="fact"){
    const fact=spec?.facts.find(f=>f.id===c.id);
    if(!fact||!fact.sources.some(s=>s.encounter!==u.encounter&&["opening","elastic"].includes(rows.get(s.encounter).b.kind)))throw Error("Invalid fact predicate: "+u.encounter);
   }else if(c?.type==="variable"){
    const v=spec?.variables.find(v=>v.id===c.id);
    if(!v||!v.values.includes(c.value)||v.encounter===u.encounter||!["opening","elastic"].includes(rows.get(v.encounter).b.kind))throw Error("Invalid variable predicate: "+u.encounter);
   }else throw Error("Invalid route predicate: "+u.encounter);
  }
 }
 return a;
}
function routeUnmet(st,id){
 const conditions=st.adventure.method?.units.find(u=>u.encounter===id)?.conditions||[];
 if(!conditions.length)return [];
 const state=narrativeState(st);
 return conditions.filter(c=>{
  if(c.type==="fact")return !state.facts.find(f=>f.id===c.id)?.discovery;
  return !state.variables.some(v=>v.id===c.id&&!v.unmapped&&v.value===c.value);
 });
}
function routeConditionLabel(st,c){
 const state=narrativeState(st);
 if(c.type==="fact")return "Disclose "+(state?.facts.find(f=>f.id===c.id)?.title||c.id);
 return (state?.variables.find(v=>v.id===c.id)?.title||c.id)+" = "+c.value;
}
function planNarrative(st,now,limit=512){
 const m=st.adventure.method;if(!m)return null;
 const rows=flatten(st.adventure),units=new Map(m.units.map(u=>[u.encounter,u]));
 const missing=methodReadiness(st).filter(x=>!x.confirmed).map(x=>x.id);
 const bit=id=>1<<methodFunctions.indexOf(id);
 const mask=missing.reduce((n,id)=>n|bit(id),0);
 const cover=id=>units.get(id).functions.reduce((n,f)=>n|bit(f),0);
 const remaining=timing(st,now).rem;
 const result=(status,q,explored)=>({status,route:q.route,seconds:q.cost,remaining,slack:remaining-q.cost,missing,uncovered:missing.filter(id=>!(q.cov&bit(id))),explored});
 const unresolved=rows.filter(x=>!Object.hasOwn(st.results,x.e.id));
 let seed={state:{...st,results:{...st.results},spent:{...st.spent},profiles:{...st.profiles},started:null,elapsed:elapsed(st,now)},route:[],cost:0,cov:0};
 if(st.closed)return result("closed",seed,0);
 if(unresolved.length>20)return result("limited",seed,0);
 const observedBlocked=new Set(rows.filter(x=>routeUnmet(st,x.e.id).length).map(x=>x.e.id));
 const shortest=e=>[...profiles(e)].sort((a,b)=>a.minutes-b.minutes)[0];
 function advance(q,x,active=false){
  const s=q.state,p=shortest(x.e),used=active?timeUsed(st,x.e.id,now):0;
  const seconds=Math.max(0,p.minutes*60-used/1000);
  const state={...s,active:null,activeSince:null,elapsed:s.elapsed+seconds*1000,spent:{...s.spent,[x.e.id]:used+seconds*1000},profiles:{...s.profiles,[x.e.id]:p.id},results:{...s.results,[x.e.id]:{label:null,effect:"",seconds:0}}};
  return {state,route:[...q.route,{id:x.e.id,title:x.e.title,profile:p.id,seconds,active,functions:units.get(x.e.id).functions}],cost:q.cost+seconds,cov:q.cov|cover(x.e.id)};
 }
 if(st.active)seed=advance(seed,rows.find(x=>x.e.id===st.active),true);
 const queue=[seed],seen=new Set();let explored=0,best=seed;
 const key=q=>JSON.stringify(Object.keys(q.state.results).sort());
 seen.add(key(seed));
 const anchorCount=q=>{const t=timing(q.state,now);return t.open.length+t.finale.length+t.closure.length};
 const rank=q=>anchorCount(q)*10+missing.filter(id=>!(q.cov&bit(id))).length;
 while(queue.length&&explored<limit){
  queue.sort((a,b)=>a.cost-b.cost||a.route.length-b.route.length);
  const q=queue.shift();explored++;
  if(rank(q)<rank(best)||rank(q)===rank(best)&&q.cost<best.cost)best=q;
  if(anchorCount(q)===0&&(q.cov&mask)===mask)return result(q.cost<=remaining?"feasible":"over-budget",q,explored);
  for(const x of unresolved){
   if(Object.hasOwn(q.state.results,x.e.id)||observedBlocked.has(x.e.id))continue;
   const p=shortest(x.e),probe={...q.state,profiles:{...q.state.profiles,[x.e.id]:p.id}};
   if(!canStart(probe,x.e.id,now))continue;
   const next=advance(q,x),k=key(next);
   if(!seen.has(k)){seen.add(k);queue.push(next)}
  }
  if(queue.length>limit*4)return result("limited",best,explored);
 }
 return result(queue.length?"limited":"uncovered",best,explored);
}

/* Contextual resolution console; stage is explicit GM observation, not inference. */
const tableStages=["investigating","approach","resolving","ready"];
function tableStage(st){return st.active&&st.tableProgress?.encounter===st.active&&tableStages.includes(st.tableProgress.stage)?st.tableProgress.stage:"investigating"}
function setTableStage(st,stage){
 if(st.closed||!st.active||!tableStages.includes(stage))return false;
 st.tableProgress={encounter:st.active,stage};return true
}
function resolutionConsole(st,now,plan=null){
 const t=timing(st,now),x=flatten(st.adventure).find(r=>r.e.id===st.selected);
 const state=narrativeState(st),method=st.adventure.method;
 const missing=(state?.facts||[]).filter(f=>f.essential&&!f.discovery);
 const stage=tableStage(st),active=st.active===x.e.id;
 const localFacts=active?missing.filter(f=>f.sources.some(s=>s.encounter===x.e.id)):[];
 const unit=method?.units.find(u=>u.encounter===x.e.id);
 const functions=method?methodReadiness(st).filter(f=>!f.confirmed).map(f=>f.id):[];
 const estimate=method?methodEstimate(st,now):null;
 const slack=plan&&["feasible","over-budget"].includes(plan.status)?t.rem-plan.seconds:estimate?.flexibility;
 const context={stage,active,remaining:t.rem,slack:slack??null,planStatus:plan?.status||null,missingFacts:localFacts.map(f=>({id:f.id,title:f.title,statement:f.statement,delivery:f.sources.find(s=>s.encounter===x.e.id).delivery})),missingCount:missing.length,functions,essential:unit?.essential||x.s.purpose,protected:unit?.protected||"Preserve established player decisions and consequences.",ledgerCount:state?.ledger.length||0,terminal:method?.terminal||"State the unresolved conflict and stakes, invite player intentions, resolve using agreed rules, and establish consequences."};
 const response=(kind,title,detail,action=null,profile=null)=>({...context,kind,title,detail,action,profile});
 if(st.closed)return response("closed","Session complete","Review the actual outcome and confirmations in Retrospective.");
 if(st.active&&!active)return response("normal","Return to the live encounter","Resolve the current commitment before starting another unit.","focus");
 if(!st.active){
  if(!t.open.length&&!t.finale.length&&!t.closure.length)return response("normal","Close the story","Confirm the aftermath with the table before archiving the session.","finish");
  if(t.rem<=0||slack!==undefined&&slack<0)return response("urgent","Consult the terminal protocol","Ordinary resolution may exceed the remaining time. Agree a concise procedure with the table; the clock cannot choose an outcome.","terminal");
  if(!canStart(st,x.e.id,now)){
   const shorter=profiles(x.e).filter(p=>p.minutes<selectedProfile(st,x.e).minutes).sort((a,b)=>b.minutes-a.minutes).find(p=>canStart({...st,profiles:{...st.profiles,[x.e.id]:p.id}},x.e.id,now));
   if(shorter)return response("warn","A shorter profile fits","Review the authored shorter procedure before starting this optional unit.","profile",shorter.id);
   return response("normal","Choose an eligible unit","This unit is resolved, locked or outside its available budget. Review the story navigator or next eligible encounter.","next");
  }
  if(x.b.kind==="elastic"&&slack!==undefined&&slack<=300)return response("warn","Consider converging","The estimated flexibility is low. Avoid introducing optional material unless it serves a meaningful player objective.","route");
  return response("normal","Present the situation","Describe the situation and stakes, then start when the table is ready.","start");
 }
 if(t.rem<=0||slack!==undefined&&slack<0)return response("urgent","Consult the terminal protocol","Preserve established facts, commitments and player participation. Use an agreed abbreviated procedure only if needed.","terminal");
 if(localFacts.length&&x.b.kind==="finale")return response("warn","Check essential information","Disclose relevant baseline information before adjudicating the final choice. Do not grant unearned advantages.","facts");
 if(stage==="ready")return response("normal","Record the actual outcome","Confirm what happened and its consequences. No outcome is selected for you.","outcome");
 const left=Math.min(t.current,groupLeft(st,x,now),x.b.kind==="elastic"?t.elastic:Infinity);
 if(left<=0||left<=120||slack!==undefined&&slack<=300)return response("urgent","Bring the current decision to resolution","Invite a decisive player intention; consult the authored bounded procedure and preserve earned consequences.","bounded");
 const shorter=profiles(x.e).filter(p=>p.minutes<selectedProfile(st,x.e).minutes).sort((a,b)=>b.minutes-a.minutes)[0];
 if((left<=300||slack!==undefined&&slack<=900)&&shorter&&stage!=="resolving")return response("warn","Consider the shorter procedure","Review the authored profile. Shortening the procedure does not erase elapsed time or established state.","profile",shorter.id);
 if(stage==="resolving")return response("normal","Adjudicate the chosen approach","Apply the agreed rules and established consequences; record the result when the table is ready.","outcome");
 if(stage==="approach")return response("normal","Invite a decisive action","Clarify the stakes and let the players commit to their chosen approach.");
 return response("normal","Explore the situation","Deliver relevant information, invite approaches and follow demonstrated player interests.");
}
