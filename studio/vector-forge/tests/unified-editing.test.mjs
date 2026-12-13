import test from "node:test";
import assert from "node:assert/strict";
import {isDrawingLayerId,layerEditingMode} from "../transform-tools.mjs";
test("layer switching preserves compatible intent and never continues on a previous raster",()=>{
 for(const [mode,target,expected] of [["draw","raster","raster-paint"],["brush","raster","raster-paint"],["erase","raster","raster-erase"],["raster-paint","vector","brush"],["raster-erase","vector","erase"],["draw","vector","draw"],["select","raster","select"],["move","raster","move"],["pan","raster","pan"],["nodes","raster","select"],["nodes","vector","nodes"]])assert.equal(layerEditingMode(mode,target),expected);
});

test("generated persistent vector layer IDs are recognized",()=>{
 for(const id of ["vf-drawing-layer-mj8a2q3p-1-k7t9z","vf-drawing-layer-abc-z-12345","vf-drawing-layer-1-0-a"])assert.equal(isDrawingLayerId(id),true,id);
 for(const id of ["vf-normal-abc-1-xyz","vf-drawing-layer-","vf-drawing-layer-abc","vf-drawing-layer-abc-1-x!","vf-drawing-layer-abc-1-xyz extra",null,42])assert.equal(isDrawingLayerId(id),false,String(id));
});
