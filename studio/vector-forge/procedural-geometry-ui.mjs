import {readProjectGeometry,saveProjectGeometry,projectMotionKey} from "./motion-project-store.mjs";
import {exampleAssemblyRecipe,assemblyFromOutline,assemblyFromArtwork,rasterVolumeProposals} from "./procedural-assembly.mjs";
import {artworkRevolutionRecipe,artworkExtrusionRecipe,artworkSectionLoftRecipe,resampleSectionRadii,evaluateRecipe} from "./procedural-geometry-core.mjs";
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
 const order=asset.mesh.faces.map((f,i)=>[f,f.reduce((n,i)=>n+points[i][2],0),i]).sort((a,b)=>a[1]-b[1]);
 for(const [[i,j,k],,index] of order){
  const a=projected[i],b=projected[j],c=projected[k],cross=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  if(cross<=0)continue;
  const u=points[j].map((v,n)=>v-points[i][n]),v=points[k].map((x,n)=>x-points[i][n]),normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],length=Math.hypot(...normal)||1;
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
 yaw.oninput=pitch.oninput=()=>{if(result)render(canvas,result.asset,Number(yaw.value),Number(pitch.value));};
 const discovery=at("procedural-image-discover"),regionList=at("procedural-image-regions"),imageBuild=at("procedural-image-build"),tolerance=at("procedural-image-tolerance");
 let imageReview=null;
 const resetImage=()=>{imageReview=null;regionList.replaceChildren();imageBuild.disabled=true;};
 discovery.onclick=async()=>{resetImage();discovery.disabled=true;try{
  const sample=await sourceRaster(),preview=rasterVolumeProposals(sample,{tolerance:Number(tolerance.value)});imageReview={...preview,identity:await projectIdentity()};
  for(const part of preview.proposals){const label=document.createElement("label"),check=document.createElement("input");check.type="checkbox";check.value=part.id;check.checked=true;const sw=document.createElementNS("http://www.w3.org/2000/svg","svg");sw.setAttribute("viewBox","0 0 "+preview.w+" "+preview.h);sw.setAttribute("width","88");sw.setAttribute("height","54");const path=document.createElementNS(sw.namespaceURI,"path");path.setAttribute("d",part.outline.d);path.setAttribute("fill",part.hex);sw.append(path);label.append(check,sw,document.createTextNode(part.id+" · "+part.hex+" · "+part.samples+" sampled pixels"));regionList.append(label);}
  imageBuild.disabled=preview.proposals.length<2;status.textContent=preview.proposals.length+" editable color-region proposals. "+preview.rejected+" compound/unusable regions and "+preview.omitted+" out-of-budget regions not offered; "+preview.remaining+" sampled foreground pixels outside retained candidates. Review and select at least two; shape depth is assumed, not recovered.";
 }catch(e){status.textContent=e.message;}finally{discovery.disabled=false;}};
 imageBuild.onclick=async()=>{try{if(!imageReview||projectMotionKey(imageReview.identity)!==projectMotionKey(await projectIdentity()))throw Error("Artwork changed; discover again.");const ids=new Set([...regionList.querySelectorAll("input:checked")].map(e=>e.value)),parts=imageReview.proposals.filter(p=>ids.has(p.id));const draft=assemblyFromArtwork(parts,{width:baseWidth.valueAsNumber,depth:baseDepth.valueAsNumber,rounded:true});recipeText.value=draft;validatedText=null;dispatch({family:"linked-assembly",text:draft});}catch(e){status.textContent=e.message;}};
 tolerance.oninput=resetImage;
 const editBox=document.createElement("fieldset");editBox.hidden=true;
 editBox.innerHTML='<legend>Edit selected reconstructed part</legend><label>Part <select id="geometry-edit-part"></select></label><label>Depth (m) <input id="geometry-edit-depth" type="number" min=".001" max="1" step="any"></label><label>Surface rings <input id="geometry-edit-rings" type="number" min="3" max="15" step="2"></label><label>Material reference <input id="geometry-edit-color" type="color"></label><div class="grid2"><label>X offset <input id="geometry-edit-x" type="number" step="any"></label><label>Y offset <input id="geometry-edit-y" type="number" step="any"></label><label>Z offset <input id="geometry-edit-z" type="number" step="any"></label></div><button type="button" id="geometry-edit-apply">Rebuild edited part</button><p class="hint">Depth is an artist-authored symmetric assumption. Part offsets are relative to the parent anchor; the original artwork is unchanged.</p>';
 recipeText.after(editBox);
 const editPart=at("geometry-edit-part"),editDepth=at("geometry-edit-depth"),editRings=at("geometry-edit-rings"),editColor=at("geometry-edit-color"),editOffsets=["x","y","z"].map(d=>at("geometry-edit-"+d)),editApply=at("geometry-edit-apply");
 function syncEdit(){
  const p=result?.source?.parts?.find(x=>x.id===editPart.value);editBox.hidden=!p?.recipe||p.recipe.family!=="artwork-rounded-volume";if(editBox.hidden)return;
  editDepth.value=String(p.recipe.parameters.depth);editRings.value=String(p.recipe.parameters.rings);editColor.value="#"+p.recipe.material.slice(0,3).map(x=>Math.round(x*255).toString(16).padStart(2,"0")).join("");editOffsets.forEach((e,i)=>e.value=String(p.offset[i]));
 }
 editPart.onchange=syncEdit;
 editApply.onclick=()=>{try{if(!result?.source||validatedText!==recipeText.value)throw Error("Build the current recipe first.");const next=structuredClone(result.source),p=next.parts.find(x=>x.id===editPart.value);if(p?.recipe?.family!=="artwork-rounded-volume")throw Error("Choose a rounded part.");if([editDepth,editRings,...editOffsets].some(e=>!e.validity.valid||!Number.isFinite(e.valueAsNumber)))throw Error("Enter valid part dimensions and offsets.");p.recipe.parameters.depth=editDepth.valueAsNumber;p.recipe.parameters.rings=editRings.valueAsNumber;p.recipe.material=[1,3,5].map(i=>parseInt(editColor.value.slice(i,i+2),16)/255).concat(1);p.offset=editOffsets.map(e=>e.valueAsNumber);recipeText.value=JSON.stringify(next,null,2);dispatch({family:"linked-assembly",text:recipeText.value});}catch(e){status.textContent=e.message;}};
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
 const clear=()=>{worker?.terminate();worker=null;end("cancelled","CANCELLED");result=null;editBox.hidden=true;controlsState();};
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
     render(canvas,data.asset,Number(yaw.value),Number(pitch.value));result=data;
     if(data.partIds){
      const prior=posePart.value;posePart.replaceChildren(...data.partIds.map(id=>new Option(id,id)));
      if(data.partIds.includes(prior))posePart.value=prior;
      validatedText=recipe.text;
      const editPrior=editPart.value,editable=data.source?.parts?.filter(p=>p.recipe?.family==="artwork-rounded-volume")??[];editPart.replaceChildren(...editable.map(p=>new Option(p.id,p.id)));if(editable.some(p=>p.id===editPrior))editPart.value=editPrior;syncEdit();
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
