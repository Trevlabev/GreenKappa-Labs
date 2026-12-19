// Geometry stays independently cancellable and does not touch document state.
import {evaluateRecipe,exportGLB} from "./procedural-geometry-core.mjs";
self.onmessage=({data})=>{
 try{
  const asset=evaluateRecipe(data),glb=exportGLB(asset);
  if(glb.byteLength>8_000_000)throw RangeError("Geometry export budget exceeded");
  self.postMessage({asset,glb},[glb.buffer]);
 }catch(e){self.postMessage({error:e instanceof RangeError?"Unsupported parameters or geometry limit.":"Could not build a closed solid."});}
};
