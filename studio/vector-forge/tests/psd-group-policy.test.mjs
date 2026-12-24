import test from "node:test";
import assert from "node:assert/strict";
import {canSplitPSDGroup,layerAtoms} from "../psd-export.mjs";
const el=(localName,attrs={},children=[])=>({localName,id:attrs.id||"",children,getAttribute:k=>attrs[k]??null,hasAttribute:k=>Object.hasOwn(attrs,k)});
test("only compositing-safe groups can be separated",()=>{assert.equal(canSplitPSDGroup(el("g",{transform:"translate(1 2)",fill:"#abc"})),true);for(const k of ["opacity","mask","clip-path","filter","mix-blend-mode","isolation","style","class","data-vf-owner"])assert.equal(canSplitPSDGroup(el("g",{[k]:"x"})),false,k);assert.equal(canSplitPSDGroup(el("g",{"data-vf-label":"Linework / ink"})),false);assert.equal(canSplitPSDGroup(el("path")),false)});
test("definition nodes and hidden elements are not PSD atoms; effect group stays whole",()=>{const a=el("rect",{id:"a"}),b=el("rect",{id:"b"}),g=el("g",{id:"effect",opacity:".5"},[a,b]);const svg=el("svg",{},[el("defs"),el("filter"),el("style"),el("metadata"),el("rect",{style:"fill: red; display: none !important;"}),el("g",{id:"normal"},[a,b]),g]);assert.deepEqual(layerAtoms(svg,"components").map(x=>x.name),["normal / a","normal / b","effect"]);assert.deepEqual(layerAtoms(svg,"groups").map(x=>x.name),["normal","effect"])});
test("clipping base remains one independently editable atom rather than disconnected components",()=>{
 const base=el("g",{id:"base"},[el("rect",{id:"a"}),el("rect",{id:"b"})]),clip=el("g",{id:"clip","data-vf-clip-base":"base"},[el("rect",{id:"c"})]),svg=el("svg",{},[base,clip]);
 const atoms=layerAtoms(svg,"components");assert.deepEqual(atoms.map(a=>[a.layerId,a.clipBase]),[["base",null],["clip","base"]]);
});
test("interchange retains non-blend group style while detecting authored blend independently",()=>{const a=el("g",{id:"a",style:"opacity:.55"},[el("rect")]),b=el("g",{id:"b",style:"opacity:.8; mix-blend-mode: multiply"},[el("rect")]),svg=el("svg",{},[a,b]);assert.deepEqual(layerAtoms(svg,"components").map(x=>[x.layerId,x.blend]),[["a","normal"],["b","multiply"]]);assert.throws(()=>layerAtoms(el("svg",{},[el("path",{style:"mix-blend-mode:unsupported"})])));});
