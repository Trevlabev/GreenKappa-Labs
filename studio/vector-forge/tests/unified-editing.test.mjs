import test from "node:test";
import assert from "node:assert/strict";
import {isDrawingLayerId,layerEditingMode,layerRowGesture,wholeLayerMoveIndex} from "../transform-tools.mjs";
test("layer switching preserves compatible intent and never continues on a previous raster",()=>{
 for(const [mode,target,expected] of [["draw","raster","raster-paint"],["brush","raster","raster-paint"],["erase","raster","raster-erase"],["raster-paint","vector","brush"],["raster-erase","vector","erase"],["draw","vector","draw"],["select","raster","select"],["move","raster","move"],["pan","raster","pan"],["nodes","raster","select"],["nodes","vector","nodes"]])assert.equal(layerEditingMode(mode,target),expected);
});

test("generated persistent vector layer IDs are recognized",()=>{
 for(const id of ["vf-drawing-layer-mj8a2q3p-1-k7t9z","vf-drawing-layer-abc-z-12345","vf-drawing-layer-1-0-a"])assert.equal(isDrawingLayerId(id),true,id);
 for(const id of ["vf-normal-abc-1-xyz","vf-drawing-layer-","vf-drawing-layer-abc","vf-drawing-layer-abc-1-x!","vf-drawing-layer-abc-1-xyz extra",null,42])assert.equal(isDrawingLayerId(id),false,String(id));
});

test("horizontal layer swipes do not consume vertical scroll or short taps",()=>{
 for(const [x,y,result] of [[-45,5,"actions"],[-40,0,"actions"],[-60,30,"actions"],[-39,0,"none"],[2,4,"none"],[-60,70,"scroll"],[-30,30,"scroll"],[50,0,"none"],[NaN,0,"none"]])assert.equal(layerRowGesture(x,y),result,JSON.stringify([x,y]));
});
test("whole-layer ordering respects reversed paint order and locked or legacy boundaries",()=>{
 const a={eligible:true,locked:false},b={eligible:true,locked:true},c={eligible:false,locked:false};
 for(const [entries,from,to,side,expected] of [[[a,a,a],0,1,"above",1],[[a,a,a],2,0,"below",0],[[a,a,a],0,2,"above",2],[[a,a,a],0,1,"below",null],[[a,b,a],0,2,"above",null],[[a,c,a],0,2,"above",null],[[a,a],1,1,"above",null],[[a,a],0,-1,"below",null],[[a,a],0,1,"wrong",null]])assert.equal(wholeLayerMoveIndex(entries,from,to,side),expected);
});
