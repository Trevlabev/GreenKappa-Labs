import {mountGeometryMotionLibrary} from "./geometry-motion-library.mjs";
import {apply,inverse,multiply} from "./transform-tools.mjs";
import {proposeSemanticArticulation,applySemanticArticulation} from "./semantic-articulation.mjs";
import {makeMotionRig,applyMotionRig} from "./motion-rig.mjs";
import {motionProjectIdentity,writeProjectMotion,projectMotionKey} from "./motion-project-store.mjs";
import {readMotionZip} from "./motion-preview.mjs";
import {openMotionPackage,readMotionSidecar,writeMotionSidecar} from "./motion-preview.mjs";
import {MOTION_MAX_BYTES} from "./motion-export.mjs";
import {PRESETS,presetChannels,presetScene} from "./motion-presets.mjs";
import {CHANNELS,LIMITS,compileMotion,createMotionHistory,createPlaybackClock} from "./motion-scene.mjs";
import {receiveMotionHandoff} from "./motion-handoff.mjs";
import {videoFormat} from "./motion-video.mjs";
import {exportMotionAnimation,verifyExport,inspectExportMotion} from "./motion-frame-export.mjs";
import {retimeMotion} from "./motion-presets.mjs";
import {BLOCK_EFFECTS,blockEffect,ownedTrackIds,PERSONALITIES,effectCategory} from "./motion-language.mjs";
import {RECIPES,RECIPE_MAX_BYTES,validateRecipe,builtinRecipe,captureRecipe,applyRecipe} from "./motion-recipes.mjs";
import {programEdit,programTarget,retimeProgram} from "./motion-program.mjs";
import {detachProgram} from "./motion-scene.mjs";
import {DIRECTOR_LIMITS,prepareDirectorScene,validateDirectorInput,candidateFromDirector,neutralDirectorScene,localMotionOrganization,canOrganizeMotionGroups,prepareOrganizationInput,validateOrganizationProposal,applyMotionOrganization,previewMotionOrganization} from "./motion-director.mjs";
import {approveSourceFamily,ART_ROLES,ART_PIVOTS,analyzeArtwork,artworkAnnotation,setArtworkAnnotation,setLayerPivot} from "./artwork-intelligence.mjs";
import {CAMERA_MOVES,CAMERA_FRAMES,defaultCamera,editCamera,clearCamera,setCameraDepth,cameraFrameDimensions,cameraFrameRect,cameraTransform} from "./motion-camera.mjs";
import {LINK_MODES,setLink,removeLink,linkFamily,familyFollowers} from "./motion-links.mjs";
import {performanceTarget,canvasPoint,gesturePosition,recordPerformance} from "./motion-performance.mjs";
import {routeWaypoints,applyRoute,readRoute} from "./motion-path.mjs";
import {mountMotionWorkspace,motionTargetLabels,mountPreviewBackgrounds} from "./motion-workspace.mjs";
import {mountTransformWorkspace} from "./motion-transform-workspace.mjs";
import {auditRenderedMotion,auditTimes,changedPixels} from "./motion-visibility.mjs";
import {ENTRANCES,MOVEMENTS,EXITS,PACING,compositionPlan,composeMotion} from "./motion-composer.mjs";
import {createDiagnosticCore} from "./diagnostic-core.mjs";
const $=id=>document.getElementById(id),canvas=$("motion-canvas");
const motionDiagnostic=createDiagnosticCore({level:"OFF"}),captureButton=$("motion-diag-capture"),reportButton=$("motion-diag-export"),diagnosticCaptureStatus=$("motion-diag-status");
let captureTimer=null,captureEpoch=0,captureActive=false;
function clearMotionDiagnostic(){
 captureEpoch++;clearTimeout(captureTimer);captureActive=false;motionDiagnostic.configure("OFF");
 captureButton.textContent="Start 5-minute capture";reportButton.disabled=true;diagnosticCaptureStatus.textContent="Off. Report cleared.";
}
captureButton.onclick=()=>{
 if(captureActive){clearMotionDiagnostic();return;}
 motionDiagnostic.configure("OFF");if(!motionDiagnostic.configure("TRACE",{ttlMs:300000}))return;
 captureEpoch++;captureActive=true;captureButton.textContent="Stop and clear";reportButton.disabled=false;diagnosticCaptureStatus.textContent="Capturing local redacted outcomes for five minutes.";
 captureTimer=setTimeout(()=>{diagnosticCaptureStatus.textContent="Capture ended. Download or clear the report.";},300000);
};
reportButton.onclick=async()=>{
 const epoch=captureEpoch;reportButton.disabled=true;
 try{const report=await motionDiagnostic.exportBundle();if(epoch!==captureEpoch)return;
  const url=URL.createObjectURL(new Blob([JSON.stringify(report)],{type:"application/json"})),a=document.createElement("a");
  a.href=url;a.download="INKLITH-motion-local-diagnostics.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }catch{diagnosticCaptureStatus.textContent="Diagnostic report could not be generated.";}finally{if(epoch===captureEpoch)reportButton.disabled=false;}
};
window.addEventListener("pagehide",clearMotionDiagnostic);
const motionTrace=operation=>motionDiagnostic.enabled("TRACE")?motionDiagnostic.begin(operation):null;
const motionFinish=(trace,status,code,metrics)=>{if(trace)motionDiagnostic.finish(trace,{status,code,metrics});};
let projectMotion=null,sourcePackage=null,videoAbort=null,performanceCapture=null,routeDraft=null,exportedAnimation=null;
const workspace=mountMotionWorkspace();
mountPreviewBackgrounds();
let displayLabels=new Map();const targetLabel=o=>displayLabels.get(o.id)||o.name;
const transformWorkspace=mountTransformWorkspace({currentFile:()=>sourcePackage});
let session=null,history=null,scene=null,renderer=null,compiled=null,clock=null,raf=0,busy=false,filename="",saved="",position=0,activeObject="",activeChannel="x";
let selectedBlock=null,loadedRecipe=null,aiPending=null,aiAbort=null,artTarget="";
let orgDraft=null,orgSuggestions=null,orgAbort=null;
const geometryLibrary=mountGeometryMotionLibrary({getIdentity:()=>projectMotion?.identity,download:saveBlob,mayOpen:()=>{if(busy)return false;stop();return true;}});
const controls=["motion-diagnose-playback","motion-test-local","motion-ai-links","motion-ai-paths","motion-ai-camera","route-draw","route-load","perform-target","perform-smooth","perform-arm","spring-weight","spring-damping","link-follower","link-leader","link-mode","link-delay","link-direction","link-apply","link-remove","link-family","camera-frame","camera-move","camera-strength","camera-direction","camera-focus","camera-apply","camera-reset","camera-depth-target","camera-depth","camera-depth-apply","art-target","source-family-apply","art-role","art-policy","art-family","art-use-suggestion","art-save","art-pivot","anchor-x","anchor-y","art-set-pivot","motion-ai-brief","motion-ai-scope","motion-ai-style","motion-ai-image","motion-ai-generate","motion-recipe","apply-recipe","save-recipe","load-recipe","block-personality","block-duplicate","block-preview","block-target","block-effect","block-start","block-length","block-direction","block-repeat","block-strength","block-add","block-update","block-delete","block-deselect","composer-target","compose-in","compose-mid","compose-out","compose-pace","compose-repeat","compose-direction","compose-stagger","compose-apply","save-package","clip-duration","video-background","export-format","export-size","export-fps","export-video","preset-target","preset-strength","clear-motion","toggle-layer","hide-white-fields","save-frame","scene-file","save-scene","start","play","end","loop","scrub","object","channel","key-time","key-value","ease","set-key","delete-key","undo-motion","redo-motion"];
const MARKER_LIMIT=96,KEY_PAGE_SIZE=50;let keyPage=0;
const labels={x:"Position X",y:"Position Y",rotation:"Rotation",scaleX:"Scale X",scaleY:"Scale Y",opacity:"Opacity"};
const notice=(s,error=false)=>{$("motion-notice").textContent=s;$("motion-notice").dataset.error=String(error);};
const serialize=()=>JSON.stringify(scene);
const dirty=()=>!!scene&&serialize()!==saved;
const askReplace=()=>!dirty()||confirm("Discard unsaved motion edits? Your artwork ZIP is unchanged.");
let rigDraft=null,articulationDraft=null;
function availability(){
 for(const b of document.querySelectorAll("#motion-workspaces button"))b.disabled=busy;
 for(const id of controls)$(id).disabled=busy||!session;
 for(const id of ["motion-rig-export","motion-rig-import"])$(id).disabled=busy||!session||!!aiPending;
 if(rigDraft&&(rigDraft.session!==session||rigDraft.before!==scene)){rigDraft=null;$("motion-rig-status").textContent="Scene changed. Review the rig again.";}
 $("motion-rig-apply").disabled=busy||!rigDraft||!!aiPending;
 $("semantic-articulation-propose").disabled=busy||!session||!!aiPending;
 if(articulationDraft&&(articulationDraft.session!==session||articulationDraft.before!==scene)){articulationDraft=null;$("semantic-articulation-list").replaceChildren();$("semantic-articulation-status").textContent="Scene changed. Find structural relationships again.";}
 $("semantic-articulation-apply").disabled=busy||!articulationDraft||!articulationDraft.rows.some(r=>r.pick.checked)||!!aiPending;
 for(const id of ["semantic-articulation-all","semantic-articulation-none"])$(id).disabled=busy||!articulationDraft?.rows.length||!!aiPending;
 organizationAvailability();
 $("export-video").disabled=busy||!session||scene.durationMs<1000||scene.durationMs>30000;
 if(exportedAnimation&&(exportedAnimation.session!==session||exportedAnimation.scene!==serialize()))clearExportResult();
 $("export-download").setAttribute("aria-disabled",String(busy||!exportedAnimation));$("export-share").disabled=busy||!exportedAnimation;
 $("save-package").disabled=busy||!sourcePackage; $("save-project-motion").disabled=busy||!sourcePackage||!projectMotion;
 $("perform-arm").disabled=busy||!session||!$("perform-target").value||scene.durationMs<1000||scene.durationMs>30000;
 $("perform-cancel").hidden=!performanceCapture;
 $("route-draw").disabled=$("perform-arm").disabled;$("route-load").disabled=$("perform-arm").disabled;
 for(const id of ["route-point","route-x","route-y","route-update","route-remove","route-closed","route-apply","route-discard"])$(id).disabled=busy||!routeDraft;
 if(routeDraft&&(routeDraft.session!==session||routeDraft.before!==serialize()||routeDraft.target!==$("perform-target").value))discardRoute("Route draft discarded because the animation or target changed.");
 $("link-apply").disabled=busy||!session||!$("link-leader").value;
 $("link-remove").disabled=busy||!session||!scene?.links?.items.some(l=>l.follower===$("link-follower").value);
 $("link-family").disabled=busy||!session||!familyFollowers(scene,$("link-leader").value).length;
 const directSource=session?.sourceFamily(artTarget);
 $("source-family-apply").disabled=busy||!directSource||artworkAnnotation(scene,artTarget).sourceObjectId===directSource.objectId;
 for(const b of $("link-list").querySelectorAll("button"))b.disabled=busy||!session;
 if(aiPending&&(aiPending.session!==session||aiPending.before!==serialize()))clearMotionProposal("Animation changed; the unaccepted proposal was discarded.");
 $("motion-ai-generate").disabled=busy||!session||!$("motion-ai-brief").value.trim()||scene.durationMs<1000||scene.durationMs>30000;
 if(aiPending)for(const id of ["save-scene","save-frame","export-video"])$(id).disabled=true;
 $("export-pending").hidden=!aiPending;
 $("export-apply-proposal").hidden=!!aiPending?.localTest;
 $("export-apply-proposal").disabled=busy||!aiPending||!!aiPending.localTest;
 $("export-discard-proposal").disabled=busy||!aiPending;
 $("export-source-state").textContent=!scene?"Open artwork first.":aiPending?aiPending.localTest?"Temporary playback test — not exportable.":"Unapplied proposal — apply to export this animation.":scene.tracks.length+" committed tracks · "+(scene.links?.items.length||0)+" relationships · "+(scene.camera?.move||"still")+" camera. The current committed scene is used for export.";
 for(const id of ["motion-ai-accept","motion-ai-discard","motion-ai-view","motion-ai-scrub","motion-ai-adopt-roles","motion-ai-play","motion-ai-restart","proposal-apply-main","proposal-discard-main"])$(id).disabled=busy||!aiPending;
 $("proposal-actions").hidden=!aiPending;$("proposal-apply-main").hidden=!!aiPending?.localTest;
 $("motion-ai-accept").disabled=busy||!aiPending||!!aiPending.localTest;$("proposal-apply-main").disabled=$("motion-ai-accept").disabled;
 $("motion-ai-adopt-roles").disabled=busy||!aiPending||!!aiPending.localTest;
 $("motion-test-local").disabled=busy||!session||scene.durationMs<1000||scene.durationMs>30000;
 $("save-recipe").disabled=busy||!session||!scene?.program?.blocks.some(b=>b.target===recipeTargetId());
 for(const id of ["block-update","block-delete","block-deselect","block-duplicate"])$(id).disabled=busy||!session||!scene?.program?.blocks.some(b=>b.id===selectedBlock);
 for(const b of $("block-lanes").querySelectorAll("button"))b.disabled=busy||!session;
 $("compose-stagger").disabled=busy||!session||$("composer-target").value!=="layers";
 $("package-file").disabled=busy;$("sidecar-label").setAttribute("aria-disabled",String(busy||!session));
 $("motion-file-hint").textContent=session?"Keep the artwork ZIP and motion scene together to resume later.":"Open the artwork ZIP before opening or saving a motion scene.";

 $("undo-motion").disabled=busy||!history?.canUndo;$("redo-motion").disabled=busy||!history?.canRedo;
 $("delete-key").disabled=busy||!currentKey();
 for(const b of $("preset-grid").querySelectorAll("button"))b.disabled=busy||!session;
 $("hide-white-fields").disabled=busy||!session||!scene?.objects.some(o=>session.whiteFields.includes(o.id)&&o.visible);
 $("white-field-notice").hidden=!session?.whiteFields.length;
 const selected=scene?.objects.find(o=>o.id===activeObject);$("toggle-layer").disabled=busy||!selected||selected.kind!=="layer";$("toggle-layer").textContent=selected?.visible?"Hide selected layer":"Show selected layer";$("dirty-state").textContent=dirty()?"Unsaved motion edits":session?"Local motion scene":"Local session";
}
function currentTrack(){return scene?.tracks.find(t=>t.objectId===activeObject&&t.channel===activeChannel);}
function currentKey(){return currentTrack()?.keys.find(k=>k.ms===Math.round(position));}
// Local-only, opt-in diagnostic. Samples the selected renderer and the actual
// displayed canvas independently; no artwork, scene, history or network mutation.
const playbackPanel=document.createElement("div"),playbackStatus=document.createElement("p"),diagnosePlayback=document.createElement("button");
playbackPanel.className="playback-diagnostics";
diagnosePlayback.id="motion-diagnose-playback";diagnosePlayback.type="button";diagnosePlayback.textContent="Diagnose playback";diagnosePlayback.disabled=true;
playbackStatus.id="motion-playback-status";playbackStatus.className="hint";playbackStatus.setAttribute("role","status");playbackStatus.textContent="Open artwork to check playback.";
playbackPanel.append(diagnosePlayback,playbackStatus);$("scrub").after(playbackPanel);
let playbackProbe=null;
function playbackMessage(state,message){playbackStatus.dataset.state=state;playbackStatus.textContent=message;}
function finishPlaybackProbe(state,message){
 const p=playbackProbe;playbackProbe=null;
 if(p){clearInterval(p.watchdog);p.canvas.width=p.canvas.height=1;}
 playbackMessage(state,message);
}
function sampleLivePlayback(now,final=false){
 const p=playbackProbe;if(!p)return;
 p.lastFrame=now;
 if(!final&&now-p.lastSample<p.interval)return;
 p.lastSample=now;
 try{
  p.ctx.clearRect(0,0,128,128);p.ctx.drawImage(canvas,0,0,128,128);
  p.changed=Math.max(p.changed,changedPixels(p.first,p.ctx.getImageData(0,0,128,128).data));
  if(p.changed>=2){finishPlaybackProbe("moving","Playback verified: displayed canvas pixels changed ("+p.changed+" sampled pixels). "+(p.expected?"Source motion was also detected.":"Source sampling did not detect this movement."));return;}
  if(final||now-p.started>=p.duration){finishPlaybackProbe(p.expected?"mismatch":"static",p.expected?"Source frames contain movement, but displayed samples did not change. Inspect the playback/render path.":"No visible motion detected in source or displayed samples. Check keyframes, camera, visibility and covering layers.");}
 }catch(e){finishPlaybackProbe("diagnostic-error","Playback diagnostic unavailable: "+e.message);}
}
function stop(reason){
 const wasPlaying=!!clock?.playing;
 if(raf)cancelAnimationFrame(raf);raf=0;
 if(wasPlaying){position=clock.pause(performance.now());}
 if(playbackProbe)finishPlaybackProbe("interrupted",reason||"Playback diagnostic interrupted before a conclusion.");
 else if(wasPlaying&&playbackStatus.dataset.state==="playing")playbackMessage("paused",reason||"Playback paused.");
 $("play").textContent="Play";$("motion-ai-play").textContent="Play preview";
}
function seek(ms){if(!clock)return false;stop();position=clock.seek(Math.max(0,Math.min(scene.durationMs,ms)),performance.now());return draw(true);}
function newClock(){clock=createPlaybackClock(scene.durationMs,{loop:$("loop").checked});clock.seek(Math.min(position,scene.durationMs),performance.now());}
// Viewport-only rig guides. All pivot commits still pass the existing source/policy guards.
const rigStage=$("motion-preview-stage"),rigToggle=document.createElement("button"),rigOverlay=document.createElement("div"),rigLines=document.createElementNS("http://www.w3.org/2000/svg","svg"),rigHandle=document.createElement("button");
rigToggle.type=rigHandle.type="button";rigToggle.id="motion-viewport-rig";rigToggle.textContent="Rig handles";rigToggle.setAttribute("aria-pressed","false");
rigOverlay.className="ik-rig-overlay";rigOverlay.hidden=true;rigLines.setAttribute("aria-hidden","true");rigHandle.className="ik-rig-handle";rigHandle.setAttribute("aria-label","Move selected artwork pivot");rigHandle.title="Drag to edit the pivot; linked or protected pivots are read-only.";rigHandle.textContent="✛";
rigOverlay.append(rigLines,rigHandle);rigStage.append(rigOverlay);rigStage.parentElement.querySelector(".preview-top").append(rigToggle);
let rigDrag=null,rigView=null,rigPolicyScene=null,rigPolicyObject=null,rigPolicyError="";
function rigGuide(){
 const enabled=rigToggle.getAttribute("aria-pressed")==="true";
 if(!enabled||!scene||!compiled||busy||aiPending||canvas.hidden||!canvas.getBoundingClientRect().width){rigOverlay.hidden=true;return;}
 const o=scene.objects.find(o=>o.id===activeObject);if(o?.kind!=="layer"){rigOverlay.hidden=true;return;}
 if(rigPolicyScene!==scene||rigPolicyObject!==o.id){rigPolicyScene=scene;rigPolicyObject=o.id;rigPolicyError="";try{setLayerPivot(scene,o.id,[o.pivot[0]/o.asset.width,o.pivot[1]/o.asset.height]);}catch(e){rigPolicyError=e.message;}}
 rigHandle.setAttribute("aria-disabled",String(!!rigPolicyError));rigHandle.title=rigPolicyError||"Drag or use arrow keys to move the selected pivot.";
 rigHandle.setAttribute("aria-label",rigPolicyError?"Selected artwork pivot (read-only)":"Move selected artwork pivot");
 const frames=compiled.evaluate(position),f=frames.find(x=>x.id===o.id);if(!f?.visible||!f.opacity){rigOverlay.hidden=true;return;}
 const box=canvas.getBoundingClientRect(),host=rigStage.getBoundingClientRect(),scale=Math.min(box.width/canvas.width,box.height/canvas.height);
 const width=canvas.width*scale,height=canvas.height*scale,left=box.left-host.left+(box.width-width)/2,top=box.top-host.top+(box.height-height)/2;
 Object.assign(rigOverlay.style,{left:left+"px",top:top+"px",width:width+"px",height:height+"px"});
 rigLines.setAttribute("viewBox","0 0 "+canvas.width+" "+canvas.height);rigLines.replaceChildren();
 const frame=cameraFrameRect(scene,canvas.width,canvas.height);
 const matrix=(object,visible)=>multiply(cameraTransform(scene,frame,position,scene.camera?.depth.find(d=>d.id===object.id)?.value||0),visible.matrix);
 const m=matrix(o,f),p=apply(m,{x:o.pivot[0],y:o.pivot[1]});
 rigView={o,m,scale,frame,scene,session,position};
 if(!rigDrag){rigHandle.style.left=100*p.x/canvas.width+"%";rigHandle.style.top=100*p.y/canvas.height+"%";}
 rigHandle.hidden=p.x<frame.x||p.x>frame.x+frame.width||p.y<frame.y||p.y>frame.y+frame.height;
 for(const link of scene.links?.items||[]){if(link.leader!==o.id&&link.follower!==o.id)continue;const other=scene.objects.find(x=>x.id===(link.leader===o.id?link.follower:link.leader)),g=frames.find(x=>x.id===other?.id);if(!other||!g?.visible||!g.opacity)continue;
  const q=apply(matrix(other,g),{x:other.pivot[0],y:other.pivot[1]}),line=document.createElementNS(rigLines.namespaceURI,"line");for(const [k,v] of Object.entries({x1:p.x,y1:p.y,x2:q.x,y2:q.y}))line.setAttribute(k,String(v));line.setAttribute("class","ik-rig-link");rigLines.append(line);
 }
 rigOverlay.hidden=false;
}
rigToggle.onclick=()=>{rigToggle.setAttribute("aria-pressed",String(rigToggle.getAttribute("aria-pressed")!=="true"));rigGuide();};
new ResizeObserver(rigGuide).observe(rigStage);
rigHandle.onpointerdown=e=>{
 if(e.button!==0||rigDrag||!rigView||busy||aiPending)return;
 stop();try{const v=rigView;setLayerPivot(scene,v.o.id,[v.o.pivot[0]/v.o.asset.width,v.o.pivot[1]/v.o.asset.height]);rigDrag={id:e.pointerId,...v,x:e.clientX,y:e.clientY,point:null};rigHandle.setPointerCapture(e.pointerId);e.preventDefault();}catch(err){notice(err.message,true);}
};
rigHandle.onpointermove=e=>{const d=rigDrag;if(!d||d.id!==e.pointerId||d.scene!==scene||d.session!==session)return;const p=apply(d.m,{x:d.o.pivot[0],y:d.o.pivot[1]}),q=apply(inverse(d.m),{x:p.x+(e.clientX-d.x)/d.scale,y:p.y+(e.clientY-d.y)/d.scale});d.point=[Math.max(0,Math.min(1,q.x/d.o.asset.width)),Math.max(0,Math.min(1,q.y/d.o.asset.height))];const v=apply(d.m,{x:d.point[0]*d.o.asset.width,y:d.point[1]*d.o.asset.height});rigHandle.style.left=100*v.x/canvas.width+"%";rigHandle.style.top=100*v.y/canvas.height+"%";};
rigHandle.onpointerup=e=>{const d=rigDrag;if(!d||d.id!==e.pointerId)return;rigDrag=null;try{if(d.point&&d.scene===scene&&d.session===session&&d.o.id===activeObject)commitScene(setLayerPivot(scene,d.o.id,d.point),"Animation pivot updated. Source artwork unchanged.");}catch(err){notice(err.message,true);}rigGuide();};
rigHandle.onpointercancel=rigHandle.onlostpointercapture=()=>{rigDrag=null;rigGuide();};
rigHandle.onkeydown=e=>{if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key)||!rigView||busy||aiPending)return;e.preventDefault();const {o}=rigView,step=e.shiftKey?10:1,x=o.pivot[0]+(e.key==="ArrowLeft"?-step:e.key==="ArrowRight"?step:0),y=o.pivot[1]+(e.key==="ArrowUp"?-step:e.key==="ArrowDown"?step:0);try{commitScene(setLayerPivot(scene,o.id,[Math.max(0,Math.min(1,x/o.asset.width)),Math.max(0,Math.min(1,y/o.asset.height))]),"Animation pivot updated. Source artwork unchanged.");}catch(err){notice(err.message,true);}};
function draw(updateInputs=false){
 if(!renderer)return false;
 try{const reviewing=aiPending?.baseScene===scene&&aiPending.session===session,view=$("motion-ai-view").value;
  (reviewing?(view==="original"?aiPending.originalRenderer:aiPending.candidateRenderer):renderer).render(canvas,position);
  rigGuide();$("proposal-stage-label").hidden=!reviewing;
  if(reviewing){$("proposal-stage-label").textContent=view==="original"?"CURRENT ANIMATION · comparison":aiPending.localTest?"LOCAL PLAYBACK TEST · not applied":"PROPOSAL PREVIEW · not applied";const c=$("motion-ai-preview"),g=c.getContext("2d");g.clearRect(0,0,c.width,c.height);g.drawImage(canvas,0,0,c.width,c.height);$("motion-ai-scrub").value=Math.round(position);$("motion-ai-time").textContent=(position/1000).toFixed(2)+" s";$("motion-ai-play").textContent=clock?.playing?"Pause preview":"Play preview";}
 }catch(e){stop();playbackMessage("render-error","Preview rendering failed: "+e.message);notice("Preview unavailable: "+e.message,true);if(aiPending)motionAIStatus("Proposal preview failed: "+e.message);return false;}$("scrub").value=Math.round(position);$("time").textContent=(position/1000).toFixed(3)+" / "+(scene.durationMs/1000).toFixed(3)+" s";
 for(const el of document.querySelectorAll(".playhead"))el.style.left=(100*position/scene.durationMs)+"%";
 if(updateInputs){
  for(const el of document.querySelectorAll("[data-key-ms]"))el.setAttribute("aria-current",String(Number(el.dataset.keyMs)===Math.round(position)));
  $("key-time").value=Math.round(position);
  const key=currentKey(),frame=compiled.evaluate(position).find(f=>f.id===activeObject);
  if(frame){$("key-value").value=Number(frame.pose[activeChannel].toFixed(6));$("ease").value=key?.ease||"linear";}
  availability();
 }
 return true;
}
function retimeKey(objectId,channel,fromMs,toMs,base){
 if(busy||aiPending||scene!==base||fromMs===toMs||!canBake())return false;
 stop();try{
  scene=history.execute({type:"move-key",objectId,channel,fromMs,toMs});
  activeObject=objectId;activeChannel=channel;keyPage=0;$("channel").value=channel;
  refresh();seek(toMs);notice("Keyframe moved to "+toMs+" ms. Source artwork unchanged.");return true;
 }catch(e){notice(e.message,true);return false;}
}
$("timeline-collapse").onclick=()=>{
 const tracks=$("tracks"),button=$("timeline-collapse");tracks.hidden=!tracks.hidden;
 button.setAttribute("aria-expanded",String(!tracks.hidden));button.textContent=tracks.hidden?"Expand tracks":"Collapse tracks";
};
function renderTracks(){
 const host=$("tracks");host.replaceChildren();
 const ruler=document.createElement("div"),rulerLabel=document.createElement("span"),scale=document.createElement("div");
 ruler.className="track-row ik-time-ruler";rulerLabel.textContent="Time";scale.className="ik-time-scale";scale.setAttribute("aria-label","Timeline time ruler");
 for(let i=0;i<=4;i++){const tick=document.createElement("span");tick.textContent=(scene.durationMs*i/4000).toFixed(2).replace(/\.?0+$/,"")+"s";scale.append(tick);}
 ruler.append(rulerLabel,scale);host.append(ruler);
 for(const channel of Object.keys(CHANNELS)){
  const row=document.createElement("div"),label=document.createElement("button"),lane=document.createElement("div"),head=document.createElement("div");
  row.className="track-row";row.dataset.channel=channel;label.className="track-label";label.textContent=labels[channel];label.setAttribute("aria-pressed",String(channel===activeChannel));label.onclick=()=>{activeChannel=channel;keyPage=0;$("channel").value=channel;renderTracks();draw(true);};
  lane.className="track-lane";head.className="playhead";lane.append(head);
  const track=scene.tracks.find(t=>t.objectId===activeObject&&t.channel===channel);
  const keys=track?.keys||[],stride=Math.max(1,Math.ceil(keys.length/MARKER_LIMIT));
  for(const key of keys.filter((k,i)=>i%stride===0||i===keys.length-1)){const b=document.createElement("button");b.className="key-marker";b.textContent="◆";b.style.left=(100*key.ms/scene.durationMs)+"%";b.dataset.keyMs=key.ms;b.title=labels[channel]+" at "+key.ms+" ms: "+key.value;b.setAttribute("aria-label",b.title);b.onclick=()=>{activeChannel=channel;keyPage=Math.floor(keys.indexOf(key)/KEY_PAGE_SIZE);$("channel").value=channel;renderTracks();seek(key.ms);};const objectId=activeObject,base=scene;
   let drag=null,suppress=false;
   b.onpointerdown=e=>{if(e.button!==0||busy||aiPending)return;drag={id:e.pointerId,x:e.clientX,ms:key.ms,moved:false};suppress=false;b.setPointerCapture(e.pointerId);};
   b.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x;if(Math.abs(dx)>4)drag.moved=true;if(!drag.moved)return;drag.ms=Math.max(0,Math.min(base.durationMs,Math.round(key.ms+dx*base.durationMs/lane.getBoundingClientRect().width)));b.style.left=(100*drag.ms/base.durationMs)+"%";b.title=labels[channel]+" at "+drag.ms+" ms";b.classList.add("ik-retiming");};
   function resetMarker(){b.style.left=(100*key.ms/base.durationMs)+"%";b.title=b.getAttribute("aria-label");b.classList.remove("ik-retiming");}
   b.onpointercancel=()=>{drag=null;suppress=true;resetMarker();};
   b.onlostpointercapture=()=>{if(drag){drag=null;suppress=true;resetMarker();}};
   b.onpointerup=e=>{if(!drag||drag.id!==e.pointerId)return;const d=drag;drag=null;if(d.moved){suppress=true;resetMarker();retimeKey(objectId,channel,key.ms,d.ms,base);}};
   const selectKey=b.onclick;b.onclick=()=>{if(suppress){suppress=false;return;}selectKey();};
   b.onkeydown=e=>{if(!e.altKey||!["ArrowLeft","ArrowRight"].includes(e.key))return;e.preventDefault();const ms=Math.max(0,Math.min(base.durationMs,key.ms+(e.key==="ArrowRight"?1:-1)*(e.shiftKey?100:10)));if(retimeKey(objectId,channel,key.ms,ms,base))host.querySelector('[data-channel="'+channel+'"] [data-key-ms="'+ms+'"]')?.focus();};
   lane.append(b);}
  row.append(label,lane);host.append(row);
 }
 renderKeyList();
 const [min,max]=CHANNELS[activeChannel];$("key-value").min=min;$("key-value").max=max;
}
function renderKeyList(){
 const list=$("key-list");list.replaceChildren();const keys=currentTrack()?.keys||[],pages=Math.max(1,Math.ceil(keys.length/KEY_PAGE_SIZE));keyPage=Math.max(0,Math.min(pages-1,keyPage));
 if(pages>1){const nav=document.createElement("div");nav.className="key-pages";const prev=document.createElement("button"),next=document.createElement("button"),label=document.createElement("span");prev.textContent="Previous";next.textContent="Next";label.textContent=(keyPage+1)+" / "+pages;prev.disabled=keyPage===0;next.disabled=keyPage===pages-1;prev.onclick=()=>{keyPage--;renderKeyList();draw(true);};next.onclick=()=>{keyPage++;renderKeyList();draw(true);};nav.append(prev,label,next);list.append(nav);}
 for(const key of keys.slice(keyPage*KEY_PAGE_SIZE,(keyPage+1)*KEY_PAGE_SIZE)){const b=document.createElement("button");b.dataset.keyMs=key.ms;b.textContent=(key.ms/1000).toFixed(3)+" s · "+key.value+" · "+key.ease;b.onclick=()=>seek(key.ms);list.append(b);}
 if(!list.children.length){const p=document.createElement("p");p.className="hint";p.textContent="No keys on this property.";list.append(p);}
 if(keys.length>MARKER_LIMIT){const p=document.createElement("p");p.className="hint";p.textContent="Dense timeline: some diamonds are omitted. All keys remain accessible in the paginated list or by exact time.";list.append(p);}
}
function refresh(){
 renderer=session.renderer(scene);compiled=compileMotion(scene);displayLabels=motionTargetLabels(scene.objects);
 if(!scene.objects.some(o=>o.id===activeObject))activeObject=scene.objects[0].id;
 $("object").replaceChildren(...scene.objects.map(o=>new Option(targetLabel(o),o.id)));$("object").value=activeObject;
 const target=$("preset-target").value||"whole";$("preset-target").replaceChildren(new Option("Whole artwork","whole"),...scene.objects.filter(o=>o.id!=="artwork-motion-root").map(o=>new Option(targetLabel(o),o.id)));$("preset-target").value=[...$("preset-target").options].some(o=>o.value===target)?target:"whole";
 const o=scene.objects.find(o=>o.id===activeObject);$("object-info").textContent=o.kind==="layer"?o.asset.width+" × "+o.asset.height+" px · pivot "+o.pivot.map(v=>v.toFixed(1)).join(", "):"Group transform";
 const duration=$("clip-duration");for(const o of [...duration.options])if(o.dataset.custom)o.remove();if(![...duration.options].some(o=>Number(o.value)===scene.durationMs)){const o=new Option((scene.durationMs/1000)+" s (imported)",String(scene.durationMs));o.dataset.custom="1";duration.append(o);}duration.value=String(scene.durationMs);
 $("scrub").max=$("key-time").max=scene.durationMs;$("duration-label").textContent=(scene.durationMs/1000)+" s";
 renderTracks();syncCompositionDraft();renderBlocks();renderArtworkIntelligence();renderCamera();renderLinks();renderPerformTargets();draw(true);
}
function install(next,initial,name){
 const probe=document.createElement("canvas");probe.width=probe.height=128;
 try{next.renderer(initial).render(probe,0);}finally{probe.width=probe.height=1;}
 stop();selectedBlock=null;artTarget="";clearOrganization("Ready to analyze the registered artwork.");$("org-ai-consent").checked=$("org-ai-image").checked=false;discardRoute();clearMotionProposal("Ready for a new creative brief.");$("motion-ai-image").checked=false;for(const id of ["motion-ai-links","motion-ai-paths","motion-ai-camera"])$(id).checked=false;const old=session;session=next;history=createMotionHistory(initial);scene=history.snapshot();filename=name;saved=serialize();activeObject="";activeChannel="x";keyPage=0;$("channel").value="x";position=0;newClock();
 $("source-name").textContent=filename;$("empty").hidden=true;canvas.hidden=false;
 playbackMessage("ready","Scene loaded. Diagnose playback to check source and displayed frames.");
 refresh();if(old&&old!==next)old.dispose();
}
async function loadFile(file,kind){
 if(!file||busy||!askReplace())return;
 const trace=motionTrace(kind==="package"?"motion.evaluate":"document.reopen");
 if(file.size>(kind==="package"?MOTION_MAX_BYTES:LIMITS.bytes)){motionFinish(trace,"rejected","RESOURCE_LIMIT");notice("File exceeds the local import budget.",true);return;}
 stop();busy=true;availability();notice("Validating "+file.name+"…");let candidate=null;
 try{
  const bytes=new Uint8Array(await file.arrayBuffer());
  if(kind==="package"){geometryLibrary.close();candidate=await openMotionPackage(bytes);const initial=candidate.initial(),reference=candidate.partial?"Selected layers verified against the batch preview. ":"Artwork verified against master. ";install(candidate,initial,file.name);sourcePackage=file;projectMotion=null;$("motion-project-status").textContent="Opened standalone artwork. Export ZIP and scene to keep it.";transformWorkspace.refresh();candidate=null;notice(reference+scene.objects.length+" layers loaded locally.");}
  else{if(!session)throw Error("Open the matching artwork ZIP first");const initial=readMotionSidecar(bytes,session);install(session,initial,filename);notice("Motion scene restored against matching artwork ZIP.");}
 motionFinish(trace,"success","OK",{sourceCount:scene.objects.length});return true;
 }catch(e){motionFinish(trace,"failed","VALIDATION_FAILED");candidate?.dispose();notice(e.message,true);return false;}finally{busy=false;availability();}
}
$("package-file").addEventListener("change",e=>{const f=e.target.files[0];e.target.value="";void loadFile(f,"package");});
$("scene-file").addEventListener("change",e=>{const f=e.target.files[0];e.target.value="";void loadFile(f,"scene");});
$("save-scene").onclick=()=>{
 try{const blob=writeMotionSidecar(scene,session),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=filename.replace(/\.zip$/i,"")+".motion.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);saved=serialize();availability();notice("Motion scene download requested. Keep it with the original ZIP.");}catch(e){notice(e.message,true);}
};
$("motion-rig-export").onclick=()=>{
 if(!session||busy||aiPending)return;
 try{const rig=makeMotionRig(scene,session.sourceFamily);saveBlob(new Blob([JSON.stringify(rig)],{type:"application/json"}),filename.replace(/\.zip$/i,"")+".rig.json");$("motion-rig-status").textContent=rig.parts.length+" semantic parts exported; no artwork pixels."; }
 catch(e){$("motion-rig-status").textContent=e.message;}
};
$("motion-rig-import").onchange=async e=>{
 const f=e.target.files?.[0];e.target.value="";rigDraft=null;
 if(!f||!session||busy||aiPending){availability();return;}
 const prior=scene,owner=session;
 try{if(f.size>LIMITS.bytes)throw Error("Rig exceeds import budget.");const rig=JSON.parse(await f.text());
  if(prior!==scene||owner!==session)throw Error("Artwork changed. Review again.");
  const next=session.validate(applyMotionRig(scene,rig,session.sourceFamily));rigDraft={before:prior,session:owner,next};
  $("motion-rig-status").textContent=rig.parts.length+" exact semantic parts matched · "+next.tracks.length+" tracks · "+(next.links?.items.length??0)+" relationships. Apply to this fresh scene.";
 }catch(err){$("motion-rig-status").textContent=err.message;}
 availability();
};
$("motion-rig-apply").onclick=()=>{
 if(!rigDraft||rigDraft.session!==session||rigDraft.before!==scene||busy||aiPending)return;
 try{const next=rigDraft.next;rigDraft=null;commitScene(next,"Reviewed semantic rig applied as editable keyframes and relationships.");$("motion-rig-status").textContent="Rig applied. Undo restores the fresh scene.";}
 catch(e){$("motion-rig-status").textContent=e.message;}
 availability();
};
function canBake(){return !scene?.program||confirm("This edit converts the motion blocks to ordinary keyframes. Their animation is preserved until edited; Undo restores the blocks. Continue?");}
function command(c){if(c.type!=="set-visible"&&!canBake())return;stop();try{scene=history.execute(c);refresh();notice("Motion scene updated. Source artwork unchanged.");}catch(e){notice(e.message,true);}}
function commitScene(next,message,autoplay=false){stop();scene=history.replace(session.validate(next));newClock();position=clock.position;refresh();notice(message);if(autoplay){seek(0);$("play").click();}}
function targetID(){const id=$("preset-target").value;return id==="whole"?"artwork-motion-root":id;}
$("art-role").replaceChildren(...ART_ROLES.map(r=>new Option(r[0].toUpperCase()+r.slice(1),r)));
$("art-pivot").replaceChildren(...ART_PIVOTS.map(([r])=>new Option(r[0].toUpperCase()+r.slice(1),r)));
$("art-pivot").add(new Option("Custom point","custom"));
function stageAnchor(x,y){
 $("anchor-x").value=String(x);$("anchor-y").value=String(y);
 $("art-pivot-dot").style.left=x+"%";$("art-pivot-dot").style.top=y+"%";
}
function customPoint(){
 const point=[$("anchor-x").valueAsNumber,$("anchor-y").valueAsNumber];
 return point.every(v=>Number.isFinite(v)&&v>=0&&v<=100)?point:null;
}
$("anchor-preview").onclick=e=>{
 if(busy||!session)return;
 const b=e.currentTarget.getBoundingClientRect();
 if(!b.width||!b.height)return;
 const pct=n=>Math.max(0,Math.min(100,Math.round(n*10000)/100));
 $("art-pivot").value="custom";stageAnchor(pct((e.clientX-b.left)/b.width),pct((e.clientY-b.top)/b.height));
};
for(const id of ["anchor-x","anchor-y"])$(id).oninput=()=>{
 $("art-pivot").value="custom";const point=customPoint();
 if(point){$("art-pivot-dot").style.left=point[0]+"%";$("art-pivot-dot").style.top=point[1]+"%";}
};
$("art-pivot").onchange=()=>{
 const preset=ART_PIVOTS.find(a=>a[0]===$("art-pivot").value);
 if(preset)stageAnchor(100*preset[1],100*preset[2]);
};
function previewAnchor(obj){
 const canvas=$("anchor-preview"),{width,height}=obj.asset;
 const scale=480/Math.max(width,height);
 canvas.width=Math.max(1,Math.round(width*scale));canvas.height=Math.max(1,Math.round(height*scale));
 const ctx=canvas.getContext("2d");
 ctx.scale(canvas.width/width,canvas.height/height);ctx.translate(-obj.origin[0],-obj.origin[1]);
 session.drawRegistered(ctx,[obj.id]);
 stageAnchor(100*obj.pivot[0]/width,100*obj.pivot[1]/height);
}
function renderArtworkIntelligence(){
 if(!scene)return;
 const analysis=analyzeArtwork(scene,session.whiteFields),selected=analysis.find(a=>a.id===artTarget)||analysis[0];
 if(!selected)return;
 artTarget=selected.id;const obj=scene.objects.find(o=>o.id===artTarget);
 $("art-target").replaceChildren(...analysis.map(a=>new Option(targetLabel(a)+(a.policy==="static"?" · protected":""),a.id)));$("art-target").value=artTarget;
 $("art-role").value=selected.role;$("art-policy").value=selected.policy;$("art-family").value=selected.family;$("art-family").readOnly=!!selected.sourceObjectId;
 $("art-count").textContent=analysis.length+" layers · "+analysis.filter(a=>a.policy==="static").length+" protected";
 const family=session.sourceFamily(artTarget);
 $("source-family-review").hidden=!family;
 const approved=family&&selected.sourceObjectId===family.objectId;
 $("source-family-detail").textContent=family?(approved?"Approved source object ":"Source object ")+family.name+" ("+family.objectId+") · direct members only · "+family.members.map(m=>displayLabels.get(m.id)+" ["+m.id+" / "+m.region+"]").join(", ")+". No parenting or motion changes.":"";
 $("source-family-apply").textContent=approved?"Source object approved":"Approve source object";
 $("source-family-apply").disabled=busy||!family||!!approved;
 const names=displayLabels;
 $("art-facts").textContent=selected.position+" · crop covers "+selected.coverage+"% of artboard · stack "+selected.stackIndex+"/"+selected.stackCount+". Registered bounds overlap: "+(selected.overlap.map(a=>names.get(a.id)+" ("+a.percent+"% of smaller crop)").join(", ")||"none")+". Overlap is not confirmed occlusion.";
 $("art-suggestion").textContent="Suggested role: "+selected.suggestion+". "+selected.evidence+(selected.suggestedFamily?" Suggested family: "+selected.suggestedFamily+".":"");
 $("art-pivot").value="custom";previewAnchor(obj);$("art-pivot-hint").textContent="Suggested anchor: "+selected.suggestedPivot+" (crop geometry only). Current local pivot: "+obj.pivot.map(v=>v.toFixed(1)).join(", ")+" px.";
 $("art-pivot-dot").style.left=Math.max(0,Math.min(100,100*obj.pivot[0]/obj.asset.width))+"%";$("art-pivot-dot").style.top=Math.max(0,Math.min(100,100*obj.pivot[1]/obj.asset.height))+"%";
 const families=new Map();
 for(const a of analysis)if(a.family){
  const key=a.sourceObjectId?"source:"+a.sourceObjectId:"manual:"+a.family;
  const f=families.get(key)||{label:a.family+(a.sourceObjectId?" ["+a.sourceObjectId+"]":""),count:0};f.count++;families.set(key,f);
 }
 $("art-families").textContent=families.size?"Approved families: "+[...families.values()].map(f=>f.label+" ("+f.count+")").join(" · "):"No approved semantic families yet.";
}

function clearOrganization(message){
 orgDraft=null;orgSuggestions=null;$("org-review").hidden=true;$("org-rows").replaceChildren();$("org-suggestions").hidden=true;$("org-suggestion-list").replaceChildren();$("org-groups").checked=false;if(message)$("org-status").textContent=message;
}
function organizationAvailability(){
 if((orgDraft&&(orgDraft.session!==session||orgDraft.before!==serialize()))||(orgSuggestions&&(orgSuggestions.session!==session||orgSuggestions.before!==serialize())))clearOrganization("Artwork or animation changed. Analyze again.");
 const unavailable=busy||!session||!!aiPending;
 $("org-local").disabled=$("org-ai-consent").disabled=unavailable;
 $("org-ai-image").disabled=unavailable||!$("org-ai-consent").checked;
 $("org-ai").disabled=unavailable||!$("org-ai-consent").checked||!!scene&&(scene.objects.filter(o=>o.kind==="layer").length>64||scene.durationMs<1000||scene.durationMs>30000);
 $("org-apply").disabled=$("org-discard").disabled=unavailable||!orgDraft;
 $("org-groups").disabled=unavailable||!orgDraft?.canGroup;
 for(const el of $("org-rows").querySelectorAll("input,select"))el.disabled=unavailable;
 for(const el of $("org-suggestion-list").querySelectorAll("button"))el.disabled=unavailable||!orgSuggestions;
}
function renderOrgSuggestions(items){
 const list=$("org-suggestion-list");list.replaceChildren();$("org-suggestions").hidden=false;
 if(!items.length){const p=document.createElement("p");p.className="hint";p.textContent="No eligible new motion suggestions. Existing motion, protection, visibility or clip duration may limit suggestions.";list.append(p);return;}
 for(const item of items){const row=document.createElement("div"),title=document.createElement("strong"),desc=document.createElement("p"),button=document.createElement("button");
  title.textContent=item.title;desc.className="hint";desc.textContent=item.summary+" · "+item.blocks.length+" editable blocks";button.type="button";button.textContent="Preview "+item.title;button.dataset.orgPreview="true";
  button.onclick=()=>{if(!orgSuggestions||orgSuggestions.session!==session||orgSuggestions.before!==serialize()||busy||aiPending)return;try{const candidate=previewMotionOrganization(scene,item,session.whiteFields);session.validate(candidate.scene);stop();showMotionProposal({model:"organization"},{...candidate,localSuggestion:true},serialize(),session);workspace.activate("direct");motionAIStatus("Suggestion ready for preview. Apply to keep editable motion blocks.");availability();$("play").click();}catch(e){clearMotionProposal(e.message);availability();}};
  row.append(title,desc,button);list.append(row);
 }
}
function showOrganization(proposal,before,requestSession,source){
 if(session!==requestSession||before!==serialize())throw Error("Artwork or animation changed. Analyze again.");
 clearOrganization();orgDraft={session,before,proposal,local:source==="Local analysis",canGroup:canOrganizeMotionGroups(scene),fields:[]};
 const root=$("org-rows"),byId=new Map(scene.objects.map(o=>[o.id,o]));
 for(const item of proposal.rows){const o=byId.get(item.id),field=document.createElement("fieldset"),legend=document.createElement("legend"),include=document.createElement("input"),name=document.createElement("input"),role=document.createElement("select"),family=document.createElement("input"),note=document.createElement("p");
  legend.textContent=o.name+" · "+o.id;include.type="checkbox";include.checked=true;name.type=family.type="text";name.maxLength=150;family.maxLength=60;name.value=item.name;const bound=artworkAnnotation(scene,item.id);family.readOnly=!!bound.sourceObjectId;family.value=bound.sourceObjectId?bound.family:item.family;role.replaceChildren(...ART_ROLES.map(r=>new Option(r,r)));role.value=item.role;
  const label=(text,control)=>{const l=document.createElement("label");l.append(document.createTextNode(text+" "),control);return l;};
  const includeLabel=label("Include reviewed changes",include);includeLabel.className="director-consent";note.className="hint";note.textContent=item.note+(bound.sourceObjectId?" Source object identity and family name are retained.":"");
  field.append(legend,includeLabel,label("Name",name),label("Visual role",role),label("Semantic family",family),note);root.append(field);orgDraft.fields.push({id:item.id,include,name,role,family});
 }
 $("org-review").hidden=false;$("org-status").textContent=source+" · "+proposal.summary+" Review all proposed metadata. "+(orgDraft.canGroup?"Optional motion groups can be created.":"Existing motion hierarchy is preserved; families remain labels.");renderOrgSuggestions(proposal.suggestions);availability();
}
$("org-ai-consent").onchange=()=>{if(!$("org-ai-consent").checked)$("org-ai-image").checked=false;organizationAvailability();};
$("org-local").onclick=()=>{if(!session||busy||aiPending)return;try{showOrganization(localMotionOrganization(scene,session.whiteFields),serialize(),session,"Local analysis");}catch(e){$("org-status").textContent=e.message;}};
$("org-discard").onclick=()=>{clearOrganization("Organization discarded. Source and motion scene unchanged.");availability();};
$("org-apply").onclick=()=>{if(!orgDraft||busy||aiPending)return;try{
 const draft=orgDraft;if(draft.session!==session||draft.before!==serialize())throw Error("Artwork or animation changed. Analyze again.");
 const rows=draft.fields.filter(f=>f.include.checked).map(f=>({id:f.id,name:f.name.value,role:f.role.value,family:f.family.value}));
 const next=session.validate(applyMotionOrganization(scene,draft.before,rows,{createGroups:$("org-groups").checked})),proposed=draft.local?localMotionOrganization(next,session.whiteFields).suggestions:draft.proposal.suggestions;
 const suggestions=[],blocked=[];for(const item of proposed){try{previewMotionOrganization(next,item,session.whiteFields);suggestions.push(item);}catch(e){blocked.push(item.title+": "+e.message);}}
 clearOrganization();commitScene(next,"Reviewed organization applied. Source artwork and existing animation unchanged.");orgSuggestions={session,before:serialize(),items:suggestions};$("org-status").textContent=rows.length+" reviewed layers applied. "+(blocked.length?blocked.length+" suggestions no longer fit the approved scene: "+blocked.join(" · ")+". ":"")+"Preview a suggestion, or analyze again.";renderOrgSuggestions(suggestions);availability();
 }catch(e){$("org-status").textContent=e.message;}};
$("org-cancel").onclick=()=>orgAbort?.abort();
$("org-ai").onclick=async()=>{
 if(!session||busy||aiPending||!$("org-ai-consent").checked)return;
 let sent=false;const before=serialize(),requestSession=session;stop();clearOrganization();busy=true;orgAbort=new AbortController();$("org-cancel").hidden=false;availability();
 const timer=setTimeout(()=>orgAbort?.abort(),DIRECTOR_LIMITS.timeoutMs+15000);
 try{
  const includePreview=$("org-ai-image").checked,input=prepareOrganizationInput(scene,session.whiteFields,{metadataConsent:true,includePreview,image:includePreview?directorPreviewImage():null});
  $("org-status").textContent="Requesting one reviewed organization proposal. Source artwork unchanged.";sent=true;
  const response=await fetch("/api/ai/motion-organize",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(input),signal:orgAbort.signal}),data=await response.json();
  if(!response.ok)throw Error(String(data.error||"Organization request failed.").slice(0,300));
  if(orgAbort.signal.aborted)throw Error("Organization canceled.");
  const proposal=validateOrganizationProposal(data.proposal,input);showOrganization(proposal,before,requestSession,"AI proposal · "+String(data.model||"configured model").slice(0,80));
 }catch(e){clearOrganization((e.name==="AbortError"?"Stopped waiting for organization.":e.message)+(sent?" Provider may have billed the attempt. No automatic retry.":" No request sent."));}
 finally{clearTimeout(timer);orgAbort=null;busy=false;$("org-cancel").hidden=true;$("org-ai-consent").checked=$("org-ai-image").checked=false;availability();}
};

