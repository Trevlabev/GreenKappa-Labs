"use strict";
(()=>{
 const R=FiniteResearch,S=FiniteStudio,el=id=>document.getElementById(id);
 const N=(tag,text="",cls="")=>{const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n};
 const B=(text,fn)=>{const b=N("button",text);b.type="button";b.onclick=fn;return b};
 const options=(values,labels={})=>values.map(v=>{const n=N("option",labels[v]||v);n.value=v;return n});
 const select=(values,value,labels)=>{const s=N("select");s.append(...options(values,labels));s.value=value;return s};
 const num=(value,min,max,step=1)=>{const n=N("input");n.type="number";n.min=min;n.max=max;n.step=step;n.value=value??"";return n};
 const val=n=>n.value.trim()===""?null:Number(n.value);
 const field=(root,label,input,id)=>{const l=N("label",label);if(id){input.id=id;l.htmlFor=id}else{input.setAttribute("aria-label",label)}l.append(input);root.append(l);return input};
 const table=(headers,rows)=>{const t=N("table"),head=N("thead"),tr=N("tr");for(const h of headers)tr.append(N("th",h));head.append(tr);t.append(head);const body=N("tbody");for(const row of rows){const tr=N("tr");for(const v of row){const td=N("td");typeof v==="object"?td.append(v):td.textContent=v;tr.append(td)}body.append(tr)}t.append(body);const wrap=N("div","","research-scroll");wrap.append(t);return wrap};
 const status=t=>el("researchStatus").textContent=t;
 const names=Object.fromEntries(flatten(lastTrain).map(x=>[x.e.id,x.e.title]));
 let draft=null,fields={},ratingRows=[],timingRows=[];
 const labels={printed:"Printed FINITE",director:"Director-assisted FINITE",control:"Conventional comparison (exploratory)",unknown:"Unknown / not recorded","earlier-or-unknown":"Earlier / unknown edition"};
 function selectView(view){el("researchPane").hidden=view!=="research";el("archivePane").hidden=view==="research";el("researchTab").setAttribute("aria-pressed",String(view==="research"));el("archiveTab").setAttribute("aria-pressed",String(view!=="research"));if(view==="research")render()}
 function readDraft(){if(!draft)return;for(const [k,input] of Object.entries(fields)){draft[k]=input.type==="checkbox"?input.checked:input.type==="number"?val(input):input.value}
 draft.ratings=ratingRows.map(row=>Object.fromEntries(R.metrics.map((k,i)=>[k,val(row[i])]))).filter(r=>R.metrics.some(k=>r[k]!==null));
 draft.timing=timingRows.map(({unit,inputs})=>({unit,status:inputs[0].value,profile:inputs[1].value,planned:val(inputs[2]),actual:val(inputs[3]),change:inputs[4].value}));}
 function buildResponses(){const party=Number(fields.party.value);if(!Number.isInteger(party)||party<1||party>12){status("Party size must be 1–12.");return}const old=ratingRows.map(row=>row.map(val));if(old.slice(party).some(row=>row.some(v=>v!==null))&&!confirm("Reducing party size will discard these unsaved response rows. Continue?")){fields.party.value=ratingRows.length;return}ratingRows=Array.from({length:party},(_,i)=>R.metrics.map((k,j)=>{const n=num(old[i]?.[j]??draft.ratings[i]?.[k]??null,1,5);n.setAttribute("aria-label","Player "+(i+1)+" "+k);return n}));el("researchRatings").replaceChildren(table(["Anonymous player","Agency","Story","Ending","Pressure"],ratingRows.map((r,i)=>["P"+(i+1),...r])))}
 function open(r){draft=JSON.parse(JSON.stringify(r));selectView("research");const root=el("researchFields");root.replaceChildren();fields={};ratingRows=[];timingRows=[];
 const add=(k,label,input)=>fields[k]=field(root,label,input,"research-"+k);
 add("condition","Study condition",select(R.conditions,r.condition,labels));fields.condition.disabled=!!r.archiveId;
 add("edition","Manuscript edition",select(R.editions,r.edition,labels));
 add("party","Actual players",num(r.party,1,12));fields.party.onchange=buildResponses;
 add("planned","Agreed session budget (min)",num(r.planned,30,720));
 add("elapsed","Actual wall time incl. breaks (min)",num(r.elapsed,0,1440,.1));
 add("interruptions","Interrupted minutes (optional)",num(r.interruptions,0,1440,.1));
 add("closure","Meaningful closure achieved?",select(R.statuses,r.closure,labels));
 add("emergency","Terminal procedure actually used?",select(R.statuses,r.emergency,labels));
 add("infoFailure","Essential information unavailable when needed?",select(R.statuses,r.infoFailure,labels));
 add("participation","Players offered meaningful participation (count)",num(r.participation,0,12));
 add("workload","GM workload (1 low – 5 high)",num(r.workload,1,5));
 add("rules","Resolution rules",select(["unknown","fallback-d6","established-system"],r.rules,labels));
 add("gmFamiliarity","GM familiarity with method",select(R.familiarity,r.gmFamiliarity,labels));
 add("playerFamiliarity","Group familiarity with adventure",select(R.familiarity,r.playerFamiliarity,labels));
 for(const [k,label] of [["human","This was an actual human playtest, not a simulation or browser test."],["consent","Participants agreed to retention of these anonymous observations; no names or private narrative notes entered."]]){const c=N("input");c.type="checkbox";c.checked=r[k];add(k,label,c)}
 el("researchClock").textContent=r.clockSeconds===null?"Printed/manual record: enter actual wall time.":"Archive clock: "+(r.clockSeconds/60).toFixed(1)+"m. Confirm actual wall time separately, including pauses and breaks.";
 buildResponses();const rows=R.units.map(unit=>{const v=r.timing.find(t=>t.unit===unit)||{status:"unknown",profile:"unknown",planned:null,actual:null,change:"unknown"};const inputs=[select(R.unitStatuses,v.status),select(R.profiles,v.profile),num(v.planned,1,720,.1),num(v.actual,0,1440,.1),select(R.changes,v.change)];inputs.forEach((input,i)=>input.setAttribute("aria-label",names[unit]+" "+["status","profile","planned minutes","actual minutes","change"][i]));inputs[0].onchange=()=>{if(inputs[0].value==="omitted")inputs[3].value=""};inputs[1].onchange=()=>{const p=flatten(lastTrain).find(x=>x.e.id===unit).e.profiles.find(p=>p.id===inputs[1].value);inputs[2].value=p?.minutes??""};timingRows.push({unit,inputs});return [names[unit],...inputs]});
 el("researchTiming").replaceChildren(table(["Unit","Status","Profile","Planned min","Actual min","Intervention"],rows));el("researchForm").hidden=false;el("researchForm").scrollIntoView({block:"start"});status("Blank ratings and unknown observations are retained as missing, not zero.");
 }
 function discard(){if(draft&&!confirm("Discard unsaved research form changes?"))return false;draft=null;el("researchForm").hidden=true;return true}
 function render(){try{const rows=R.read(),list=el("researchRecords");list.replaceChildren();if(!rows.length)list.append(N("p","No human playtest records yet. Browser tests and sample data are not research evidence.","muted"));
 for(const r of rows){const box=N("article","","card");box.append(N("h3",labels[r.condition]),N("p",r.edition+" · "+r.party+" players · "+(r.elapsed===null?"wall time unknown":r.elapsed+" min")+" · closure "+r.closure,"muted"),B("Edit record",()=>{if(discard())open(r)}),B("Delete",()=>{if(confirm("Delete this local research record?")){R.remove(r.id);if(draft?.id===r.id){draft=null;el("researchForm").hidden=true}render()}}));list.append(box)}
 const a=el("researchAnalytics");a.replaceChildren();const groups=new Map();for(const r of rows){const k=r.condition+" / "+r.edition;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)}if(!groups.size)a.append(N("p","No observed results. Add a real session to begin.","muted"));
 for(const [k,rs] of groups){const z=R.summarize(rs),c=N("section","","card");c.append(N("h3",k),N("p",z.n+" sessions · "+z.responses+"/"+z.expected+" participant response rows"),N("p","Confirmed on-time meaningful closure: "+z.completion.yes+"/"+z.n+" ("+(100*z.completionRate).toFixed(1)+"%) · "+z.completion.no+" no · "+z.completion.unknown+" unknown"),N("p","Terminal use: "+z.emergency.yes+" yes / "+z.emergency.no+" no / "+z.emergency.unknown+" unknown"),N("p","Information failures: "+z.infoFailure.yes+" yes / "+z.infoFailure.no+" no / "+z.infoFailure.unknown+" unknown"),N("p","All-player participation: "+z.participation.all+"/"+z.participation.known+" known sessions"),table(["Measure","Mean (1–5)","Responses"],[...R.metrics.map(m=>[m,z.ratings[m].mean?.toFixed(2)??"—",String(z.ratings[m].n)]),["GM workload",z.workload.mean?.toFixed(2)??"—",String(z.workload.n)]]),N("p","Compression: "+z.changes.compressed+" · expansion: "+z.changes.expanded+" · interruption: "+z.changes.interrupted+" · omitted: "+z.omitted),N("h4","Resolved encounter durations"),table(["Unit","Profile","n","Planned","Actual","Overruns"],z.timing.map(t=>[names[t.unit],t.profile,String(t.n),t.planned.toFixed(1),t.actual.toFixed(1),String(t.overruns)])));a.append(c)}
 }catch(e){status(e.message)}}
 el("researchTab").onclick=()=>selectView("research");el("archiveTab").onclick=()=>selectView("archive");
 el("researchNew").onclick=()=>{if(discard())open(R.blank(S.id()))};
 el("researchCancel").onclick=()=>discard();
 el("researchSave").onclick=()=>{try{readDraft();const r=R.save(draft);draft=null;el("researchForm").hidden=true;render();status("Human research record saved locally.")}catch(e){status(e.message)}};
 el("researchExport").onclick=()=>{try{S.download("finite-001-research.json",R.exportData(R.read()))}catch(e){status(e.message)}};
 el("researchImport").onchange=async e=>{try{const f=e.target.files?.[0];if(!f)return;if(f.size>2*1024*1024)throw Error("Dataset exceeds 2 MB.");const packet=S.parse(await f.text());if(!confirm("Import anonymous human research records? Existing IDs are retained."))return;const z=R.merge(packet);render();status(z.added+" added; "+z.skipped+" duplicate IDs skipped.")}catch(e){status(e.message)}finally{e.target.value=""}};
 window.FiniteResearchUI={fromArchive:r=>{try{const prior=R.read().find(x=>x.archiveId===r.id);if(discard())open(prior||R.fromArchive(r,S.id(),lastTrain))}catch(e){status(e.message)}}};
})();
