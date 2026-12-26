import test from "node:test";
import assert from "node:assert/strict";
import {planSemanticColor,applySemanticColorPlan,planSemanticMove,applySemanticMovePlan,planSemanticTransform,applySemanticTransformPlan,recolorGradientStops} from "../semantic-edit.mjs";
const registry={version:2,groups:[
 {id:"soi-parent",name:"Parent",kind:"character",members:["vf-a","vf-b"],parentId:null},
 {id:"soi-child",name:"Child",kind:"other", members:["vf-c"],parentId:"soi-parent"}
]};
const parts={
 "vf-a":{id:"vf-a",shape:"rect",fill:"#123456",role:"base"},
 "vf-b":{id:"vf-b",shape:"path",fill:"#abcdef",role:"highlight"},
 "vf-c":{id:"vf-c",shape:"circle",fill:"#aabbcc",role:"base"}
};
const plan=(scope,role,fill="#56789a",src=id=>parts[id],channel="fill")=>planSemanticColor(registry,"soi-parent",scope,role,fill,src,channel);
test("direct or explicit descendant scope, filter and literal paint constraints",()=>{
 assert.deepEqual(plan("direct","base").map(x=>x.id),["vf-a"]);
 assert.deepEqual(plan("tree","base").map(x=>x.id),["vf-a","vf-c"]);
 assert.throws(()=>plan("auto","all"),/settings/);
 assert.throws(()=>plan("direct","invented"),/settings/);
 assert.throws(()=>plan("direct","all","url(#x)"),/settings/);
 assert.throws(()=>plan("direct","base","#123456"),/would change/);
 assert.throws(()=>plan("direct","all",undefined,id=>({...parts[id],fill:"url(#gradient)"})),/solid hex/);
 assert.throws(()=>plan("direct","all",undefined,id=>({...parts[id],protected:id==="vf-b"})),/locked or protected/);
 assert.throws(()=>plan("tree","all",undefined,id=>id==="vf-c"?null:parts[id]),/no longer available/);
});
test("all targets verified before writing any; reject altered composition and duplicate instructions",()=>{
 const target=Object.fromEntries(Object.values(parts).map(p=>[p.id,{id:p.id,localName:p.shape,fill:p.fill,getAttribute(k){assert.equal(k,"fill");return this.fill;},setAttribute(k,val){assert.equal(k,"fill");this.fill=val;}}]));
 const edits=plan("tree","base");
 target["vf-c"].fill="#000000";
 assert.throws(()=>applySemanticColorPlan(edits,id=>target[id]),/source changed/);
 assert.equal(target["vf-a"].fill,"#123456");
 target["vf-c"].fill=parts["vf-c"].fill;
 assert.throws(()=>applySemanticColorPlan([edits[0],edits[0]],id=>target[id]),/scope/);
 assert.equal(applySemanticColorPlan(edits,id=>target[id]),2);
 assert.equal(target["vf-a"].fill,"#56789a");
 assert.equal(target["vf-c"].fill,"#56789a");
 assert.equal(target["vf-b"].fill,"#abcdef");
});

test("stroke edits use only the explicitly selected paint channel",()=>{
 const edits=plan("direct","highlight",undefined,id=>({...parts[id],stroke:"#c0c0c0"}),"stroke");
 assert.deepEqual(edits,[{id:"vf-b",channel:"stroke",from:"#c0c0c0",to:"#56789a"}]);
 const node={id:"vf-b",localName:"path",attr:{stroke:"#c0c0c0",fill:"#abcdef","stroke-width":"2"},getAttribute(k){return this.attr[k]},setAttribute(k,v){this.attr[k]=v}};
 applySemanticColorPlan(edits,()=>node);
 assert.deepEqual(node.attr,{stroke:"#56789a",fill:"#abcdef","stroke-width":"2"});
 assert.throws(()=>plan("direct","all",undefined,undefined,"stroke-width"),/settings/);
});

