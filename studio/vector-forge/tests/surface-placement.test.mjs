import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {parseAnatomyUV,anatomyLandmarks,anatomyRegions,regionMesh,REGION_NAMES,regionAnchor,pickAnatomyUV,surfaceTopology,surfacePatch,rasterSurfacePatch,validateSurfaceLayout} from "../anatomy-uv.mjs";
test("connected surface projection crosses welded UV seams without painting disconnected islands",()=>{
 const mesh={extent:2,positions:new Float32Array([-1,-1,0,0,-1,0,0,1,0,0,-1,0,1,-1,0,0,1,0,-1,-1,-.2,0,-1,-.2,0,1,-.2]),uv:new Float32Array([.05,.1,.35,.1,.35,.9,.65,.1,.95,.1,.65,.9,.4,.1,.6,.1,.6,.9]),indices:new Uint16Array([0,1,2,3,4,5,6,7,8])};
 const patch=surfacePatch(surfaceTopology(mesh),{u:.34,v:.4,width:1,rotation:0,aspect:1});
 assert.equal(patch.length,2);
 const pixels=rasterSurfacePatch(patch,new Uint8ClampedArray([255,0,0,255]),1,1,100,100);
 let left=0,right=0,unrelated=0;for(let y=0;y<100;y++)for(let x=0;x<100;x++)if(pixels[(y*100+x)*4+3]){if(x<40)left++;if(x>=65)right++;if(x>=40&&x<60)unrelated++;}
 assert.ok(left&&right);assert.equal(unrelated,0);
});
test("all 21 source mesh views produce nonempty projected raster at their default anchor",()=>{
 const src=readFileSync(new URL("../../asset-core/vendor/makehuman/base.obj",import.meta.url),"utf8"),full=parseAnatomyUV(src),b=anatomyRegions(full,anatomyLandmarks(src)),top=surfaceTopology(full);
 for(const name of Object.keys(REGION_NAMES)){const view=regionMesh(full,b,name),hit=pickAnatomyUV(view,{yaw:0,pitch:0,aspect:600/650,x:0,y:0}),[u,v]=hit?[hit.u,hit.v]:regionAnchor(view),patch=surfacePatch(top,{u,v,width:Math.min(15,Math.max(2,view.extent/full.extent*170*.24))/170,rotation:0,aspect:1});assert.ok(patch.length,name);assert.ok(rasterSurfacePatch(patch,new Uint8ClampedArray([255,0,0,255]),1,1,256,256).some((n,i)=>i%4===3&&n>0),name);}
});
test("surface layouts distinguish old UV widths from model-relative widths",()=>{
 const data={format:"inklith.anatomy-layout",version:2,bodyHeight:170,region:"l-arm",skin:"#abcdef",placements:[{id:"a",name:"Design",region:"l-arm",u:.5,v:.5,width:.005,rotation:0,opacity:.9,visible:true,image:"data:image/png;base64,AAAA"}]};
 assert.equal(validateSurfaceLayout(data),data);assert.throws(()=>validateSurfaceLayout({...data,version:1}),/older UV/);assert.throws(()=>validateSurfaceLayout({...data,bodyHeight:0}));assert.throws(()=>validateSurfaceLayout({...data,placements:[{...data.placements[0],width:0}]}));
});
