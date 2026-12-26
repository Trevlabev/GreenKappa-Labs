import {test} from "node:test";
import assert from "node:assert/strict";
import {composeFlash} from "../creative-composer.mjs";
import {planStructuredLayout} from "../quality.mjs";
import {artworkRevolutionRecipe,evaluateRecipe,exportGLB} from "../procedural-geometry-core.mjs";
test("four distinct editable subjects retain named structures, palette and valid contours at bounded variation extremes",()=>{
 const fixtures=[["moth","Forewing"],["vessel","Vessel silhouette"],["mask","Face silhouette"],["orchid","Curved orchid stem"]];
 for(const [subject,label] of fixtures)for(const variation of [0,.5,1])for(const palette of ["botanical","nocturne","monochrome"]){
  const a=composeFlash({subject,variation,palette}),plan=planStructuredLayout(a,()=>0);
  assert.ok(plan.elements.length>=15&&plan.elements.length<=32);
  assert.ok(plan.elements.some(e=>e.label.includes(label)));
  assert.ok(plan.elements.filter(e=>e.type==="path").length>=8);assert.ok(new Set(plan.elements.map(e=>e.role)).size>=3);assert.ok(plan.elements.every(e=>e.kind&&e.role));
  assert.equal(new Set(plan.elements.map(e=>e.key)).size,plan.elements.length);
  assert.deepEqual(composeFlash({subject,variation,palette}),a);
 }
 const face=composeFlash({subject:"mask"}),left=face.elements.find(e=>e.key==="iris-l"),right=face.elements.find(e=>e.key==="iris-r");assert.ok(left.x+left.w<240&&right.x>240);
 assert.notDeepEqual(composeFlash({subject:"moth",variation:0}),composeFlash({subject:"moth",variation:1}));
 assert.notDeepEqual(composeFlash({subject:"orchid",variation:0}),composeFlash({subject:"orchid",variation:1}));
 assert.throws(()=>composeFlash({subject:"unbounded"}));
});
test("explicit bilateral silhouette becomes watertight volumetric geometry not a flat extrusion",()=>{
 const source={d:"M50 8 C90 8 95 45 75 75 C70 99 65 110 50 110 C35 110 30 99 25 75 C5 45 10 8 50 8 Z",matrix:[1,0,0,1,0,0]};
 const r=artworkRevolutionRecipe(source,{height:.25,segments:48,material:[.6,.3,.2,1]});
 const a=evaluateRecipe(r);
 assert.equal(a.recipe.family,"artwork-revolution");assert.equal(a.provenance,"revolved-under-axial-symmetry");
 assert.ok(a.report.valid);assert.ok(a.report.vertexCount>500);
 assert.ok(Math.abs(a.report.bounds[1][1]-a.report.bounds[1][0]-.25)<1e-8);
 assert.ok(Math.abs((a.report.bounds[0][1]-a.report.bounds[0][0])-(a.report.bounds[2][1]-a.report.bounds[2][0]))<1e-8);
 assert.equal(exportGLB(a).subarray(0,4).join(","),"103,108,84,70");
 assert.throws(()=>artworkRevolutionRecipe({d:"M0 0 L100 0 L70 90 L0 100 Z",matrix:source.matrix},{height:.25,segments:48,material:[.6,.3,.2,1]}),/symmetr/);
});
test("local complex koi grammar produces 53–62 independent contour elements, bounded varied silhouette and explicit structural roles",()=>{
 for(const v of [0,.5,1])for(const palette of ["botanical","nocturne","monochrome"]){const a=composeFlash({subject:"koi",variation:v,palette,finish:"directional"});assert.ok(a.elements.length>=50&&a.elements.length<=64);assert.throws(()=>planStructuredLayout(a,()=>0),/32/);const plan=planStructuredLayout(a,()=>0,{complexLocal:true});assert.equal(plan.elements.length,a.elements.length);assert.ok(plan.elements.some(p=>p.key==="body"&&p.role==="base"));assert.ok(plan.elements.filter(x=>x.parent==="body").length>20);}
 assert.notEqual(composeFlash({subject:"koi",variation:0}).elements.find(p=>p.key==="body").d,composeFlash({subject:"koi",variation:1}).elements.find(p=>p.key==="body").d);
});
test("authored ornamental chrysanthemum remains fully editable in the bounded complex local grammar",()=>{for(const variation of [0,.5,1])for(const palette of ["botanical","nocturne","monochrome"]){const raw=composeFlash({subject:"chrysanthemum",variation,palette,finish:"directional"});assert.equal(raw.elements.length,64);assert.equal(raw.elements.filter(x=>/^chrysanthemum-petal-\d+-\d+$/.test(x.key)).length,28);assert.equal(raw.elements.filter(x=>x.role==="highlight").length,30);assert.ok(raw.elements.every(x=>x.key==="flower-stem"||x.parent));assert.equal(planStructuredLayout(raw,()=>0,{complexLocal:true}).elements.length,64);}assert.notEqual(composeFlash({subject:"chrysanthemum",variation:0}).elements[9].d,composeFlash({subject:"chrysanthemum",variation:1}).elements[9].d);});
test("fine-line fernwork and jewel scarab respect the same bounded editable schema across slider steps",()=>{
 for(const subject of ["fernwork","scarab"]){
  for(let i=0;i<=20;i++)for(const palette of ["etching","nocturne"]){const a=composeFlash({subject,variation:i/20,palette,finish:"directional"});assert.equal(a.elements.length,subject==="fernwork"?61:64);assert.ok(JSON.stringify(a,null,2).length<=64000);const plan=planStructuredLayout(a,()=>0,{complexLocal:true});assert.ok(plan.elements.every(e=>e.role&&e.kind));assert.equal(new Set(plan.elements.map(e=>e.key)).size,plan.elements.length);}
  assert.notDeepEqual(composeFlash({subject,variation:0}),composeFlash({subject,variation:1}));
 }
 const fern=composeFlash({subject:"fernwork",palette:"etching"});assert.equal(fern.elements.filter(x=>/-[lr]$/.test(x.key)).length,36);assert.equal(fern.elements.filter(x=>x.key.endsWith("-vein")).length,18);assert.equal(fern.elements.filter(x=>/-[lr]$/.test(x.key)&&x.d.split("C").length>15).length,36);
 const scarab=composeFlash({subject:"scarab"});assert.equal(scarab.elements.filter(x=>x.key.endsWith("-tibia")&&x.parent?.includes("-leg-")).length,6);assert.equal(scarab.elements.filter(x=>x.key.endsWith("-elytron")&&x.parent==="carapace").length,2);
});

test("arc-length dragon composition creates bounded continuous contours and distinct editable anatomy across all slider positions",async()=>{
 const {artworkSpine}=await import("../creative-composer.mjs"),f=artworkSpine([[0,0],[20,40],[80,70],[120,120]]),steps=Array.from({length:20},(_,i)=>{const a=f.frame(i/20),b=f.frame((i+1)/20);return Math.hypot(b.x-a.x,b.y-a.y);});
 assert.ok(Math.min(...steps)/Math.max(...steps)>.95);assert.ok(Number.isFinite(f.clearance(.45)));
 for(let i=0;i<=20;i++){const a=composeFlash({subject:"serpent",variation:i/20,palette:i%2?"etching":"botanical",finish:"directional"});assert.equal(a.elements.length,64);assert.equal(a.elements.filter(e=>e.key.startsWith("serpent-scale-")).length,27);assert.equal(a.elements.find(e=>e.key==="serpent-head").parent,"serpent-body");assert.ok(a.elements.every(e=>e.kind&&e.role));assert.ok(JSON.stringify(a,null,2).length<=64000);}
 assert.notDeepEqual(composeFlash({subject:"serpent",variation:0}),composeFlash({subject:"serpent",variation:1}));
});