$("source-family-apply").onclick=()=>{
 if(!session||busy||aiPending)return;
 const family=session.sourceFamily(artTarget);
 if(!family)return;
 try{commitScene(approveSourceFamily(scene,family),"Source object approved. Attach motion separately.");}catch(e){notice(e.message,true);}
};
$("art-target").onchange=()=>{artTarget=$("art-target").value;renderArtworkIntelligence();};
$("art-use-suggestion").onclick=()=>{if(!session||busy)return;const a=analyzeArtwork(scene,session.whiteFields).find(x=>x.id===artTarget);if(!a)return;$("art-role").value=a.suggestion;if(!$("art-family").value&&a.suggestedFamily)$("art-family").value=a.suggestedFamily;};
$("art-save").onclick=()=>{if(!session||busy)return;try{commitScene(setArtworkAnnotation(scene,{id:artTarget,role:$("art-role").value,policy:$("art-policy").value,family:$("art-family").value}),"Artwork guidance saved. AI protection applies to future proposals.");}catch(e){notice(e.message,true);}};
$("art-set-pivot").onclick=()=>{if(!session||busy)return;try{commitScene(setLayerPivot(scene,artTarget,$("art-pivot").value==="custom"?customPoint()?.map(n=>n/100):$("art-pivot").value),"Animation pivot updated. Source artwork unchanged.");}catch(e){notice(e.message,true);}};
$("camera-frame").replaceChildren(...CAMERA_FRAMES.map(([id,label])=>new Option(label,id)));
$("camera-move").replaceChildren(...CAMERA_MOVES.map(([id,label])=>new Option(label,id)));
function syncDepth(){const c=scene?.camera||defaultCamera();$("camera-depth").value=String(c.depth.find(d=>d.id===$("camera-depth-target").value)?.value||0);}
function cameraGuide(){
 if(!scene)return;
 const f=CAMERA_FRAMES.find(a=>a[0]===$("camera-frame").value),r=f[0]==="source"?scene.source.width/scene.source.height:f[2]/f[3],g=$("camera-guide");
 g.style.width=(r>=1?100:100*r)+"%";g.style.height=(r>=1?100/r:100)+"%";
}
function renderCamera(){
 if(!scene)return;
 const c=scene.camera||defaultCamera(),layers=scene.objects.filter(o=>o.kind==="layer"),old=$("camera-depth-target").value;
 $("camera-frame").value=c.frame;$("camera-move").value=c.move;$("camera-strength").value=c.strength;$("camera-direction").value=c.direction;
 $("camera-focus").replaceChildren(new Option("Artboard center","center"),...layers.map(o=>new Option(targetLabel(o),o.id)));
 const chosen=layers.find(o=>Math.abs((o.origin[0]+o.asset.width/2)/scene.source.width-c.focus[0])<1e-9&&Math.abs((o.origin[1]+o.asset.height/2)/scene.source.height-c.focus[1])<1e-9);
 if(c.focus[0]!==.5||c.focus[1]!==.5){if(chosen)$("camera-focus").value=chosen.id;else{$("camera-focus").append(new Option("Saved focal point","saved"));$("camera-focus").value="saved";}}
 $("camera-depth-target").replaceChildren(...layers.map(o=>new Option(targetLabel(o),o.id)));if(layers.some(o=>o.id===old))$("camera-depth-target").value=old;
 syncDepth();cameraGuide();const [w,h]=cameraFrameDimensions(scene);$("camera-size").textContent="Applied output: "+w+" × "+h+" px (PNG). Video uses browser resolution cap.";
 $("camera-active").textContent=CAMERA_MOVES.find(a=>a[0]===c.move)[1]+" · "+CAMERA_FRAMES.find(a=>a[0]===c.frame)[1];
 $("camera-depth-summary").textContent=c.depth.length?c.depth.length+" layer(s) assigned non-neutral depth.":"All layers have neutral depth.";
}
$("camera-frame").onchange=cameraGuide;$("camera-depth-target").onchange=syncDepth;
$("camera-apply").onclick=()=>{if(!scene||busy)return;try{const o=scene.objects.find(o=>o.id===$("camera-focus").value),focus=o?.asset?[(o.origin[0]+o.asset.width/2)/scene.source.width,(o.origin[1]+o.asset.height/2)/scene.source.height]:$("camera-focus").value==="saved"?scene.camera.focus:[.5,.5];commitScene(editCamera(scene,{frame:$("camera-frame").value,move:$("camera-move").value,strength:Number($("camera-strength").value),direction:$("camera-direction").value,focus}),"Camera applied. Object choreography unchanged.",true);}catch(e){notice(e.message,true);}};
$("camera-reset").onclick=()=>{if(!scene||busy)return;try{commitScene(clearCamera(scene),"Original framing restored. Object choreography unchanged.");}catch(e){notice(e.message,true);}};
$("camera-depth-apply").onclick=()=>{if(!scene||busy)return;try{commitScene(setCameraDepth(scene,$("camera-depth-target").value,Number($("camera-depth").value)),"Layer depth updated. Original artwork and stacking unchanged.");}catch(e){notice(e.message,true);}};
$("link-mode").replaceChildren(...LINK_MODES.map(([id,label])=>new Option(label,id)));
const linkDescriptions={spring:"Follow the leader with damped inertia and adjustable weight.",attach:"Inherit the leader's translation, rotation and scaling relative to its base pose.",follow:"Inherit the leader's pivot displacement without inheriting its rotation or scale.",lag:"Follow the leader's position at an earlier time, creating follow-through.",mirror:"Reverse horizontal leader displacement while matching vertical displacement.",orbit:"Travel once around the leader's registered pivot, retaining independent local movement."};
// Display-only registered thumbnails for the selected relationship. The existing
// selects, relationship validator, history and explicit apply remain authoritative.
const linkVisual=document.createElement("div");linkVisual.className="ik-link-visual";linkVisual.setAttribute("aria-label","Selected relationship preview");
const linkVisualParts=["Leader","Follower"].map(name=>{
 const box=document.createElement("div"),title=document.createElement("small"),image=document.createElement("canvas"),label=document.createElement("strong");
 title.textContent=name;image.width=image.height=84;image.setAttribute("aria-hidden","true");box.append(title,image,label);return {box,image,label};
});
const linkArrow=document.createElement("span");linkArrow.textContent="→";linkArrow.setAttribute("aria-hidden","true");
linkVisual.append(linkVisualParts[0].box,linkArrow,linkVisualParts[1].box);$("link-mode").closest("label").before(linkVisual);
function renderLinkVisual(){
 for(const [i,id] of [$("link-leader").value,$("link-follower").value].entries()){
  const {image,label}=linkVisualParts[i],ctx=image.getContext("2d"),o=scene?.objects.find(o=>o.id===id);
  label.textContent=o?targetLabel(o):"Choose layer";if(!ctx)continue;ctx.clearRect(0,0,image.width,image.height);
  if(!session||!o?.asset)continue;const scale=76/Math.max(o.asset.width,o.asset.height);if(!Number.isFinite(scale)||scale<=0)continue;
  ctx.save();ctx.translate((84-o.asset.width*scale)/2,(84-o.asset.height*scale)/2);ctx.scale(scale,scale);ctx.translate(-o.origin[0],-o.origin[1]);
  try{session.drawRegistered(ctx,[id]);}catch{ctx.clearRect(o.origin[0],o.origin[1],o.asset.width,o.asset.height);label.textContent+=" · Preview unavailable";}finally{ctx.restore();}
 }
}
function linkModeChanged(){const mode=$("link-mode").value;$("link-description").textContent=linkDescriptions[mode];$("link-delay-label").hidden=mode!=="lag";$("link-direction-label").hidden=mode!=="orbit";$("link-delay-value").textContent=$("link-delay").value+" ms";$("spring-settings").hidden=mode!=="spring";$("spring-weight-value").textContent=$("spring-weight").value;$("spring-damping-value").textContent=$("spring-damping").value;}
function linkFollowerChanged(){
 if(!scene)return;const f=scene.objects.find(o=>o.id===$("link-follower").value),l=scene.links?.items.find(l=>l.follower===f?.id),old=$("link-leader").value;
 const leaders=scene.objects.filter(o=>o.kind==="layer"&&o.id!==f?.id&&o.parentId===f?.parentId);
 $("link-leader").replaceChildren(...leaders.map(o=>new Option(targetLabel(o),o.id)));
 if(l)$("link-leader").value=l.leader;else if(leaders.some(o=>o.id===old))$("link-leader").value=old;
 $("link-mode").value=l?.mode||"follow";$("link-delay").value=l?.mode==="lag"?l.delayMs:250;$("link-direction").value=l?.direction||"right";$("spring-weight").value=l?.weight??50;$("spring-damping").value=l?.damping??50;linkModeChanged();renderLinkVisual();
}
function renderLinks(){
 if(!scene)return;const layers=scene.objects.filter(o=>o.kind==="layer"),old=$("link-follower").value,items=scene.links?.items||[];
 $("link-follower").replaceChildren(...layers.map(o=>new Option(targetLabel(o),o.id)));if(layers.some(o=>o.id===old))$("link-follower").value=old;else if(layers.length>1)$("link-follower").value=layers[1].id;
 linkFollowerChanged();$("link-count").textContent=items.length?items.length+" relationship(s)":"No relationships";
 const host=$("link-list"),names=displayLabels;host.replaceChildren();
 for(const l of items){const b=document.createElement("button");b.type="button";b.textContent=names.get(l.leader)+" → "+names.get(l.follower)+" · "+LINK_MODES.find(([id])=>id===l.mode)[1];b.onclick=()=>{$("link-follower").value=l.follower;linkFollowerChanged();availability();};host.append(b);}
}
$("link-follower").onchange=()=>{linkFollowerChanged();availability();};$("link-leader").onchange=()=>{renderLinkVisual();availability();};$("link-mode").onchange=linkModeChanged;$("link-delay").oninput=linkModeChanged;$("spring-weight").oninput=linkModeChanged;$("spring-damping").oninput=linkModeChanged;
function linkSettings(){const mode=$("link-mode").value;return {mode,delayMs:Number($("link-delay").value),direction:$("link-direction").value,...(mode==="spring"?{weight:Number($("spring-weight").value),damping:Number($("spring-damping").value)}:{})};}
$("link-apply").onclick=()=>{if(!scene||busy)return;try{commitScene(setLink(scene,{leader:$("link-leader").value,follower:$("link-follower").value,...linkSettings()}),"Linked motion applied. Original artwork and local tracks unchanged.",true);}catch(e){notice(e.message,true);}};
$("link-remove").onclick=()=>{if(!scene||busy)return;try{commitScene(removeLink(scene,$("link-follower").value),"Relationship removed. Local motion retained.");}catch(e){notice(e.message,true);}};
$("link-family").onclick=()=>{
 if(!scene||busy)return;
 const leader=$("link-leader").value,binding=artworkAnnotation(scene,leader),members=familyFollowers(scene,leader);
 if(!members.length||!confirm("Link "+members.length+" other member(s) of "+binding.family+(binding.sourceObjectId?" ("+binding.sourceObjectId+")":"")+" to this leader, replacing their existing relationships?"))return;
 try{commitScene(linkFamily(scene,leader,binding.family,linkSettings()),"Semantic family linked. Undo restores previous relationships.",true);}catch(e){notice(e.message,true);}
};
linkModeChanged();
$("semantic-articulation-propose").onclick=()=>{
 if(!session||busy||aiPending)return;
 try{
  const result=proposeSemanticArticulation(scene,session.sourceFamilies()),host=$("semantic-articulation-list"),rows=[];host.replaceChildren();
  for(const link of result.candidates){const label=document.createElement("label"),pick=document.createElement("input");pick.type="checkbox";pick.checked=true;pick.onchange=availability;const a=scene.objects.find(o=>o.id===link.leader),b=scene.objects.find(o=>o.id===link.follower);label.append(pick,document.createTextNode(" "+a.name+" → "+b.name));host.append(label);rows.push({link,pick});}
  articulationDraft={session,before:scene,rows};$("semantic-articulation-status").textContent=result.candidates.length+" authored structural suggestions · "+result.withheld+" ambiguous, missing, protected or occupied relationships withheld. Review before applying.";
 }catch(e){$("semantic-articulation-status").textContent=e.message;articulationDraft=null;}
 availability();
};
for(const [id,checked] of [["semantic-articulation-all",true],["semantic-articulation-none",false]])$(id).onclick=()=>{if(!articulationDraft||busy||aiPending)return;for(const row of articulationDraft.rows)row.pick.checked=checked;availability();};
$("semantic-articulation-apply").onclick=()=>{
 if(!articulationDraft||articulationDraft.before!==scene||articulationDraft.session!==session||busy||aiPending)return;
 try{const links=articulationDraft.rows.filter(r=>r.pick.checked).map(r=>r.link),next=applySemanticArticulation(scene,session.sourceFamilies(),links);articulationDraft=null;$("semantic-articulation-list").replaceChildren();commitScene(next,"Reviewed structural articulation applied. Undo restores prior relationships.");$("semantic-articulation-status").textContent=links.length+" editable attachments integrated without replacing existing relationships.";}
 catch(e){$("semantic-articulation-status").textContent=e.message;}
 availability();
};
function renderPerformTargets(){
 if(!scene)return;const old=$("perform-target").value,targets=scene.objects.filter(o=>o.kind==="layer"&&o.visible&&!scene.links?.items.some(l=>l.follower===o.id));
 $("perform-target").replaceChildren(...targets.map(o=>new Option(targetLabel(o),o.id)));if(targets.some(o=>o.id===old))$("perform-target").value=old;
}
function captureStatus(s){$("perform-status").textContent=s;}
function discardRoute(message=""){routeDraft=null;$("route-draft").hidden=true;if(message)captureStatus(message);}
function showRoute(points,closed,target){
 routeDraft={points,closed,target,before:serialize(),session};$("route-draft").hidden=false;$("route-closed").checked=closed;renderRoute(0);availability();
}
function renderRoute(selected=Number($("route-point").value)||0){
 if(!routeDraft)return;const points=routeDraft.points,idx=Math.min(selected,points.length-1);
 $("route-point").replaceChildren(...points.map((p,i)=>new Option("Point "+(i+1),String(i))));$("route-point").value=String(idx);$("route-x").value=Number(points[idx].x.toFixed(3));$("route-y").value=Number(points[idx].y.toFixed(3));
 const loX=Math.min(...points.map(p=>p.x)),hiX=Math.max(...points.map(p=>p.x)),loY=Math.min(...points.map(p=>p.y)),hiY=Math.max(...points.map(p=>p.y)),scale=Math.min(230/Math.max(1,hiX-loX),110/Math.max(1,hiY-loY)),cx=(loX+hiX)/2,cy=(loY+hiY)/2;
 const mapped=points.map(p=>[130+(p.x-cx)*scale,70+(p.y-cy)*scale]),svg=$("route-plot"),ns="http://www.w3.org/2000/svg";svg.replaceChildren();
 const path=document.createElementNS(ns,"polyline");path.setAttribute("points",(routeDraft.closed?mapped.concat([mapped[0]]):mapped).map(p=>p.join(",")).join(" "));path.setAttribute("fill","none");path.setAttribute("stroke","#32b9af");path.setAttribute("stroke-width","2");svg.append(path);
 mapped.forEach(([x,y],i)=>{const dot=document.createElementNS(ns,"circle");dot.setAttribute("cx",x);dot.setAttribute("cy",y);dot.setAttribute("r",i===idx?6:4);dot.setAttribute("fill",i===idx?"#f26c48":"#b49ae8");dot.addEventListener("click",()=>renderRoute(i));svg.append(dot);});
 $("route-status").textContent=points.length+" editable waypoints · "+(routeDraft.closed?"closed position route":"open route")+" · apply to preview.";
}
$("route-point").onchange=()=>renderRoute();$("route-closed").onchange=()=>{if(routeDraft){routeDraft.closed=$("route-closed").checked;renderRoute();}};
$("route-update").onclick=()=>{if(!routeDraft)return;const x=$("route-x").valueAsNumber,y=$("route-y").valueAsNumber;if(![x,y].every(v=>Number.isFinite(v)&&Math.abs(v)<=100000)){notice("Enter valid waypoint positions.",true);return;}routeDraft.points[Number($("route-point").value)]={x,y};renderRoute();};
$("route-remove").onclick=()=>{if(!routeDraft||routeDraft.points.length<=2){notice("A route needs at least two points.",true);return;}routeDraft.points.splice(Number($("route-point").value),1);renderRoute();};
$("route-load").onclick=()=>{if(!scene||busy)return;try{const target=$("perform-target").value,r=readRoute(scene,target);showRoute(r.points,r.closed,target);captureStatus("Existing position tracks loaded as a route draft. Applying redistributes timing across the clip.");}catch(e){captureStatus(e.message);notice(e.message,true);}};
$("route-apply").onclick=()=>{if(!routeDraft||busy)return;try{const d=routeDraft,info=performanceTarget(scene,d.target);if(info.replaces&&!confirm("Replace this layer's position animation with the edited route?"))return;const next=applyRoute(scene,d.target,d.points,{closed:d.closed,replace:info.replaces});discardRoute();position=0;commitScene(next,"Motion route applied. Other animation retained.",true);captureStatus("Route applied. Reopen its position tracks to edit again.");}catch(e){notice(e.message,true);}};
$("route-discard").onclick=()=>{discardRoute("Route draft discarded.");availability();};

