import {evaluateFramedJSON,rotate} from "./frames.mjs";
import {validateGeometryMotion,geometryMotionPose,geometryMotionPreview,geometryMotionEnvelope,exportGeometryMotion} from "./geometry-motion.mjs";
import {readProjectGeometry,saveProjectGeometry,projectMotionKey} from "./motion-project-store.mjs";
import {exampleAssemblyRecipe,assemblyFromOutline,assemblyFromArtwork,rasterVolumeProposals} from "./procedural-assembly.mjs";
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
function render(canvas,asset,yaw=30,pitch=35){
 const ctx=canvas.getContext("2d"),w=canvas.width,h=canvas.height;
 if(!ctx)throw Error("Preview canvas unavailable");
 ctx.clearRect(0,0,w,h);
 const a=yaw*Math.PI/180,b=pitch*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
 const points=asset.mesh.positions.map(([x,y,z])=>[ca*x-sa*z,sb*(sa*x+ca*z)-cb*y,cb*(sa*x+ca*z)+sb*y]);
 const bounds=[0,1].map(i=>points.reduce(([lo,hi],p)=>[Math.min(lo,p[i]),Math.max(hi,p[i])],[Infinity,-Infinity]));
 const scale=.83*Math.min(w/(bounds[0][1]-bounds[0][0]||1),h/(bounds[1][1]-bounds[1][0]||1));
 const projected=points.map(p=>[w/2+scale*(p[0]-(bounds[0][0]+bounds[0][1])/2),h/2+scale*(p[1]-(bounds[1][0]+bounds[1][1])/2),p[2]]);
 const smooth=asset.mesh.faceSmooth?.some(Boolean)?vertexNormals(points,asset.mesh.faces):null;
 const order=asset.mesh.faces.map((f,i)=>[f,f.reduce((n,i)=>n+points[i][2],0),i]).sort((a,b)=>a[1]-b[1]);
 for(const [[i,j,k],,index] of order){
  const a=projected[i],b=projected[j],c=projected[k],cross=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  if(cross<=0)continue;
  const u=points[j].map((v,n)=>v-points[i][n]),v=points[k].map((x,n)=>x-points[i][n]),normal=smooth&&asset.mesh.faceSmooth[index]?[0,1,2].map(c=>smooth[i][c]+smooth[j][c]+smooth[k][c]):[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],length=Math.hypot(...normal)||1;
  const shade=.52+.42*Math.max(0,(normal[0]*-.35+normal[1]*-.4+normal[2]*.848)/length),rgb=(asset.mesh.faceMaterials?.[index]??asset.recipe.material).slice(0,3).map(x=>Math.round(255*Math.min(1,x*shade+.12)));
  ctx.fillStyle="rgb("+rgb.join(",")+")";ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=.45;
  ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(c[0],c[1]);ctx.closePath();ctx.fill();ctx.stroke();
 }
}
export function installProceduralGeometry(root,download,diagnostics,sourceOutline,projectIdentity,sourceParts,sourceRaster){
 const at=id=>root.querySelector("#"+id),family=at("procedural-geometry-family"),controls=at("procedural-geometry-parameters"),color=at("procedural-geometry-color"),build=at("procedural-geometry-build"),cancel=at("procedural-geometry-cancel"),save=at("procedural-geometry-glb"),source=at("procedural-geometry-source"),canvas=at("procedural-geometry-preview"),status=at("procedural-geometry-status");
 const assembly=at("procedural-assembly-controls"),recipeText=at("procedural-assembly-recipe"),loadExample=at("procedural-assembly-example"),singleColor=color.closest("label");
 const poseBox=at("procedural-assembly-pose"),posePart=at("procedural-pose-part"),poseAxis=at("procedural-pose-axis"),poseDegrees=at("procedural-pose-degrees"),posePreview=at("procedural-pose-preview"),poseRest=at("procedural-pose-rest");
 const curveOption=at("procedural-geometry-curve-option"),sampleCurves=at("procedural-geometry-curves");
 const rounded=at("procedural-assembly-rounded"),fromParts=at("procedural-assembly-from-parts"),fromOutline=at("procedural-assembly-from-outline"),baseWidth=at("procedural-assembly-base-width"),baseDepth=at("procedural-assembly-base-depth");
 let worker=null,result=null,handle=null,validatedText=null,importedProfile=null,studyGeneration=0,studyTimer=null,studyBusy=false,studies=[],studyKey=null,studyNotice=null;
 const orbit=document.createElement("div");orbit.className="grid2";
 const angle=(name,min,max,value)=>{const label=document.createElement("label"),input=document.createElement("input");label.textContent=name;input.type="range";input.min=min;input.max=max;input.value=value;label.append(input);orbit.append(label);return input;};
 const yaw=angle("Preview orbit",0,360,30),pitch=angle("Preview elevation",-85,85,35);canvas.after(orbit);
 const enlarge=document.createElement("button");enlarge.type="button";enlarge.id="geometry-large-preview-open";enlarge.textContent="Open large 3D preview";canvas.after(enlarge);
 const large=document.createElement("dialog");large.id="geometry-large-preview";large.setAttribute("aria-label","Large 3D preview");large.innerHTML='<header><strong>3D preview</strong><button type="button" id="geometry-large-close">Close</button></header><canvas width="1000" height="650" id="geometry-large-canvas" aria-label="Enlarged 3D render"></canvas><div class="grid2"><label>Orbit <input id="geometry-large-yaw" type="range" min="0" max="360" value="30"></label><label>Elevation <input id="geometry-large-pitch" type="range" min="-85" max="85" value="35"></label></div><div id="geometry-large-motion-controls" hidden><label>Motion time <input id="geometry-large-time" type="range" min="0" max="2" value="0" step=".025"></label><div class="grid2"><button id="geometry-large-play" type="button">Play loop</button><button id="geometry-large-pause" type="button">Pause</button></div></div>';document.body.append(large);
 const largeAt=id=>large.querySelector("#geometry-large-"+id),largeCanvas=largeAt("canvas");let activePreview=null;
 function renderAll(asset){activePreview=asset;render(canvas,asset,Number(yaw.value),Number(pitch.value));if(large.open){largeAt("yaw").value=yaw.value;largeAt("pitch").value=pitch.value;render(largeCanvas,asset,Number(yaw.value),Number(pitch.value));}}
 enlarge.onclick=()=>{if(!activePreview)return;largeAt("motion-controls").hidden=!animation.tracks.length;largeAt("time").max=String(animation.duration);largeAt("time").value=mt.value;large.showModal();renderAll(activePreview);};
 largeAt("close").onclick=()=>large.close();large.addEventListener("close",()=>{stopMotion();enlarge.focus();});
 function rotatePreview(){if(activePreview)renderAll(activePreview);}
 yaw.oninput=pitch.oninput=rotatePreview;largeAt("yaw").oninput=()=>{yaw.value=largeAt("yaw").value;rotatePreview();};largeAt("pitch").oninput=()=>{pitch.value=largeAt("pitch").value;rotatePreview();};
 largeAt("time").oninput=()=>{mt.value=largeAt("time").value;mt.oninput();};largeAt("play").onclick=()=>mot("play").click();largeAt("pause").onclick=()=>mot("stop").click();
 const discovery=at("procedural-image-discover"),regionList=at("procedural-image-regions"),imageBuild=at("procedural-image-build"),imageRoot=at("procedural-image-root"),tolerance=at("procedural-image-tolerance");
 let imageReview=null;
 const resetImage=()=>{imageReview=null;regionList.replaceChildren();imageRoot.replaceChildren();imageBuild.disabled=true;};
 discovery.onclick=async()=>{resetImage();discovery.disabled=true;try{
  const sample=await sourceRaster(),preview=rasterVolumeProposals(sample,{tolerance:Number(tolerance.value)});imageReview={...preview,identity:await projectIdentity()};imageRoot.replaceChildren(...preview.proposals.map(p=>new Option(p.id,p.id)));
  for(const part of preview.proposals){const group=document.createElement("fieldset"),label=document.createElement("label"),check=document.createElement("input");check.type="checkbox";check.value=part.id;check.checked=true;const sw=document.createElementNS("http://www.w3.org/2000/svg","svg");sw.setAttribute("viewBox","0 0 "+preview.w+" "+preview.h);sw.setAttribute("width","88");sw.setAttribute("height","54");const path=document.createElementNS(sw.namespaceURI,"path");path.setAttribute("d",part.outline.d);path.setAttribute("fill",part.hex);sw.append(path);label.append(check,sw,document.createTextNode(part.id+" · "+part.hex+" · "+part.samples+" sampled pixels"));
   const nameLabel=document.createElement("label"),name=document.createElement("input");nameLabel.textContent="Part identity";name.value=part.id;name.maxLength=40;name.dataset.regionName=part.id;nameLabel.append(name);
   const parentLabel=document.createElement("label"),parent=document.createElement("select");parentLabel.textContent="Attach to";parent.dataset.regionParent=part.id;parent.replaceChildren(new Option("Chosen root",""),...preview.proposals.filter(x=>x.id!==part.id).map(x=>new Option(x.id,x.id)));parentLabel.append(parent);group.append(label,nameLabel,parentLabel);regionList.append(group);}
  imageBuild.disabled=preview.proposals.length<2;status.textContent=preview.proposals.length+" editable color-region proposals. "+preview.rejected+" compound/unusable regions and "+preview.omitted+" out-of-budget regions not offered; "+preview.remaining+" sampled foreground pixels outside retained candidates. Review and select at least two; shape depth is assumed, not recovered.";
 }catch(e){status.textContent=e.message;}finally{discovery.disabled=false;}};
 imageBuild.onclick=async()=>{try{if(!imageReview||projectMotionKey(imageReview.identity)!==projectMotionKey(await projectIdentity()))throw Error("Artwork changed; discover again.");const ids=new Set([...regionList.querySelectorAll("input:checked")].map(e=>e.value));if(!ids.has(imageRoot.value))throw Error("Include the chosen root region.");const names=new Map([...regionList.querySelectorAll("[data-region-name]")].map(e=>[e.dataset.regionName,e.value.trim().toLowerCase().replace(/[^a-z0-9-]+/g,"-")]));const parents=new Map([...regionList.querySelectorAll("[data-region-parent]")].map(e=>[e.dataset.regionParent,e.value]));const parts=imageReview.proposals.filter(p=>ids.has(p.id)).map(p=>{const parent=parents.get(p.id);if(p.id!==imageRoot.value&&parent&&!ids.has(parent))throw Error("Every chosen parent must be included.");return {...p,id:names.get(p.id),parentId:names.get(parent||imageRoot.value)};});const draft=assemblyFromArtwork(parts,{width:baseWidth.valueAsNumber,depth:baseDepth.valueAsNumber,rounded:true,rootId:names.get(imageRoot.value),inflated:at("procedural-image-surface").value==="inflated"});recipeText.value=draft;validatedText=null;dispatch({family:"linked-assembly",text:draft});}catch(e){status.textContent=e.message;}};
 tolerance.oninput=resetImage;
 const editBox=document.createElement("fieldset");editBox.hidden=true;
 editBox.innerHTML='<legend>Edit selected reconstructed part</legend><label>Part <select id="geometry-edit-part"></select></label><label>Depth (m) <input id="geometry-edit-depth" type="number" min=".001" max="1" step="any"></label><label>Surface rings <input id="geometry-edit-rings" type="number" min="3" max="15" step="2"></label><label>Material reference <input id="geometry-edit-color" type="color"></label><div class="grid2"><label>X offset <input id="geometry-edit-x" type="number" step="any"></label><label>Y offset <input id="geometry-edit-y" type="number" step="any"></label><label>Z offset <input id="geometry-edit-z" type="number" step="any"></label></div><div class="grid2"><label>Pivot X <input id="geometry-pivot-x" type="number" step="any"></label><label>Pivot Y <input id="geometry-pivot-y" type="number" step="any"></label><label>Pivot Z <input id="geometry-pivot-z" type="number" step="any"></label></div><button type="button" id="geometry-pivot-toward">Set pivot toward parent edge</button><button type="button" id="geometry-edit-apply">Rebuild edited part</button><p class="hint">Depth is an artist-authored symmetric assumption. Part offsets are relative to the parent anchor; the original artwork is unchanged.</p>';
 recipeText.after(editBox);
 const editPart=at("geometry-edit-part"),editDepth=at("geometry-edit-depth"),editRings=at("geometry-edit-rings"),editColor=at("geometry-edit-color"),editOffsets=["x","y","z"].map(d=>at("geometry-edit-"+d)),editApply=at("geometry-edit-apply"),pivotInputs=["x","y","z"].map(d=>at("geometry-pivot-"+d));
 function syncEdit(){
  const p=result?.source?.parts?.find(x=>x.id===editPart.value);editBox.hidden=!p?.recipe||!["artwork-rounded-volume","artwork-inflated-volume"].includes(p.recipe.family);if(editBox.hidden)return;
  editDepth.value=String(p.recipe.parameters.depth);const isInflated=p.recipe.family==="artwork-inflated-volume";editRings.min=isInflated?"2":"3";editRings.max=isInflated?"3":"15";editRings.step=isInflated?"1":"2";editRings.previousSibling.textContent=isInflated?"Surface subdivisions ":"Surface rings ";editRings.value=String(isInflated?p.recipe.parameters.subdivisions:p.recipe.parameters.rings);editColor.value="#"+p.recipe.material.slice(0,3).map(x=>Math.round(x*255).toString(16).padStart(2,"0")).join("");editOffsets.forEach((e,i)=>e.value=String(p.offset[i]));pivotInputs.forEach((e,i)=>e.value=String((p.pivot||[0,0,0])[i]));at("geometry-pivot-toward").disabled=!p.parent;
 }
 editPart.onchange=syncEdit;
 at("geometry-pivot-toward").onclick=()=>{try{const rest=evaluateFramedJSON(recipeText.value),part=rest.nodes.find(n=>n.id===editPart.value),parent=rest.nodes.find(n=>n.id===part?.parent);if(!part||!parent)throw Error("Choose a child part.");const q=part.worldRotation,delta=rotate([-q[0],-q[1],-q[2],q[3]],parent.worldTranslation.map((v,i)=>v-part.worldTranslation[i])),length=Math.hypot(delta[0],delta[2]);if(length<1e-8)throw Error("Part and parent centers coincide in the artwork plane; enter a pivot manually.");const direction=[delta[0]/length,delta[2]/length],profile=part.asset.recipe.parameters.profile.map(([x,z])=>[x,-z]),cross=(a,b)=>a[0]*b[1]-a[1]*b[0],hits=[];for(let i=0;i<profile.length;i++){const a=profile[i],b=profile[(i+1)%profile.length],e=b.map((v,k)=>v-a[k]),den=cross(direction,e);if(Math.abs(den)<1e-10)continue;const t=cross(a,e)/den,u=cross(a,direction)/den;if(t>0&&u>=0&&u<=1)hits.push(t);}if(!hits.length)throw Error("No supported parent-facing contour intersection; enter a pivot manually.");const distance=Math.min(...hits);pivotInputs[0].value=String(Number((direction[0]*distance).toFixed(6)));pivotInputs[1].value="0";pivotInputs[2].value=String(Number((direction[1]*distance).toFixed(6)));status.textContent="Parent-facing contour pivot proposed. Rebuild the edited part to apply."; }catch(e){status.textContent=e.message;}};

 editApply.onclick=()=>{try{if(!result?.source||validatedText!==recipeText.value)throw Error("Build the current recipe first.");const next=structuredClone(result.source),p=next.parts.find(x=>x.id===editPart.value);if(!["artwork-rounded-volume","artwork-inflated-volume"].includes(p?.recipe?.family))throw Error("Choose a rounded part.");if([editDepth,editRings,...editOffsets,...pivotInputs].some(e=>!e.validity.valid||!Number.isFinite(e.valueAsNumber)))throw Error("Enter valid part dimensions and offsets.");p.recipe.parameters.depth=editDepth.valueAsNumber;p.recipe.parameters[p.recipe.family==="artwork-inflated-volume"?"subdivisions":"rings"]=editRings.valueAsNumber;p.recipe.material=[1,3,5].map(i=>parseInt(editColor.value.slice(i,i+2),16)/255).concat(1);p.offset=editOffsets.map(e=>e.valueAsNumber);p.pivot=pivotInputs.map(e=>e.valueAsNumber);if(animation.tracks.length){validateGeometryMotion(next,animation);pendingMotion=structuredClone(animation);}recipeText.value=JSON.stringify(next,null,2);dispatch({family:"linked-assembly",text:recipeText.value});}catch(e){status.textContent=e.message;}};
 const motionBox=document.createElement("details");motionBox.className="inspector-module";motionBox.hidden=true;
 motionBox.innerHTML='<summary>Animate 3D parts</summary><p class="hint">Native node animation on your linked assembly. Artist-authored local pivot tracks, not inferred character skeletons. Export animated GLB or save the editable study.</p><label>Duration (seconds)<input id="geometry-motion-duration" type="number" min=".25" max="12" step=".25" value="2"></label><label>Part<select id="geometry-motion-part"></select></label><label>Rotation axis<select id="geometry-motion-axis"><option value="x">X</option><option value="y">Y</option><option value="z">Z</option></select></label><div class="grid2"><label>Start angle<input id="geometry-motion-start" type="number" min="-180" max="180" value="0"></label><label>Middle angle<input id="geometry-motion-middle" type="number" min="-180" max="180" value="35"></label><label>End angle<input id="geometry-motion-end" type="number" min="-180" max="180" value="0"></label></div><button id="geometry-motion-track" type="button">Add or update part track</button><div id="geometry-motion-tracks"></div><label>Scrub time<input id="geometry-motion-time" type="range" min="0" max="2" step=".025" value="0"></label><div class="grid2"><button id="geometry-motion-play" type="button">Play loop</button><button id="geometry-motion-stop" type="button">Pause</button></div><button id="geometry-motion-glb" type="button">Export animated GLB</button><button id="geometry-motion-source" type="button">Export editable motion study</button><button id="geometry-motion-save" type="button">Save motion study to project</button><p id="geometry-motion-status" class="hint" role="status"></p>';
 editBox.after(motionBox);
 const mot=id=>at("geometry-motion-"+id),mt=mot("time"),md=mot("duration"),mp=mot("part"),ms=mot("status");let animation={duration:2,tracks:[]},motionRest=null,pendingMotion=null,motionTimer=null;
 function stopMotion(){if(motionTimer!==null)cancelAnimationFrame(motionTimer);motionTimer=null;}
 function refreshMotion(){mot("tracks").replaceChildren();for(const track of animation.tracks){const p=document.createElement("p");p.className="hint";p.textContent=track.partId+" · "+track.axis.toUpperCase()+" · "+track.keys.map(k=>k.degrees+"°").join(" / ");const b=document.createElement("button");b.type="button";b.textContent="Remove track";b.onclick=()=>{stopMotion();animation.tracks=animation.tracks.filter(t=>t.partId!==track.partId);refreshMotion();};p.append(b);mot("tracks").append(p);}for(const k of ["play","glb","source","save"])mot(k).disabled=!animation.tracks.length;mt.max=String(animation.duration);}
 function motionPreview(t){if(!motionRest||!animation.tracks.length)return;renderAll(geometryMotionPreview(geometryMotionPose(motionRest,animation,t)));if(large.open)largeAt("time").value=String(t);}
 function initMotion(data){stopMotion();motionRest=null;animation=pendingMotion||{duration:2,tracks:[]};pendingMotion=null;motionBox.hidden=!data?.source?.parts;if(motionBox.hidden)return;mp.replaceChildren(...data.source.parts.map(p=>new Option(p.id,p.id)));md.value=String(animation.duration);mt.value="0";if(animation.tracks.length){motionRest=validateGeometryMotion(data.source,animation).rest;motionBox.open=true;motionPreview(0);}refreshMotion();ms.textContent=animation.tracks.length?"Saved editable motion tracks restored.":"Add a track to animate this linked assembly.";}
 mp.onchange=()=>{const t=animation.tracks.find(x=>x.partId===mp.value);if(!t)return;mot("axis").value=t.axis;mot("start").value=t.keys[0].degrees;mot("middle").value=t.keys[Math.floor(t.keys.length/2)].degrees;mot("end").value=t.keys.at(-1).degrees;};
 md.onchange=()=>{try{const duration=md.valueAsNumber;if(!Number.isFinite(duration)||!md.validity.valid)throw Error("Choose a clip duration of .25–12 seconds.");stopMotion();animation={duration,tracks:animation.tracks.map(t=>({...t,keys:t.keys.map(k=>({...k,time:k.time/animation.duration*duration}))}))};mt.value="0";refreshMotion();motionPreview(0);}catch(e){ms.textContent=e.message;}};
 mot("track").onclick=()=>{try{if(!result?.source||validatedText!==recipeText.value)throw Error("Build the linked assembly first.");const vals=["start","middle","end"].map(k=>mot(k));if(vals.some(e=>!e.validity.valid||!Number.isFinite(e.valueAsNumber)))throw Error("Enter angles from -180° to 180°.");const duration=md.valueAsNumber;if(!md.validity.valid||duration!==animation.duration)throw Error("Apply a valid duration first.");const track={partId:mp.value,axis:mot("axis").value,keys:vals.map((e,i)=>({time:i*duration/2,degrees:e.valueAsNumber}))},next={duration,tracks:[...animation.tracks.filter(t=>t.partId!==track.partId),track]};const verified=validateGeometryMotion(result.source,next);animation=next;motionRest=verified.rest;stopMotion();refreshMotion();motionPreview(Number(mt.value));ms.textContent="Editable track saved in the motion study.";}catch(e){ms.textContent=e.message;}};
 mt.oninput=()=>{stopMotion();motionPreview(Number(mt.value));};
 mot("play").onclick=()=>{if(!motionRest||!animation.tracks.length)return;stopMotion();const start=performance.now();let last=0;const frame=now=>{if(now-last>=50){const t=((now-start)/1000)%animation.duration;mt.value=String(t);motionPreview(t);last=now;}motionTimer=requestAnimationFrame(frame);};motionTimer=requestAnimationFrame(frame);};
 mot("stop").onclick=stopMotion;
 mot("glb").onclick=()=>{try{stopMotion();const bytes=exportGeometryMotion(result.source,animation);download(new Blob([bytes],{type:"model/gltf-binary"}),result.source.id+"-animated.glb");ms.textContent="Animated GLB exported with native rotation and pivot translation tracks.";}catch(e){ms.textContent=e.message;}};
 mot("source").onclick=()=>{try{const source=geometryMotionEnvelope(result.source,animation);download(new Blob([JSON.stringify(source,null,2)],{type:"application/json"}),source.id+".json");}catch(e){ms.textContent=e.message;}};
 mot("save").onclick=async()=>{try{stopMotion();const snapshot=geometryMotionEnvelope(result.source,animation),identity=await projectIdentity();const id=await saveProjectGeometry(identity,snapshot,null);await refreshStudies(id);ms.textContent="Editable 3D motion study saved to the project. Export the portable Studio ZIP to carry it.";}catch(e){ms.textContent=e.message;}};
 yaw.addEventListener("input",()=>{if(animation.tracks.length)motionPreview(Number(mt.value));});pitch.addEventListener("input",()=>{if(animation.tracks.length)motionPreview(Number(mt.value));});
 const projectSave=at("geometry-save-project"),projectLoad=at("geometry-load-project"),studyList=at("geometry-project-studies"),studyStatus=at("geometry-project-status");
 const studyControls=()=>{projectSave.disabled=studyBusy||!result||!projectIdentity;projectLoad.disabled=studyBusy||!!worker||!studyList.value;};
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
 projectSave.onclick=async()=>{
  if(!result||!projectIdentity||studyBusy)return;const snapshot=result;studyBusy=true;studyNotice=null;studyGeneration++;clearTimeout(studyTimer);studyStatus.textContent="Saving editable study locally…";studyControls();
  try{const identity=await projectIdentity(),key=projectMotionKey(identity);if(result!==snapshot)throw Error("Geometry changed before save.");const id=await saveProjectGeometry(identity,snapshot.source??snapshot.asset.recipe,snapshot.pose??null);
   if(projectMotionKey(await projectIdentity())!==key){await refreshStudies();return;}
   studyNotice={key,id,message:"Editable study saved to this artwork revision. Export the Studio ZIP to carry this saved study with the project."};
   // A delayed toggle/read must not erase the completed transaction receipt
   // or the newly selected study. Renew the current revision list exactly once.
   studyGeneration++;clearTimeout(studyTimer);const refreshed=await refreshStudies(id);
   if(!refreshed&&projectMotionKey(await projectIdentity())===key)studyStatus.textContent="Editable study saved; reopen the panel to refresh its saved-study list.";
  }catch(e){studyStatus.textContent=e.message;}finally{studyBusy=false;studyControls();}
 };
 projectLoad.onclick=async()=>{
  if(studyBusy||!studyList.value)return;const item=studies.find(x=>x.id===studyList.value);if(!item)return;studyBusy=true;studyNotice=null;studyControls();
  try{if(studyKey!==projectMotionKey(await projectIdentity()))throw Error("Artwork revision changed. Reopen the study from its original artwork.");restoreRecipe(JSON.parse(item.recipe),item.pose);studyStatus.textContent="Rebuilding saved editable study locally.";}catch(e){studyStatus.textContent=e.message;}finally{studyBusy=false;studyControls();}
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
 const clear=()=>{worker?.terminate();worker=null;end("cancelled","CANCELLED");result=null;activePreview=null;enlarge.disabled=true;editBox.hidden=true;stopMotion();motionBox.hidden=true;controlsState();};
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
  dispatch({family:"linked-assembly",text:validatedText,pose:{partId:posePart.value,axis:poseAxis.value,degrees:poseDegrees.valueAsNumber}});
 };
 poseRest.onclick=()=>{if(validatedText===recipeText.value)dispatch({family:"linked-assembly",text:validatedText});};
 build.onclick=()=>{
  validatedText=null;clear();
  const inputs=[...controls.querySelectorAll("input")],parameters=Object.fromEntries(inputs.map(input=>[input.dataset.parameter,input.valueAsNumber]));
  if(inputs.some(i=>!i.validity.valid||!Number.isFinite(i.valueAsNumber)))return status.textContent="Enter a valid number for each parameter.";
  const material=[1,3,5].map(i=>parseInt(color.value.slice(i,i+2),16)/255).concat(1);
  let recipe;
  try{if(family.value==="artwork-loft"){
   if(importedProfile?.lower){recipe={version:1,id:"studio-artwork-loft",family:family.value,parameters:{lower:resampleSectionRadii(importedProfile.lower,parameters.segments),upper:resampleSectionRadii(importedProfile.upper,parameters.segments),width:parameters.width,height:parameters.height,levels:parameters.levels},material};}
   else{const sections=sourceParts();if(sections.length!==2)throw Error("Select exactly two filled closed section contours in back-to-front order.");recipe=artworkSectionLoftRecipe(sections[0].outline,sections[1].outline,{...parameters,material});}
  }else recipe=family.value==="artwork-revolution"?(importedProfile?{version:1,id:"studio-artwork-revolution",family:family.value,parameters:{profile:importedProfile.profile.map(([r,y])=>[r*parameters.height/importedProfile.height,y*parameters.height/importedProfile.height]),segments:parameters.segments},material}:artworkRevolutionRecipe(sourceOutline(),{...parameters,material})):family.value==="linked-assembly"?{family:family.value,text:recipeText.value}:family.value==="artwork-extrusion"?(importedProfile?{version:1,id:"studio-artwork-extrusion",family:family.value,parameters:{profile:importedProfile.profile.map(([x,z])=>[x*(parameters.width/importedProfile.width),z*(parameters.width/importedProfile.width)]),depth:parameters.depth},material}:artworkExtrusionRecipe(sourceOutline(),{...parameters,material,sampleCurves:sampleCurves.checked})):{version:1,id:"studio-"+family.value,family:family.value,parameters,material};}
  catch(e){status.textContent=e.message;return;}
  dispatch(recipe);
 };
 function dispatch(recipe){
  clear();
  try{
   if(diagnostics.enabled("TRACE"))handle=diagnostics.begin("geometry.build");
   const current=new Worker(new URL("./procedural-geometry-worker.mjs",import.meta.url),{type:"module"});worker=current;controlsState();status.textContent="Building and checking the mesh…";
   current.onmessage=({data})=>{
    if(worker!==current)return;
    current.terminate();worker=null;
    if(data.error){end("rejected","VALIDATION_FAILED");status.textContent=data.error;controlsState();return;}
    try{
     renderAll(data.asset);result=data;enlarge.disabled=false;
     if(data.partIds){
      const prior=posePart.value;posePart.replaceChildren(...data.partIds.map(id=>new Option(id,id)));
      if(data.partIds.includes(prior))posePart.value=prior;
      validatedText=recipe.text;
      initMotion(data);
      const editPrior=editPart.value,editable=data.source?.parts?.filter(p=>["artwork-rounded-volume","artwork-inflated-volume"].includes(p.recipe?.family))??[];editPart.replaceChildren(...editable.map(p=>new Option(p.id,p.id)));if(editable.some(p=>p.id===editPrior))editPart.value=editPrior;syncEdit();
     }
     const {partCount,vertexCount,faceCount}=result.asset.report;
     end("success","OK",{vertexCount,faceCount,byteCount:result.glb.byteLength});
     status.textContent=data.pose?"Pose: "+data.pose.partId+" at "+data.pose.degrees+"° on "+data.pose.axis.toUpperCase()+". Rest recipe unchanged.":partCount?partCount+" linked parts · "+faceCount+" faces. Artwork unchanged.":vertexCount+" vertices, "+faceCount+" faces · closed solid. Artwork unchanged.";
    }catch{end("failed","INTERNAL");status.textContent="Could not preview this mesh.";}
    controlsState();
   };
   current.onerror=()=>{if(worker===current){current.terminate();worker=null;end("failed","INTERNAL");controlsState();status.textContent="The local geometry worker could not start.";}};
   current.postMessage(recipe);
  }catch{clear();status.textContent="The local geometry worker could not start.";}
 }
 cancel.onclick=()=>{clear();status.textContent="Build cancelled. Artwork unchanged.";};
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
 function restoreRecipe(data,pose=null){
   if(data.format==="inklith.geometry-motion"&&data.version===1){validateGeometryMotion(data.recipe,data.animation);family.value="linked-assembly";setup();pendingMotion=data.animation;recipeText.value=JSON.stringify(data.recipe,null,2);dispatch({family:family.value,text:recipeText.value});return;}
   if(data.version===2&&Array.isArray(data.parts)){
    family.value="linked-assembly";setup();recipeText.value=JSON.stringify(data,null,2);dispatch({family:family.value,text:recipeText.value,...(pose?{pose}: {})});return;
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
 window.addEventListener("pagehide",clear);setup();
 return ()=>{resetImage();if(["artwork-extrusion","artwork-revolution","artwork-loft"].includes(family.value)&&(worker||result||importedProfile)){importedProfile=null;invalidate();}if(root.open)queueStudies();};
}
