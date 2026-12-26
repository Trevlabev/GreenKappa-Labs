import {compileReimaginationScene,reimaginationReport,STRUCTURAL_GUIDE_ROLES,contourParentAllowed} from "./semantic-reimagination.mjs";
import {semanticSolidFamily} from "./semantic-solids.mjs";
import {semanticMaterialState,editSemanticMaterial} from "./semantic-material.mjs";
import {pivotTowardParentMesh} from "./pivot-pose.mjs";
import {renderGeometry as render,geometryShotBounds} from "./geometry-render.mjs";
import {evaluateFramedJSON,rotate,geometryPartLabel,framedRecipeText,scaleFramedSweep} from "./frames.mjs";
import {validateGeometryMotion,geometryMotionPose,geometryMotionPreview,geometryMotionEnvelope,exportGeometryMotion,pairedArtworkHinge} from "./geometry-motion.mjs";
import {validateGeometryProductionReport} from "./geometry-production-plan.mjs";
import {readProjectGeometry,saveProjectGeometry,projectMotionKey,onProjectGeometryChange} from "./motion-project-store.mjs";
import {exampleAssemblyRecipe,assemblyFromOutline,assemblyFromArtwork,rasterVolumeProposals,semanticRasterVolumeProposals,isolateFlatBackground,projectedAssemblyCoverage} from "./procedural-assembly.mjs";
import {artworkRevolutionRecipe,artworkExtrusionRecipe,artworkSectionLoftRecipe,resampleSectionRadii,evaluateRecipe,vertexNormals} from "./procedural-geometry-core.mjs";
// Local-only GLB builder within the existing Shape Construction controls.
const defaults=Object.freeze({
 "linked-assembly":{},
 "artwork-extrusion":{width:.2,depth:.02},
 "artwork-revolution":{height:.25,segments:48},
 "artwork-loft":{width:.25,height:.25,segments:48,levels:8},
 plate:{width:1.2,length:.8,depth:.14,chamfer:.12,bevel:.15},
 gear:{radius:.55,root:.78,depth:.12,teeth:16},
 crystal:{radius:.35,height:1.6,sides:6,tip:.16},
 cylinder:{radius:.4,height:1.1,segments:48},
 torus:{radius:.6,tube:.16,segments:48,profileSegments:16},
 vessel:{radius:.42,height:1,wall:.07,segments:48}
});
const labels={width:"Width (m)",length:"Length (m)",depth:"Depth (m)",height:"Height (m)",radius:"Radius (m)",wall:"Wall thickness (m)",tube:"Tube radius (m)",chamfer:"Chamfer ratio",bevel:"Bevel ratio",root:"Tooth root ratio",tip:"Tip ratio",profileSegments:"Profile segments",levels:"Cross-section levels"};
export function installProceduralGeometry(root,download,diagnostics,sourceOutline,projectIdentity,sourceParts,sourceRaster,placeFrame,sourceSemanticParts,sourceGeometryPlan){
 const at=id=>root.querySelector("#"+id),family=at("procedural-geometry-family"),controls=at("procedural-geometry-parameters"),color=at("procedural-geometry-color"),build=at("procedural-geometry-build"),cancel=at("procedural-geometry-cancel"),save=at("procedural-geometry-glb"),source=at("procedural-geometry-source"),canvas=at("procedural-geometry-preview"),status=at("procedural-geometry-status");
 const guide=document.createElement("section");guide.className="studio-feature-guide geometry-studio-guide";guide.id="geometry-feature-guide";guide.tabIndex=-1;guide.setAttribute("aria-label","3D workflow shortcuts");guide.innerHTML='<p class="geometry-eyebrow">DIMENSIONAL STUDIO</p><h3>Make artwork dimensional</h3><p class="hint">Create a new editable model without changing the original illustration.</p><details class="geometry-other-workflows" id="geometry-other-workflows"><summary>Build, refine or reopen a study</summary><div class="studio-feature-grid"></div></details>';const panel=root.closest("[data-panel]");if(panel)panel.prepend(guide);else root.before(guide);
 function revealFeature(id,mode=null){if(mode&&family.value!==mode){if(worker){status.textContent="Wait for or cancel the current build before changing workflow.";return;}family.value=mode;family.dispatchEvent(new Event("change",{bubbles:true}));}requestAnimationFrame(()=>{const target=at(id);if(!target)return;for(let p=target.parentElement;p;p=p.parentElement)if(p instanceof HTMLDetailsElement)p.open=true;target.scrollIntoView({block:"nearest"});target.focus({preventScroll:true});});}
 const workflows=[["Image or cutout","Build from a local image or current artwork","procedural-image-workflow","linked-assembly"],["Selected parts","Build linked rounded or inflated forms","procedural-assembly-inflated","linked-assembly"],["Model from shapes","Choose procedural geometry family","procedural-geometry-family",null],["Saved studies","Reopen editable project geometry","geometry-project-studies",null],["Animate model","Author pivot tracks on a built assembly","geometry-motion-part",null]];
 for(const [label,hint,id,mode] of workflows){const b=document.createElement("button");b.type="button";b.dataset.geometryShortcut=id;b.textContent=label;const detail=document.createElement("small");detail.textContent=hint;b.append(detail);b.onclick=()=>{if(id==="geometry-motion-part"&&!result?.source?.parts){status.textContent="Build a linked assembly first, or reopen a saved study.";revealFeature("procedural-geometry-family","linked-assembly");return;}revealFeature(id,mode);};guide.querySelector(".studio-feature-grid").append(b);}
 const boundStudyKey=value=>value?.studyKey??value?.productionKey??null;
 async function currentStudyKey(){return projectIdentity?projectMotionKey(await projectIdentity()):null;}
 async function requireCurrentStudy(snapshot){
  const key=boundStudyKey(snapshot);
  if(key&&key!==await currentStudyKey())throw Error("Artwork revision changed. Reopen the study from its original artwork or rebuild.");
  if(result!==snapshot)throw Error("The geometry preview changed. Try again.");
 }
 const assembly=at("procedural-assembly-controls"),recipeText=at("procedural-assembly-recipe"),loadExample=at("procedural-assembly-example"),singleColor=color.closest("label");
 const poseBox=at("procedural-assembly-pose"),posePart=at("procedural-pose-part"),poseAxis=at("procedural-pose-axis"),poseDegrees=at("procedural-pose-degrees"),posePreview=at("procedural-pose-preview"),poseRest=at("procedural-pose-rest");
 const curveOption=at("procedural-geometry-curve-option"),sampleCurves=at("procedural-geometry-curves");
 const rounded=at("procedural-assembly-rounded"),fromParts=at("procedural-assembly-from-parts"),fromOutline=at("procedural-assembly-from-outline"),baseWidth=at("procedural-assembly-base-width"),baseDepth=at("procedural-assembly-base-depth");
 let worker=null,result=null,lastSavedResult=null,handle=null,validatedText=null,importedProfile=null,studyGeneration=0,studyTimer=null,studyBusy=false,studies=[],studyKey=null,studyNotice=null;
 const orbit=document.createElement("div");orbit.className="grid2";
 const angle=(name,min,max,value)=>{const label=document.createElement("label"),input=document.createElement("input");label.textContent=name;input.type="range";input.min=min;input.max=max;input.value=value;label.append(input);orbit.append(label);return input;};
 const yaw=angle("Preview orbit",0,360,30),pitch=angle("Preview elevation",-85,85,35);canvas.after(orbit);
 const enlarge=document.createElement("button");enlarge.type="button";enlarge.id="geometry-large-preview-open";enlarge.textContent="Open large 3D preview";canvas.after(enlarge);
 const large=document.createElement("dialog");large.id="geometry-large-preview";large.setAttribute("aria-label","Large 3D preview");large.innerHTML='<header><strong>3D preview</strong><button type="button" id="geometry-large-close">Close</button></header><canvas width="1000" height="650" id="geometry-large-canvas" aria-label="Enlarged 3D render"></canvas><div class="grid2"><label>Orbit <input id="geometry-large-yaw" type="range" min="0" max="360" value="30"></label><label>Elevation <input id="geometry-large-pitch" type="range" min="-85" max="85" value="35"></label></div><div id="geometry-large-motion-controls" hidden><label>Motion time <input id="geometry-large-time" type="range" min="0" max="2" value="0" step=".025"></label><div class="grid2"><button id="geometry-large-play" type="button">Play loop</button><button id="geometry-large-pause" type="button">Pause</button></div></div>';document.body.append(large);
 const largeAt=id=>large.querySelector("#geometry-large-"+id),largeCanvas=largeAt("canvas");let activePreview=null,activeShot=null,shotCache=null;
 function renderAll(asset,shot=null){activePreview=asset;activeShot=shot;render(canvas,asset,Number(yaw.value),Number(pitch.value),shot);if(large.open){largeAt("yaw").value=yaw.value;largeAt("pitch").value=pitch.value;render(largeCanvas,asset,Number(yaw.value),Number(pitch.value),shot,{lighting:largeAt("lighting").value});}}
 const bodyFrame=document.createElement("button");bodyFrame.type="button";bodyFrame.textContent="Place current 3D frame in Body Studio";bodyFrame.id="geometry-body-frame";bodyFrame.disabled=true;enlarge.after(bodyFrame);
 bodyFrame.onclick=async()=>{if(!activePreview||!placeFrame||!projectIdentity)return;bodyFrame.disabled=true;stopMotion();let frame;try{const snapshot=activePreview,identity=await projectIdentity(),key=boundStudyKey(result);if(key&&key!==projectMotionKey(identity))throw Error("Artwork revision changed. Reopen or rebuild the native study before placing it.");if(snapshot!==activePreview)throw Error("Preview changed. Try again.");frame=document.createElement("canvas");frame.width=768;frame.height=512;render(frame,snapshot,Number(yaw.value),Number(pitch.value),activeShot);await placeFrame(frame,snapshot.recipe.id+" 3D frame",identity);status.textContent="Rendered 3D frame placed on the current anatomical region. Original artwork and editable geometry unchanged.";}catch(e){status.textContent=e.message;}finally{if(frame)frame.width=frame.height=1;bodyFrame.disabled=!activePreview;}};
 enlarge.onclick=()=>{if(!activePreview)return;largeAt("motion-controls").hidden=!animation.tracks.length;largeAt("time").max=String(animation.duration);largeAt("time").value=mt.value;large.showModal();stage.scrollTop=0;quickActions.scrollTop=0;renderAll(activePreview,activeShot);};
 const quickActions=document.createElement("div");quickActions.id="geometry-large-quick-actions";quickActions.hidden=true;quickActions.className="geometry-large-actions";quickActions.innerHTML='<p id="geometry-large-quick-status" class="hint" role="status"></p><div class="geometry-quick-views" role="group" aria-label="Model viewpoints"><button type="button" data-view="0,0">Front</button><button type="button" data-view="35,15">3/4 view</button><button type="button" data-view="90,0">Side</button><button type="button" data-view="180,0">Rear</button></div><label class="geometry-preview-backdrop">Preview backdrop <select id="geometry-large-backdrop"><option value="dark">Dark</option><option value="neutral" selected>Neutral</option><option value="light">Light</option></select></label><details id="geometry-large-production-plan" hidden><summary>Semantic production plan</summary><p id="geometry-large-plan-summary" class="hint"></p><ol id="geometry-large-plan-list"></ol><button id="geometry-large-plan-download" type="button">Download production plan &amp; execution report</button></details><details id="geometry-large-projection-audit" hidden><summary>Compare front silhouette with source</summary><p class="hint">Green: covered artwork. Amber: missing. Blue: extra front projection. Depth and hidden sides are not evaluated.</p><canvas id="geometry-large-projection-map" width="1" height="1" aria-label="Actual projected silhouette compared with original source mask"></canvas></details><details id="geometry-large-part-list"><summary>Separate editable parts</summary><ul id="geometry-large-parts"></ul></details><div class="grid2"><button id="geometry-large-edit" type="button">Edit 3D model</button><button id="geometry-large-save" type="button">Save model to project</button><button id="geometry-large-download" type="button">Download GLB</button><button id="geometry-large-editable" type="button">Download editable source</button><button id="geometry-large-regions" type="button">Review detected parts</button></div>';largeAt("yaw").closest(".grid2").after(quickActions);
 // Fixed canvas stage with its own camera/lighting controls; the production
 // inspector scrolls independently so reading long plans never hides the model.
 const stage=document.createElement("section");stage.className="geometry-large-stage";stage.setAttribute("aria-label","3D model and camera");
 const camera=largeAt("yaw").closest(".grid2"),views=quickActions.querySelector(".geometry-quick-views"),backdrop=largeAt("backdrop").closest("label");
 const display=document.createElement("div");display.className="geometry-large-display";const light=document.createElement("label");light.textContent="Lighting";light.innerHTML+=' <select id="geometry-large-lighting"><option value="studio">Studio form</option><option value="artwork">Artwork colors</option><option value="clay">Neutral clay</option></select>';display.append(light,backdrop);
 const cameraSettings=document.createElement("details");cameraSettings.className="geometry-camera-settings";cameraSettings.innerHTML='<summary>Fine camera & lighting</summary>';
 largeCanvas.before(stage);stage.append(largeCanvas,views,cameraSettings,largeAt("motion-controls"));cameraSettings.append(camera,display);large.append(quickActions);
 quickActions.insertBefore(quickActions.querySelector(".grid2"),largeAt("production-plan"));
 const actionGrid=quickActions.querySelector(".grid2"),exportDetails=document.createElement("details");exportDetails.className="geometry-export-options";exportDetails.innerHTML='<summary>Export files</summary>';
 const exportGrid=document.createElement("div");exportGrid.className="grid2";exportDetails.append(exportGrid);actionGrid.after(exportDetails);
 exportGrid.append(largeAt("download"),largeAt("editable"));const reportActions=document.createElement("div");reportActions.className="geometry-detail-actions";actionGrid.after(reportActions);reportActions.append(largeAt("regions"));
 largeAt("save").classList.add("primary");largeAt("edit").textContent="Refine model";largeAt("save").textContent="Save study";largeAt("regions").textContent="Review detected parts";

 const sourceCompare=document.createElement("details");sourceCompare.id="geometry-large-source-compare";sourceCompare.hidden=true;sourceCompare.innerHTML='<summary>Original artwork · local comparison</summary><canvas id="geometry-large-source-canvas" width="1" height="1" aria-label="Original visible artwork for interpretation comparison"></canvas><p id="geometry-large-source-focus" role="status" class="hint" hidden></p><button type="button" id="geometry-large-source-clear" hidden>Clear source highlight</button><p class="hint">Private local preview only. A creative interpretation can simplify details or change proportions; compare the original and rotate the model before saving.</p>';quickActions.insertBefore(sourceCompare,largeAt("production-plan"));
 
 largeAt("lighting").onchange=()=>rotatePreview();
 let activeProduction=null;
 function openQuickPreview(summary,comparison=null,production=null,sourcePreview=null,sourceReview=null){
  quickActions.hidden=false;cameraSettings.open=false;exportDetails.open=false;largeAt("quick-status").textContent=summary;applyBackdrop();
  const reference=largeAt("source-canvas"),focus=largeAt("source-focus"),clearFocus=largeAt("source-clear");sourceCompare.hidden=!sourcePreview;sourceCompare.open=Boolean(sourcePreview)&&innerWidth>=900;focus.hidden=clearFocus.hidden=true;
  const validSource=sourcePreview&&sourcePreview.w>=1&&sourcePreview.h>=1&&sourcePreview.w<=320&&sourcePreview.h<=320&&sourcePreview.rgba?.length===sourcePreview.w*sourcePreview.h*4;
  function drawSource(mask=null,label=""){if(!validSource)return;reference.width=sourcePreview.w;reference.height=sourcePreview.h;const ctx=reference.getContext("2d"),pixels=ctx.createImageData(sourcePreview.w,sourcePreview.h);pixels.data.set(sourcePreview.rgba);if(mask){for(let i=0;i<mask.alpha.length;i++){const a=mask.alpha[i]/255*.72;if(!a)continue;const k=i*4;for(let c=0;c<3;c++)pixels.data[k+c]=Math.round(pixels.data[k+c]*(1-a)+[255,170,50][c]*a);pixels.data[k+3]=Math.max(pixels.data[k+3],Math.round(mask.alpha[i]*.85));}}ctx.putImageData(pixels,0,0);large.classList.toggle("source-focused",Boolean(mask));focus.hidden=clearFocus.hidden=!mask;clearFocus.textContent=mask&&innerWidth<=649?"Clear highlight & return to 3D":"Clear source highlight";focus.textContent=mask?"Highlighted original group: "+label:"";}
  if(validSource)drawSource();else{sourceCompare.hidden=true;reference.width=reference.height=1;}
  clearFocus.onclick=()=>{const active=largeAt("plan-list").querySelector("[data-source-group][aria-pressed='true']");drawSource();largeAt("plan-list").querySelectorAll("[data-source-group]").forEach(x=>x.setAttribute("aria-pressed","false"));active?.focus({preventScroll:true});};
  activeProduction=production;largeAt("production-plan").hidden=!production;largeAt("production-plan").open=false;largeAt("plan-summary").textContent=production?production.summary:"";
  const native=new Map((result?.source?.parts||[]).map(p=>[p.id,p])),semantic=production?.format==="inklith.semantic-reimagination-report";
  largeAt("plan-list").replaceChildren(...(production?.parts||[]).map(part=>{
   const li=document.createElement("li"),info=document.createElement("div"),built=part.produced||[];
   info.textContent=part.name+" · "+part.members.length+" source layers"+(semantic?" · "+(built.length?"constructed":"unresolved"):" · "+part.procedure+" · depth "+part.depthScale.toFixed(2)+"×")+(semantic?"":part.parent?" · planned attachment to "+(production.parts.find(x=>x.id===part.parent)?.name||part.parent):" · planned root")+(built.length?" · "+built.length+" built ("+built.map(p=>p.family.replace("artwork-","")).join(", ")+")":" · not produced");li.append(info);
   if(semantic&&built.length){const relations=document.createElement("small"),links=built.map(p=>native.get(p.id)).filter(Boolean).map(p=>p.label+" → "+(p.parent?native.get(p.parent)?.label||p.parent:"native root"));relations.textContent="Actual construction: "+links.join(" · ");li.append(relations);}
   const mask=validSource&&sourceReview?.get(part.id);if(mask&&mask.w===sourcePreview.w&&mask.h===sourcePreview.h&&mask.alpha?.length===mask.w*mask.h){const btn=document.createElement("button");btn.type="button";btn.textContent="Locate source";btn.setAttribute("aria-label","Locate source: "+part.name);btn.dataset.sourceGroup=part.id;btn.setAttribute("aria-pressed","false");btn.onclick=()=>{largeAt("plan-list").querySelectorAll("[data-source-group]").forEach(x=>x.setAttribute("aria-pressed",String(x===btn)));drawSource(mask,part.name);sourceCompare.open=true;sourceCompare.scrollIntoView({block:"nearest"});};li.append(btn);}
   if(semantic&&built.length===1&&native.has(built[0].id)){const btn=document.createElement("button");btn.type="button";btn.textContent="Edit built part";btn.setAttribute("aria-label","Edit built part: "+built[0].label);btn.onclick=()=>{if(!Array.from(editPart.options).some(o=>o.value===built[0].id))return;editPart.value=built[0].id;syncEdit();largeAt("edit").click();};li.append(btn);}return li;
  }));
  largeAt("parts").replaceChildren(...(result?.source?.parts||[]).map(p=>{const li=document.createElement("li");li.textContent=p.label||p.id;return li;}));
  largeAt("part-list").hidden=!result?.source?.parts?.length;largeAt("part-list").open=false;
  const audit=largeAt("projection-audit"),map=largeAt("projection-map");audit.open=false;audit.hidden=!comparison;
  if(comparison){const {w,h,sourceMask,meshMask}=comparison;map.width=w;map.height=h;const ctx=map.getContext("2d"),data=ctx.createImageData(w,h);for(let i=0;i<sourceMask.length;i++){const a=sourceMask[i],b=meshMask[i];if(a||b)data.data.set(a&&b?[37,157,119,255]:a?[245,165,52,255]:[82,141,225,255],i*4);}ctx.putImageData(data,0,0);}else map.width=map.height=1;
  largeAt("regions").hidden=production?.format==="inklith.semantic-reimagination-report";if(production?.format==="inklith.semantic-reimagination-report"){largeAt("lighting").value="studio";yaw.value="30";pitch.value="20";}else{yaw.value="35";pitch.value="15";}enlarge.click();
 }
 for(const button of stage.querySelectorAll("[data-view]"))button.onclick=()=>{[yaw.value,pitch.value]=button.dataset.view.split(",");largeAt("yaw").value=yaw.value;largeAt("pitch").value=pitch.value;rotatePreview();stage.scrollTop=0;};
 function applyBackdrop(){const colors={dark:"#131d20",neutral:"#8e9695",light:"#eeeae2"};largeCanvas.style.backgroundColor=colors[largeAt("backdrop").value]||colors.neutral;}
 largeAt("backdrop").onchange=applyBackdrop;
 largeAt("plan-download").onclick=()=>{if(activeProduction)download(new Blob([JSON.stringify(activeProduction,null,2)],{type:"application/json"}),"inklith-geometry-production-report.json");};

 largeAt("regions").onclick=()=>{large.close();revealFeature("procedural-image-workflow","linked-assembly");if(imageReview){requestAnimationFrame(()=>reviewMap.scrollIntoView({block:"start"}));}else void discoverRegions();};
 largeAt("edit").onclick=()=>{large.close();if(document.body.classList.contains("experience"))document.querySelector("#experience-destination-geometry")?.click();else{document.querySelector('.workspaces [data-workspace="studio"]')?.click();document.querySelector('.tabs [data-tab="geometry"]')?.click();}revealFeature(!editBox.hidden?"geometry-edit-part":"procedural-geometry-family");};
 largeAt("save").onclick=async()=>{await projectSave.onclick();largeAt("quick-status").textContent=studyStatus.textContent;};
 largeAt("download").onclick=()=>save.click();largeAt("editable").onclick=()=>source.click();
 largeAt("close").onclick=()=>large.close();large.addEventListener("close",()=>{stopMotion();quickActions.hidden=true;activeProduction=null;large.classList.remove("source-focused");largeAt("plan-list").replaceChildren();largeAt("source-clear").onclick=null;largeAt("source-focus").hidden=largeAt("source-clear").hidden=true;sourceCompare.hidden=true;sourceCompare.open=false;largeAt("source-canvas").width=largeAt("source-canvas").height=1;largeAt("projection-map").width=largeAt("projection-map").height=1;largeCanvas.style.removeProperty("background-color");enlarge.focus();});
 function rotatePreview(){if(!activePreview)return;if(motionRest&&animation.tracks.length){shotCache=null;stopMotion();renderAll(activePreview);return;}renderAll(activePreview);}
 yaw.oninput=pitch.oninput=rotatePreview;yaw.onchange=pitch.onchange=()=>{if(animation.tracks.length)motionPreview(Number(mt.value));};largeAt("yaw").oninput=()=>{yaw.value=largeAt("yaw").value;rotatePreview();};largeAt("pitch").oninput=()=>{pitch.value=largeAt("pitch").value;rotatePreview();};largeAt("yaw").onchange=largeAt("pitch").onchange=()=>{if(animation.tracks.length)motionPreview(Number(mt.value));};
 largeAt("time").oninput=()=>{mt.value=largeAt("time").value;mt.oninput();};largeAt("play").onclick=()=>mot("play").click();largeAt("pause").onclick=()=>mot("stop").click();
 const discovery=at("procedural-image-discover"),regionList=at("procedural-image-regions"),imageBuild=at("procedural-image-build"),imageRoot=at("procedural-image-root"),tolerance=at("procedural-image-tolerance");
 let imageReview=null,localReference=null,referenceGeneration=0,quickBusy=false;
 const ns="http://www.w3.org/2000/svg",reviewMap=document.createElement("section");reviewMap.id="geometry-region-review";reviewMap.hidden=true;reviewMap.className="geometry-region-review";
 const reviewHeading=document.createElement("h3");reviewHeading.textContent="Review visible parts";
 const reviewHint=document.createElement("p");reviewHint.className="hint";reviewHint.textContent="Tap a shape in the map or use its checkbox to include it. Select one part for a solid study or several for an editable assembly. Interior cutouts are shown as open areas.";
 const mapSvg=document.createElementNS(ns,"svg");mapSvg.setAttribute("role","img");mapSvg.setAttribute("aria-label","Preview of selected and excluded source regions");mapSvg.classList.add("geometry-region-map");
 const bulk=document.createElement("div");bulk.className="grid2";const all=document.createElement("button"),none=document.createElement("button");all.type=none.type="button";all.textContent="Include all";none.textContent="Clear selection";bulk.append(all,none);
 const selectionStatus=document.createElement("p");selectionStatus.className="hint";selectionStatus.setAttribute("role","status");reviewMap.append(reviewHeading,reviewHint,mapSvg,bulk,selectionStatus);imageRoot.closest("label").before(reviewMap);imageRoot.closest("label").hidden=true;
 function regionShape(part){if(!part.mask)return part.outline.d;const {x,y,w,h}=part.bounds,m=part.mask,dx=w/m.w,dy=h/m.h;let d="";for(let j=0;j<m.h;j++)for(let i=0;i<m.w;i++)if(m.bits[j*m.w+i]==="1"){const a=x+i*dx,b=y+j*dy;d+="M"+a+" "+b+"h"+dx+"v"+dy+"h"+(-dx)+"Z";}return d;}
 function syncReview(){if(!imageReview)return;const selections=[...regionList.querySelectorAll('input[type="checkbox"]')],ids=new Set(selections.filter(e=>e.checked).map(e=>e.value)),prior=imageRoot.value;imageRoot.replaceChildren(...imageReview.proposals.filter(p=>ids.has(p.id)).map(p=>new Option(p.label||p.id,p.id)));if(ids.has(prior))imageRoot.value=prior;imageRoot.closest("label").hidden=ids.size<2;
  for(const path of mapSvg.querySelectorAll("[data-region-map]"))path.classList.toggle("excluded",!ids.has(path.dataset.regionMap));for(const input of selections){const field=input.closest("fieldset");field.classList.toggle("region-excluded",!input.checked);for(const el of field.querySelectorAll("input:not([type=checkbox]),select"))el.disabled=!input.checked;field.querySelector("[data-region-parent]").closest("label").hidden=ids.size<2;}
  imageBuild.disabled=!ids.size;const holes=imageReview.proposals.filter(p=>ids.has(p.id)).reduce((n,p)=>n+p.holeCount,0);selectionStatus.textContent=ids.size+" of "+selections.length+" parts selected"+(holes?" · "+holes+" open cutout"+(holes===1?"":"s")+" preserved by bounded inflated surfaces":"")+".";
 }
 all.onclick=()=>{for(const e of regionList.querySelectorAll('input[type="checkbox"]'))e.checked=true;syncReview();};none.onclick=()=>{for(const e of regionList.querySelectorAll('input[type="checkbox"]'))e.checked=false;syncReview();};
 const resetImage=()=>{imageReview=null;regionList.replaceChildren();imageRoot.replaceChildren();imageRoot.closest("label").hidden=true;mapSvg.replaceChildren();reviewMap.hidden=true;imageBuild.disabled=true;imageBuild.textContent="Build selected 3D parts";};
 const referenceCanvas=at("procedural-image-reference"),referenceStatus=at("procedural-image-source-status"),referenceFile=at("procedural-image-file");
 function clearReference(){referenceGeneration++;localReference=null;referenceCanvas.width=referenceCanvas.height=1;referenceCanvas.hidden=true;at("procedural-image-clear").hidden=true;at("procedural-image-isolation").hidden=true;at("procedural-image-undo-isolate").disabled=true;referenceStatus.textContent="Current artwork is the source. Or choose a local transparent image without changing the drawing.";discovery.disabled=false;resetImage();}
 at("procedural-image-clear").onclick=clearReference;
 referenceFile.onchange=async()=>{const file=referenceFile.files?.[0];referenceFile.value="";if(!file)return;clearReference();const ticket=referenceGeneration;let bitmap;discovery.disabled=true;try{
  if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>12000000)throw Error("Choose a PNG, JPEG or WebP under 12 MB.");const identity=await projectIdentity();bitmap=await createImageBitmap(file);if(!bitmap.width||!bitmap.height||bitmap.width*bitmap.height>24000000)throw Error("Image exceeds the 24-megapixel limit.");if(ticket!==referenceGeneration||projectMotionKey(identity)!==projectMotionKey(await projectIdentity()))return;
  const scale=Math.min(1,240/Math.max(bitmap.width,bitmap.height)),w=Math.max(1,Math.round(bitmap.width*scale)),h=Math.max(1,Math.round(bitmap.height*scale));referenceCanvas.width=w;referenceCanvas.height=h;const ctx=referenceCanvas.getContext("2d",{willReadFrequently:true});ctx.drawImage(bitmap,0,0,w,h);localReference={rgba:ctx.getImageData(0,0,w,h).data,w,h,identity};localReference.original=new Uint8ClampedArray(localReference.rgba);referenceCanvas.hidden=false;at("procedural-image-clear").hidden=false;at("procedural-image-isolation").hidden=false;referenceStatus.textContent="Local reference loaded. Discover and review visible regions; the original drawing and source image remain unchanged.";
 }catch(e){if(ticket===referenceGeneration)referenceStatus.textContent=e.message;}finally{bitmap?.close();if(ticket===referenceGeneration)discovery.disabled=false;}};

 function displayReference(){if(!localReference)return;referenceCanvas.getContext("2d").putImageData(new ImageData(localReference.rgba,localReference.w,localReference.h),0,0);}
 referenceCanvas.onclick=e=>{if(!localReference)return;const r=referenceCanvas.getBoundingClientRect(),x=Math.max(0,Math.min(localReference.w-1,Math.floor((e.clientX-r.left)*localReference.w/r.width))),y=Math.max(0,Math.min(localReference.h-1,Math.floor((e.clientY-r.top)*localReference.h/r.height))),i=(y*localReference.w+x)*4;at("procedural-image-background").value="#"+[...localReference.original.slice(i,i+3)].map(v=>v.toString(16).padStart(2,"0")).join("");referenceStatus.textContent="Background color sampled from original reference. Choose tolerance and preview removal.";};
 at("procedural-image-isolate").onclick=()=>{if(!localReference)return;try{const hex=at("procedural-image-background").value,color=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),isolated=isolateFlatBackground({...localReference,rgba:localReference.original},color,Number(at("procedural-image-bg-tolerance").value));localReference.rgba=isolated.rgba;displayReference();resetImage();at("procedural-image-undo-isolate").disabled=false;referenceStatus.textContent=isolated.removed+" boundary-connected pixels isolated. Inspect preview, restore or discover visible regions.";}catch(e){referenceStatus.textContent=e.message;}};
 at("procedural-image-undo-isolate").onclick=()=>{if(!localReference)return;localReference.rgba=new Uint8ClampedArray(localReference.original);displayReference();resetImage();at("procedural-image-undo-isolate").disabled=true;referenceStatus.textContent="Original reference restored."};
 async function discoverRegions({sampleOverride=null,identityOverride=null,previewOverride=null,adaptiveTexture=false}={}){resetImage();discovery.disabled=true;try{
  const identity=identityOverride||await projectIdentity();if(localReference&&projectMotionKey(localReference.identity)!==projectMotionKey(identity)){clearReference();throw Error("Project changed; choose the local image again.");}const sample=previewOverride?null:sampleOverride||localReference||await sourceRaster(),preview=previewOverride||rasterVolumeProposals(sample,{mode:at("procedural-image-region-mode").value,tolerance:Number(tolerance.value),adaptiveTexture});if(projectMotionKey(identity)!==projectMotionKey(await projectIdentity()))throw Error("Artwork changed during discovery.");imageReview={...preview,identity};imageRoot.replaceChildren(...preview.proposals.map(p=>new Option(p.label||p.id,p.id)));mapSvg.setAttribute("viewBox","0 0 "+preview.w+" "+preview.h);reviewMap.hidden=!preview.proposals.length;
  for(const part of preview.proposals){const group=document.createElement("fieldset"),label=document.createElement("label"),check=document.createElement("input");check.type="checkbox";check.value=part.id;check.checked=true;const sw=document.createElementNS("http://www.w3.org/2000/svg","svg");sw.setAttribute("viewBox","0 0 "+preview.w+" "+preview.h);sw.setAttribute("width","88");sw.setAttribute("height","54");const path=document.createElementNS(sw.namespaceURI,"path");path.setAttribute("d",regionShape(part));path.setAttribute("fill",part.hex);sw.append(path);label.append(check,sw,document.createTextNode((part.label||part.id)+" · "+part.hex+" · "+part.samples+" sampled pixels"+(part.holeCount?" · "+part.holeCount+" cutout"+(part.holeCount===1?"":"s"):"")));
   const mapped=path.cloneNode(true);mapped.dataset.regionMap=part.id;if(part.mask)mapped.classList.add("mask-sample");mapped.addEventListener("click",()=>{check.checked=!check.checked;syncReview();});mapSvg.append(mapped);check.addEventListener("change",syncReview);
   const nameLabel=document.createElement("label"),name=document.createElement("input");nameLabel.textContent="Part identity";name.value=part.id;name.maxLength=40;name.dataset.regionName=part.id;nameLabel.append(name);
   const parentLabel=document.createElement("label"),parent=document.createElement("select");parentLabel.textContent="Attach to";parent.dataset.regionParent=part.id;parent.replaceChildren(new Option("Chosen root",""),...preview.proposals.filter(x=>x.id!==part.id).map(x=>new Option(x.label||x.id,x.id)));if(part.parentId)parent.value=part.parentId;parentLabel.append(parent);group.append(label,nameLabel,parentLabel);regionList.append(group);}
  if(preview.rootId)imageRoot.value=preview.rootId;syncReview();if(preview.semantic&&preview.coverage<.85)imageBuild.textContent="Build retained parts (incomplete source)";status.textContent=preview.proposals.length+(preview.semantic?" editable authored part volumes. ":" editable color-region proposals. ")+preview.rejected+" ambiguous or unsupported regions and "+preview.omitted+" out-of-budget regions not offered; "+preview.remaining+" sampled foreground pixels outside retained candidates. Select one or more; shape depth is assumed, not recovered.";
  if(preview.semantic&&preview.sourceDiagnostics?.length)status.textContent+=" Unresolved branches: "+preview.sourceDiagnostics.map(d=>d.label+": "+[d.rejected?d.rejected+" unsupported":null,d.omitted?d.omitted+" omitted":null,d.remaining?d.remaining+" unretained samples":null,d.reason||Object.keys(d.reasons||{}).join("; ")].filter(Boolean).join(", ")).join(" · ");
  return preview;
 }catch(e){status.textContent=e.message;return null;}finally{discovery.disabled=false;}}
 discovery.onclick=()=>discoverRegions();
 const surfaceMethod=at("procedural-image-surface"),sculptControls=at("procedural-image-sculpt-controls");
 surfaceMethod.addEventListener("change",()=>{sculptControls.hidden=surfaceMethod.value!=="sculpted";});
 async function buildImageRegions({quick=null}={}){try{if(!imageReview||projectMotionKey(imageReview.identity)!==projectMotionKey(await projectIdentity()))throw Error("Artwork changed; discover again.");const ids=new Set([...regionList.querySelectorAll("input:checked")].map(e=>e.value));if(!ids.has(imageRoot.value))throw Error("Include the chosen root region.");const names=new Map([...regionList.querySelectorAll("[data-region-name]")].map(e=>[e.dataset.regionName,e.value.trim().toLowerCase().replace(/[^a-z0-9-]+/g,"-")]));const parents=new Map([...regionList.querySelectorAll("[data-region-parent]")].map(e=>[e.dataset.regionParent,e.value]));const parts=imageReview.proposals.filter(p=>ids.has(p.id)).map(p=>{const parent=parents.get(p.id);if(p.id!==imageRoot.value&&parent&&!ids.has(parent))throw Error("Every chosen parent must be included.");return {...p,paintFrontOf:(p.paintFrontOf??[]).filter(id=>ids.has(id)).map(id=>names.get(id)),id:names.get(p.id),label:(regionList.querySelector("[data-region-name='"+CSS.escape(p.id)+"']")?.value===p.id?p.label:null)||regionList.querySelector("[data-region-name='"+CSS.escape(p.id)+"']")?.value||p.id,parentId:names.get(parent||imageRoot.value)};});const draft=assemblyFromArtwork(parts,{width:baseWidth.valueAsNumber,depth:baseDepth.valueAsNumber,rounded:true,rootId:names.get(imageRoot.value),inflated:surfaceMethod.value!=="rounded",preserveColor:at("procedural-image-color-field").checked,expandedStructure:!!imageReview.expandedStructure,paintOrder:stackCheck.checked&&!!imageReview.semantic,attachPivots:pivotCheck.checked&&!!imageReview.semantic,sculpt:surfaceMethod.value==="sculpted"?{frontShare:at("procedural-image-front-share").valueAsNumber/100,relief:at("procedural-image-tone-relief").valueAsNumber/100}:null});recipeText.value=draft;validatedText=null;dispatch({family:"linked-assembly",text:draft},quick);}catch(e){status.textContent=e.message;return false;}return true;}
 imageBuild.onclick=()=>buildImageRegions();
 tolerance.oninput=resetImage;at("procedural-image-region-mode").onchange=()=>{at("procedural-image-tolerance-label").hidden=at("procedural-image-region-mode").value==="alpha";resetImage();};
 const quickButton=document.createElement("button");quickButton.id="geometry-quick-convert";quickButton.type="button";quickButton.textContent="Quick relief & forms";quickButton.className="geometry-quick-convert";guide.querySelector("#geometry-other-workflows").before(quickButton);
 const planControl=document.createElement("section");planControl.className="geometry-production-controls";planControl.innerHTML='<button id="geometry-plan-convert" type="button" class="geometry-quick-convert">Build from source contours</button><details id="geometry-provider-settings"><summary>Optional AI-assisted planning</summary><p class="hint">The local planner checks every eligible visible layer. AI reimagination proposes bounded 3D components and relationships; contour planning retains source outlines. Only enable provider planning if you agree to send layer names, measured bounds, roles, grouping evidence and an optional small current-artwork composite plus indexed layer contact sheet. One provider request may incur charges. Nothing is sent by default.</p><label><input type="checkbox" id="geometry-plan-provider"> Allow one AI planning request using layer metadata</label><label><input type="checkbox" id="geometry-plan-preview" disabled> Also send a small current composite and indexed layer contact sheet</label></details><p id="geometry-plan-feedback" class="hint" role="status"></p><details id="geometry-plan-review" hidden><summary>Review proposed production plan</summary><ol id="geometry-plan-items"></ol></details>';
 planControl.insertAdjacentHTML("afterbegin",'<button id="geometry-reimagine-convert" type="button" class="geometry-quick-convert primary">Reimagine as a 3D subject</button><p class="hint">Interpret the subject as volumes and editable parts. The original stays untouched; hidden surfaces are inferred.</p>');
 quickButton.before(planControl);const planAt=id=>planControl.querySelector("#"+id),planButton=planAt("geometry-plan-convert"),providerCheck=planAt("geometry-plan-provider"),previewCheck=planAt("geometry-plan-preview"),planFeedback=planAt("geometry-plan-feedback");
 providerCheck.onchange=()=>{previewCheck.disabled=!providerCheck.checked;if(!providerCheck.checked)previewCheck.checked=false;};
 const quickHint=document.createElement("p");quickHint.className="hint";quickHint.id="geometry-quick-feedback";quickHint.setAttribute("role","status");quickHint.textContent="Fast local approximation from visible structures. Estimated depth, not recovered hidden geometry.";quickButton.after(quickHint);
 const authoredButton=document.createElement("button");authoredButton.type="button";authoredButton.id="geometry-authored-parts";authoredButton.textContent="Use authored artwork parts";authoredButton.title="Build separate volumes from accepted semantic objects or named drawing/paint layers";quickHint.after(authoredButton);
 const structure=document.createElement("label");structure.textContent="3D structure detail";const structureSelect=document.createElement("select");structureSelect.id="geometry-authored-granularity";structureSelect.replaceChildren(new Option("Individual authored structures","role-aware"),new Option("Major branches · keep internal painting together","major"),new Option("Nested branches · more moving parts","nested"));structure.append(structureSelect);authoredButton.before(structure);structureSelect.title="Controls structural grouping for the preview; never changes artwork or logical groups.";const stackLabel=document.createElement("label"),stackCheck=document.createElement("input");stackCheck.type="checkbox";stackCheck.id="geometry-authored-stack";stackLabel.append(stackCheck,document.createTextNode("Approximate front-to-back paint order for overlapping parts"));structure.after(stackLabel);structureSelect.onchange=()=>{stackCheck.checked=structureSelect.value!=="role-aware";};const fineLabel=document.createElement("label"),fineCheck=document.createElement("input");fineCheck.type="checkbox";fineCheck.id="geometry-authored-fine-mask";fineLabel.append(fineCheck,document.createTextNode("Try finer cutout topology (slower, within mesh budget)"));stackLabel.after(fineLabel);const pivotLabel=document.createElement("label"),pivotCheck=document.createElement("input");pivotCheck.type="checkbox";pivotCheck.id="geometry-authored-attachment-pivots";pivotLabel.append(pivotCheck,document.createTextNode("Propose parent-facing material pivots (review before animation)"));fineLabel.after(pivotLabel);structureSelect.onchange=()=>{stackCheck.checked=pivotCheck.checked=structureSelect.value!=="role-aware";};
 async function authoredPreview(identity,{granularity=structureSelect.value,allowFineMask=fineCheck.checked,recoverVisible=false,refineIds=[],expandedStructure=false,preferOutline=false}={}){if(!sourceSemanticParts)return null;const data=await sourceSemanticParts({granularity,refineIds});if(!data)return null;if(projectMotionKey(identity)!==projectMotionKey(await projectIdentity()))throw Error("Artwork changed while reading authored parts.");const preview=semanticRasterVolumeProposals(data.parts,data.full,{allowFineMask,recoverVisible,preferOutline,limit:expandedStructure?24:12,auditProjection:true,refineSmall:expandedStructure,adaptiveTexture:true});preview.expandedStructure=expandedStructure;preview.omitted+=data.omittedGroups;preview.sourceMode=data.mode;return preview;}
 function configureImageVolume(){clearReference();if(family.value!=="linked-assembly"){family.value="linked-assembly";family.dispatchEvent(new Event("change",{bubbles:true}));}root.open=true;const mode=at("procedural-image-region-mode");mode.value="alpha";mode.dispatchEvent(new Event("change",{bubbles:true}));surfaceMethod.value="sculpted";surfaceMethod.dispatchEvent(new Event("change",{bubbles:true}));at("procedural-image-color-field").checked=true;}
 authoredButton.onclick=async()=>{if(quickBusy||worker||studyBusy)return;authoredButton.disabled=true;try{const identity=await projectIdentity(),preview=await authoredPreview(identity);if(!preview?.proposals.length){quickHint.textContent="Create or review at least two semantic objects or named drawing layers before using authored parts.";return;}configureImageVolume();await discoverRegions({previewOverride:preview,identityOverride:identity});revealFeature("procedural-image-workflow","linked-assembly");quickHint.textContent=preview.proposals.length+" editable volumes from "+preview.sourceMode+" · "+Math.round(preview.coverage*100)+"% sampled visible coverage. Review names, root and attachment relationships, then build."; }catch(e){quickHint.textContent=e.message;}finally{authoredButton.disabled=false;}};

 const reimagineButton=planAt("geometry-reimagine-convert");
 function renderReimagination(data,identity){
   const recipe=compileReimaginationScene(data.scene,data.plan,{width:baseWidth.valueAsNumber,surfaceColors:data.surfaceColors}),report=reimaginationReport({...data,recipe});validateGeometryProductionReport(report,recipe);
   const summary="Semantic 3D reimagination · "+data.visibleLayers+" visible layers analyzed into "+data.plan.parts.length+" groups · "+recipe.parts.length+" genuine editable 3D components. "+(data.scene.unresolvedGroups.length?data.scene.unresolvedGroups.length+" unresolved groups preserved in the original. ":"All named groups represented. ")+"Creative interpretation, not recovered hidden depth. Fine source details may be simplified. Original artwork unchanged.";
   planFeedback.textContent=summary;clearReference();if(family.value!=="linked-assembly"){family.value="linked-assembly";setup();}root.open=true;recipeText.value=framedRecipeText(recipe);validatedText=null;
   dispatch({family:"linked-assembly",text:recipeText.value},{identity,summary,production:report,sourcePreview:data.sourcePreview,sourceReview:data.sourceReview});
 }
 const guidance=document.createElement("details");guidance.className="geometry-artist-guide";guidance.innerHTML='<summary>Direct the structure yourself</summary><p class="hint">For subjects the automatic planner cannot resolve: choose native shape roles and their exact source attachments. Unassigned or incompatible groups stay unresolved, original art unchanged. Local only.</p><button type="button" id="geometry-guide-start">Analyze structural roles</button><div id="geometry-guide-rows"></div><button type="button" id="geometry-guide-build" hidden>Build directed subject</button><p id="geometry-guide-status" role="status" class="hint"></p>';
 planControl.insertBefore(guidance,planFeedback);
 const methodOptions=document.createElement("details");methodOptions.id="geometry-method-options";methodOptions.className="geometry-method-options";methodOptions.innerHTML='<summary>Alternative build methods</summary><p class="hint">Choose a contour-preserving or relief workflow when reimagination is not the right fit.</p>';
 const detailed=document.createElement("details");detailed.id="geometry-detail-options";detailed.innerHTML='<summary>Advanced structure options</summary>';
 // Keep authoritative buttons and input state; do not duplicate conversion handlers.
 planButton.before(methodOptions);methodOptions.append(planButton,quickButton,quickHint,detailed);detailed.append(structure,stackLabel,fineLabel,pivotLabel,authoredButton);
 const providerSettings=planAt("geometry-provider-settings");providerSettings.querySelector("summary").textContent="AI planning · optional";
 const settings=document.createElement("div");settings.className="geometry-method-settings";planControl.insertBefore(settings,planFeedback);settings.append(providerSettings,guidance);
 planFeedback.before(methodOptions); // advanced build methods collapsed until chosen

 const gs=planAt("geometry-guide-start"),gb=planAt("geometry-guide-build"),gr=planAt("geometry-guide-rows"),gt=planAt("geometry-guide-status");let guided=null;
 function discardGuide(){guided=null;gr.replaceChildren();gb.hidden=true;}
 function guideProgress(){
  const selected=[...gr.children].filter(row=>row.querySelector("[data-role]").value),roots=selected.filter(row=>row.querySelector("[data-role]").value==="body").length,missing=selected.filter(row=>row.querySelector("[data-role]").value!=="body"&&!row.querySelector("[data-parent]").value).length;
  gt.textContent=selected.length+" groups assigned · "+(gr.children.length-selected.length)+" left unresolved. "+(roots!==1?"Choose exactly one primary volume.":missing?missing+" still need a compatible parent.":"Ready to test the chosen roles against measured contours.");
 }
 gs.onclick=async()=>{
  if(quickBusy||worker||studyBusy)return;quickBusy=true;gs.disabled=gb.disabled=true;discardGuide();gt.textContent="Measuring exact independent contours…";
  try{
   const identity=await projectIdentity(),data=await sourceGeometryPlan({reimagine:true,guideOnly:true});
   if(projectMotionKey(identity)!==projectMotionKey(await projectIdentity()))throw Error("Artwork changed; analyze again.");
   guided={identity,data};
   for(const [i,g] of data.plan.parts.entries()){
    const row=document.createElement("div");row.className="geometry-guide-row";row.dataset.guideRow=g.id;
    const title=document.createElement("strong");title.textContent=(i+1)+". "+g.name+" · "+g.members.length+" layer"+(g.members.length===1?"":"s");
    const mask=data.contours.get(g.id),thumb=document.createElement("canvas");thumb.width=mask.w;thumb.height=mask.h;thumb.setAttribute("aria-label","Isolated preview of "+g.name);const img=new ImageData(new Uint8ClampedArray(mask.rgba),mask.w,mask.h);let x0=mask.w,y0=mask.h,x1=-1,y1=-1;
    for(let y=0;y<mask.h;y++)for(let x=0;x<mask.w;x++)if(mask.rgba[(y*mask.w+x)*4+3]>16){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
    if(x1>=x0){thumb.width=x1-x0+1;thumb.height=y1-y0+1;thumb.getContext("2d").putImageData(img,-x0,-y0);}
    const role=document.createElement("select");role.dataset.role="";role.setAttribute("aria-label","Structural role for "+g.name);role.replaceChildren(new Option("Unresolved / leave in artwork",""),...STRUCTURAL_GUIDE_ROLES.map(([k,v])=>new Option(v,k)));
    const parent=document.createElement("select");parent.dataset.parent="";parent.setAttribute("aria-label","Attach "+g.name+" to");parent.disabled=true;parent.replaceChildren(new Option("Choose parent",""),...data.plan.parts.filter(p=>p.id!==g.id).map(p=>new Option(p.name,p.id)));
    role.onchange=()=>{
     for(const target of gr.children){
      const selectedRole=target.querySelector("[data-role]").value,sel=target.querySelector("[data-parent]"),old=sel.value;
      const compatible=[...gr.children].filter(p=>p!==target&&contourParentAllowed(selectedRole,p.querySelector("[data-role]").value));
      sel.replaceChildren(new Option(selectedRole==="body"?"Primary root (no parent)":!selectedRole?"Not assigned":compatible.length?"Choose parent":"Choose compatible role first",""),...compatible.map(p=>new Option(p.querySelector("strong").textContent,p.dataset.guideRow)));
      sel.disabled=!selectedRole||selectedRole==="body";if(compatible.some(p=>p.dataset.guideRow===old)&&!sel.disabled)sel.value=old;
     }
     guideProgress();
    };
    parent.onchange=guideProgress;
    row.append(thumb,title,role,parent);gr.append(row);
   }
   gb.hidden=false;guideProgress();
  }catch(e){discardGuide();gt.textContent=e.message;}finally{quickBusy=false;gs.disabled=gb.disabled=false;}
 };
 gb.onclick=async()=>{
  if(!guided||quickBusy||worker||studyBusy)return;
  if(result&&result!==lastSavedResult&&!confirm("Replace the unsaved 3D preview? Save or export it first if needed."))return;
  quickBusy=true;gs.disabled=gb.disabled=true;
  try{
   if(projectMotionKey(guided.identity)!==projectMotionKey(await projectIdentity()))throw Error("Artwork changed; analyze structural roles again.");
   const assignments=[...gr.children].flatMap(row=>{const role=row.querySelector("[data-role]").value;return role?[{id:row.dataset.guideRow,role,parent:row.querySelector("[data-parent]").value||null}]:[];});
   const data=guided.data.build(assignments);renderReimagination(data,guided.identity);gt.textContent="Directed subject sent to native geometry preview. Unsupported groups remain unresolved.";discardGuide();guidance.open=false;
  }catch(e){gt.textContent=e.message+" No source changes were made.";}finally{quickBusy=false;gs.disabled=gb.disabled=false;}
 };
 reimagineButton.onclick=async()=>{
  if(quickBusy||worker||studyBusy){planFeedback.textContent="Wait for the current geometry operation.";return;}
  if(result&&result!==lastSavedResult&&!confirm("Replace the unsaved 3D preview? Save or export it first if needed."))return;
  quickBusy=true;reimagineButton.disabled=planButton.disabled=quickButton.disabled=true;
  const provider=providerCheck.checked,includePreview=provider&&previewCheck.checked;providerCheck.checked=false;previewCheck.checked=false;previewCheck.disabled=true;
  planFeedback.textContent=provider?"Requesting one consented structural 3D composition plan…":"Checking source contours, names and structural relationships…";
  try{
   const identity=await projectIdentity(),data=await sourceGeometryPlan({provider,includePreview,reimagine:true});if(projectMotionKey(identity)!==projectMotionKey(await projectIdentity()))throw Error("Artwork changed during structural planning.");
   renderReimagination(data,identity);
  }catch(e){planFeedback.textContent=e.message+" No source changes were made.";if(!provider&&/structural evidence/i.test(e.message))guidance.open=true;}finally{quickBusy=false;reimagineButton.disabled=planButton.disabled=quickButton.disabled=false;}
 };

 planButton.onclick=async()=>{
  if(quickBusy||worker||studyBusy){planFeedback.textContent="Wait for the current geometry operation.";return;}
  if(result&&result!==lastSavedResult&&!confirm("Replace the unsaved 3D preview? Save or export it first if needed."))return;
  quickBusy=true;planButton.disabled=true;quickButton.disabled=true;planAt("geometry-plan-review").hidden=true;
  const provider=providerCheck.checked,includePreview=provider&&previewCheck.checked;providerCheck.checked=false;previewCheck.checked=false;previewCheck.disabled=true;
  planFeedback.textContent=provider?"Checking all eligible visible layer evidence and requesting one AI production plan…":"Analyzing all eligible visible source layers and building a local semantic production plan…";
  try{
   const identity=await projectIdentity(),data=await sourceGeometryPlan({provider,includePreview});if(projectMotionKey(identity)!==projectMotionKey(await projectIdentity()))throw Error("Artwork changed during production planning.");
   planAt("geometry-plan-items").replaceChildren(...data.plan.parts.map(p=>{const li=document.createElement("li");li.textContent=p.name+" · "+p.members.length+" source layers · "+p.procedure+" · "+(p.parent?"attachment":"subject root");return li;}));planAt("geometry-plan-review").hidden=false;
   const candidates=[],failures=[];
   function produceCandidate(candidate,adaptiveContour=false){
    const preview=semanticRasterVolumeProposals(candidate.parts,candidate.full,{limit:24,allowFineMask:true,preferOutline:true,refineSmall:true,auditProjection:true,recoverVisible:true,adaptiveTexture:true,adaptiveContour});preview.expandedStructure=true;preview.omitted+=candidate.omittedGroups;preview.sourceMode=candidate.origin;
    if(!preview.proposals.length)return {preview,error:"The plan contains no supported solid part."};
    try{const draft=assemblyFromArtwork(preview.proposals,{width:baseWidth.valueAsNumber,depth:baseDepth.valueAsNumber,rounded:true,rootId:preview.rootId,inflated:true,preserveColor:true,expandedStructure:true,paintOrder:true,attachPivots:true,sculpt:{frontShare:.5,relief:0}}),checked=evaluateFramedJSON(draft);if(checked.faces>24000||checked.vertices>12000)throw Error("Planned parts exceed the native mesh budget.");
     let projection=null;try{projection=projectedAssemblyCoverage(checked,preview.proposals,{width:baseWidth.valueAsNumber,w:preview.w,h:preview.h,sourceMask:preview.sourceSilhouette,includeMask:true});}catch{}
     const item={preview,draft,projection,refined:candidate.refined,candidate};candidates.push(item);return item;
    }catch(e){failures.push(e.message);return {preview,error:e.message};}
   }
   const initial=produceCandidate(data);
   if(initial.preview.coverage<.98||initial.preview.rejected||initial.preview.omitted||initial.error||initial.projection?.recall<.95){
    const failed=(initial.preview.sourceDiagnostics||[]).filter(d=>d.sourceId&&(d.rejected||d.omitted||d.remaining>=80)).sort((a,b)=>(b.rejected||0)-(a.rejected||0)||(b.remaining||0)-(a.remaining||0)).slice(0,2).map(d=>d.sourceId);
    if(failed.length&&data.refine){planFeedback.textContent="Producing unresolved plan groups from their exact existing child layers…";const selections=[failed.slice(0,1),...(failed.length>1?[failed.slice(1),failed]:[])];for(const subset of selections){const candidate=produceCandidate(await data.refine(subset));if(candidate.projection?.recall>=.98&&candidate.preview.omitted===0&&candidate.preview.rejected===0)break;}}
   }
   if(!candidates.length)throw Error(failures.at(-1)||initial.error||"No supported geometry can be produced from this plan.");
   const rank=(a,b)=>(b.projection?.iou??-1)-(a.projection?.iou??-1)||b.preview.coverage-a.preview.coverage||a.preview.omitted-b.preview.omitted||a.preview.recovered-b.preview.recovered;
   candidates.sort(rank);
   if(candidates[0].projection&&candidates[0].projection.recall<.97){planFeedback.textContent="Checking finer source contours against actual native geometry…";produceCandidate(candidates[0].candidate,true);candidates.sort(rank);}
   const {preview,draft,projection,refined}=candidates[0];
   configureImageVolume();const prepared=await discoverRegions({previewOverride:preview,identityOverride:identity});if(!prepared)throw Error("Artwork changed; build again.");
   const partial=preview.coverage<.98||preview.rejected||preview.omitted||preview.recovered||projection&&projection.recall<.95;
   const summary=(partial?"Partial planned 3D subject · ":"Planned 3D subject · ")+data.visibleLayers+" visible layers analyzed"+(data.hiddenRegions?" ("+data.hiddenRegions+" hidden source regions preserved outside model)":"")+" into "+data.plan.parts.length+" named groups; "+preview.proposals.length+" validated editable volumes. "+(refined?.length?refined.length+" planned groups refined from existing source child structures. ":"")+Math.round(preview.coverage*100)+"% source regions retained. "+(projection?"Actual front projection: "+Math.round(projection.recall*100)+"% covered, "+Math.round(projection.iou*100)+"% overlap. ":"")+""+preview.rejected+" unsupported, "+preview.omitted+" out of budget. "+(partial?"Unresolved regions remain in the original. ":"")+"Depth and attachments are proposed, not recovered hidden surfaces.";
   planFeedback.textContent=summary;recipeText.value=draft;validatedText=null;
   const builtRecipe=JSON.parse(draft),execution={format:"inklith.geometry-production-report",version:1,origin:data.origin,summary:data.plan.summary,visibleLayers:data.visibleLayers,hiddenRegions:data.hiddenRegions,sourceRetention:preview.coverage,frontProjection:projection?{recall:projection.recall,iou:projection.iou,precision:projection.precision}:null,refinedGroups:refined||[],parts:data.plan.parts.map(p=>({...p,produced:preview.proposals.filter(q=>(q.plannedOwner||q.sourcePart)===p.id).map(q=>{const asset=builtRecipe.parts.find(a=>a.id===q.id);return {id:q.id,family:asset?.recipe.family||"unknown",label:q.label};})})),recovery:preview.proposals.filter(q=>q.id.startsWith("visible-recovery-")).map(q=>({id:q.id,label:q.label})),unresolved:preview.sourceDiagnostics||[]};
   dispatch({family:"linked-assembly",text:draft},{identity,summary,production:execution,comparison:projection?.mask?{w:preview.w,h:preview.h,sourceMask:preview.sourceSilhouette,meshMask:projection.mask}:null});
  }catch(e){planFeedback.textContent=e.message+" Local direct conversion remains available; no source changes were made.";}finally{quickBusy=false;planButton.disabled=false;quickButton.disabled=false;}
 };
 quickButton.onclick=async()=>{
  if(quickBusy||worker||studyBusy){quickHint.textContent="Wait for the current geometry operation, or cancel the build.";return;}
  if(result&&result!==lastSavedResult&&!confirm("Replace the unsaved 3D preview? Save or export it first if you want to keep it."))return;
  quickBusy=true;quickButton.disabled=true;quickHint.textContent="Reading your current artwork…";
  try{
   const identity=await projectIdentity();let sample=await sourceRaster();if(projectMotionKey(identity)!==projectMotionKey(await projectIdentity()))throw Error("Artwork changed. Try again.");
   // An opaque, uniformly colored frame may be isolated as a *preview only*.
   // Non-flat/photographic boundaries still require the manual review workflow.
   let opaque=0;for(let i=3;i<sample.rgba.length;i+=4)if(sample.rgba[i]>=240)opaque++;
   // Automatically attempt semantic structures first, then coarser authored
   // branches only when needed. Plain imports can use actual visible artwork
   // components. Never swap a partial authored model for a flattened silhouette.
   const plans=[],tried=new Set();let errors=[];
   const attempt=async(granularity)=>{if(tried.has(granularity))return;tried.add(granularity);quickHint.textContent="Finding editable parts · "+granularity.replaceAll("-"," ")+"…";try{const preview=await authoredPreview(identity,{granularity,allowFineMask:fineCheck.checked});if(preview?.proposals.length)plans.push({preview,granularity});return preview;}catch(e){if(projectMotionKey(identity)!==projectMotionKey(await projectIdentity()))throw e;errors.push(String(e.message));return null;}};
   const first=await attempt("role-aware"),complete=p=>p&&p.proposals.length>=2&&p.coverage>=.98&&!p.rejected&&!p.omitted;
   if(first&&!complete(first)){const major=await attempt("major");if(!complete(major))await attempt("nested");}
   if(!plans.some(x=>complete(x.preview))&&opaque<sample.w*sample.h*.94)await attempt("visible-parts");
   // Split only failed/partial major branches using the actual source
   // hierarchy. Keep the intact branches, their members and attachment ancestry.
   const major=plans.find(x=>x.granularity==="major")?.preview;
   if(major&&major.coverage<.98&&!plans.some(x=>complete(x.preview))){
    const refineIds=(major.sourceDiagnostics||[]).filter(d=>d.sourceId&&(d.rejected||d.omitted||d.remaining>=100)).sort((a,b)=>(b.rejected||0)-(a.rejected||0)||(b.remaining||0)-(a.remaining||0)).slice(0,2).map(d=>d.sourceId);
    if(refineIds.length){quickHint.textContent="Refining only unresolved authored branches…";const partitions=[refineIds.slice(0,1),...(refineIds.length>1?[refineIds.slice(1),refineIds]:[])];
     for(const selectedRefinements of partitions){
      try{const refined=await authoredPreview(identity,{granularity:"major",refineIds:selectedRefinements,expandedStructure:true,preferOutline:true,allowFineMask:true});
       if(refined?.proposals.length&&refined.coverage>major.coverage){plans.push({preview:refined,granularity:"major",refineIds:selectedRefinements});if(complete(refined))break;}
      }catch(e){if(projectMotionKey(identity)!==projectMotionKey(await projectIdentity()))throw e;errors.push(String(e.message));}
     }
    }
   }
   // If authored recovery is incomplete, attempt a bounded additional model
   // including explicitly labelled, disjoint source-visible patches. Candidate
   // remains private and is only used if the actual assembly validates.
   if(plans.length&&!plans.some(x=>complete(x.preview))){
    const best=[...plans].sort((a,b)=>b.preview.coverage-a.preview.coverage)[0];
    if(best.preview.coverage<.98){quickHint.textContent="Recovering unresolved visible regions as separate draft volumes…";try{const recovery=await authoredPreview(identity,{granularity:best.granularity,refineIds:best.refineIds||[],expandedStructure:!!best.preview.expandedStructure,preferOutline:!!best.refineIds?.length,allowFineMask:true,recoverVisible:true});if(recovery?.recovered&&recovery.coverage>best.preview.coverage)plans.push({preview:recovery,granularity:best.granularity});}catch(e){if(projectMotionKey(identity)!==projectMotionKey(await projectIdentity()))throw e;errors.push(String(e.message));}}
   }
   // Rank retained source coverage before number of independently movable
   // parts, avoiding a more segmented candidate that loses artwork.
   plans.sort((a,b)=>Number(!!complete(b.preview))-Number(!!complete(a.preview))||b.preview.coverage-a.preview.coverage||a.preview.omitted-b.preview.omitted||b.preview.proposals.length-a.preview.proposals.length);
   if(plans.length){
    configureImageVolume();
    const qualified=[];
    for(const {preview,granularity} of plans.slice(0,6)){
     const candidateRoot=preview.rootId||preview.proposals[0]?.id;
     let draft,projection=null;
     try{
      draft=assemblyFromArtwork(preview.proposals,{width:baseWidth.valueAsNumber,depth:baseDepth.valueAsNumber,rounded:true,rootId:candidateRoot,inflated:true,preserveColor:true,expandedStructure:!!preview.expandedStructure,paintOrder:true,attachPivots:true,sculpt:{frontShare:at("procedural-image-front-share").valueAsNumber/100,relief:at("procedural-image-tone-relief").valueAsNumber/100}});
      const checked=evaluateFramedJSON(draft);if(checked.faces>24000||checked.vertices>12000)throw Error("Whole design geometry exceeds the current mesh budget.");
      try{projection=projectedAssemblyCoverage(checked,preview.proposals,{width:baseWidth.valueAsNumber,w:preview.w,h:preview.h,sourceMask:preview.sourceSilhouette,includeMask:true});}catch{/* No invented projection score. */}
     }catch(e){errors.push(String(e.message));continue;}
     qualified.push({preview,granularity,draft,projection});
     if(complete(preview)&&projection?.iou>=.90)break;
    }
    // Actual validated mesh front-silhouette IoU is the first tie-breaker,
    // followed by the source registration/semantic evidence. Never choose a
    // model on a source-pixel count alone when actual geometry is available.
    qualified.sort((a,b)=>Math.round((b.projection?.iou??-1)*50)-Math.round((a.projection?.iou??-1)*50)||Number(!!complete(b.preview))-Number(!!complete(a.preview))||b.preview.coverage-a.preview.coverage||a.preview.omitted-b.preview.omitted||b.preview.proposals.length-a.preview.proposals.length);
    if(qualified.length){const {preview,granularity,draft,projection}=qualified[0];
     if(projectMotionKey(identity)!==projectMotionKey(await projectIdentity()))throw Error("Artwork changed. Convert again.");
     const prepared=await discoverRegions({previewOverride:preview,identityOverride:identity});if(!prepared)throw Error("Artwork changed; convert again.");
     if(granularity!=="visible-parts")structureSelect.value=granularity;
     stackCheck.checked=pivotCheck.checked=true;
     const incomplete=preview.coverage<.98||preview.rejected||preview.omitted||preview.recovered||(projection&&projection.recall<.95),summary=(incomplete?"Partial 3D model · ":"Whole-design 3D draft · ")+(preview.recovered?(preview.proposals.length-preview.recovered)+" authored volumes and "+preview.recovered+" separate recovery patches from "+preview.sourceMode:preview.proposals.length+" separate authored volumes from "+preview.sourceMode)+" · "+Math.round(preview.coverage*100)+"% source regions retained. "+(projection?"Actual front projection: "+Math.round(projection.recall*100)+"% source covered, "+Math.round(projection.iou*100)+"% silhouette overlap; not a full 3D accuracy measure. ":"Front projection not measured. ")+preview.rejected+" unsupported, "+preview.omitted+" out-of-budget regions. "+(preview.recovered?preview.recovered+" separate visible recovery patches; structural ownership unresolved. ":"")+(incomplete?"Unresolved parts remain in the original and can be reviewed separately. ":"")+"Depth and attachment pivots are estimated; review before saving.";
     yaw.value="0";pitch.value="0";recipeText.value=draft;validatedText=null;quickHint.textContent="Building automatically selected 3D parts…";dispatch({family:"linked-assembly",text:draft},{identity,summary,comparison:projection?.mask?{w:preview.w,h:preview.h,sourceMask:preview.sourceSilhouette,meshMask:projection.mask}:null});return;
    }
    const preview=plans[0].preview;await discoverRegions({previewOverride:preview,identityOverride:identity});revealFeature("procedural-image-workflow","linked-assembly");quickHint.textContent="The full assembly could not fit the current validated geometry budget. Review retained parts. "+errors.at(-1);return;
   }
   let isolated=false;if(opaque>sample.w*sample.h*.94&&sample.w>2&&sample.h>2){
    const {w,h,rgba}=sample,edge=[];for(let x=0;x<w;x++){edge.push(x,(h-1)*w+x);}for(let y=1;y<h-1;y++)edge.push(y*w,y*w+w-1);
    const color=[...rgba.slice(0,3)],close=i=>rgba[4*i+3]>=240&&Math.max(...color.map((v,c)=>Math.abs(v-rgba[4*i+c])))<=18;
    if(edge.filter(close).length>=edge.length*.97){const cut=isolateFlatBackground(sample,color,18);if(cut.removed){sample={...sample,rgba:cut.rgba};isolated=true;}}
   }
   clearReference();if(family.value!=="linked-assembly"){family.value="linked-assembly";family.dispatchEvent(new Event("change",{bubbles:true}));}
   root.open=true;
   const mode=at("procedural-image-region-mode");mode.value="alpha";mode.dispatchEvent(new Event("change",{bubbles:true}));surfaceMethod.value="sculpted";surfaceMethod.dispatchEvent(new Event("change",{bubbles:true}));at("procedural-image-color-field").checked=true;
   // For raster-only input, color boundaries are useful *candidate regions*,
   // not recognized objects. Only prefer these if most source samples are
   // represented and the actual combined geometry passes the existing budget.
   let colorDraft=null,colorPreview=null;
   try{const candidate=rasterVolumeProposals(sample,{mode:"color",tolerance:Number(tolerance.value),limit:12,allowFineMask:fineCheck.checked,adaptiveTexture:true});
    const retained=candidate.proposals.reduce((n,p)=>n+p.samples,0),coverage=retained/Math.max(1,retained+candidate.remaining);
    if(candidate.proposals.length>=2&&coverage>=.95){const draft=assemblyFromArtwork(candidate.proposals,{width:baseWidth.valueAsNumber,depth:baseDepth.valueAsNumber,rounded:true,inflated:true,preserveColor:true,sculpt:{frontShare:at("procedural-image-front-share").valueAsNumber/100,relief:at("procedural-image-tone-relief").valueAsNumber/100}}),checked=evaluateFramedJSON(draft);if(checked.faces<=24000&&checked.vertices<=12000){colorDraft=draft;colorPreview=candidate;}}
   }catch{/* Validated silhouette route remains available. */}
   if(colorPreview){
    const prepared=await discoverRegions({previewOverride:colorPreview,identityOverride:identity});if(!prepared)throw Error("Artwork changed. Convert again.");
    const summary="3D draft · "+colorPreview.proposals.length+" separate editable color-region volumes (not recognized objects); "+colorPreview.rejected+" unsupported, "+colorPreview.omitted+" omitted and "+colorPreview.remaining+" unretained source samples. "+(isolated?"A flat edge background was isolated in the preview only. ":"")+"Depth is estimated; review before saving.";
    yaw.value="0";pitch.value="0";recipeText.value=colorDraft;validatedText=null;dispatch({family:"linked-assembly",text:colorDraft},{identity,summary});return;
   }
   const preview=await discoverRegions({sampleOverride:sample,identityOverride:identity,adaptiveTexture:true});
   if(!preview?.proposals.length){quickHint.textContent=preview?"No supported closed silhouettes found. Isolate your subject or try the manual Image to 3D tools.":status.textContent;revealFeature("procedural-image-workflow","linked-assembly");return;}
   const info={identity,summary:preview.proposals.length+" supported connected silhouette"+(preview.proposals.length===1?"":"s")+"; "+preview.rejected+" unsupported and "+preview.omitted+" omitted regions; "+preview.remaining+" sampled foreground pixels outside retained parts. "+(isolated?"A flat edge background was isolated in the preview only. ":"")+"Source colors projected onto approximate tone-shaped depth; review the visible parts before saving."};
   yaw.value="0";pitch.value="0";quickHint.textContent="Building your editable 3D preview…";
   if(!await buildImageRegions({quick:info}))quickHint.textContent=status.textContent;
  }catch(e){quickHint.textContent=e.message;}finally{quickBusy=false;quickButton.disabled=false;}
 };
 const editBox=document.createElement("fieldset");editBox.hidden=true;
 editBox.innerHTML='<legend>Edit selected reconstructed part</legend><label>Part <select id="geometry-edit-part"></select></label><label>Depth (m) <input id="geometry-edit-depth" type="number" min=".001" max="1" step="any"></label><label>Surface rings <input id="geometry-edit-rings" type="number" min="3" max="15" step="2"></label><div id="geometry-edit-sculpt" hidden><label>Front share of depth (%) <input id="geometry-edit-front-share" type="number" min="15" max="85" step="5" value="50"></label><label id="geometry-edit-relief-label">Tone relief (dark raised ↔ bright raised) <input id="geometry-edit-relief" type="number" min="-100" max="100" step="5" value="0"></label></div><label>Material reference <input id="geometry-edit-color" type="color"></label><div class="grid2"><label>X offset <input id="geometry-edit-x" type="number" step="any"></label><label>Y offset <input id="geometry-edit-y" type="number" step="any"></label><label>Z offset <input id="geometry-edit-z" type="number" step="any"></label></div><div class="grid2"><label>Pivot X <input id="geometry-pivot-x" type="number" step="any"></label><label>Pivot Y <input id="geometry-pivot-y" type="number" step="any"></label><label>Pivot Z <input id="geometry-pivot-z" type="number" step="any"></label></div><button type="button" id="geometry-pivot-toward">Set pivot toward parent edge</button><button type="button" id="geometry-edit-apply">Rebuild edited part</button><p class="hint">Depth and shape are artist-authored assumptions. Part offsets are relative to the parent anchor; the original artwork is unchanged.</p>';
 recipeText.after(editBox);
 const profileBox=document.createElement("details");profileBox.id="geometry-part-depth-profile";profileBox.innerHTML='<summary>Shape thickness along this part</summary><p class="hint">Five stations shape the front and back continuously, preserving the artwork silhouette and UVs. The artist controls volume; no unseen geometry is inferred.</p><label>Profile direction<select id="geometry-depth-profile-axis"><option value="vertical">Top → bottom</option><option value="horizontal">Left → right</option></select></label><div class="grid2"><button type="button" id="geometry-depth-taper-top">Taper first end</button><button type="button" id="geometry-depth-taper-bottom">Taper last end</button><button type="button" id="geometry-depth-belly">Rounded belly</button><button type="button" id="geometry-depth-uniform">Uniform thickness</button></div><div class="grid2"><figure style="margin:0;min-width:0"><figcaption class="hint">Draft profile</figcaption><svg viewBox="0 0 180 70" width="100%" height="70" role="img" aria-label="Thickness profile preview" id="geometry-depth-profile-chart"><path d="M5 35 H175" stroke="currentColor" opacity=".5"/><path id="geometry-depth-profile-curve" fill="none" stroke="#ff8b60" stroke-width="2"/></svg></figure><figure style="margin:0;min-width:0"><figcaption class="hint">Validated side view</figcaption><canvas id="geometry-depth-profile-preview" width="300" height="160" aria-label="Side view of the validated selected mesh" style="width:100%;height:auto"></canvas></figure></div><p class="hint" id="geometry-depth-profile-status">Current validated part, side view.</p><div class="grid2" id="geometry-depth-profile-stations"></div><button id="geometry-depth-profile-apply" type="button">Rebuild and inspect profile</button><p class="hint">If changing an articulated part substantially, recheck its material pivot before animation.</p>';
 at("geometry-edit-relief-label").after(profileBox);
 const stationHost=at("geometry-depth-profile-stations"),stationInputs=Array.from({length:5},(_,i)=>{const label=document.createElement("label"),input=document.createElement("input");label.textContent=["First end (%)","Quarter (%)","Middle (%)","Three-quarter (%)","Last end (%)"][i];input.type="number";input.min="25";input.max="200";input.step="5";input.value="100";input.id="geometry-depth-station-"+i;label.append(input);stationHost.append(label);return input;});
 function drawThickness(){const values=stationInputs.map(x=>Math.max(25,Math.min(200,Number(x.value)||100)));const points=values.map((y,i)=>[5+i*42.5,65-y*.29]);let path="M"+points[0].join(" ");for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],mid=(a[0]+b[0])/2;path+=" C"+mid+" "+a[1]+" "+mid+" "+b[1]+" "+b.join(" ");}at("geometry-depth-profile-curve").setAttribute("d",path);}
 let profileAssetKey="",profileRenderGeneration=0;function refreshThicknessPreview(){if(!profileBox.open)return;const p=result?.source?.parts?.find(x=>x.id===editPart.value);if(!p?.recipe)return;const key=JSON.stringify(p.recipe);if(key===profileAssetKey)return;const ticket=++profileRenderGeneration;requestAnimationFrame(()=>{if(ticket!==profileRenderGeneration||!profileBox.open)return;try{const validated=evaluateRecipe(p.recipe),asset=geometryMotionPreview({id:p.id,nodes:[{id:p.id,asset:validated,worldRotation:[0,0,0,1],worldTranslation:[0,0,0]}]});render(at("geometry-depth-profile-preview"),asset,90,0,null,{antialias:true});profileAssetKey=key;at("geometry-depth-profile-status").textContent="Current validated part · side view; no original artwork change.";}catch(e){at("geometry-depth-profile-status").textContent=e.message;}});}
 profileBox.addEventListener("toggle",refreshThicknessPreview);at("geometry-depth-profile-apply").onclick=()=>{at("geometry-edit-apply").click();};
 function profileDirty(){drawThickness();at("geometry-depth-profile-status").textContent="Draft profile · rebuild to see actual 3D thickness.";}
 stationInputs.forEach(input=>input.oninput=profileDirty);at("geometry-depth-profile-axis").onchange=profileDirty;
 for(const [id,weights] of [["geometry-depth-taper-top",[35,60,85,100,100]],["geometry-depth-taper-bottom",[100,100,85,60,35]],["geometry-depth-belly",[45,110,155,110,45]],["geometry-depth-uniform",[100,100,100,100,100]]])at(id).onclick=()=>{stationInputs.forEach((e,i)=>e.value=String(weights[i]));profileDirty();};

 const editPart=at("geometry-edit-part"),editDepth=at("geometry-edit-depth"),editRings=at("geometry-edit-rings"),editColor=at("geometry-edit-color"),editOffsets=["x","y","z"].map(d=>at("geometry-edit-"+d)),editApply=at("geometry-edit-apply"),pivotInputs=["x","y","z"].map(d=>at("geometry-pivot-"+d));
 const structuralParams=document.createElement("div");structuralParams.id="geometry-structural-parameters";structuralParams.className="grid2";structuralParams.hidden=true;editDepth.closest("label").before(structuralParams);
 const editColorLabel=editColor.closest("label"),materialTools=document.createElement("div");materialTools.id="geometry-semantic-material";materialTools.hidden=true;materialTools.className="geometry-semantic-material";
 materialTools.innerHTML='<label id="geometry-material-mode-label">Material treatment <select id="geometry-material-mode"></select></label><p id="geometry-material-hint" class="hint" role="status"></p><label id="geometry-material-tint-label" hidden>Tint strength (%) <input id="geometry-material-tint" type="number" min="0" max="75" step="5" value="40"></label><label id="geometry-material-accent-label" hidden>Procedural edge / ray accent <input id="geometry-material-accent" type="color"></label>';
 editColorLabel.before(materialTools);
 const materialMode=at("geometry-material-mode"),materialHint=at("geometry-material-hint"),tintAmount=at("geometry-material-tint"),accentColor=at("geometry-material-accent");
 const hex=c=>"#"+c.slice(0,3).map(v=>Math.round(v*255).toString(16).padStart(2,"0")).join(""),unhex=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255);
 const materialPreviewBox=document.createElement("section");materialPreviewBox.id="geometry-material-preview-box";materialPreviewBox.hidden=true;materialPreviewBox.className="geometry-semantic-material";
 materialPreviewBox.innerHTML='<strong>Validated 3D material preview</strong><div class="grid2"><label>Show <select id="geometry-material-preview-scope"><option value="part">Part</option><option value="whole">Subject</option></select></label><label>View <select id="geometry-material-preview-view"><option value="0,0">Front</option><option value="32,12">Three-quarter</option><option value="90,0">Side</option><option value="180,0">Rear</option></select></label></div><canvas id="geometry-material-preview" width="320" height="216" role="img" aria-label="Last validated native 3D material preview"></canvas><p id="geometry-material-preview-status" class="hint" role="status">Rebuild to update these actual native colors.</p><button id="geometry-material-apply" type="button">Rebuild edited part</button>';
 editColorLabel.after(materialPreviewBox);
 const previewCanvas=at("geometry-material-preview"),previewScope=at("geometry-material-preview-scope"),previewView=at("geometry-material-preview-view"),previewStatus=at("geometry-material-preview-status");
 let materialPreviewGeneration=0,materialPreviewResult=null,materialPreviewRest=null;
 function refreshMaterialPreview(){
  const snapshot=result,id=editPart.value,generation=++materialPreviewGeneration;
  materialPreviewBox.hidden=!currentMaterial||!snapshot?.source?.parts;if(materialPreviewBox.hidden)return;
  requestAnimationFrame(()=>{if(generation!==materialPreviewGeneration||result!==snapshot||editPart.value!==id||materialPreviewBox.hidden)return;
   try{
    let asset=snapshot.asset;
    if(previewScope.value==="part"){
     if(materialPreviewResult!==snapshot){materialPreviewRest=evaluateFramedJSON(JSON.stringify(snapshot.source));materialPreviewResult=snapshot;}
     const part=materialPreviewRest.nodes.find(n=>n.id===id);if(!part)throw Error("Choose an editable 3D part.");
     asset=geometryMotionPreview({id:part.id,nodes:[{...part,worldTranslation:[0,0,0]}]});
    }
    const [a,b]=previewView.value.split(",").map(Number);render(previewCanvas,asset,a,b,null,{lighting:"studio",antialias:true});
    previewStatus.textContent=(previewScope.value==="part"?"Selected part · "+geometryPartLabel(snapshot.source.parts,id):"Whole native subject")+" · last validated build. Rebuild to update changes.";
   }catch(e){previewCanvas.getContext("2d").clearRect(0,0,previewCanvas.width,previewCanvas.height);previewStatus.textContent=e.message;}
  });
 }
 previewScope.onchange=previewView.onchange=refreshMaterialPreview;
 at("geometry-material-apply").onclick=()=>editApply.click();
 let currentMaterial=null;
 function updateMaterialControls(){
  if(!currentMaterial)return;
  const {kind,count}=currentMaterial,mode=materialMode.value;
  editColor.disabled=kind==="field"&&mode==="preserve";
  at("geometry-material-mode-label").hidden=kind==="solid";
  at("geometry-material-tint-label").hidden=kind!=="field"||mode!=="tint";
  at("geometry-material-accent-label").hidden=kind!=="accent"||mode==="solid";
  editColorLabel.firstChild.textContent=kind==="field"&&mode==="tint"?"Tint toward color ":kind==="field"&&mode==="preserve"?"Reference base color ":"Primary material ";
  materialHint.textContent=kind==="field"?(mode==="preserve"?count+" native color samples preserved exactly; shape edits do not change them.":mode==="tint"?"Blend the existing color variation toward the chosen color, retaining contrast. Rebuild applies the tint.":"Explicitly replace the selected part’s native color field with one solid color on rebuild."):kind==="accent"?(mode==="solid"?"Rebuild with one color for the primary material and its procedural accents.":"Edit primary and procedural accent colors independently, without changing geometry."):"Edit this component’s solid material. The original artwork remains unchanged.";
 }
 materialMode.onchange=updateMaterialControls;
 function setupMaterialControls(p){
  currentMaterial=semanticMaterialState(p);const {kind,base,accent}=currentMaterial;
  materialTools.hidden=false;
  materialMode.replaceChildren(new Option(kind==="field"?"Preserve native colors":kind==="accent"?"Keep two-color palette":"Solid material","preserve"));
  if(kind==="field")materialMode.append(new Option("Tint native colors","tint"));
  if(kind!=="solid")materialMode.append(new Option("Replace with one solid color","solid"));
  materialMode.value="preserve";tintAmount.value="40";editColor.value=hex(base);if(accent)accentColor.value=hex(accent);updateMaterialControls();refreshMaterialPreview();
 }
 const contourFamily=p=>["artwork-rounded-volume","artwork-inflated-volume","artwork-axial-volume"].includes(p?.recipe?.family);
 const semanticEditable=p=>!!p&&result?.source?.id==="semantic-reimagined-subject"&&(p.sweep||p.recipe?.parameters);
 function syncEdit(){
  const p=result?.source?.parts?.find(x=>x.id===editPart.value),contour=contourFamily(p),structural=semanticEditable(p);editBox.hidden=!contour&&!structural;if(editBox.hidden)return;
  editDepth.closest("label").hidden=editRings.closest("label").hidden=!contour;structuralParams.hidden=!structural;
  if(structural){
   at("geometry-edit-sculpt").hidden=true;structuralParams.replaceChildren();
   const fields=p.sweep?{crossSectionPercent:100,pathLengthPercent:100,...(p.sweep.path.some(v=>Math.abs(v[2]-p.sweep.path[0][2])>1e-8)?{depthBendPercent:100}:{})}:Object.fromEntries(Object.entries(p.recipe.parameters).filter(([,v])=>typeof v==="number"));
   for(const [key,value] of Object.entries(fields)){const l=document.createElement("label"),i=document.createElement("input");l.textContent=key==="crossSectionPercent"?"Cross-section (%)":key==="pathLengthPercent"?"Path scale (%)":key==="depthBendPercent"?"Depth bend (%)":key[0].toUpperCase()+key.slice(1);i.type="number";i.min=key==="depthBendPercent"?"10":"0.001";i.max=key.endsWith("Percent")?"200":/segments|sides|teeth|levels/i.test(key)?"96":"4";i.step="any";i.value=String(value);i.dataset.semanticParameter=key;if(key==="pathLengthPercent"||key==="depthBendPercent"){i.title=key==="depthBendPercent"?"Adjust inferred local Z bend without changing the front centerline. Exact centerline attachments follow.":"Exact centerline attachments follow this branch. Other offsets remain as set.";}l.append(i);structuralParams.append(l);}
   at("geometry-clear-color-field").hidden=true;setupMaterialControls(p);editOffsets.forEach((e,i)=>e.value=String(p.offset[i]));pivotInputs.forEach((e,i)=>e.value=String((p.pivot||[0,0,0])[i]));at("geometry-pivot-toward").disabled=!p.parent;return;
  }
  materialTools.hidden=true;materialPreviewBox.hidden=true;materialPreviewGeneration++;materialPreviewResult=null;materialPreviewRest=null;currentMaterial=null;editColorLabel.firstChild.textContent="Material reference ";editDepth.value=String(p.recipe.parameters.depth);const isInflated=p.recipe.family==="artwork-inflated-volume",isAxial=p.recipe.family==="artwork-axial-volume";editRings.min=isAxial?"12":isInflated?"2":"3";editRings.max=isAxial?"64":isInflated?"3":"15";editRings.step=isAxial?"4":isInflated?"1":"2";editRings.previousSibling.textContent=isAxial?"Axial segments ":isInflated?"Surface subdivisions ":"Surface rings ";editRings.value=String(isAxial?p.recipe.parameters.segments:isInflated?p.recipe.parameters.subdivisions:p.recipe.parameters.rings);const surf=p.recipe.parameters.surface;at("geometry-edit-sculpt").hidden=!isInflated;at("geometry-edit-front-share").value=String(Math.round((surf?.frontShare??.5)*100));at("geometry-edit-relief-label").hidden=!surf?.heightField;at("geometry-edit-relief").value=String(Math.round((surf?.relief??0)*100));at("geometry-depth-profile-axis").value=surf?.thicknessProfile?.axis??"vertical";stationInputs.forEach((e,i)=>e.value=String(Math.round((surf?.thicknessProfile?.weights[i]??1)*100)));drawThickness();refreshThicknessPreview();editColor.disabled=!!p.recipe.parameters.colorField;at("geometry-clear-color-field").hidden=!p.recipe.parameters.colorField;editColor.value="#"+p.recipe.material.slice(0,3).map(x=>Math.round(x*255).toString(16).padStart(2,"0")).join("");editOffsets.forEach((e,i)=>e.value=String(p.offset[i]));pivotInputs.forEach((e,i)=>e.value=String((p.pivot||[0,0,0])[i]));at("geometry-pivot-toward").disabled=!p.parent;at("geometry-pivot-toward").title="Propose a pivot on the actual parent-facing material rim, including supported cutouts.";
 }
 editPart.onchange=syncEdit;
 const clearColor=document.createElement("button");clearColor.type="button";clearColor.id="geometry-clear-color-field";clearColor.textContent="Remove projected colors (use solid material)";clearColor.hidden=true;editColor.closest("label").after(clearColor);clearColor.onclick=async()=>{try{if(!result?.source||validatedText!==recipeText.value)throw Error("Build the assembly first.");const snapshot=result,id=editPart.value;await requireCurrentStudy(snapshot);if(id!==editPart.value)throw Error("Selected part changed. Try again.");const next=structuredClone(snapshot.source),part=next.parts.find(p=>p.id===id);if(!part?.recipe?.parameters?.colorField)return;delete part.recipe.parameters.colorField;delete part.recipe.parameters.projectedField;if(animation.tracks.length)pendingMotion=structuredClone(animation);recipeText.value=framedRecipeText(next);dispatch({family:"linked-assembly",text:recipeText.value},null,null,boundStudyKey(snapshot));}catch(e){status.textContent=e.message;}};
 at("geometry-pivot-toward").onclick=()=>{try{const rest=evaluateFramedJSON(recipeText.value),pivot=pivotTowardParentMesh(rest,editPart.value);pivotInputs.forEach((v,i)=>v.value=String(pivot[i]));status.textContent="Parent-facing material rim pivot proposed. Rebuild the edited part to apply.";}catch(e){status.textContent=e.message;}};

 editApply.onclick=async()=>{try{if(!result?.source||validatedText!==recipeText.value)throw Error("Build the current recipe first.");const snapshot=result,id=editPart.value;await requireCurrentStudy(snapshot);if(id!==editPart.value)throw Error("Selected part changed. Try again.");const next=structuredClone(snapshot.source);let p=next.parts.find(x=>x.id===id);
 if(semanticEditable(p)){const inputs=[...structuralParams.querySelectorAll("[data-semantic-parameter]")];if([...inputs,...editOffsets,...pivotInputs].some(e=>!e.validity.valid||!Number.isFinite(e.valueAsNumber)))throw Error("Enter valid dimensions and attachment offsets.");
 const values=Object.fromEntries(inputs.map(e=>[e.dataset.semanticParameter,e.valueAsNumber])),state=semanticMaterialState(p),mode=materialMode.value;
 const change={mode};
 if(mode==="tint"){if(!tintAmount.validity.valid||!Number.isFinite(tintAmount.valueAsNumber))throw Error("Choose a tint strength from 0% to 75%.");change.amount=tintAmount.valueAsNumber;change.color=unhex(editColor.value);}
 else if(mode==="solid"||state.kind!=="field"&&editColor.value!==hex(state.base))change.color=unhex(editColor.value);
 if(mode==="preserve"&&state.kind==="accent"&&accentColor.value!==hex(state.accent))change.accent=unhex(accentColor.value);
 const index=next.parts.indexOf(p);p=editSemanticMaterial(p,change);next.parts[index]=p;
 if(p.sweep){scaleFramedSweep(next,p.id,values.crossSectionPercent,values.pathLengthPercent,values.depthBendPercent??100);}
 else Object.assign(p.recipe.parameters,values);
 p.offset=editOffsets.map(e=>e.valueAsNumber);p.pivot=pivotInputs.map(e=>e.valueAsNumber);const verified=evaluateFramedJSON(JSON.stringify(next));if(verified.vertices>12000||verified.faces>24000)throw Error("Native preview mesh limit.");if(animation.tracks.length){validateGeometryMotion(next,animation);pendingMotion=structuredClone(animation);}recipeText.value=framedRecipeText(next);dispatch({family:"linked-assembly",text:recipeText.value},null,null,boundStudyKey(snapshot));return;
 }if(!["artwork-rounded-volume","artwork-inflated-volume","artwork-axial-volume"].includes(p?.recipe?.family))throw Error("Choose an editable reconstructed volume.");if([editDepth,editRings,...editOffsets,...pivotInputs].some(e=>!e.validity.valid||!Number.isFinite(e.valueAsNumber)))throw Error("Enter valid part dimensions and offsets.");if(p.recipe.family==="artwork-inflated-volume"){const front=at("geometry-edit-front-share"),relief=at("geometry-edit-relief");if(!front.validity.valid||!Number.isFinite(front.valueAsNumber)||(!at("geometry-edit-relief-label").hidden&&(!relief.validity.valid||!Number.isFinite(relief.valueAsNumber))))throw Error("Enter valid front-share and relief settings.");const old=p.recipe.parameters.surface,frontShare=front.valueAsNumber/100;if(stationInputs.some(e=>!e.validity.valid||!Number.isFinite(e.valueAsNumber)))throw Error("Enter thickness station values from 25% to 200%.");const weights=stationInputs.map(e=>e.valueAsNumber/100),vary=weights.some(x=>x!==1),surface={frontShare,relief:old?.heightField?relief.valueAsNumber/100:0,...(old?.heightField?{heightField:old.heightField}:{}),...(vary?{thicknessProfile:{axis:at("geometry-depth-profile-axis").value,weights}}:{})};if(old||frontShare!==.5||vary)p.recipe.parameters.surface=surface;}p.recipe.parameters.depth=editDepth.valueAsNumber;p.recipe.parameters[p.recipe.family==="artwork-axial-volume"?"segments":p.recipe.family==="artwork-inflated-volume"?"subdivisions":"rings"]=editRings.valueAsNumber;p.recipe.material=[1,3,5].map(i=>parseInt(editColor.value.slice(i,i+2),16)/255).concat(1);p.offset=editOffsets.map(e=>e.valueAsNumber);p.pivot=pivotInputs.map(e=>e.valueAsNumber);if(animation.tracks.length){validateGeometryMotion(next,animation);pendingMotion=structuredClone(animation);}recipeText.value=framedRecipeText(next);dispatch({family:"linked-assembly",text:recipeText.value},null,null,boundStudyKey(snapshot));}catch(e){status.textContent=e.message;}};
 const motionBox=document.createElement("details");motionBox.className="inspector-module";motionBox.hidden=true;
 motionBox.innerHTML='<summary>Animate 3D parts</summary><p class="hint">Native node animation on your linked assembly. Artist-authored local pivot tracks, not inferred character skeletons. Export animated GLB or save the editable study.</p><label>Duration (seconds)<input id="geometry-motion-duration" type="number" min=".25" max="12" step=".25" value="2"></label><label>Part<select id="geometry-motion-part"></select></label><label>Rotation axis<select id="geometry-motion-axis"><option value="x">X</option><option value="y">Y</option><option value="z">Z</option></select></label><label>Timing curve<select id="geometry-motion-interpolation"><option value="linear">Linear (legacy)</option><option value="smooth">Smooth ease in / out</option><option value="accelerate">Accelerate</option><option value="decelerate">Decelerate</option></select></label><div class="grid2"><label>Start angle<input id="geometry-motion-start" type="number" min="-180" max="180" value="0"></label><label>Middle angle<input id="geometry-motion-middle" type="number" min="-180" max="180" value="35"></label><label>End angle<input id="geometry-motion-end" type="number" min="-180" max="180" value="0"></label></div><button id="geometry-motion-track" type="button">Add or update part track</button><div id="geometry-motion-tracks"></div><label>Scrub time<input id="geometry-motion-time" type="range" min="0" max="2" step=".025" value="0"></label><div class="grid2"><button id="geometry-motion-play" type="button">Play loop</button><button id="geometry-motion-stop" type="button">Pause</button></div><button id="geometry-motion-glb" type="button">Export animated GLB</button><button id="geometry-motion-source" type="button">Export editable motion study</button><button id="geometry-motion-save" type="button">Save motion study to project</button><p id="geometry-motion-status" class="hint" role="status"></p>';
 editBox.after(motionBox);
 const pairBox=document.createElement("details");pairBox.id="geometry-paired-hinge";pairBox.innerHTML='<summary>Paired wing / petal motion</summary><p class="hint">Select opposite children of the same artwork part. Uses their actual material attachment rims and mirrored vertical hinges, with fully editable keyframes.</p><label>First child<select id="geometry-pair-first"></select></label><label>Second child<select id="geometry-pair-second"></select></label><label>Motion range (degrees)<input id="geometry-pair-amplitude" type="number" min="10" max="55" value="34"></label><button type="button" id="geometry-pair-apply">Create a smooth mirrored loop</button>';motionBox.querySelector("summary").after(pairBox);

 const mot=id=>at("geometry-motion-"+id),mt=mot("time"),md=mot("duration"),mp=mot("part"),ms=mot("status");let animation={duration:2,tracks:[]},motionRest=null,pendingMotion=null,motionTimer=null;
 function stopMotion(){if(motionTimer!==null)cancelAnimationFrame(motionTimer);motionTimer=null;}
 function refreshMotion(){mot("tracks").replaceChildren();for(const track of animation.tracks){const p=document.createElement("p");p.className="hint";p.textContent=geometryPartLabel(result?.source?.parts,track.partId)+" · "+track.axis.toUpperCase()+" · "+track.keys.map(k=>k.degrees+"°").join(" / ");const b=document.createElement("button");b.type="button";b.textContent="Remove track";b.onclick=()=>{stopMotion();animation.tracks=animation.tracks.filter(t=>t.partId!==track.partId);refreshMotion();};p.append(b);mot("tracks").append(p);}for(const k of ["play","glb","source","save"])mot(k).disabled=!animation.tracks.length;mt.max=String(animation.duration);}
 function motionPreview(t){if(!motionRest||!animation.tracks.length)return;const key=Number(yaw.value)+":"+Number(pitch.value);if(!shotCache||shotCache.animation!==animation||shotCache.rest!==motionRest||shotCache.key!==key)shotCache={animation,rest:motionRest,key,bounds:geometryShotBounds(motionRest,animation,Number(yaw.value),Number(pitch.value))};renderAll(geometryMotionPreview(geometryMotionPose(motionRest,animation,t)),shotCache.bounds);if(large.open)largeAt("time").value=String(t);}
 function initMotion(data){stopMotion();motionRest=null;animation=pendingMotion||{duration:2,tracks:[]};pendingMotion=null;motionBox.hidden=!data?.source?.parts;if(motionBox.hidden)return;mp.replaceChildren(...data.source.parts.map(p=>new Option(geometryPartLabel(data.source.parts,p.id),p.id)));const choices=data.source.parts.filter(p=>p.parent);for(const id of ["geometry-pair-first","geometry-pair-second"])at(id).replaceChildren(new Option("Choose child",""),...choices.map(p=>new Option(geometryPartLabel(data.source.parts,p.id),p.id)));const left=choices.find(p=>/left.*(wing|petal)|(wing|petal).*left/i.test(p.label||"")),right=choices.find(p=>/right.*(wing|petal)|(wing|petal).*right/i.test(p.label||""));if(left&&right){at("geometry-pair-first").value=left.id;at("geometry-pair-second").value=right.id;}pairBox.hidden=choices.length<2;md.value=String(animation.duration);mt.value="0";if(animation.tracks.length){motionRest=validateGeometryMotion(data.source,animation).rest;motionBox.open=true;motionPreview(0);}refreshMotion();ms.textContent=animation.tracks.length?"Saved editable motion tracks restored.":"Add a track to animate this linked assembly.";}
 mp.onchange=()=>{const t=animation.tracks.find(x=>x.partId===mp.value);if(!t)return;mot("axis").value=t.axis;mot("interpolation").value=t.interpolation||"linear";mot("start").value=t.keys[0].degrees;mot("middle").value=t.keys[Math.floor(t.keys.length/2)].degrees;mot("end").value=t.keys.at(-1).degrees;};
 md.onchange=()=>{try{const duration=md.valueAsNumber;if(!Number.isFinite(duration)||!md.validity.valid)throw Error("Choose a clip duration of .25–12 seconds.");stopMotion();animation={duration,tracks:animation.tracks.map(t=>({...t,keys:t.keys.map(k=>({...k,time:k.time/animation.duration*duration}))}))};mt.value="0";refreshMotion();motionPreview(0);}catch(e){ms.textContent=e.message;}};
 at("geometry-pair-apply").onclick=()=>{try{if(!result?.source||validatedText!==recipeText.value)throw Error("Build the linked artwork assembly first.");const amp=at("geometry-pair-amplitude");if(!amp.validity.valid)throw Error("Enter a supported motion range.");const next=pairedArtworkHinge(result.source,animation,at("geometry-pair-first").value,at("geometry-pair-second").value,amp.valueAsNumber);stopMotion();pendingMotion=next.animation;recipeText.value=framedRecipeText(next.recipe);yaw.value="0";pitch.value="10";dispatch({family:"linked-assembly",text:recipeText.value});ms.textContent="Paired real material hinges and a mirrored loop prepared. Rebuilding the editable study…";}catch(e){ms.textContent=e.message;}};
 mot("track").onclick=()=>{try{if(!result?.source||validatedText!==recipeText.value)throw Error("Build the linked assembly first.");const vals=["start","middle","end"].map(k=>mot(k));if(vals.some(e=>!e.validity.valid||!Number.isFinite(e.valueAsNumber)))throw Error("Enter angles from -180° to 180°.");const duration=md.valueAsNumber;if(!md.validity.valid||duration!==animation.duration)throw Error("Apply a valid duration first.");const track={partId:mp.value,axis:mot("axis").value,...(mot("interpolation").value==="linear"?{}:{interpolation:mot("interpolation").value}),keys:vals.map((e,i)=>({time:i*duration/2,degrees:e.valueAsNumber}))},next={duration,tracks:[...animation.tracks.filter(t=>t.partId!==track.partId),track]};const verified=validateGeometryMotion(result.source,next);animation=next;motionRest=verified.rest;stopMotion();refreshMotion();motionPreview(Number(mt.value));ms.textContent="Editable track saved in the motion study.";}catch(e){ms.textContent=e.message;}};
 mt.oninput=()=>{stopMotion();motionPreview(Number(mt.value));};
 mot("play").onclick=()=>{if(!motionRest||!animation.tracks.length)return;stopMotion();const start=performance.now();let last=0;const frame=now=>{if(now-last>=50){const t=((now-start)/1000)%animation.duration;mt.value=String(t);motionPreview(t);last=now;}motionTimer=requestAnimationFrame(frame);};motionTimer=requestAnimationFrame(frame);};
 mot("stop").onclick=stopMotion;
 mot("glb").onclick=()=>{try{stopMotion();const bytes=exportGeometryMotion(result.source,animation);download(new Blob([bytes],{type:"model/gltf-binary"}),result.source.id+"-animated.glb");ms.textContent="Animated GLB exported with native rotation and pivot translation tracks.";}catch(e){ms.textContent=e.message;}};
 mot("source").onclick=()=>{try{const source=geometryMotionEnvelope(result.source,animation);download(new Blob([JSON.stringify(source,null,2)],{type:"application/json"}),source.id+".json");}catch(e){ms.textContent=e.message;}};
 mot("save").onclick=async()=>{try{stopMotion();const original=result,snapshot=geometryMotionEnvelope(original.source,animation),identity=await projectIdentity();if(result!==original||boundStudyKey(original)&&boundStudyKey(original)!==projectMotionKey(identity))throw Error("Artwork revision changed. Reopen or rebuild the subject before saving.");const id=await saveProjectGeometry(identity,snapshot,null,original.production??null);await refreshStudies(id);ms.textContent="Editable 3D motion study saved to the project. Export the portable Studio ZIP to carry it.";}catch(e){ms.textContent=e.message;}};

 const projectSave=at("geometry-save-project"),projectLoad=at("geometry-load-project"),studyList=at("geometry-project-studies"),studyStatus=at("geometry-project-status");
 const reportDownload=document.createElement("button");reportDownload.type="button";reportDownload.id="geometry-saved-plan-download";reportDownload.textContent="Download saved production plan";projectLoad.after(reportDownload);
 reportDownload.onclick=async()=>{const item=studies.find(x=>x.id===studyList.value);if(!item?.production)return;try{if(studyKey!==projectMotionKey(await projectIdentity()))throw Error("Artwork revision changed. Reopen the original project.");download(new Blob([JSON.stringify(item.production,null,2)],{type:"application/json"}),"inklith-geometry-production-report.json");}catch(e){studyStatus.textContent=e.message;}};
 const studyControls=()=>{reportDownload.hidden=!studies.find(x=>x.id===studyList.value)?.production;reportDownload.disabled=studyBusy;projectSave.disabled=studyBusy||!result||!projectIdentity;projectLoad.disabled=studyBusy||!!worker||!studyList.value;};
 studyList.onchange=studyControls;
 async function refreshStudies(preferred=null){
  if(!projectIdentity)return false;const generation=++studyGeneration;
  try{const identity=await projectIdentity(),data=await readProjectGeometry(identity);if(generation!==studyGeneration)return false;
   studies=data;studyKey=projectMotionKey(identity);if(studyNotice&&studyNotice.key!==studyKey)studyNotice=null;const chosen=preferred||studyList.value||studyNotice?.id;studyList.replaceChildren(new Option("Choose saved study",""),...studies.map((x,i)=>new Option((i+1)+". "+x.label,x.id)));if(studies.some(x=>x.id===chosen))studyList.value=chosen;
   const count=studies.length+" saved local "+(studies.length===1?"study":"studies")+" for this artwork revision.";
   studyStatus.textContent=studyNotice?.key===studyKey&&studies.some(x=>x.id===studyNotice.id)?studyNotice.message+" "+count:count;return true;
  }catch(e){if(generation===studyGeneration){studies=[];studyKey=null;studyList.replaceChildren(new Option("No saved study available",""));studyStatus.textContent="Local geometry storage unavailable. Export the editable source instead.";}return false;}
  finally{studyControls();}
 }
 function queueStudies(){studyGeneration++;clearTimeout(studyTimer);const prior=studyList.value;studyList.replaceChildren(new Option("Checking project studies…",""));studyControls();studyTimer=setTimeout(()=>refreshStudies(prior),150);}
 root.addEventListener("toggle",()=>{if(root.open)queueStudies();});
 // A different Motion tab can save a new exact-revision study while this
 // details panel stays open. Refresh the list without rebuilding its preview.
 onProjectGeometryChange(key=>{if(root.open&&!studyBusy&&(studyKey===null||key===studyKey))queueStudies();});
 window.addEventListener("focus",()=>{if(root.open&&!studyBusy)queueStudies();});

 projectSave.onclick=async()=>{
  if(!result||!projectIdentity||studyBusy)return;const snapshot=result;studyBusy=true;studyNotice=null;studyGeneration++;clearTimeout(studyTimer);studyStatus.textContent="Saving editable study locally…";studyControls();
  try{const identity=await projectIdentity(),key=projectMotionKey(identity);if(result!==snapshot)throw Error("Geometry changed before save.");if(boundStudyKey(snapshot)&&boundStudyKey(snapshot)!==key)throw Error("Artwork revision changed. Reopen or rebuild the subject before saving.");const id=await saveProjectGeometry(identity,snapshot.source??snapshot.asset.recipe,snapshot.pose??null,snapshot.production??null);
   if(projectMotionKey(await projectIdentity())!==key){await refreshStudies();return;}
   lastSavedResult=snapshot;studyNotice={key,id,message:"Editable study saved to this artwork revision. Export the Studio ZIP to carry this saved study with the project."};
   // A delayed toggle/read must not erase the completed transaction receipt
   // or the newly selected study. Renew the current revision list exactly once.
   studyGeneration++;clearTimeout(studyTimer);const refreshed=await refreshStudies(id);
   if(!refreshed&&projectMotionKey(await projectIdentity())===key)studyStatus.textContent="Editable study saved; reopen the panel to refresh its saved-study list.";
  }catch(e){studyStatus.textContent=e.message;}finally{studyBusy=false;studyControls();}
 };
 projectLoad.onclick=async()=>{
  if(studyBusy||!studyList.value)return;const item=studies.find(x=>x.id===studyList.value);if(!item)return;studyBusy=true;studyNotice=null;studyControls();
  try{if(studyKey!==projectMotionKey(await projectIdentity()))throw Error("Artwork revision changed. Reopen the study from its original artwork.");restoreRecipe(JSON.parse(item.recipe),item.pose,item.production??null,studyKey);studyStatus.textContent="Rebuilding saved editable study locally.";}catch(e){studyStatus.textContent=e.message;}finally{studyBusy=false;studyControls();}
 };
 // Default-family thumbnails are rendered by the same validated geometry engine.
 const choiceHost=document.createElement("div");choiceHost.className="ik-geometry-choices";choiceHost.setAttribute("role","group");choiceHost.setAttribute("aria-label","Geometry construction types");family.closest("label").after(choiceHost);
 let choicesReady=false;const choiceButtons=[];
 function syncChoices(){for(const b of choiceButtons){b.setAttribute("aria-pressed",String(b.dataset.family===family.value));b.disabled=family.disabled;}}
 function buildChoices(){if(choicesReady)return;choicesReady=true;
  for(const option of family.options){const key=option.value,b=document.createElement("button");b.type="button";b.className="ik-geometry-choice";b.dataset.family=key;b.setAttribute("aria-label","Choose "+option.textContent);
   if(["plate","gear","crystal","cylinder","torus","vessel"].includes(key)){const thumb=document.createElement("canvas");thumb.width=120;thumb.height=90;thumb.setAttribute("aria-hidden","true");try{render(thumb,evaluateRecipe({version:1,id:"preview-"+key,family:key,parameters:{...defaults[key]},material:[.35,.62,.62,1]}));b.append(thumb);}catch{/* Text label remains usable. */}}
   else{const hint=document.createElement("small");hint.textContent=key==="linked-assembly"?"Combine parts":key==="artwork-extrusion"?"Depth from outline":key==="artwork-loft"?"Two sections":"Spin silhouette";b.append(hint);}
   const name=document.createElement("strong");name.textContent=option.textContent;b.append(name);b.onclick=()=>{if(family.disabled)return;family.value=key;family.dispatchEvent(new Event("change",{bubbles:true}));};choiceHost.append(b);choiceButtons.push(b);
  }syncChoices();
 }
 root.addEventListener("toggle",()=>{if(root.open)buildChoices();});family.addEventListener("change",syncChoices);if(root.open)buildChoices();
 const end=(state,code,metrics)=>{if(handle)diagnostics.finish(handle,{status:state,code,metrics});handle=null;};
 const controlsState=()=>{build.disabled=fromOutline.disabled=fromParts.disabled=!!worker;cancel.disabled=!worker;save.disabled=source.disabled=!result;canvas.hidden=!result;poseBox.hidden=validatedText===null;poseBox.disabled=!!worker||validatedText===null;studyControls();};
 const clear=()=>{worker?.terminate();worker=null;end("cancelled","CANCELLED");result=null;activePreview=null;activeShot=null;shotCache=null;materialPreviewGeneration++;materialPreviewResult=null;materialPreviewRest=null;currentMaterial=null;materialPreviewBox.hidden=true;previewCanvas.getContext("2d").clearRect(0,0,previewCanvas.width,previewCanvas.height);previewStatus.textContent="Rebuild to update these actual native colors.";enlarge.disabled=bodyFrame.disabled=true;editBox.hidden=true;stopMotion();motionBox.hidden=true;controlsState();};
 const invalidate=()=>{clear();status.textContent="Settings changed. Build a new preview.";};
 function setup(){
  syncChoices();validatedText=null;importedProfile=null;clear();const isAssembly=family.value==="linked-assembly",spec=defaults[family.value];
  assembly.hidden=!isAssembly;singleColor.hidden=isAssembly;curveOption.hidden=family.value!=="artwork-extrusion";sampleCurves.checked=false;
  controls.replaceChildren(...Object.entries(spec).map(([key,value])=>{
   const label=document.createElement("label"),input=document.createElement("input");
   label.textContent=family.value==="artwork-loft"&&key==="width"?"Largest section span (m)":labels[key]??key[0].toUpperCase()+key.slice(1);input.type="number";
   input.step=["teeth","sides","segments","profileSegments","levels"].includes(key)?"1":"any";input.value=String(value);input.dataset.parameter=key;
   label.append(input);return label;
  }));status.textContent=isAssembly?"Edit the example or paste a version 2 recipe, then build.":family.value==="artwork-revolution"?"Select one vertically symmetric closed silhouette. The unseen volume is constructed by revolving its measured radius; artwork remains unchanged.":family.value==="artwork-loft"?"Select two filled vector section contours in Layers: backmost is lower, frontmost is upper. Centers align; relative widths retained. This constructs sampled radial sections, not inferred unseen surfaces.":family.value==="artwork-extrusion"?"Select one closed straight-edged vector shape, or opt in to sampled curves. Set width and depth, then build.":"Set dimensions, then build a separate local asset.";
 }
 family.onchange=setup;controls.oninput=color.oninput=sampleCurves.onchange=invalidate;
 recipeText.oninput=()=>{validatedText=null;invalidate();};
 loadExample.onclick=()=>{recipeText.value=exampleAssemblyRecipe();recipeText.oninput();recipeText.focus();};
 fromOutline.onclick=()=>{
  let draft;
  try{draft=assemblyFromOutline(sourceOutline(),{width:baseWidth.valueAsNumber,depth:baseDepth.valueAsNumber});}
  catch(e){status.textContent=e.message;return;}
  recipeText.value=draft;validatedText=null;dispatch({family:"linked-assembly",text:draft});
 };
 at("procedural-assembly-inflated").onclick=()=>{try{const draft=assemblyFromArtwork(sourceParts(),{width:baseWidth.valueAsNumber,depth:baseDepth.valueAsNumber,inflated:true});recipeText.value=draft;validatedText=null;dispatch({family:"linked-assembly",text:draft});}catch(e){status.textContent=e.message;}};
 rounded.onclick=()=>{try{const draft=assemblyFromArtwork(sourceParts(),{width:baseWidth.valueAsNumber,depth:baseDepth.valueAsNumber,rounded:true});recipeText.value=draft;validatedText=null;dispatch({family:"linked-assembly",text:draft});}catch(e){status.textContent=e.message;}};
 fromParts.onclick=()=>{
  try{const draft=assemblyFromArtwork(sourceParts(),{width:baseWidth.valueAsNumber,depth:baseDepth.valueAsNumber,taper:at("procedural-relief-taper").valueAsNumber});recipeText.value=draft;validatedText=null;dispatch({family:"linked-assembly",text:draft});}
  catch(e){status.textContent=e.message;}
 };
 const changedPose=()=>{if(worker||result?.pose)invalidate();};
 posePart.onchange=poseAxis.onchange=poseDegrees.oninput=changedPose;
 posePreview.onclick=()=>{
  if(validatedText!==recipeText.value)return;
  if(!poseDegrees.validity.valid||!Number.isFinite(poseDegrees.valueAsNumber)){status.textContent="Enter an angle from -180° to 180°.";return;}
  dispatch({family:"linked-assembly",text:validatedText,pose:{partId:posePart.value,axis:poseAxis.value,degrees:poseDegrees.valueAsNumber}},null,null,boundStudyKey(result));
 };
 poseRest.onclick=()=>{if(validatedText===recipeText.value)dispatch({family:"linked-assembly",text:validatedText},null,null,boundStudyKey(result));};
 build.onclick=()=>{
  const inheritedKey=family.value==="linked-assembly"&&validatedText===recipeText.value?boundStudyKey(result):null;validatedText=null;clear();
  const inputs=[...controls.querySelectorAll("input")],parameters=Object.fromEntries(inputs.map(input=>[input.dataset.parameter,input.valueAsNumber]));
  if(inputs.some(i=>!i.validity.valid||!Number.isFinite(i.valueAsNumber)))return status.textContent="Enter a valid number for each parameter.";
  const material=[1,3,5].map(i=>parseInt(color.value.slice(i,i+2),16)/255).concat(1);
  let recipe;
  try{if(family.value==="artwork-loft"){
   if(importedProfile?.lower){recipe={version:1,id:"studio-artwork-loft",family:family.value,parameters:{lower:resampleSectionRadii(importedProfile.lower,parameters.segments),upper:resampleSectionRadii(importedProfile.upper,parameters.segments),width:parameters.width,height:parameters.height,levels:parameters.levels},material};}
   else{const sections=sourceParts();if(sections.length!==2)throw Error("Select exactly two filled closed section contours in back-to-front order.");recipe=artworkSectionLoftRecipe(sections[0].outline,sections[1].outline,{...parameters,material});}
  }else recipe=family.value==="artwork-revolution"?(importedProfile?{version:1,id:"studio-artwork-revolution",family:family.value,parameters:{profile:importedProfile.profile.map(([r,y])=>[r*parameters.height/importedProfile.height,y*parameters.height/importedProfile.height]),segments:parameters.segments},material}:artworkRevolutionRecipe(sourceOutline(),{...parameters,material})):family.value==="linked-assembly"?{family:family.value,text:recipeText.value}:family.value==="artwork-extrusion"?(importedProfile?{version:1,id:"studio-artwork-extrusion",family:family.value,parameters:{profile:importedProfile.profile.map(([x,z])=>[x*(parameters.width/importedProfile.width),z*(parameters.width/importedProfile.width)]),depth:parameters.depth},material}:artworkExtrusionRecipe(sourceOutline(),{...parameters,material,sampleCurves:sampleCurves.checked})):{version:1,id:"studio-"+family.value,family:family.value,parameters,material};}
  catch(e){status.textContent=e.message;return;}
  dispatch(recipe,null,null,inheritedKey);
 };
 function dispatch(recipe,quick=null,savedProduction=null,productionKey=null){
  // Capture the source revision at initiation. A worker result, later
  // material edit or motion-only variant must never acquire a new project
  // merely because its earlier production report no longer describes it.
  const required=quick?projectMotionKey(quick.identity):productionKey;
  const captured=required?Promise.resolve(required):currentStudyKey().catch(()=>null);
  const plannedMotion=pendingMotion;pendingMotion=null;
  clear();
  try{
   if(diagnostics.enabled("TRACE"))handle=diagnostics.begin("geometry.build");
   const current=new Worker(new URL("./procedural-geometry-worker.mjs",import.meta.url),{type:"module"});worker=current;controlsState();status.textContent="Building and checking the mesh…";
   current.onmessage=async({data})=>{
    if(worker!==current)return;
    let bindingKey=null;
    if(projectIdentity){let same=false;try{bindingKey=await captured;same=!!bindingKey&&bindingKey===await currentStudyKey();}catch{}if(worker!==current)return;if(!same){clear();status.textContent="Artwork revision changed. Reopen the original study or rebuild from the current artwork.";if(quick)quickHint.textContent=status.textContent;return;}}

    current.terminate();worker=null;
    if(data.error){end("rejected","VALIDATION_FAILED");status.textContent=data.error;if(quick){quickHint.textContent=data.error+" Try the manual Image to 3D tools.";}controlsState();return;}
    try{
     const report=quick?.production??savedProduction;if(report){data.production=validateGeometryProductionReport(report,data.source);data.productionKey=bindingKey;}data.studyKey=bindingKey;renderAll(data.asset);result=data;enlarge.disabled=false;bodyFrame.disabled=!placeFrame;
     if(data.partIds){
      const prior=posePart.value;posePart.replaceChildren(...data.partIds.map(id=>new Option(geometryPartLabel(data.source?.parts,id),id)));
      if(data.partIds.includes(prior))posePart.value=prior;
      validatedText=recipe.text;
      pendingMotion=plannedMotion;initMotion(data);
      const editPrior=editPart.value,editable=data.source?.parts?.filter(p=>contourFamily(p)||semanticEditable(p))??[];editPart.replaceChildren(...editable.map(p=>new Option(geometryPartLabel(data.source.parts,p.id),p.id)));if(editable.some(p=>p.id===editPrior))editPart.value=editPrior;syncEdit();
     }
     const {partCount,vertexCount,faceCount}=result.asset.report;
     end("success","OK",{vertexCount,faceCount,byteCount:result.glb.byteLength});
     status.textContent=data.pose?"Pose: "+data.pose.partId+" at "+data.pose.degrees+"° on "+data.pose.axis.toUpperCase()+". Rest recipe unchanged.":partCount?partCount+" linked parts · "+faceCount+" faces. Artwork unchanged.":vertexCount+" vertices, "+faceCount+" faces · closed solid. Artwork unchanged.";
    }catch{end("failed","INTERNAL");status.textContent="Could not preview this mesh.";}
    controlsState();
    if(quick){quickHint.textContent=result?quick.summary:status.textContent;if(result){enlarge.scrollIntoView({block:"center"});openQuickPreview(quick.summary,quick.comparison,quick.production,quick.sourcePreview,quick.sourceReview);}}

   };
   current.onerror=()=>{if(worker===current){current.terminate();worker=null;end("failed","INTERNAL");controlsState();status.textContent="The local geometry worker could not start.";if(quick)quickHint.textContent=status.textContent;}};
   current.postMessage(recipe);
  }catch{clear();status.textContent="The local geometry worker could not start.";}
 }
 cancel.onclick=()=>{clear();status.textContent="Build cancelled. Artwork unchanged.";quickHint.textContent=status.textContent;};
 save.onclick=()=>{if(result)download(new Blob([result.glb],{type:"model/gltf-binary"}),result.asset.recipe.id+(result.pose?"-posed":"")+".glb");};
 source.onclick=()=>{if(result)download(new Blob([JSON.stringify(result.source??result.asset,null,2)],{type:"application/json"}),result.asset.recipe.id+(result.source?".assembly":"")+".json");};
 // Source JSON is a recipe, not trusted mesh data. Always rebuild through the validated worker.
 const reopen=at("procedural-geometry-reopen");
 reopen.onchange=async()=>{
  const file=reopen.files?.[0];reopen.value="";if(!file)return;
  try{
   if(file.size>8_000_000)throw Error("Editable source exceeds 8 MB.");
   const data=JSON.parse(await file.text());
   restoreRecipe(data);
  }catch(e){status.textContent="Could not reopen editable source: "+e.message;}
 };
 function restoreRecipe(data,pose=null,production=null,productionKey=null){
   if(data.format==="inklith.geometry-motion"&&data.version===1){validateGeometryMotion(data.recipe,data.animation);family.value="linked-assembly";setup();pendingMotion=data.animation;recipeText.value=framedRecipeText(data.recipe);dispatch({family:family.value,text:recipeText.value},null,production,productionKey);return;}
   if(data.version===2&&Array.isArray(data.parts)){
    family.value="linked-assembly";setup();recipeText.value=framedRecipeText(data);dispatch({family:family.value,text:recipeText.value,...(pose?{pose}: {})},null,production,productionKey);return;
   }
   const recipe=data.format==="inklith-geometry-research"&&data.version===1?data.recipe:data;
   if(!recipe||recipe.version!==1||!Object.hasOwn(defaults,recipe.family)||recipe.family==="linked-assembly"||!recipe.parameters||!Array.isArray(recipe.material)||recipe.material.length!==4||!recipe.material.every(v=>Number.isFinite(v)&&v>=0&&v<=1)||recipe.material[3]!==1)throw Error("Choose a supported editable geometry source.");
   const parameters={...recipe.parameters};let profile=null;
   if(recipe.family==="artwork-extrusion"){
    const points=parameters.profile;
    if(!Array.isArray(points)||points.length<3||points.length>128||!points.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)))throw Error("Invalid saved outline.");
    const width=Math.max(...points.map(p=>p[0]))-Math.min(...points.map(p=>p[0]));
    if(!(width>0))throw Error("Invalid saved outline width.");
    profile={profile:points,width};parameters.width=width;
   }
   if(recipe.family==="artwork-loft"){
    const lower=parameters.lower,upper=parameters.upper;if(!Array.isArray(lower)||!Array.isArray(upper)||lower.length!==upper.length||lower.length<12||lower.length>96||![...lower,...upper].every(r=>Number.isFinite(r)&&r>=.001&&r<=2))throw Error("Invalid saved radial sections.");
    profile={lower,upper};parameters.segments=lower.length;
   }
   if(recipe.family==="artwork-revolution"){
    const points=parameters.profile;
    if(!Array.isArray(points)||points.length<3||points.length>128||!points.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)))throw Error("Invalid saved revolution profile.");
    const height=Math.max(...points.map(p=>p[1]))-Math.min(...points.map(p=>p[1]));
    if(!(height>0))throw Error("Invalid saved height.");
    profile={profile:points,height};parameters.height=height;
   }
   if(Object.keys(defaults[recipe.family]).some(k=>!Number.isFinite(parameters[k])))throw Error("Missing saved parameters.");
   family.value=recipe.family;setup();importedProfile=profile;
   for(const input of controls.querySelectorAll("input"))input.value=String(parameters[input.dataset.parameter]);
   color.value="#"+recipe.material.slice(0,3).map(v=>Math.round(v*255).toString(16).padStart(2,"0")).join("");
   dispatch(recipe);
 }
 window.addEventListener("pagehide",()=>{clearReference();clear();});setup();
 return ()=>{clearReference();if(["artwork-extrusion","artwork-revolution","artwork-loft"].includes(family.value)&&(worker||result||importedProfile)){importedProfile=null;invalidate();}if(root.open)queueStudies();};
}
