import test from "node:test";
import assert from "node:assert/strict";
import {localGeometryProductionPlan} from "../geometry-production-plan.mjs";
import {localReimaginationPlan,compileReimaginationScene,reimaginationReport} from "../semantic-reimagination.mjs";
import {evaluateFramedJSON} from "../frames.mjs";
// Exact independent masks, no anatomy/name hints. A pair of curved lateral
// structures touches an independently measured central axis.
function fixture({separate=false,asymmetric=false}={}){
 const w=240,h=200,rows=[
 {b:[107,48,26,120],rgb:[50,64,70]},
 {b:[14,28,96,108],rgb:[56,126,101]},
 {b:[130+(separate?12:0),28+(asymmetric?26:0),96-(separate?12:0),108-(asymmetric?20:0)],rgb:[56,126,101]},
 {b:[41,61,27,28],rgb:[218,170,80]},
 {b:[172,61,27,28],rgb:[218,170,80]},
 {b:[18,158,12,12],rgb:[210,80,95]}
 ],layers=rows.map(({b},i)=>({id:"a"+i,name:"Path "+i,kind:"vector",bounds:[b[0]/w,b[1]/h,b[2]/w,b[3]/h],role:"other",owner:null,ownerName:null,parentOwner:null,locked:false})),input={layers,proposals:[],metadataConsent:false,includePreview:false,image:null},plan=localGeometryProductionPlan(input),contourMasks=new Map();
 for(const g of plan.parts){const i=+g.members[0].slice(1),{b,rgb}=rows[i],[x,y,bw,bh]=b,rgba=new Uint8ClampedArray(w*h*4);for(let j=0;j<h;j++)for(let k=0;k<w;k++){const dx=(k+.5-x-bw/2)/(bw/2),dy=(j+.5-y-bh/2)/(bh/2);if(dx*dx+dy*dy<=1){rgba.set([...rgb,255],(j*w+k)*4);}}contourMasks.set(g.id,{w,h,rgba});}
 return {input,plan,sample:{w,h,contourMasks}};
}
test("unnamed source masks infer one native axis, reflected paired structures and separate material accents with measured pivots",()=>{
 const {input,plan,sample}=fixture(),previous=structuredClone(input),scene=localReimaginationPlan(plan,input,sample),recipe=compileReimaginationScene(scene,plan),model=evaluateFramedJSON(JSON.stringify(recipe));
 assert.deepEqual(input,previous);assert.match(scene.summary,/bilateral|reflected/i);assert.equal(scene.parts.length,5);assert.equal(scene.unresolvedGroups.length,1);
 const root=scene.parts.find(p=>p.parent===null),pair=scene.parts.filter(p=>p.parent===root.id);assert.equal(root.kind,"sweep");assert.equal(pair.length,2);assert.ok(pair.every(p=>p.kind==="panel"&&p.path.length>=12&&Math.abs(p.pivot[0])>.04&&p.path.some(q=>Math.abs(q[2])>.02)));
 assert.ok(pair[0].position[0]*pair[1].position[0]<0);assert.ok(scene.parts.filter(p=>p.parent!==null&&!pair.includes(p)).every(p=>pair.some(q=>q.id===p.parent)));
 assert.ok(model.nodes.every(n=>n.asset.report.valid));assert.equal(reimaginationReport({plan,scene,origin:"local semantic reimagination",visibleLayers:input.layers.length,hiddenRegions:0,recipe}).parts.length,6);
});
test("separated and non-reflected structures cannot be declared a coherent automatic bilateral subject",()=>{
 for(const flags of [{separate:true},{asymmetric:true}]){const f=fixture(flags);assert.throws(()=>localReimaginationPlan(f.plan,f.input,f.sample),/structural evidence/i);}
});