function performEnd(cancel=false,message="Recording cancelled."){
 const cap=performanceCapture;if(!cap)return;
 performanceCapture=null;cancelAnimationFrame(cap.raf||0);canvas.classList.remove("performing");
 if(cap.pointer!==undefined&&canvas.hasPointerCapture(cap.pointer))canvas.releasePointerCapture(cap.pointer);
 busy=false;
 if(cancel){position=cap.before;newClock();draw(true);captureStatus(message);return;}
 if(cap.route){try{const points=routeWaypoints(cap.samples);position=cap.before;newClock();draw(true);showRoute(points,false,cap.target);captureStatus("Route captured. Edit waypoints or apply it.");}catch(e){position=cap.before;newClock();draw(true);captureStatus(e.message);notice(e.message,true);}return;}
 try{const next=recordPerformance(scene,cap.target,cap.samples,{smooth:cap.smooth,replace:cap.replace});position=0;commitScene(next,"Recorded movement applied. Other motion retained.",true);captureStatus("Movement recorded. Undo to restore the previous take.");}
 catch(e){position=cap.before;newClock();draw(true);captureStatus(e.message);notice(e.message,true);}
 availability();
}
function performPoint(e){return canvasPoint(canvas.getBoundingClientRect(),canvas.width,canvas.height,e.clientX,e.clientY);}
function performTick(now,force=false){
 const cap=performanceCapture;if(!cap||cap.pointer===undefined)return;
 const ms=Math.min(scene.durationMs,Math.max(0,Math.round(now-cap.started)));
 try{
  const projectionTime=cap.route?0:ms,frames=compiled.evaluate(projectionTime),v=gesturePosition(scene,frames,cap.target,canvas.width,canvas.height,projectionTime,cap.point,cap.offset);
  renderer.render(canvas,projectionTime,{id:cap.target,...v.shift});$("scrub").value=ms;$("time").textContent=(ms/1000).toFixed(3)+" / "+(scene.durationMs/1000).toFixed(3)+" s";
  const last=cap.samples.at(-1);if(ms>last.ms&&(force||ms-last.ms>=34||ms===scene.durationMs))cap.samples.push({ms,x:v.x,y:v.y});
  if(ms>=scene.durationMs||force){performEnd();return;}
  cap.raf=requestAnimationFrame(performTick);
 }catch(e){performEnd(true,e.message);}
}
$("perform-target").onchange=availability;
function armPerformance(route=false){
 if(!scene||busy)return;
 try{const target=$("perform-target").value,info=performanceTarget(scene,target);
  if(!route&&info.replaces&&!confirm("Replace this layer's existing position animation? Other properties and layers will remain."))return;
  discardRoute();
  stop();const before=position;seek(0);const frame=compiled.evaluate(0).find(f=>f.id===target);if(!frame?.visible||frame.opacity===0)throw Error("The selected layer must be visible at clip start. Adjust its entrance before recording.");
  performanceCapture={target,before,smooth:$("perform-smooth").value,replace:info.replaces,samples:[],route};busy=true;canvas.classList.add("performing");captureStatus("Ready. Drag anywhere on the artwork preview to move the chosen layer.");availability();
 }catch(e){captureStatus(e.message);notice(e.message,true);}
}
$("perform-arm").onclick=()=>armPerformance(false);$("route-draw").onclick=()=>armPerformance(true);
$("perform-cancel").onclick=()=>performEnd(true);
canvas.addEventListener("pointerdown",e=>{
 const cap=performanceCapture;if(!cap||cap.pointer!==undefined||e.button!==0)return;e.preventDefault();
 try{cap.point=performPoint(e);const v=gesturePosition(scene,compiled.evaluate(0),cap.target,canvas.width,canvas.height,0,cap.point);cap.offset={x:cap.point.x-v.pivot.x,y:cap.point.y-v.pivot.y};const f=compiled.evaluate(0).find(f=>f.id===cap.target);cap.samples=[{ms:0,x:f.pose.x,y:f.pose.y}];cap.pointer=e.pointerId;cap.started=performance.now();canvas.setPointerCapture(e.pointerId);captureStatus("Recording… release to finish.");cap.raf=requestAnimationFrame(performTick);}catch(err){performEnd(true,err.message);}
});
canvas.addEventListener("pointermove",e=>{const cap=performanceCapture;if(cap?.pointer===e.pointerId){e.preventDefault();cap.point=performPoint(e);}});
canvas.addEventListener("pointerup",e=>{const cap=performanceCapture;if(cap?.pointer===e.pointerId){e.preventDefault();cap.point=performPoint(e);cancelAnimationFrame(cap.raf);performTick(performance.now(),true);}});
canvas.addEventListener("pointercancel",e=>{if(performanceCapture?.pointer===e.pointerId)performEnd(true);});
canvas.addEventListener("lostpointercapture",e=>{if(performanceCapture?.pointer===e.pointerId)performEnd(true);});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&performanceCapture)performEnd(true,"Recording interrupted because the tab was hidden.");});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&performanceCapture)performEnd(true);});
function motionAIStatus(message){$("motion-ai-status").textContent=message;}
function clearMotionProposal(message){const p=aiPending;aiPending=null;$("motion-ai-review").hidden=true;$("proposal-stage-label").hidden=true;$("proposal-actions").hidden=true;if(p){stop();if(p.baseScene===scene&&p.session===session&&clock){position=clock.seek(Math.min(p.originalPosition,scene.durationMs),performance.now());draw(false);}}if(message)motionAIStatus(message);}
function directorPreviewImage(){
 const c=document.createElement("canvas");c.width=c.height=480;
 try{session.renderer(neutralDirectorScene(scene)).render(c,0);const g=c.getContext("2d");g.save();g.globalCompositeOperation="destination-over";g.fillStyle="#e7e5e1";g.fillRect(0,0,c.width,c.height);g.restore();const image=c.toDataURL("image/jpeg",.72);if(image.length>DIRECTOR_LIMITS.image)throw Error("Preview exceeds the image budget. Turn off image sharing.");return image;}finally{c.width=c.height=1;}
}
function drawMotionProposal(){if(aiPending)seek(Number($("motion-ai-scrub").value));}
function showMotionProposal(data,candidate,before,requestSession){
 const candidateRenderer=session.renderer(candidate.scene),originalRenderer=renderer,probe=document.createElement("canvas");
 let visual;try{visual=auditRenderedMotion(candidate.scene,candidateRenderer,originalRenderer,probe);}finally{probe.width=probe.height=1;}
 aiPending={...candidate,before,baseScene:scene,originalPosition:position,session:requestSession,candidateRenderer,originalRenderer,visual};
 const diagnostic=$("motion-ai-diagnostic");
 diagnostic.textContent=!visual.visible?"No visible artwork detected in sampled proposal frames. Check layer visibility or a covering field.":!visual.motion?"No visible motion detected across sampled frames. The proposal may be too subtle, obscured, or static.":!visual.different?"Visible motion exists, but sampled frames do not differ meaningfully from the current animation.":"Visible motion detected across "+visual.samples+" sampled frames. Preview the complete clip to judge the result.";
 diagnostic.dataset.warning=String(!visual.visible||!visual.motion||!visual.different);
 if(session.whiteFields.length)diagnostic.textContent+=" A possible solid-white field exists; inspect layer visibility if movement is obscured.";
 $("motion-ai-adopt-roles").checked=false;
 $("motion-ai-summary").textContent=candidate.summary;
 $("motion-ai-accept").hidden=!!candidate.localTest;
 $("motion-ai-impact").textContent=candidate.localTest?"Temporary renderer check. No changes can be applied.":candidate.blocks.length+" blocks · "+candidate.targets.length+" targets · replaces "+candidate.replacedBlocks+" previous motion blocks and "+candidate.manualReplacements+" overlapping manual tracks · "+candidate.links.length+" new relationships · "+candidate.paths.length+" routes · "+(candidate.camera?"camera changes entire view":"camera unchanged")+".";
 const names=motionTargetLabels(candidate.scene.objects);
 const roles=$("motion-ai-roles"),blocks=$("motion-ai-blocks");roles.replaceChildren();blocks.replaceChildren();
 for(const r of candidate.roles){const p=document.createElement("p");p.className="hint";p.textContent=names.get(r.target)+" · suggested "+r.role+" — "+r.note;roles.append(p);}
 for(const b of candidate.blocks){const p=document.createElement("p");p.textContent=names.get(b.target)+" · "+blockEffect(b.effect).label+" · "+(b.startMs/1000).toFixed(2)+"–"+((b.startMs+b.durationMs)/1000).toFixed(2)+" s";blocks.append(p);}
 const behaviors=$("motion-ai-behaviors");behaviors.replaceChildren();
 function detail(s){const p=document.createElement("p");p.textContent=s;behaviors.append(p);}
 for(const l of candidate.links)detail(names.get(l.leader)+" → "+names.get(l.follower)+" · "+LINK_MODES.find(([id])=>id===l.mode)[1]+(l.mode==="spring"?" · weight "+l.weight+" / damping "+l.damping:l.mode==="lag"?" · "+l.delayMs+" ms":""));
 for(const r of candidate.paths)detail(names.get(r.target)+" · "+r.points.length+" route points · "+(r.closed?"return to start":"open path")+" · full clip");
 if(candidate.camera){const c=candidate.camera;detail("Camera · "+CAMERA_MOVES.find(([id])=>id===c.move)[1]+" · "+CAMERA_FRAMES.find(([id])=>id===c.frame)[1]+" · strength "+c.strength+"% · focus "+(names.get(c.focus)||"artboard center")+" · "+c.depth.length+" depth changes");}
 $("motion-ai-usage").textContent=candidate.localTest?"Local test · no API request":candidate.localSuggestion?"Editable suggestion · no additional API request":"Model: "+String(data.model||"configured model").slice(0,120)+(Number.isInteger(data.usage?.input_tokens)&&Number.isInteger(data.usage?.output_tokens)?" · "+data.usage.input_tokens+" input / "+data.usage.output_tokens+" output tokens.":" · Token usage unavailable.");
 $("motion-ai-scrub").max=scene.durationMs;$("motion-ai-view").value="candidate";$("motion-ai-review").hidden=false;seek(0);
}
$("motion-ai-brief").addEventListener("input",availability);
$("motion-ai-scrub").addEventListener("input",drawMotionProposal);$("motion-ai-view").addEventListener("change",()=>draw(false));
$("motion-ai-play").onclick=()=>{if(aiPending&&!busy)$("play").click();};$("motion-ai-restart").onclick=()=>{if(aiPending&&!busy){seek(0);$("play").click();}};
for(const button of document.querySelectorAll("#motion-workspaces button"))button.addEventListener("click",()=>{if(!busy&&aiPending&&workspace.current!=="direct"){notice(aiPending.localTest?"Local playback test is temporary. Discard it before export.":"Animation proposal retained. Apply it to export, or discard it explicitly.");availability();}});
$("export-apply-proposal").onclick=()=>{$("motion-ai-accept").click();};
$("export-discard-proposal").onclick=()=>{$("motion-ai-discard").click();};
$("proposal-apply-main").onclick=()=>$("motion-ai-accept").click();
$("proposal-discard-main").onclick=()=>$("motion-ai-discard").click();
$("motion-test-local").onclick=()=>{
 if(!session||busy)return;
 stop();clearMotionProposal();
 try{
  // Deliberately isolate the renderer from all AI, camera, motion and relationship settings.
  // Original scene, visibility and history are not mutated.
  const base=neutralDirectorScene(scene),test=presetScene(base,{id:"float",target:"whole",strength:100,replace:true}),before=serialize();
  const testScene=test;
  session.validate(testScene);
  showMotionProposal({model:"local"},{scene:testScene,summary:"Temporary whole-artwork float: tests local rendering and playback, not AI quality.",roles:[],blocks:[],targets:["artwork-motion-root"],links:[],paths:[],camera:null,replacedBlocks:0,manualReplacements:0,localTest:true},before,session);
  motionAIStatus(aiPending.visual.motion?"Local playback test detected visible movement. AI generation is not involved.":"Local playback test did not detect visible movement. Check artwork visibility and covering layers before paying for another proposal.");
  availability();$("play").click();
 }catch(e){clearMotionProposal("Local playback test failed: "+e.message);availability();}
};
$("motion-ai-cancel").onclick=()=>aiAbort?.abort();
$("motion-ai-generate").onclick=async()=>{
 if(!session||busy||!$("motion-ai-brief").value.trim())return;
 let sent=false;stop();clearMotionProposal();busy=true;availability();$("motion-ai-cancel").hidden=false;aiAbort=new AbortController();const before=serialize(),requestSession=session;
 const timer=setTimeout(()=>aiAbort?.abort(),DIRECTOR_LIMITS.timeoutMs+15000);
 try{
  const permissions={links:$("motion-ai-links").checked,paths:$("motion-ai-paths").checked,camera:$("motion-ai-camera").checked};
  const prepared=prepareDirectorScene(scene,$("motion-ai-scope").value,$("preset-target").value,session.whiteFields,Object.values(permissions).some(Boolean)?permissions:null),includePreview=$("motion-ai-image").checked;
  const input=validateDirectorInput({...prepared.metadata,prompt:$("motion-ai-brief").value.trim(),style:$("motion-ai-style").value,includePreview,image:includePreview?directorPreviewImage():null});
  motionAIStatus("Requesting one choreography proposal. Original animation unchanged.");
  sent=true;const response=await fetch("/api/ai/motion",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(input),signal:aiAbort.signal});
  const data=await response.json();if(!response.ok)throw Error(String(data.error||"Motion Director request failed.").slice(0,300));
  if(session!==requestSession||serialize()!==before)throw Error("Animation changed while the request was running.");
  const candidate=candidateFromDirector(prepared.base,input,data.proposal);session.validate(candidate.scene);showMotionProposal(data,candidate,before,requestSession);motionAIStatus(aiPending.visual.motion&&aiPending.visual.different?"Proposal ready. Playing in the main preview; apply to keep it.":"Proposal ready with a visual-motion warning. Review before applying.");
 }catch(e){clearMotionProposal((e.name==="AbortError"?"Stopped waiting for the proposal.":e.message)+(sent?" The provider may have billed the attempt. No automatic retry.":" Original animation unchanged."));}
 finally{clearTimeout(timer);aiAbort=null;busy=false;$("motion-ai-cancel").hidden=true;availability();if(aiPending)$("play").click();}
};
$("motion-ai-accept").onclick=()=>{if(!aiPending||busy||aiPending.localTest)return;if(aiPending.session!==session||aiPending.before!==serialize()){clearMotionProposal("Animation changed; generate a new proposal.");availability();return;}const p=aiPending;if((!p.visual.visible||!p.visual.motion||!p.visual.different)&&!confirm("The sampled preview shows no visible new animation. Apply this proposal anyway?"))return;clearMotionProposal("Applied to editable motion blocks.");try{selectedBlock=null;activeObject=p.targets[0]||activeObject;let next=p.scene;if($("motion-ai-adopt-roles").checked){for(const r of p.roles){if(next.objects.some(o=>o.id===r.target&&o.kind==="layer")&&artworkAnnotation(next,r.target).role==="unknown"){next=setArtworkAnnotation(next,{...artworkAnnotation(next,r.target),role:r.role});}}}commitScene(next,p.localSuggestion?"Suggested choreography applied. Undo restores previous animation.":"AI choreography applied. Undo restores previous animation.",true);}catch(e){motionAIStatus(e.message);}availability();};
$("motion-ai-discard").onclick=()=>{clearMotionProposal("Proposal discarded. Original animation unchanged.");availability();};
for(const [id,opts,initial] of [["compose-in",ENTRANCES,"fade"],["compose-mid",MOVEMENTS,"living"],["compose-out",EXITS,"fade"]]){$(id).replaceChildren(...opts.map(([key,label])=>new Option(label,key)));$(id).value=initial;}
function composerOptions(){const target=$("composer-target").value;return {target:target==="selected"?($("preset-target").value||"whole"):target,entrance:$("compose-in").value,movement:$("compose-mid").value,exit:$("compose-out").value,pacing:$("compose-pace").value,repeats:Number($("compose-repeat").value),direction:$("compose-direction").value,strength:Number($("preset-strength").value),stagger:$("compose-stagger").checked};}
function syncCompositionDraft(){
 const o=composerOptions(),[a,z]=PACING[o.pacing],i=o.entrance==="none"?0:a,e=o.exit==="none"?0:z,m=1-i-e;
 for(const [id,f,label] of [["phase-in",i,"In"],["phase-mid",m,"Move"],["phase-out",e,"Out"]]){const el=$(id);el.hidden=f===0;el.style.flexBasis=(f*100)+"%";el.textContent=label;}
 $("compose-summary").textContent=(scene?"Draft · "+(scene.durationMs/1000).toFixed(1)+" s · ":"Draft · ")+Math.round(i*100)+"% entrance / "+Math.round(m*100)+"% main / "+Math.round(e*100)+"% exit. "+(o.target==="layers"&&o.stagger?"Layer cascade enabled.":"Apply to preview.");
 $("compose-stagger").disabled=busy||!session||$("composer-target").value!=="layers";
}
for(const id of ["composer-target","compose-in","compose-mid","compose-out","compose-pace","compose-repeat","compose-direction","compose-stagger"])$(id).addEventListener("change",syncCompositionDraft);
$("compose-apply").onclick=()=>{if(!scene||busy||!canBake())return;try{const options=composerOptions(),plan=compositionPlan(scene,options);if(plan.conflicts&&!confirm("Replace existing movement on "+plan.targets.length+" target(s)? Other objects will be kept."))return;const result=composeMotion(scene,{...options,replace:!!plan.conflicts});activeObject=result.targets[0];commitScene(result.scene,"Sequence applied to "+result.targets.length+" target(s). Play or scrub to review. Undo restores previous motion.",true);}catch(e){notice(e.message,true);}};
syncCompositionDraft();
for(const category of ["Entrance","Continuous motion","Expression","Exit"]){const group=document.createElement("optgroup");group.label=category;for(const e of BLOCK_EFFECTS.filter(e=>effectCategory(e.id)===category))group.append(new Option(e.label,e.id));$("block-effect").append(group);}
$("block-effect").value="float";
$("block-personality").replaceChildren(...PERSONALITIES.map(([id,label])=>new Option(label,id)));
$("motion-recipe").replaceChildren(...RECIPES.map(r=>new Option(r.name,r.id)));
function recipeTargetId(){return $("block-target").value==="whole"?"artwork-motion-root":$("block-target").value;}
$("block-target").addEventListener("change",availability);
$("motion-recipe").addEventListener("change",()=>{$("recipe-status").textContent=$("motion-recipe").value==="imported"?loadedRecipe.name+" · loaded recipe.":"Ready to apply to the chosen object.";});
$("apply-recipe").onclick=()=>{
 if(!scene||busy)return;
 try{const target=$("block-target").value,recipe=$("motion-recipe").value==="imported"?loadedRecipe:builtinRecipe($("motion-recipe").value);
 const hasBlocks=scene.program?.blocks.some(b=>b.target===recipeTargetId());
 if(hasBlocks&&!confirm("Replace the existing motion blocks on this object? Other objects will be kept."))return;
 let result;try{result=applyRecipe(scene,recipe,target,{replaceBlocks:!!hasBlocks});}catch(e){if(!e.message.includes("Confirm replacement")||!confirm("Replace existing manual keyframes on the affected properties?"))throw e;result=applyRecipe(scene,recipe,target,{replaceBlocks:!!hasBlocks,replaceManual:true});}
 selectedBlock=null;activeObject=result.target;commitScene(result.scene,recipe.name+" applied as editable blocks.",true);$("recipe-status").textContent=recipe.name+" · applied. Edit individual blocks below.";
 }catch(e){notice(e.message,true);}
};
$("save-recipe").onclick=()=>{try{const o=scene.objects.find(o=>o.id===recipeTargetId()),recipe=captureRecipe(scene,recipeTargetId(),(o?.name||"Custom motion").slice(0,100));saveBlob(new Blob([JSON.stringify(recipe,null,2)],{type:"application/json"}),"inklith-motion-recipe.json");$("recipe-status").textContent="Recipe download requested. It can be applied to other artwork.";}catch(e){notice(e.message,true);}};
$("load-recipe").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f||busy)return;try{if(f.size>RECIPE_MAX_BYTES)throw Error("Recipe file exceeds 100 KB.");const r=validateRecipe(JSON.parse(await f.text()));loadedRecipe=r;let opt=[...$("motion-recipe").options].find(o=>o.value==="imported");if(!opt){opt=new Option("","imported");$("motion-recipe").append(opt);}opt.textContent=r.name+" (loaded)";$("motion-recipe").value="imported";$("recipe-status").textContent=r.name+" · loaded, not applied.";}catch(e){notice(e.message,true);}};
$("block-preview").onclick=()=>{if(!scene||busy)return;seek(0);$("play").click();};

