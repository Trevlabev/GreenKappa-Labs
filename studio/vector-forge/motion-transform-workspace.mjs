// Transform is a sibling workspace in Motion Studio, with a separate two-source plan.
import {openMotionPackage} from "./motion-preview.mjs";
import {motionTargetLabels} from "./motion-workspace.mjs";
import {MOTION_MAX_BYTES} from "./motion-export.mjs";
import {validateTransformPlan,suggestTransformCorrespondence,applyTransformCorrespondence} from "./motion-transform.mjs";
import {compileTransformRenderer,registeredBounds,containFit,TRANSFORM_DECODE_BUDGET} from "./motion-transform-render.mjs";
import {exportMotionAnimation,verifyExport} from "./motion-frame-export.mjs";
const $=id=>document.getElementById(id);
export function mountTransformWorkspace({currentFile=()=>null}={}){
 const stage=$("transform-preview"),panel=$("workspace-transform"),canvas=$("transform-canvas");
 let sessions=[null,null],layerLabels=[new Map(),new Map()],names=["",""],plan=null,renderer=null,busy=false,raf=0,abort=null,dirty=false,selected=null,selectedEvent=null,url=null,previous=null,correspondence=null;
 const status=(msg,error=false)=>{$("transform-status").textContent=msg;$("transform-status").dataset.error=String(error);};
 const controls=()=>{for(const el of panel.querySelectorAll("input,button,select"))if(el.id!=="transform-cancel")el.disabled=busy;
  for(const el of panel.querySelectorAll(".transform-layer input")){const side=el.closest("#transform-target-layers")?"target":"source",key=side+"Ids";el.disabled=busy||(plan?.clips||[]).some(c=>c.id!==selected&&c[key].includes(el.value))||(plan?.events||[]).some(e=>e.side===side&&e.layerId===el.value);}
  for(const el of panel.querySelectorAll("[data-event-layer]")){const side=$("transform-event-side").value;el.disabled=busy||(plan?.clips||[]).some(c=>c[side+"Ids"].includes(el.value))||(plan?.events||[]).some(e=>e.side===side&&e.layerId===el.value&&e.id!==selectedEvent);}
  for(const el of stage.querySelectorAll("#transform-timeline button"))el.disabled=busy||!renderer;
  const ready=sessions.every(Boolean);for(const id of ["transform-add","transform-open-plan"])$(id).disabled=busy||!ready;
  $("transform-vector-frame").disabled=busy||!renderer?.nativeCount;
  for(const id of ["transform-save","transform-export","transform-play","transform-scrub","transform-undo"])$(id).disabled=busy||(id==="transform-undo"?!previous:!renderer);
  for(const id of ["transform-event-add","transform-event-side","transform-event-new","transform-duration-apply"])$(id).disabled=busy||!renderer;
  $("transform-current").disabled=busy||!currentFile();$("transform-correspondence-review").disabled=busy||!ready;$("transform-correspondence-all").disabled=busy||!correspondence||!correspondence.candidates.length||correspondence.candidates.length>correspondence.remaining;$("transform-correspondence-apply").disabled=busy||!correspondence||!$("transform-correspondence-list").querySelector("input:checked")||$("transform-correspondence-list").querySelectorAll("input:checked").length>correspondence.remaining;$("transform-cancel").hidden=!abort;
 };
 function stop(){if(raf)cancelAnimationFrame(raf);raf=0;$("transform-play").textContent="Play";}
 function clearOutput(){if(url)URL.revokeObjectURL(url);url=null;$("transform-download").hidden=true;$("transform-download").removeAttribute("href");}
 function paint(ms){if(!renderer)return;renderer.render(canvas,ms);$("transform-scrub").value=String(ms);$("transform-time").textContent=(ms/1000).toFixed(2)+" / "+(plan.durationMs/1000).toFixed(2)+" s";$("transform-timeline").style.setProperty("--transform-playhead",100*ms/plan.durationMs+"%");}
 function empty(){
  const loaded=sessions.map((s,i)=>({s,i})).filter(x=>x.s);canvas.width=720;canvas.height=420;
  const ctx=canvas.getContext("2d");ctx.clearRect(0,0,canvas.width,canvas.height);
  const slot=canvas.width/Math.max(1,loaded.length);
  for(const [index,{s}] of loaded.entries()){const scene=s.initial(),ids=scene.objects.filter(o=>o.kind==="layer").map(o=>o.id),fit=containFit(scene.source,slot-16,canvas.height-16);
   ctx.save();ctx.setTransform(fit.scale,0,0,fit.scale,index*slot+8+fit.x,8+fit.y);s.drawRegistered(ctx,ids);ctx.restore();}
  $("transform-time").textContent=loaded.length===2?"Source (left) · Destination (right) · Add a mapping":loaded.length?"Registered artwork · Add the other artwork":"Add a component mapping";$("transform-timeline").replaceChildren();}

 function thumbnail(session,ids,width,height){
  const thumb=document.createElement("canvas");thumb.width=width;thumb.height=height;thumb.setAttribute("aria-hidden","true");
  const ctx=thumb.getContext("2d"),b=registeredBounds(session.initial(),ids),f=containFit(b,width-8,height-8);
  ctx.setTransform(f.scale,0,0,f.scale,4+f.x-b.x*f.scale,4+f.y-b.y*f.scale);session.drawRegistered(ctx,ids);
  return thumb;
 }
 function drawArtworkSummary(side){
  const host=$(side?"transform-target-summary":"transform-source-summary");host.replaceChildren();
  const session=sessions[side];if(!session)return;const s=session.initial(),ids=s.objects.filter(o=>o.kind==="layer").map(o=>o.id),thumb=document.createElement("canvas");
  thumb.width=240;thumb.height=Math.max(48,Math.round(240*s.source.height/Math.max(s.source.width,s.source.height)));thumb.setAttribute("aria-label",side?"Destination artwork preview":"Source artwork preview");
  session.renderer(s).render(thumb,0);host.append(thumb);
 }
 function renderTimeline(){
  const host=$("transform-timeline");host.replaceChildren();if(!renderer||!plan)return;
  const rows=[...plan.clips.map(c=>({label:c.id,kind:"morph",start:c.startMs,end:c.endMs})),...(plan.events||[]).map(e=>({label:(e.side==="source"?"Exit: ":"Reveal: ")+layerName(e.side,e.layerId),kind:e.side,start:e.startMs,end:e.endMs}))];
  for(const r of rows.sort((a,b)=>a.start-b.start||a.end-b.end)){
   const row=document.createElement("div"),label=document.createElement("span"),track=document.createElement("div"),bar=document.createElement("button");row.className="transform-time-row";label.textContent=r.label;label.title=r.label;track.className="transform-time-track";bar.type="button";bar.className="transform-time-bar "+r.kind;bar.style.left=100*r.start/plan.durationMs+"%";bar.style.width=100*(r.end-r.start)/plan.durationMs+"%";bar.title=r.label+" · "+r.start/1000+"–"+r.end/1000+" s";bar.setAttribute("aria-label",bar.title);bar.onclick=()=>{if(busy)return;stop();paint(r.start);};track.append(bar);row.append(label,track);host.append(row);
  }
 }
 function layerName(side,id){return layerLabels[side==="source"?0:1].get(id)||id;}
 function eventLists(){
  const side=$("transform-event-side").value,session=sessions[side==="source"?0:1],host=$("transform-event-layers"),list=$("transform-events");host.replaceChildren();list.replaceChildren();
  const current=(plan?.events||[]).find(e=>e.id===selectedEvent);
  if(session)for(const o of session.initial().objects.filter(o=>o.kind==="layer")){
   const label=document.createElement("label"),input=document.createElement("input");label.className="transform-event-layer";input.type="checkbox";input.dataset.eventLayer="1";input.value=o.id;input.checked=current?.side===side&&current.layerId===o.id;
   label.append(input,document.createTextNode(layerName(side,o.id)));host.append(label);
  }
  for(const e of plan?.events||[]){
   const row=document.createElement("div"),edit=document.createElement("button"),del=document.createElement("button");row.className="pair";edit.type=del.type="button";
   edit.textContent=(e.side==="source"?"Exit: ":"Reveal: ")+layerName(e.side,e.layerId)+" · "+e.startMs/1000+"–"+e.endMs/1000+"s";edit.setAttribute("aria-pressed",String(selectedEvent===e.id));del.textContent="Remove";
   edit.onclick=()=>{selectedEvent=e.id;for(const [id,v] of Object.entries({"transform-event-side":e.side,"transform-event-start":e.startMs/1000,"transform-event-length":(e.endMs-e.startMs)/1000,"transform-event-stagger":0,"transform-event-effect":e.effect,"transform-event-x":e.offset[0],"transform-event-y":e.offset[1],"transform-event-ease":e.ease}))$(id).value=String(v);eventLists();controls();};
   del.onclick=()=>{try{install({...plan,events:plan.events.filter(x=>x.id!==e.id)});}catch(err){status(err.message,true);}};
   row.append(edit,del);list.append(row);
  }
  $("transform-event-add").textContent=selectedEvent?"Update event":"Add staggered events";
 }
 function lists(){
  for(let side=0;side<2;side++){
   const host=$(side?"transform-target-layers":"transform-source-layers");host.replaceChildren();
   if(!sessions[side])continue;
   const key=side?"targetIds":"sourceIds",used=new Set((plan?.clips||[]).filter(c=>c.id!==selected).flatMap(c=>c[key]));
   const chosen=new Set(plan?.clips.find(c=>c.id===selected)?.[key]||[]);
   for(const o of sessions[side].initial().objects.filter(o=>o.kind==="layer")){
    const label=document.createElement("label"),input=document.createElement("input");label.className="transform-layer";input.type="checkbox";input.value=o.id;input.checked=chosen.has(o.id);input.disabled=busy||used.has(o.id);
    const thumb=thumbnail(sessions[side],[o.id],48,48);label.append(input,thumb,document.createTextNode(layerLabels[side].get(o.id)||o.id));host.append(label);
   }
  }
  const list=$("transform-mappings");list.replaceChildren();
  for(const c of plan?.clips||[]){
   const row=document.createElement("div"),edit=document.createElement("button"),del=document.createElement("button");row.className="pair";edit.type=del.type="button";
   edit.textContent=c.id+" · "+c.sourceIds.length+"→"+c.targetIds.length+" · "+(c.startMs/1000)+"–"+(c.endMs/1000)+"s · "+(renderer?.mappingModes?.[c.id]||c.interpolation||"raster");edit.setAttribute("aria-pressed",String(selected===c.id));del.textContent="Remove";
   edit.onclick=()=>{selected=c.id;for(const [id,v] of Object.entries({"transform-start":c.startMs/1000,"transform-end":c.endMs/1000,"transform-arc-x":c.arc[0],"transform-arc-y":c.arc[1],"transform-rotation":c.rotation,"transform-ease":c.ease,"transform-interpolation":c.interpolation||"raster"}))$(id).value=String(v);lists();};
   del.onclick=()=>{try{const next={...plan,clips:plan.clips.filter(x=>x.id!==c.id)};if(next.clips.length)install(next);else{if((plan.events||[]).length)throw Error("Remove reveal/exit events before deleting the last mapping.");clearCorrespondence();stop();previous=structuredClone(plan);renderer?.dispose();renderer=null;plan=next;dirty=true;selected=null;clearOutput();empty();lists();controls();status("Mapping removed.");}}catch(e){status(e.message,true);}};
   row.append(edit,del);list.append(row);
  }
  $("transform-add").textContent=selected?"Update mapping":"Add mapping";$("transform-source-name").textContent=names[0]||"No source";$("transform-target-name").textContent=names[1]||"No destination";
  eventLists();renderTimeline();controls();
 }
 function clearCorrespondence(){correspondence=null;$("transform-correspondence").hidden=true;$("transform-correspondence-list").replaceChildren();$("transform-correspondence-apply").disabled=true;}
 function findCorrespondence(){return suggestTransformCorrespondence(sessions[0].initial(),sessions[1].initial(),sessions[0].sourceFamilies(),sessions[1].sourceFamilies(),plan);}
 $("transform-correspondence-review").onclick=()=>{
  try{clearCorrespondence();correspondence=findCorrespondence();const review=correspondence,host=$("transform-correspondence-list");$("transform-correspondence").hidden=false;
   $("transform-correspondence-status").textContent=review.candidates.length+" reviewable registered matches · "+review.remaining+" mapping slots · "+review.unmatchedSource+" source and "+review.unmatchedTarget+" destination unmatched. Select only intended pairs.";
   for(const c of review.candidates){const label=document.createElement("label"),input=document.createElement("input"),name=document.createElement("span"),detail=document.createElement("small");label.className="transform-correspondence-row";input.type="checkbox";input.value=c.key;name.textContent=c.name+(c.targetName!==c.name?" → "+c.targetName:"");detail.textContent=c.mode==="whole-object"?c.region+" · "+c.sourceIds.length+" → "+c.targetIds.length+" parts":c.region;name.append(detail);const art=document.createElement("span");art.className="transform-correspondence-thumbs";art.append(thumbnail(sessions[0],c.sourceIds,42,42),document.createTextNode(" → "),thumbnail(sessions[1],c.targetIds,42,42));label.append(input,name,art);host.append(label);input.onchange=controls;}
   $("transform-correspondence-all").disabled=review.candidates.length>review.remaining||!review.candidates.length;controls();
  }catch(e){status(e.message,true);}
 };
 $("transform-correspondence-all").onclick=()=>{if(!correspondence||correspondence.candidates.length>correspondence.remaining)return;for(const el of $("transform-correspondence-list").querySelectorAll("input"))el.checked=true;controls();};
 $("transform-correspondence-clear").onclick=()=>{for(const el of $("transform-correspondence-list").querySelectorAll("input"))el.checked=false;controls();};
 $("transform-correspondence-apply").onclick=()=>{
  try{if(!correspondence)throw Error("Review exact matches first.");const current=findCorrespondence();if(JSON.stringify(current)!==JSON.stringify(correspondence))throw Error("Correspondence changed; review again.");
   const keys=[...$("transform-correspondence-list").querySelectorAll("input:checked")].map(e=>e.value),ms=id=>Math.round(Number($(id).value)*1000);
   install(applyTransformCorrespondence(plan,sessions[0].initial(),sessions[1].initial(),current,keys,{durationMs:ms("transform-duration"),startMs:ms("transform-start"),endMs:ms("transform-end")}));
  }catch(e){status(e.message,true);}
 };
 function install(raw,{remember=true,clean=false}={}){
  const next=validateTransformPlan(raw,sessions[0].initial(),sessions[1].initial());
  const candidate=compileTransformRenderer(next,...sessions);
  clearCorrespondence();stop();if(remember)previous=plan?structuredClone(plan):{...next,clips:[]};renderer?.dispose();renderer=candidate;plan=next;dirty=!clean;selected=null;selectedEvent=null;clearOutput();
  const scale=Math.min(1,720/Math.max(renderer.width,renderer.height));canvas.width=Math.max(1,Math.round(renderer.width*scale));canvas.height=Math.max(1,Math.round(renderer.height*scale));
  $("transform-duration").value=String(plan.durationMs/1000);$("transform-scrub").max=String(plan.durationMs);paint(0);lists();status(plan.clips.length+" mapping(s) ready. "+(plan.events||[]).length+" reveal/exit event(s). "+renderer.nativeCount+" native editable path mapping(s), "+(plan.clips.length-renderer.nativeCount)+" raster silhouette mapping(s). Scrub or play to review.");
 }
 async function load(side,file){
  if(!file||busy)return;
  if(dirty&&!confirm("Replace Transform artwork and discard its unsaved mapping plan?"))return;
  stop();busy=true;controls();let candidate;
  try{
   if(file.size>MOTION_MAX_BYTES)throw Error("Artwork ZIP exceeds import budget.");
   const budget=TRANSFORM_DECODE_BUDGET-(sessions[1-side]?.decodedPixels||0);
   candidate=await openMotionPackage(new Uint8Array(await file.arrayBuffer()),{maxDecodePixels:budget});
   clearCorrespondence();renderer?.dispose();renderer=null;plan=null;previous=null;selected=null;selectedEvent=null;dirty=false;clearOutput();sessions[side]?.dispose();sessions[side]=candidate;layerLabels[side]=motionTargetLabels(candidate.initial().objects);candidate=null;names[side]=file.name;drawArtworkSummary(side);empty();status("Artwork verified. Select source and destination component groups.");
  }catch(e){status(e.message,true);}finally{candidate?.dispose();busy=false;lists();}
 }
 $("transform-source-file").onchange=e=>{const f=e.target.files[0];e.target.value="";load(0,f);};
 $("transform-target-file").onchange=e=>{const f=e.target.files[0];e.target.value="";load(1,f);};
 $("transform-current").onclick=()=>load(0,currentFile());
 $("transform-new").onclick=()=>{selected=null;$("transform-interpolation").value="raster";lists();};
 $("transform-add").onclick=()=>{
  try{
   const ids=side=>[...$(side?"transform-target-layers":"transform-source-layers").querySelectorAll("input:checked")].map(e=>e.value);
   const ms=id=>Math.round(Number($(id).value)*1000),durationMs=ms("transform-duration");
   const prior=plan?.clips||[];let id=selected||"morph-"+(prior.length+1);while(!selected&&prior.some(c=>c.id===id))id+="x";
   const mode=$("transform-interpolation").value,version=plan?.version===3||mode!=="raster"?3:plan?.version||1;
   const clip={id,sourceIds:ids(0),targetIds:ids(1),startMs:ms("transform-start"),endMs:ms("transform-end"),ease:$("transform-ease").value,arc:[Number($("transform-arc-x").value),Number($("transform-arc-y").value)],rotation:Number($("transform-rotation").value),...(version===3?{interpolation:mode}:{})};
   const clips=(selected?prior.map(c=>c.id===selected?clip:c):[...prior,clip]).map(c=>version===3?{...c,interpolation:c.interpolation||"raster"}:c);
   install({format:"inklith.motion-transform",version,source:sessions[0].initial().source,target:sessions[1].initial().source,durationMs,fps:30,clips,...(version>=2?{events:plan?.events||[]}: {})});
  }catch(e){status(e.message,true);}
 };
 $("transform-event-side").onchange=()=>{selectedEvent=null;eventLists();controls();};
 $("transform-event-new").onclick=()=>{selectedEvent=null;eventLists();controls();};
 $("transform-duration-apply").onclick=()=>{try{if(!plan||!renderer)return;install({...plan,durationMs:Math.round(Number($("transform-duration").value)*1000)});}catch(e){status(e.message,true);}};
 $("transform-event-add").onclick=()=>{
  if(!plan||!renderer||busy)return;
  try{
   const side=$("transform-event-side").value,ids=[...$("transform-event-layers").querySelectorAll("input:checked:not(:disabled)")].map(e=>e.value);
   if(!ids.length||(selectedEvent&&ids.length!==1))throw Error("Select available layers (one layer when editing).");
   const ms=id=>Math.round(Number($(id).value)*1000),start=ms("transform-event-start"),length=ms("transform-event-length"),stagger=ms("transform-event-stagger");
   if(!Number.isInteger(stagger)||stagger<0||stagger>30000)throw Error("Invalid stagger.");
   const events=(plan.events||[]).filter(e=>e.id!==selectedEvent),reserved=new Set([...plan.clips,...events].map(e=>e.id));
   ids.forEach((layerId,i)=>{let id=selectedEvent||"event-"+(events.length+1);while(!selectedEvent&&reserved.has(id))id+="x";reserved.add(id);const startMs=start+i*stagger;events.push({id,side,layerId,startMs,endMs:startMs+length,effect:$("transform-event-effect").value,ease:$("transform-event-ease").value,offset:[Number($("transform-event-x").value),Number($("transform-event-y").value)]});});
   install({...plan,version:plan.version===3?3:2,events});
  }catch(e){status(e.message,true);}
 };
 $("transform-undo").onclick=()=>{if(!previous)return;try{const next=previous;if(!next.clips.length){clearCorrespondence();stop();previous=plan?structuredClone(plan):null;plan=next;selected=null;selectedEvent=null;renderer?.dispose();renderer=null;dirty=true;clearOutput();empty();lists();status("Mapping edit undone. Restore again to recover the last mapping.");}else install(next);}catch(e){status(e.message,true);}};
 $("transform-open-plan").onchange=async e=>{
  const f=e.target.files[0];e.target.value="";if(!f||busy)return;
  if(dirty&&!confirm("Replace unsaved Transform mappings?"))return;
  stop();busy=true;controls();
  try{if(f.size>2000000)throw Error("Plan exceeds byte budget.");install(JSON.parse(await f.text()),{remember:false,clean:true});previous=null;}
  catch(err){status(err.message,true);}finally{busy=false;controls();}
 };
 $("transform-save").onclick=()=>{if(!plan||!renderer)return;const u=URL.createObjectURL(new Blob([JSON.stringify(plan,null,2)],{type:"application/json"})),a=document.createElement("a");a.href=u;a.download="artwork.motion-transform.json";a.click();setTimeout(()=>URL.revokeObjectURL(u),60000);dirty=false;status("Plan saved. Keep both original artwork ZIPs.");};
 $("transform-scrub").oninput=()=>{if(busy)return;stop();try{paint(Number($("transform-scrub").value));}catch(e){status(e.message,true);}};
 $("transform-play").onclick=()=>{if(!renderer||busy)return;if(raf){stop();return;}let from=Number($("transform-scrub").value);if(from>=plan.durationMs)from=0;const start=performance.now();$("transform-play").textContent="Pause";
  const tick=now=>{raf=0;try{const t=Math.min(plan.durationMs,from+now-start);paint(t);if(t<plan.durationMs&&!stage.hidden)raf=requestAnimationFrame(tick);else stop();}catch(e){stop();status(e.message,true);}};raf=requestAnimationFrame(tick);
 };
 $("transform-vector-frame").onclick=()=>{try{const frame=renderer.editableFrame(Number($("transform-scrub").value)),u=URL.createObjectURL(new Blob([frame.svg],{type:"image/svg+xml"})),a=document.createElement("a");a.href=u;a.download="editable-matched-contours.svg";a.click();setTimeout(()=>URL.revokeObjectURL(u),60000);status(frame.count+" native matched path(s) exported as editable SVG. Other raster mappings and unmapped artwork are intentionally excluded.");}catch(e){status(e.message,true);}};
 $("transform-export").onclick=async()=>{
  if(!renderer||busy)return;stop();busy=true;abort=new AbortController();clearOutput();controls();
  try{
   const options={width:renderer.width,height:renderer.height,durationMs:plan.durationMs,format:$("transform-format").value,edge:Number($("transform-size").value),fps:30,background:$("transform-background").value,signal:abort.signal,onProgress:p=>status("Rendering "+Math.round(p*100)+"%…")};
   const result=await exportMotionAnimation(renderer,options);const verification=await verifyExport(result,renderer,plan.durationMs,options.background,abort.signal);
   url=URL.createObjectURL(result.blob);const link=$("transform-download");link.href=url;link.download="artwork-transform."+result.extension;link.hidden=false;status(verification.message);
  }catch(e){status("Export failed: "+e.message,true);}finally{abort=null;busy=false;lists();}
 };
 $("transform-cancel").onclick=()=>abort?.abort();
 document.addEventListener("motion-workspace-change",()=>{if(stage.hidden)stop();controls();});
 window.addEventListener("beforeunload",e=>{if(dirty){e.preventDefault();e.returnValue="";}});
 lists();empty();return {refresh:controls};
}
