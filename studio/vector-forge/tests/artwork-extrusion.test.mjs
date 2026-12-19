import {test} from "node:test";
import assert from "node:assert/strict";
import * as geometry from "../procedural-geometry-core.mjs";
const rectangle={d:"M0 0 h10 v20 h-10 z",matrix:[2,0,0,1,19,42]};
const material=[.2,.4,.6,1];
test("existing solid compiler extrudes a transformed illustration outline into a closed GLB",()=>{
 assert.equal(typeof geometry.artworkExtrusionRecipe,"function","selected outline needs a recipe adapter");
 const recipe=geometry.artworkExtrusionRecipe(rectangle,{width:.2,depth:.03,material});
 const asset=geometry.evaluateRecipe(recipe);
 assert.equal(asset.report.boundaryEdgeCount,0);
 assert.equal(asset.mesh.positions.length,8);
 for(const [i,length] of [.2,.03,.2].entries())assert.ok(Math.abs(asset.report.bounds[i][1]-asset.report.bounds[i][0]-length)<1e-10);
 assert.equal(new DataView(geometry.exportGLB(asset).buffer).getUint32(0,true),0x46546c67);
 assert.deepEqual(rectangle,{d:"M0 0 h10 v20 h-10 z",matrix:[2,0,0,1,19,42]});
});
test("unsupported silhouettes fail closed instead of losing shape detail",()=>{
 const opts={width:.2,depth:.03,material};
 for(const d of ["M0 0 L4 0 L0 4","M0 0 L4 0 L0 4 Z M1 1 L2 1 L1 2 Z","M0 0 C2 2 4 4 4 0 L0 4 Z","M0 0 L4 4 L0 4 L4 0 Z"]){
  assert.throws(()=>geometry.artworkExtrusionRecipe({...rectangle,d},opts),RangeError);
 }
 assert.throws(()=>geometry.artworkExtrusionRecipe({...rectangle,matrix:[1,0,0,0,0,0]},opts),RangeError);
});