function renderBlocks(){
 if(!scene)return;
 const target=$("block-target"),old=target.value||"whole";
 target.replaceChildren(new Option("Whole artwork","whole"),...scene.objects.filter(o=>o.id!=="artwork-motion-root").map(o=>new Option(targetLabel(o),o.id)));target.value=[...target.options].some(o=>o.value===old)?old:"whole";
 $("block-start").max=scene.durationMs/1000;$("block-length").max=scene.durationMs/1000;
 const blocks=scene.program?.blocks||[],host=$("block-lanes");host.replaceChildren();
 if(!blocks.some(b=>b.id===selectedBlock))selectedBlock=null;
 if(!blocks.length){const p=document.createElement("p");p.className="hint";p.textContent="No applied blocks. Add one below.";host.append(p);}
 for(const targetId of [...new Set(blocks.map(b=>b.target))]){
  const row=document.createElement("div"),name=document.createElement("div"),lane=document.createElement("div");row.className="block-row";name.className="block-label";name.textContent=displayLabels.get(targetId)||targetId;name.title=name.textContent;lane.className="block-lane";
  // A separate lane for each block preserves selection even when compatible movements overlap.
  for(const b of blocks.filter(b=>b.target===targetId)){
   const strip=document.createElement("div"),button=document.createElement("button");strip.className="block-strip";button.className="motion-block";button.dataset.blockId=b.id;button.style.left=(100*b.startMs/scene.durationMs)+"%";button.style.width=(100*b.durationMs/scene.durationMs)+"%";button.textContent=blockEffect(b.effect).label;button.dataset.category=effectCategory(b.effect);button.title=button.textContent+" · "+b.startMs/1000+"–"+(b.startMs+b.durationMs)/1000+" s"+(b.personality?" · "+b.personality:"");button.setAttribute("aria-label",button.title);button.setAttribute("aria-pressed",String(b.id===selectedBlock));button.onclick=()=>selectBlock(b.id);strip.append(button);lane.append(strip);
  }
  row.append(name,lane);host.append(row);
 }
 $("block-selection").textContent=selectedBlock?"Editing selected motion block. Update to apply changes.":"Choose a movement and add it to the sequence.";
}
function selectBlock(id){
 const b=scene?.program?.blocks.find(b=>b.id===id);if(!b)return;selectedBlock=id;
 $("block-target").value=b.target==="artwork-motion-root"?"whole":b.target;$("block-effect").value=b.effect;$("block-start").value=b.startMs/1000;$("block-length").value=b.durationMs/1000;$("block-strength").value=b.strength;$("block-direction").value=b.direction;$("block-repeat").value=b.repeats;$("block-personality").value=b.personality||"original";
 renderBlocks();seek(b.startMs);
}
function blockInput(id,target){return {id,target,effect:$("block-effect").value,startMs:Math.round($("block-start").valueAsNumber*1000),durationMs:Math.round($("block-length").valueAsNumber*1000),strength:Number($("block-strength").value),direction:$("block-direction").value,repeats:Number($("block-repeat").value),...($("block-personality").value==="original"?{}:{personality:$("block-personality").value})};}
function changeBlock(mode){
 if(!scene||busy)return;
 try{
  let blocks=structuredClone(scene.program?.blocks||[]),base=scene;
  if(mode==="delete"){if(!selectedBlock)return;blocks=blocks.filter(b=>b.id!==selectedBlock);}
  else{
   const resolved=programTarget(scene,$("block-target").value);base=resolved.scene;
   const id=mode==="update"?selectedBlock:"block-"+crypto.randomUUID();if(!id)return;
   const b=blockInput(id,resolved.target);blocks=blocks.filter(x=>x.id!==id).concat(b);
  }
  let next;try{next=programEdit(base,blocks);}catch(e){if(!e.message.includes("Confirm replacement")||!confirm("Replace existing manual animation on these properties?"))throw e;next=programEdit(base,blocks,{replace:true});}
  commitScene(next,mode==="delete"?"Motion block removed.":"Motion blocks updated. Preview or select a block to edit.");
  if(mode==="delete"){selectedBlock=null;renderBlocks();availability();}
  else if(mode==="add"){selectedBlock=null;const end=Math.round(($("block-start").valueAsNumber+$("block-length").valueAsNumber)*1000);$("block-start").value=Math.min(end,scene.durationMs-100)/1000;renderBlocks();availability();}
  else{renderBlocks();availability();}
 }catch(e){notice(e.message,true);}
}
$("block-duplicate").onclick=()=>{if(!scene||busy)return;try{const b=scene.program?.blocks.find(b=>b.id===selectedBlock);if(!b)return;const copy={...b,id:"block-"+crypto.randomUUID(),startMs:b.startMs+b.durationMs};const next=programEdit(scene,scene.program.blocks.concat(copy));selectedBlock=copy.id;commitScene(next,"Motion block duplicated.");selectBlock(copy.id);}catch(e){notice(e.message,true);}};
$("block-add").onclick=()=>changeBlock("add");$("block-update").onclick=()=>changeBlock("update");$("block-delete").onclick=()=>changeBlock("delete");$("block-deselect").onclick=()=>{selectedBlock=null;renderBlocks();availability();};
for(const p of PRESETS){
 const b=document.createElement("button"),symbol=document.createElement("span"),name=document.createElement("strong"),hint=document.createElement("small");b.dataset.preset=p.id;symbol.className="preset-symbol";symbol.textContent=p.symbol;symbol.setAttribute("aria-hidden","true");name.textContent=p.label;hint.textContent=p.hint;b.append(symbol,name,hint);
 b.onclick=()=>{if(!canBake())return;try{const target=$("preset-target").value,conflicts=scene.tracks.some(t=>t.objectId===targetID()&&presetChannels(p.id).includes(t.channel));if(conflicts&&!confirm("Replace the overlapping motion on this target? Other movements will be kept."))return;
 const next=presetScene(scene,{id:p.id,target,strength:Number($("preset-strength").value),replace:conflicts});activeObject=targetID();commitScene(next,p.label+" added. Press Play to replay; combine a different motion to build on it.",true);
 }catch(e){notice(e.message,true);}};$("preset-grid").append(b);
}
$("preset-strength").oninput=()=>{$("strength-label").textContent=Number($("preset-strength").value)<40?"Subtle":Number($("preset-strength").value)>70?"Strong":"Medium";};
$("preset-strength").title="Strength applies to the next motion you choose.";
$("preset-target").onchange=()=>{if(!session)return;stop();const id=targetID();if(scene.objects.some(o=>o.id===id)){activeObject=id;refresh();}};
$("clear-motion").onclick=()=>{if(!canBake())return;try{const id=targetID(),next=detachProgram(scene);next.tracks=next.tracks.filter(t=>t.objectId!==id);commitScene(next,"Motion removed from selected target.");}catch(e){notice(e.message,true);}};
$("toggle-layer").onclick=()=>{const o=scene.objects.find(o=>o.id===activeObject);if(o?.kind==="layer")command({type:"set-visible",objectId:o.id,visible:!o.visible});};
$("hide-white-fields").onclick=()=>{try{const next=structuredClone(scene);for(const o of next.objects)if(session.whiteFields.includes(o.id))o.visible=false;commitScene(next,"Possible white background hidden in this animation. Undo or Show selected layer restores it.");}catch(e){notice(e.message,true);}};
// Advanced timeline visibility is managed by the Motion Studio workspace controller.
$("save-frame").onclick=()=>{try{stop();const out=document.createElement("canvas");[out.width,out.height]=cameraFrameDimensions(scene);renderer.render(out,position);out.toBlob(blob=>{out.width=out.height=1;if(!blob){notice("PNG encoding failed.",true);return;}const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=filename.replace(/\.zip$/i,"")+"-"+Math.round(position)+"ms.png";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);notice("Transparent-capable PNG frame download requested.");},"image/png");}catch(e){notice(e.message,true);}};
function saveBlob(blob,name){const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
 $("save-package").onclick=()=>{if(sourcePackage)saveBlob(sourcePackage,filename);};
 $("clip-duration").onchange=()=>{try{commitScene((scene.program?retimeProgram:retimeMotion)(scene,Number($("clip-duration").value)),"Clip duration updated. All movements retimed together.");}catch(e){notice(e.message,true);refresh();}};
 function exportStatus(state,message){const el=$("export-status");el.dataset.state=state;el.textContent=message;}
function clearExportResult(){
 const old=exportedAnimation;exportedAnimation=null;$("export-result").hidden=true;
 const v=$("export-video-preview");v.pause();v.removeAttribute("src");v.load();$("export-gif-preview").removeAttribute("src");$("export-download").removeAttribute("href");
 if(old)URL.revokeObjectURL(old.url);
}
function setExportResult(result,verification){
 clearExportResult();const name=filename.replace(/\.zip$/i,"")+"."+result.extension,url=URL.createObjectURL(result.blob);
 exportedAnimation={...result,url,name,session,scene:serialize()};
 const gif=result.extension==="gif",v=$("export-video-preview"),img=$("export-gif-preview");
 v.hidden=gif;img.hidden=!gif;if(gif)img.src=url;else v.src=url;
 $("export-details").textContent=result.method+" · "+result.width+" × "+result.height+" · "+(scene.durationMs/1000)+" s · "+(result.blob.size/1048576).toFixed(2)+" MB"+(result.frameCount?" · "+result.frameCount+" frames":"");
 $("export-verification").textContent=verification.message;$("export-verification").dataset.warning=String(verification.status!=="verified");
 $("export-download").href=url;$("export-download").download=name;
 $("export-share").hidden=!(typeof navigator.share==="function"&&typeof navigator.canShare==="function");
 $("export-result").hidden=false;
}
$("export-download").onclick=e=>{if(busy||!exportedAnimation)e.preventDefault();};
$("export-share").onclick=async()=>{
 if(!exportedAnimation||busy)return;
 try{const f=new File([exportedAnimation.blob],exportedAnimation.name,{type:exportedAnimation.blob.type});if(!navigator.canShare({files:[f]})){notice("File sharing unavailable for this format. Use Download.",true);return;}await navigator.share({files:[f]});}
 catch(e){if(e.name!=="AbortError")notice("Share failed. Use Download instead.",true);}
};
$("export-format").onchange=()=>{
 const bg=$("video-background"),gif=$("export-format").value==="gif";
 bg.querySelector('[value="transparent"]').disabled=!gif;
 if(!gif&&bg.value==="transparent")bg.value="#141417";
 $("export-fps").disabled=busy||!session||$("export-format").value==="gif";$("video-hint").textContent=$("export-format").value==="gif"?"GIF · 12 fps, maximum 480 px, choose opaque or transparent. Transparent uses 255 colors and a 50% alpha cutoff.":"Automatic prefers frame-by-frame MP4 when available; compatibility capture needs a visible tab.";};
$("export-video").onclick=async()=>{
 if(!session||busy||aiPending)return;stop();
 const trace=motionTrace("motion.export");
 let motion;
 try{motion=inspectExportMotion(scene,renderer,$("video-background").value);}
 catch(e){motionFinish(trace,"failed","VALIDATION_FAILED");exportStatus("failed","Source-motion check failed: "+e.message);notice(e.message,true);return;}
 if(!motion.motion&&!confirm("No visible movement was detected in the committed scene ("+motion.samples+" sampled frames). Export a possibly static animation anyway? Cancel to return to Direct and apply or create movement.")){
  motionFinish(trace,"cancelled","CANCELLED");exportStatus("idle","No visible source motion detected. Apply animation in Direct or add movement before exporting.");notice("Export not started: no visible movement detected in committed scene.",true);return;
 }
 clearExportResult();busy=true;videoAbort=new AbortController();const status=$("export-status");status.dataset.attempt=String(Number(status.dataset.attempt)+1);exportStatus("rendering","Rendering animation locally…");availability();$("cancel-video").hidden=false;$("video-progress").hidden=false;$("video-progress").value=0;notice("Rendering animation locally. Keep this tab open.");
 try{
  const [width,height]=cameraFrameDimensions(scene),background=$("video-background").value;
  const result=await exportMotionAnimation(renderer,{width,height,durationMs:scene.durationMs,background,format:$("export-format").value,edge:Number($("export-size").value),fps:Number($("export-fps").value),signal:videoAbort.signal,onProgress:v=>{$("video-progress").value=v;}});
  exportStatus("verifying","Checking encoded animation…");notice("Checking encoded animation…");
  const verification=await verifyExport(result,renderer,scene.durationMs,background,videoAbort.signal,motion);
  $("video-progress").value=1;setExportResult(result,verification);
  motionFinish(trace,"success","OK",{sourceCount:scene.objects.length,byteCount:result.blob.size});
  exportStatus("ready","Animation ready. Preview, then download or share.");notice("Animation ready. Play the exported file below, then select Download or Share.");
 }catch(e){motionFinish(trace,videoAbort?.signal.aborted?"cancelled":"failed",videoAbort?.signal.aborted?"CANCELLED":"VALIDATION_FAILED");exportStatus("failed",e.message);notice("Export failed: "+e.message+" No animation was downloaded. Try 480 px, compatibility video or GIF.",true);console.error("Motion export failed",e);}
 finally{videoAbort=null;busy=false;$("cancel-video").hidden=true;$("video-progress").hidden=true;availability();$("export-format").onchange();}
};
$("cancel-video").onclick=()=>videoAbort?.abort();
 $("set-key").onclick=()=>{const ms=$("key-time").valueAsNumber,value=$("key-value").valueAsNumber;if(!Number.isInteger(ms)||!Number.isFinite(value)){notice("Enter a valid time and value.",true);return;}command({type:"set-key",objectId:activeObject,channel:activeChannel,key:{ms,value,ease:$("ease").value}});if(scene.tracks.some(t=>t.objectId===activeObject&&t.channel===activeChannel&&t.keys.some(k=>k.ms===ms)))seek(ms);};
$("delete-key").onclick=()=>{const key=currentKey();if(key)command({type:"delete-key",objectId:activeObject,channel:activeChannel,ms:key.ms});};
$("undo-motion").onclick=()=>{stop();scene=history.undo();newClock();position=clock.position;refresh();notice("Motion edit undone.");};
$("redo-motion").onclick=()=>{stop();scene=history.redo();newClock();position=clock.position;refresh();notice("Motion edit restored.");};
$("object").onchange=()=>{stop();activeObject=$("object").value;keyPage=0;refresh();};
$("channel").onchange=()=>{stop();activeChannel=$("channel").value;keyPage=0;renderTracks();draw(true);};
$("scrub").oninput=()=>seek(Number($("scrub").value));
$("start").onclick=()=>seek(0);$("end").onclick=()=>seek(scene.durationMs);
$("loop").onchange=()=>{stop();newClock();draw(true);};
function animate(){
 raf=0;
 if(!clock?.playing){$("play").textContent="Play";$("motion-ai-play").textContent="Play preview";return;}
 try{
  const now=performance.now();position=clock.tick(now);
  if(!draw())return; // A failed render must not be retried or overwritten by a final redraw.
  sampleLivePlayback(now,!clock.playing);
  if(clock.playing)raf=requestAnimationFrame(animate);
  else{draw(true);$("play").textContent="Play";$("motion-ai-play").textContent="Play preview";if(playbackStatus.dataset.state==="playing")playbackMessage("ended","Playback reached the end.");}
 }catch(e){stop();playbackMessage("clock-error","Playback failed: "+e.message);notice(e.message,true);}
}
$("play").onclick=()=>{
 if(!clock||busy)return;
 if(clock.playing){stop();draw(true);return;}
 try{position=clock.play(performance.now());$("play").textContent="Pause";$("motion-ai-play").textContent="Pause preview";
  if(!playbackProbe)playbackMessage("playing","Playing. Diagnose playback to verify visible motion.");
  raf=requestAnimationFrame(animate);
 }catch(e){stop();playbackMessage("clock-error","Playback could not start: "+e.message);notice(e.message,true);}
};
diagnosePlayback.onclick=()=>{
 if(!session||busy||!clock)return;
 stop();let probe=null;
 try{
  if(!seek(0))return;
  const reviewing=aiPending?.baseScene===scene&&aiPending.session===session&&$("motion-ai-view").value!=="original",selectedScene=reviewing?aiPending.scene:scene,selectedRenderer=reviewing?aiPending.candidateRenderer:renderer;
  probe=document.createElement("canvas");probe.width=probe.height=128;
  const ctx=probe.getContext("2d",{willReadFrequently:true});if(!ctx)throw Error("Canvas analysis unavailable.");
  let first=null,expected=0;
  for(const ms of auditTimes(selectedScene)){selectedRenderer.render(probe,ms);const data=ctx.getImageData(0,0,128,128).data;if(first)expected=Math.max(expected,changedPixels(first,data));else first=data;}
  ctx.clearRect(0,0,128,128);ctx.drawImage(canvas,0,0,128,128);
  const now=performance.now(),p={canvas:probe,ctx,first:ctx.getImageData(0,0,128,128).data,expected:expected>=2,changed:0,started:now,lastFrame:now,lastSample:now,interval:Math.max(40,scene.durationMs/40),duration:scene.durationMs,watchdog:0};
  playbackProbe=p;probe=null;
  playbackMessage("checking",(p.expected?"Source movement detected.":"No source movement detected in sampled frames.")+" Checking live canvas playback…");
  p.watchdog=setInterval(()=>{if(playbackProbe===p&&!document.hidden&&performance.now()-p.lastFrame>1500){stop();playbackMessage("stalled","Playback frame scheduling stalled while the tab was visible.");}},500);
  $("play").click();
 }catch(e){if(probe)probe.width=probe.height=1;if(playbackProbe)finishPlaybackProbe("diagnostic-error","Playback diagnostic failed: "+e.message);else playbackMessage("diagnostic-error","Playback diagnostic failed: "+e.message);}
};
document.addEventListener("visibilitychange",()=>{if(document.hidden&&clock?.playing){stop("Playback paused because the tab was hidden. Press Play to resume.");draw(true);}});
document.addEventListener("keydown",e=>{if(!session||busy||e.defaultPrevented||e.target.closest?.("input,select,button,a,textarea,[contenteditable]"))return;if(e.code==="Space"){e.preventDefault();$("play").click();}else if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();seek(position+(e.key==="ArrowLeft"?-1:1)*1000/scene.fps);}});
window.addEventListener("beforeunload",e=>{if(dirty()){e.preventDefault();e.returnValue="";}});
window.addEventListener("pagehide",e=>{aiAbort?.abort();videoAbort?.abort();stop();if(!e.persisted){clearExportResult();session?.dispose();}});
availability();
$("export-format").onchange();
$("save-project-motion").onclick=async()=>{
 if(!projectMotion||!scene||!sourcePackage||busy)return;
 const current=projectMotion,snapshot=serialize(),file=sourcePackage;
 try{
  $("save-project-motion").disabled=true;
  const token=await writeProjectMotion(current.identity,{package:file,scene:snapshot,name:filename,sourceProjectId:current.sourceProjectId??current.identity.projectId},current.token);
  if(projectMotion===current){projectMotion={...current,token};saved=snapshot;notice("Motion saved locally with this exact artwork revision.");$("motion-project-status").textContent="Saved with the Illustration project. Open Motion again to resume; export the Studio ZIP from Illustration to carry saved Motion with the project.";}
 }catch(e){notice(e.message,true);$("motion-project-status").textContent="Local save failed. Export the matching ZIP and scene; previous saved data was not removed.";}
 finally{availability();}
};
async function receiveProjectMotion(file,context){
 let accepted=null;
 if(context?.identity){
  try{
   const bytes=new Uint8Array(await file.arrayBuffer()),zip=readMotionZip(bytes);
   const artwork=JSON.parse(new TextDecoder().decode(zip.read("artwork.json"))),identity=await motionProjectIdentity(artwork);
   projectMotionKey(context.identity);if(identity.revision!==context.identity.revision||identity.projectId!==(context.sourceProjectId??context.identity.projectId))throw Error("Motion project identity mismatch.");
   accepted={identity:context.identity,sourceProjectId:identity.projectId,token:typeof context.token==="string"?context.token:null};
  }catch(e){notice("Project association could not be verified: "+e.message,true);return false;}
 }
 if(!await loadFile(file,"package"))return false;
 if(accepted&&typeof context.scene==="string"){
  if(!await loadFile(new File([context.scene],"saved-project.motion.json",{type:"application/json"}),"scene"))return false;
 }
 if(accepted){projectMotion=accepted;$("motion-project-status").textContent=context.scene?"Recovered saved Motion for this artwork revision.":"Save Motion here to resume this artwork without exporting and importing a ZIP.";availability();}
 return true;
}
if(receiveMotionHandoff(receiveProjectMotion,message=>notice(message,true)))notice("Receiving artwork from INKLITH…");
