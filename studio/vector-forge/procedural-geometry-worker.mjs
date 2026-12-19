// Geometry stays independently cancellable and does not touch document state.
import {evaluateRecipe,exportGLB} from "./procedural-geometry-core.mjs";
import {compileAssemblyStudy} from "./procedural-assembly.mjs";
self.onmessage=({data})=>{
 try{
  const result=data?.family==="linked-assembly"?compileAssemblyStudy(data.text,data.pose??null):(()=>{const asset=evaluateRecipe(data);return {asset,glb:exportGLB(asset)};})();
  const {glb}=result;
  if(glb.byteLength>8_000_000)throw RangeError("Geometry export budget exceeded");
  self.postMessage(result,[glb.buffer]);
 }catch(e){self.postMessage({error:data?.family==="linked-assembly"?"Invalid assembly recipe or preview limit. Check part IDs, parents and dimensions.":e instanceof RangeError?"Unsupported parameters or geometry limit.":"Could not build a closed solid."});}
};
