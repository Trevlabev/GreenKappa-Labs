import test from "node:test";
import assert from "node:assert/strict";
import {motionTargetLabels,mountPreviewBackgrounds} from "../motion-workspace.mjs";
const layer=(id,name)=>Object.freeze({id,name,kind:"layer"});
test("duplicate names retain exact IDs and unique stable display labels",()=>{
 const objects=Object.freeze([layer("layer-00001","Freehand contour"),layer("layer-00002","Freehand contour"),layer("layer-00003","Accent")]);
 const before=JSON.stringify(objects),labels=motionTargetLabels(objects);
 assert.deepEqual([...labels],[["layer-00001","Freehand contour · layer-00001"],["layer-00002","Freehand contour · layer-00002"],["layer-00003","Accent"]]);
 assert.equal(JSON.stringify(objects),before);
 assert.deepEqual(motionTargetLabels([...objects].reverse()).get("layer-00002"),labels.get("layer-00002"));
});
test("reserved and authored suffix collisions stay distinct",()=>{
 const objects=[layer("a","Freehand contour"),layer("b","Freehand contour"),layer("c","Freehand contour · a"),layer("d","Whole artwork"),layer("e","Shape (group)"),{id:"g",name:"Shape",kind:"group"}];
 const names=motionTargetLabels(objects);
 assert.equal(new Set(names.values()).size,objects.length);
 assert.equal(names.get("c"),"Freehand contour · a");
 assert.notEqual(names.get("d"),"Whole artwork");
 assert.match(names.get("g"),/Shape \(group\)/);
});
test("preview preferences affect only their own stage and reject unknown values",()=>{
 const stages={motion:{dataset:{}},transform:{dataset:{}}};
 const make=id=>({dataset:{previewStage:id},value:"checker",addEventListener(type,fn){assert.equal(type,"change");this.change=fn;}});
 const a=make("motion"),b=make("transform");
 mountPreviewBackgrounds({querySelectorAll:()=>[a,b],getElementById:id=>stages[id]});
 a.value="light";a.change();assert.equal(stages.motion.dataset.previewBackground,"light");assert.equal(stages.transform.dataset.previewBackground,"checker");
 b.value="dark";b.change();assert.equal(stages.transform.dataset.previewBackground,"dark");assert.equal(stages.motion.dataset.previewBackground,"light");
 a.value="not-allowed";a.change();assert.equal(stages.motion.dataset.previewBackground,"checker");
});