test("artboard move translates across transformed parents without replacing the path or paint",()=>{
 const source=id=>({...parts[id],transform:id==="vf-a"?"skewX(15)":null,parent:id==="vf-a"?[0,2,-3,0,7,8]:[1,0,0,1,0,0]});
 const edits=planSemanticMove(registry,"soi-parent","tree","base",12,-8,source);
 assert.deepEqual(edits,[{id:"vf-a",from:"skewX(15)",to:"matrix(1 0 0 1 -4 -4) skewX(15)"},{id:"vf-c",from:null,to:"matrix(1 0 0 1 12 -8)"}]);
 const target=Object.fromEntries(edits.map(x=>[x.id,{id:x.id,localName:parts[x.id].shape,attrs:{transform:x.from,fill:"#123456",d:"M0 0 L1 1"},getAttribute(k){return this.attrs[k];},setAttribute(k,v){this.attrs[k]=v;}}]));
 target["vf-c"].attrs.transform="translate(1)";
 assert.throws(()=>applySemanticMovePlan(edits,id=>target[id]),/source changed/);
 assert.equal(target["vf-a"].attrs.transform,"skewX(15)");
 target["vf-c"].attrs.transform=null;
 assert.equal(applySemanticMovePlan(edits,id=>target[id]),2);
 assert.deepEqual(target["vf-a"].attrs,{transform:edits[0].to,fill:"#123456",d:"M0 0 L1 1"});
});
test("object move rejects locked, invalid, unsupported, singular and zero shifts before mutation",()=>{
 const source=id=>({...parts[id],transform:null,parent:[1,0,0,1,0,0]});
 const move=(x,y,src=source)=>planSemanticMove(registry,"soi-parent","direct","all",x,y,src);
 assert.throws(()=>move(0,0),/nonzero/);
 assert.throws(()=>move(Infinity,1),/offset/);
 assert.throws(()=>move(99999,0),/offset/);
 assert.throws(()=>move(1,2,id=>({...source(id),protected:id==="vf-b"})),/protected/);
 assert.throws(()=>move(1,2,id=>({...source(id),shape:"use"})),/vector/);
 assert.throws(()=>move(1,2,id=>({...source(id),parent:[1,0,0,0,0,0]})),/Singular/);
 assert.throws(()=>move(1,2,id=>({...source(id),parent:null})),/coordinate system/);
});

test("semantic rotation and scale preserve authored transforms in different parents and refuse protected or stale targets",()=>{
 const source=id=>({...parts[id],transform:id==="vf-a"?"skewX(15)":null,parent:id==="vf-a"?[0,2,-3,0,7,8]:[1,0,0,1,0,0],bounds:id==="vf-a"?{x:0,y:0,width:10,height:10}:{x:30,y:0,width:10,height:10}});
 const p=planSemanticTransform(registry,"soi-parent","tree","base",{kind:"rotate",angle:90},source);
 assert.deepEqual(p.map(x=>x.id),["vf-a","vf-c"]);assert.match(p[0].to,/skewX\(15\)$/);assert.equal(p[1].to,"matrix(0 1 -1 0 25 -15)");
 const scale=planSemanticTransform(registry,"soi-parent","tree","base",{kind:"scale",sx:2,sy:.5},source);assert.equal(scale[1].to,"matrix(2 0 0 0.5 -20 2.5)");
 const nodes=Object.fromEntries(scale.map(q=>[q.id,{id:q.id,localName:parts[q.id].shape,value:q.from,getAttribute(){return this.value},setAttribute(k,v){this.value=v}}]));
 nodes["vf-c"].value="translate(1)";assert.throws(()=>applySemanticTransformPlan(scale,id=>nodes[id]),/source changed/);assert.equal(nodes["vf-a"].value,"skewX(15)");nodes["vf-c"].value=null;assert.equal(applySemanticTransformPlan(scale,id=>nodes[id]),2);
 assert.throws(()=>planSemanticTransform(registry,"soi-parent","tree","base",{kind:"scale",sx:1,sy:1},source),/at least one/);
 assert.throws(()=>planSemanticTransform(registry,"soi-parent","tree","base",{kind:"rotate",angle:90},id=>({...source(id),protected:id==="vf-c"})),/protected/);
});
test("gradient recoloring has an exact selected anchor and preserves contrasting native stops",()=>{
 const g={stops:[{color:"#eee"},{color:"#999999"},{color:"#333333"}],offsets:[0,.5,1]};
 for(const color of ["#4b96d1","#ffffff","#000000"]){const stops=recolorGradientStops(g,color);assert.equal(stops[1],color);assert.ok(new Set(stops).size>1);}
 assert.throws(()=>recolorGradientStops(g,"url(#a)"),/Invalid gradient/);
});
