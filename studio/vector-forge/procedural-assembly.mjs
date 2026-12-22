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
export function assemblyFromArtwork(parts,{width,depth,taper=.78}){
 if(!Array.isArray(parts)||parts.length<2||parts.length>12||!Number.isFinite(width)||width<.02||width>4||!Number.isFinite(depth)||depth<.001||depth>.2||!Number.isFinite(taper)||taper<.5||taper>1)throw Error("Choose 2–12 closed solid parts and bounded width/depth.");
 const data=parts.map(p=>{
  if(typeof p.id!=="string"||!Array.isArray(p.material)||p.material.length!==4)throw Error("Each selected component needs an identity and solid color.");
  const id=p.id.toLowerCase().replace(/[^a-z0-9-]/g,"-").slice(0,40);if(!/^[a-z][a-z0-9-]{0,39}$/.test(id))throw Error("Invalid selected part identity.");
  return {...p,id,sourceId:p.id,...artworkOutlineSample(p.outline,{sampleCurves:true})};
 });
 if(new Set(data.map(p=>p.id)).size!==data.length)throw Error("Selected identities collide; rename parts before constructing.");
 const xmin=Math.min(...data.map(p=>p.ends[0][0])),xmax=Math.max(...data.map(p=>p.ends[0][1])),zmin=Math.min(...data.map(p=>p.ends[1][0])),zmax=Math.max(...data.map(p=>p.ends[1][1]));
 const scale=width/(xmax-xmin),center=[(xmin+xmax)/2,(zmin+zmax)/2],root=data[0];
 const map=new Map(data.map((p,i)=>[p.sourceId,{...p,position:[(p.center[0]-center[0])*scale,i*depth*.16,(p.center[1]-center[1])*scale]}]));
 const result=data.map((p,i)=>{
  const self=map.get(p.sourceId),parent=i===0?null:map.get(p.parentId)||map.get(root.sourceId);
  // Explicit selected hierarchy can be used when available; no physical joints inferred.
  if(parent&&parent.sourceId===self.sourceId)throw Error("A part cannot parent itself.");
  const profile=p.points.map(([x,z])=>[(x-p.center[0])*scale,(z-p.center[1])*scale]);
  return {id:self.id,parent:parent?.id??null,rotation:[0,0,0,1],offset:parent?self.position.map((v,k)=>v-parent.position[k]):self.position,...(parent?{parentAnchor:"base",childAnchor:"base"}:{}),recipe:{version:1,id:self.id,family:"artwork-relief",parameters:{profile,depth,taper},material:p.material},pivot:[0,0,0]};
 });
 const text=JSON.stringify({version:2,id:"artwork-relief-assembly",parts:result},null,2);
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
 const positions=[],faces=[],faceMaterials=[];
 for(const part of assembly.nodes){
  const offset=positions.length;
  for(const p of part.asset.mesh.positions)positions.push(rotate(part.worldRotation,p).map((v,i)=>v+part.worldTranslation[i]));
  for(const f of part.asset.mesh.faces){faces.push(f.map(i=>i+offset));faceMaterials.push(part.asset.recipe.material);}
 }
 return {glb,source:JSON.parse(text),pose,partIds:rest.nodes.map(n=>n.id),asset:{mesh:{positions,faces,faceMaterials},recipe:{id:assembly.id,family:"linked-assembly"},report:{partCount:assembly.nodes.length,vertexCount:positions.length,faceCount:faces.length}}};
}
