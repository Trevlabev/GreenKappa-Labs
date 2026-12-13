import test from "node:test";
import assert from "node:assert/strict";
import {apply,multiply,inverse,orderedLayerHits,reconcileSecondaryLayers,localReference,planLayerCopy,remapLocalReference,externalLayerReferences,isDrawingLayerId,layerEditingMode,layerRowGesture,wholeLayerMoveIndex} from "../transform-tools.mjs";
test("layer switching preserves compatible intent and never continues on a previous raster",()=>{
 for(const [mode,target,expected] of [["draw","raster","raster-paint"],["brush","raster","raster-paint"],["erase","raster","raster-erase"],["raster-paint","vector","brush"],["raster-erase","vector","erase"],["draw","vector","draw"],["select","raster","select"],["move","raster","move"],["pan","raster","pan"],["nodes","raster","select"],["nodes","vector","nodes"]])assert.equal(layerEditingMode(mode,target),expected);
});

test("generated persistent vector layer IDs are recognized",()=>{
 for(const id of ["vf-drawing-layer-mj8a2q3p-1-k7t9z","vf-drawing-layer-abc-z-12345","vf-drawing-layer-1-0-a"])assert.equal(isDrawingLayerId(id),true,id);
 for(const id of ["vf-normal-abc-1-xyz","vf-drawing-layer-","vf-drawing-layer-abc","vf-drawing-layer-abc-1-x!","vf-drawing-layer-abc-1-xyz extra",null,42])assert.equal(isDrawingLayerId(id),false,String(id));
});

test("horizontal layer swipes do not consume vertical scroll or short taps",()=>{
 for(const [x,y,result] of [[-45,5,"actions"],[-40,0,"actions"],[-60,30,"actions"],[-39,0,"none"],[2,4,"none"],[-60,70,"scroll"],[-30,30,"scroll"],[50,0,"secondary"],[40,0,"secondary"],[39,0,"none"],[60,70,"scroll"],[NaN,0,"none"]])assert.equal(layerRowGesture(x,y),result,JSON.stringify([x,y]));
});
test("whole-layer ordering respects reversed paint order and locked or legacy boundaries",()=>{
 const a={eligible:true,locked:false},b={eligible:true,locked:true},c={eligible:false,locked:false};
 for(const [entries,from,to,side,expected] of [[[a,a,a],0,1,"above",1],[[a,a,a],2,0,"below",0],[[a,a,a],0,2,"above",2],[[a,a,a],0,1,"below",null],[[a,b,a],0,2,"above",null],[[a,c,a],0,2,"above",null],[[a,a],1,1,"above",null],[[a,a],0,-1,"below",null],[[a,a],0,1,"wrong",null]])assert.equal(wholeLayerMoveIndex(entries,from,to,side),expected);
});

const graph=()=>({layerIds:["group","stroke","shape"],sourceLayerId:"group",references:new Map([["group",[]],["stroke",["mask"]],["shape",["gradient"]],["mask",["gradient"]],["maskPath",[]],["gradient",["baseGradient"]],["baseGradient",[]],["outside",["mask"]]]),definitionRoots:new Map([["mask",["mask","maskPath"]],["gradient",["gradient"]],["baseGradient",["baseGradient"]]]),allocate:(id,root)=>root?"vf-drawing-layer-abc-1-xyz":"vf-copy-"+id});
test("layer duplication remaps complete independent mask and gradient dependencies",()=>{
 const p=planLayerCopy(graph());assert.equal(p.idMap.size,7);assert.equal(p.idMap.get("group"),"vf-drawing-layer-abc-1-xyz");assert.deepEqual(new Set(p.definitionRoots),new Set(["mask","gradient","baseGradient"]));assert.equal(remapLocalReference("mask","url(#mask)",p.idMap),"url(#vf-copy-mask)");assert.equal(remapLocalReference("href","#baseGradient",p.idMap),"#vf-copy-baseGradient");assert.equal(remapLocalReference("data-vf-owner","stroke",p.idMap),"vf-copy-stroke");assert.equal(remapLocalReference("fill","#abc",p.idMap),"#abc");
});
test("layer duplication deduplicates shared dependencies and terminates cycles",()=>{const f=graph();f.references.set("baseGradient",["gradient"]);assert.equal(planLayerCopy(f).idMap.size,7);});
test("layer duplication refuses external artwork references",()=>{const f=graph();f.references.set("shape",["outside"]);assert.throws(()=>planLayerCopy(f),/outside independently copyable/);});
test("layer duplication rejects allocated collisions and overlapping definitions",()=>{const f=graph();f.allocate=()=>"vf-same";assert.throws(()=>planLayerCopy(f),/duplicate/);const g=graph();g.definitionRoots.set("gradient",["gradient","maskPath"]);assert.throws(()=>planLayerCopy(g),/Overlapping/);});
test("deletion blocks outside references but not internal ones",()=>{const f=graph();f.references.set("outside",["shape"]);f.references.set("stroke",["shape"]);assert.deepEqual(externalLayerReferences(f.layerIds,f.references),[{owner:"outside",target:"shape"}]);});
test("local reference extraction distinguishes paint colors and embedded raster data",()=>{assert.equal(localReference("fill","#ffeeaa"),null);assert.equal(localReference("href","data:image/png;base64,example"),null);assert.equal(localReference("mask","url(#mask)"),"mask");assert.equal(localReference("stroke","url(https://example.test/)"),null);});

test("secondary marks exclude active and missing layers and retain stable order",()=>{assert.deepEqual(reconcileSecondaryLayers(["b","a","missing","b","c"],["a","b","c"],"a"),["b","c"]);assert.deepEqual(reconcileSecondaryLayers(["a"],["a"],"a"),[]);assert.deepEqual(reconcileSecondaryLayers(["a"],[],null),[]);});

test("whole-layer hit ordering keeps front-to-back unique eligible IDs",()=>{assert.deepEqual(orderedLayerHits(["r","r","unsupported","g",null,"g"],["g","r"]),["r","g"]);assert.deepEqual(orderedLayerHits([],["g"]),[]);});
test("new artboard strokes counteract an existing layer affine",()=>{const layer=[1.2,.3,-.2,.8,35,-12],p={x:125,y:43},result=apply(multiply(layer,inverse(layer)),p);assert.ok(Math.abs(result.x-p.x)<1e-8&&Math.abs(result.y-p.y)<1e-8);});
