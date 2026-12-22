// Browser adapter for the recovered bounded Geometry R5 assembly evaluator.
import {evaluateFramedJSON,exportAssembly,rotate} from "./frames.mjs";
import {artworkExtrusionRecipe,artworkOutlineSample} from "./procedural-geometry-core.mjs";
import {poseAssembly} from "./pivot-pose.mjs";
const identity=[0,0,0,1],zero=[0,0,0];
export function exampleAssemblyRecipe(){
 const part=(id,parent,construction)=>({id,parent,rotation:identity,offset:zero,...(parent?{parentAnchor:"top",childAnchor:"base"}:{}),...construction});
 const shape=(family,parameters,material)=>({version:1,id:family,family,parameters,material});
 return JSON.stringify({version:2,id:"linked-study",parts:[
  part("base",null,{recipe:shape("plate",{width:.8,length:.55,depth:.12,chamfer:.1,bevel:.15},[.21,.33,.43,1])}),
  part("stem","base",{sweep:{profile:Array.from({length:12},(_,i)=>[+.08*Math.cos(i*Math.PI/6),+.08*Math.sin(i*Math.PI/6)]),path:[[0,0,0],[0,.4,0],[.15,.8,0],[.4,1.1,0]],scales:[1,1,.8,.6]},material:[.16,.59,.5,1]}),
  part("head","stem",{recipe:shape("crystal",{radius:.16,height:.46,sides:6,tip:.3},[.71,.43,.24,1]),pivot:[0,-.23,0]})
 ]},null,2);
}
export function assemblyFromOutline(outline,{width,depth}){
 const source=JSON.parse(exampleAssemblyRecipe()),root=source.parts[0];
 root.recipe=artworkExtrusionRecipe(outline,{width,depth,material:root.recipe.material});
 source.id="outline-assembly";
 return JSON.stringify(source,null,2);
}
// Selected painted contours become separately editable tapered relief parts,
// with a single shared artboard scale and explicit articulated parent links.
export function assemblyFromArtwork(parts,{width,depth,taper=.78,rounded=false,rootId=null,inflated=false}){
 if(!Array.isArray(parts)||parts.length<2||parts.length>12||!Number.isFinite(width)||width<.02||width>4||!Number.isFinite(depth)||depth<.001||depth>.2||!Number.isFinite(taper)||taper<.5||taper>1)throw Error("Choose 2–12 closed solid parts and bounded width/depth.");
 const data=parts.map(p=>{
  if(typeof p.id!=="string"||!Array.isArray(p.material)||p.material.length!==4)throw Error("Each selected component needs an identity and solid color.");
  const id=p.id.toLowerCase().replace(/[^a-z0-9-]/g,"-").slice(0,40);if(!/^[a-z][a-z0-9-]{0,39}$/.test(id))throw Error("Invalid selected part identity.");
  return {...p,id,sourceId:p.id,...artworkOutlineSample(p.outline,{sampleCurves:true})};
 });
 if(new Set(data.map(p=>p.id)).size!==data.length)throw Error("Selected identities collide; rename parts before constructing.");
 const xmin=Math.min(...data.map(p=>p.ends[0][0])),xmax=Math.max(...data.map(p=>p.ends[0][1])),zmin=Math.min(...data.map(p=>p.ends[1][0])),zmax=Math.max(...data.map(p=>p.ends[1][1]));
 const scale=width/((rounded||inflated)?Math.max(xmax-xmin,zmax-zmin):xmax-xmin),center=[(xmin+xmax)/2,(zmin+zmax)/2],root=rootId?data.find(p=>p.sourceId===rootId):data[0];if(!root)throw Error("Choose a root among the selected regions.");
 const map=new Map(data.map((p,i)=>[p.sourceId,{...p,thickness:(rounded||inflated)?Math.max(.001,depth*Math.min(1,Math.sqrt(p.span*(p.ends[1][1]-p.ends[1][0]))*scale/width)):depth,position:[(p.center[0]-center[0])*scale,i*depth*.16,(p.center[1]-center[1])*scale]}]));
 const result=data.map((p,i)=>{
  const self=map.get(p.sourceId),parent=p.sourceId===root.sourceId?null:map.get(p.parentId)||map.get(root.sourceId);
  // Explicit selected hierarchy can be used when available; no physical joints inferred.
  if(parent&&parent.sourceId===self.sourceId)throw Error("A part cannot parent itself.");
  const profile=p.points.map(([x,z])=>[(x-p.center[0])*scale,(z-p.center[1])*scale]);
  const offset=parent?self.position.map((v,k)=>v-parent.position[k]+(k===1?(parent.thickness-self.thickness)/2:0)):self.position;
  return {id:self.id,parent:parent?.id??null,rotation:[0,0,0,1],offset,...(parent?{parentAnchor:"base",childAnchor:"base"}:{}),recipe:{version:1,id:self.id,family:inflated?"artwork-inflated-volume":rounded?"artwork-rounded-volume":"artwork-relief",parameters:inflated?{profile,depth:self.thickness,subdivisions:2}:rounded?{profile,depth:self.thickness,rings:9}:{profile,depth,taper},material:p.material},pivot:[0,0,0]};
 });
 const text=JSON.stringify({version:2,id:inflated?"artwork-inflated-assembly":rounded?"artwork-rounded-assembly":"artwork-relief-assembly",parts:result},null,2);
 return text;
}
export function compileAssemblyStudy(text,pose=null){
 const rest=evaluateFramedJSON(text);
 let assembly=rest;
 if(pose!==null){
  const {partId,axis,degrees}=pose, direction=["x","y","z"].indexOf(axis);
  if(typeof partId!=="string"||!rest.nodes.some(n=>n.id===partId)||direction<0||!Number.isFinite(degrees)||Math.abs(degrees)>180)throw new RangeError("Choose a part, axis and angle from -180° to 180°.");
  const a=degrees*Math.PI/360,q=[0,0,0,Math.cos(a)];q[direction]=Math.sin(a);
  assembly=poseAssembly(rest,new Map([[partId,q]]));
 }
 if(assembly.faces>24000||assembly.vertices>12000)throw new RangeError("Assembly exceeds the preview budget.");
 const glb=exportAssembly(assembly);
 const positions=[],faces=[],faceMaterials=[],faceSmooth=[];
 for(const part of assembly.nodes){
  const offset=positions.length;
  for(const p of part.asset.mesh.positions)positions.push(rotate(part.worldRotation,p).map((v,i)=>v+part.worldTranslation[i]));
  for(const f of part.asset.mesh.faces){faces.push(f.map(i=>i+offset));faceMaterials.push(part.asset.recipe.material);faceSmooth.push(["artwork-rounded-volume","artwork-inflated-volume"].includes(part.asset.recipe.family));}
 }
 return {glb,source:JSON.parse(text),pose,partIds:rest.nodes.map(n=>n.id),asset:{mesh:{positions,faces,faceMaterials,faceSmooth},recipe:{id:assembly.id,family:"linked-assembly"},report:{partCount:assembly.nodes.length,vertexCount:positions.length,faceCount:faces.length}}};
}

