import {exampleAssemblyRecipe,assemblyFromOutline} from "./procedural-assembly.mjs";
import {artworkExtrusionRecipe} from "./procedural-geometry-core.mjs";
// Local-only GLB builder within the existing Shape Construction controls.
const defaults=Object.freeze({
 "linked-assembly":{},
 "artwork-extrusion":{width:.2,depth:.02},
 plate:{width:1.2,length:.8,depth:.14,chamfer:.12,bevel:.15},
 gear:{radius:.55,root:.78,depth:.12,teeth:16},
 crystal:{radius:.35,height:1.6,sides:6,tip:.16},
 cylinder:{radius:.4,height:1.1,segments:48},
 torus:{radius:.6,tube:.16,segments:48,profileSegments:16},
 vessel:{radius:.42,height:1,wall:.07,segments:48}
});
const labels={width:"Width (m)",length:"Length (m)",depth:"Depth (m)",height:"Height (m)",radius:"Radius (m)",wall:"Wall thickness (m)",tube:"Tube radius (m)",chamfer:"Chamfer ratio",bevel:"Bevel ratio",root:"Tooth root ratio",tip:"Tip ratio",profileSegments:"Profile segments"};
function render(canvas,asset){
 const ctx=canvas.getContext("2d"),w=canvas.width,h=canvas.height;
 if(!ctx)throw Error("Preview canvas unavailable");
 ctx.clearRect(0,0,w,h);
 const points=asset.mesh.positions.map(([x,y,z])=>[.866*x-.5*z,.3*x-.824*y+.52*z,.412*x+.566*y+.714*z]);
 const bounds=[0,1].map(i=>points.reduce(([lo,hi],p)=>[Math.min(lo,p[i]),Math.max(hi,p[i])],[Infinity,-Infinity]));
 const scale=.83*Math.min(w/(bounds[0][1]-bounds[0][0]||1),h/(bounds[1][1]-bounds[1][0]||1));
 const projected=points.map(p=>[w/2+scale*(p[0]-(bounds[0][0]+bounds[0][1])/2),h/2+scale*(p[1]-(bounds[1][0]+bounds[1][1])/2),p[2]]);
 const order=asset.mesh.faces.map((f,i)=>[f,f.reduce((n,i)=>n+points[i][2],0),i]).sort((a,b)=>a[1]-b[1]);
 for(const [[i,j,k],,index] of order){
  const a=projected[i],b=projected[j],c=projected[k],cross=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  if(cross<=0)continue;
  const shade=.6+.26*Math.min(1,Math.sqrt(cross)/24),rgb=(asset.mesh.faceMaterials?.[index]??asset.recipe.material).slice(0,3).map(x=>Math.round(255*Math.min(1,x*shade+.12)));
  ctx.fillStyle="rgb("+rgb.join(",")+")";ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=.45;
  ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(c[0],c[1]);ctx.closePath();ctx.fill();ctx.stroke();
 }
}
export function installProceduralGeometry(root,download,diagnostics,sourceOutline){
 const at=id=>root.querySelector("#"+id),family=at("procedural-geometry-family"),controls=at("procedural-geometry-parameters"),color=at("procedural-geometry-color"),build=at("procedural-geometry-build"),cancel=at("procedural-geometry-cancel"),save=at("procedural-geometry-glb"),source=at("procedural-geometry-source"),canvas=at("procedural-geometry-preview"),status=at("procedural-geometry-status");
 const assembly=at("procedural-assembly-controls"),recipeText=at("procedural-assembly-recipe"),loadExample=at("procedural-assembly-example"),singleColor=color.closest("label");
 const poseBox=at("procedural-assembly-pose"),posePart=at("procedural-pose-part"),poseAxis=at("procedural-pose-axis"),poseDegrees=at("procedural-pose-degrees"),posePreview=at("procedural-pose-preview"),poseRest=at("procedural-pose-rest");
 const fromOutline=at("procedural-assembly-from-outline"),baseWidth=at("procedural-assembly-base-width"),baseDepth=at("procedural-assembly-base-depth");
 let worker=null,result=null,handle=null,validatedText=null;
 const end=(state,code,metrics)=>{if(handle)diagnostics.finish(handle,{status:state,code,metrics});handle=null;};
 const controlsState=()=>{build.disabled=fromOutline.disabled=!!worker;cancel.disabled=!worker;save.disabled=source.disabled=!result;canvas.hidden=!result;poseBox.hidden=validatedText===null;poseBox.disabled=!!worker||validatedText===null;};
 const clear=()=>{worker?.terminate();worker=null;end("cancelled","CANCELLED");result=null;controlsState();};
 const invalidate=()=>{clear();status.textContent="Settings changed. Build a new preview.";};
 function setup(){
  validatedText=null;clear();const isAssembly=family.value==="linked-assembly",spec=defaults[family.value];
  assembly.hidden=!isAssembly;singleColor.hidden=isAssembly;
  controls.replaceChildren(...Object.entries(spec).map(([key,value])=>{
   const label=document.createElement("label"),input=document.createElement("input");
   label.textContent=labels[key]??key[0].toUpperCase()+key.slice(1);input.type="number";
   input.step=["teeth","sides","segments","profileSegments"].includes(key)?"1":"any";input.value=String(value);input.dataset.parameter=key;
   label.append(input);return label;
  }));status.textContent=isAssembly?"Edit the example or paste a version 2 recipe, then build.":family.value==="artwork-extrusion"?"Select one closed straight-edged vector shape. Set width and depth, then build.":"Set dimensions, then build a separate local asset.";
 }
 family.onchange=setup;controls.oninput=color.oninput=invalidate;
 recipeText.oninput=()=>{validatedText=null;invalidate();};
 loadExample.onclick=()=>{recipeText.value=exampleAssemblyRecipe();recipeText.oninput();recipeText.focus();};
 fromOutline.onclick=()=>{
  let draft;
  try{draft=assemblyFromOutline(sourceOutline(),{width:baseWidth.valueAsNumber,depth:baseDepth.valueAsNumber});}
  catch(e){status.textContent=e.message;return;}
  recipeText.value=draft;validatedText=null;dispatch({family:"linked-assembly",text:draft});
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
  try{recipe=family.value==="linked-assembly"?{family:family.value,text:recipeText.value}:family.value==="artwork-extrusion"?artworkExtrusionRecipe(sourceOutline(),{...parameters,material}):{version:1,id:"studio-"+family.value,family:family.value,parameters,material};}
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
     render(canvas,data.asset);result=data;
     if(data.partIds){
      const prior=posePart.value;posePart.replaceChildren(...data.partIds.map(id=>new Option(id,id)));
      if(data.partIds.includes(prior))posePart.value=prior;
      validatedText=recipe.text;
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
 window.addEventListener("pagehide",clear);setup();
 return ()=>{if(family.value==="artwork-extrusion"&&(worker||result))invalidate();};
}
