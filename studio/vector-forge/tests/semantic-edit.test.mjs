import test from "node:test";
import assert from "node:assert/strict";
import {planSemanticColor,applySemanticColorPlan} from "../semantic-edit.mjs";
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