// Local color-region proposals from transparent image/artwork, not semantic
// recognition or monocular depth estimation. Candidate boundaries use actual
// occupied pixels; compound / perforated regions must be split explicitly.
import {discoverConnectedRegions} from "./semantic-trace.mjs";
import {traceRaster} from "./trace-core.mjs";
export function rasterVolumeProposals({rgba,w,h},{tolerance=32,limit=10}={}){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>320||h>320||w*h*4!==rgba?.length)throw Error("Use a bounded local raster sample.");
 const discovery=discoverConnectedRegions(rgba,w,h,{mode:"color",tolerance,edgeTolerance:tolerance,minArea:Math.max(14,Math.floor(w*h*.003)),limit});
 if(discovery.opaque>w*h*.94)throw Error("Isolate the subject on transparent artwork first. An opaque photograph cannot establish hidden geometry or separate its background reliably.");
 const proposals=[];let rejected=0;
 for(const candidate of discovery.candidates){
  try{
   const data=new Uint8Array(w*h*4);for(let i=0;i<candidate.mask.length;i++)if(candidate.mask[i])data.set([...candidate.color,255],4*i);
   const t=traceRaster(data,w,h,{colors:2,minArea:1,returnContours:true,smoothing:false});
   if(t.contours.length!==1)throw Error("Compound region");
   const sample=t.contours[0].map(p=>[...p]);
   // Remove the least significant local turns, preserving the existing order
   // and avoiding collinear resampling on straight raster boundary segments.
   // Geometry validation still rejects any resulting self-crossing outline.
   while(sample.length>3){
    let min=Infinity,index=-1;
    for(let i=0;i<sample.length;i++){const u=sample[(i+sample.length-1)%sample.length],v=sample[i],q=sample[(i+1)%sample.length],area=Math.abs((v[0]-u[0])*(q[1]-v[1])-(v[1]-u[1])*(q[0]-v[0]));if(area<min){min=area;index=i;}}
    if(sample.length<=48&&min>1)break;sample.splice(index,1);
   }
   const d=sample.map((p,i)=>(i?"L":"M")+p.map(v=>Number(v.toFixed(4))).join(" ")).join(" ")+" Z",id="image-region-"+(proposals.length+1),hex="#"+candidate.color.map(c=>c.toString(16).padStart(2,"0")).join("");
   proposals.push({id,outline:{d,matrix:[1,0,0,1,0,0]},material:candidate.color.map(c=>c/255).concat(1),hex,samples:candidate.samples,bounds:candidate.bounds});
  }catch{rejected++;}
 }
 return {proposals,rejected,remaining:discovery.remaining,omitted:discovery.omitted,w,h};
}
