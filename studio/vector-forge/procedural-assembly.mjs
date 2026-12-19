// Browser adapter for the recovered bounded Geometry R5 assembly evaluator.
import {evaluateFramedJSON,exportAssembly,rotate} from "./frames.mjs";
import {artworkExtrusionRecipe} from "./procedural-geometry-core.mjs";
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
