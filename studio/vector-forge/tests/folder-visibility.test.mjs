import test from "node:test";import assert from "node:assert/strict";import {writeLayerFolders,readLayerFolders,setFolderHidden,setLayerOwnVisibility,layerOwnHidden,dissolveLayerFolder,insertFolderSibling} from "../layer-folders.mjs";
function layer(id,display){const a={...(display?{display}:{})};return {id,localName:"g",getAttribute:k=>a[k]??null,setAttribute:(k,v)=>a[k]=v,removeAttribute:k=>delete a[k]};}
function root(children){const a={};return {children,getAttribute:k=>a[k]??null,setAttribute:(k,v)=>a[k]=v,removeAttribute:k=>delete a[k]};}
test("hiding parent and subgroup preserves own visibility and independent nested hide",()=>{
 const a=layer("vf-a"),b=layer("vf-b","none"),c=layer("vf-c","inline"),svg=root([a,b,c]);
 writeLayerFolders(svg,[{id:"folder-parent",name:"All",members:[a.id,b.id,c.id]},{id:"folder-child",name:"Two",parentId:"folder-parent",members:[a.id,b.id]}]);
 setFolderHidden(svg,"folder-parent",true);assert.ok([a,b,c].every(x=>x.getAttribute("display")==="none"));assert.equal(layerOwnHidden(a),false);assert.equal(layerOwnHidden(b),true);
 setFolderHidden(svg,"folder-child",true);setFolderHidden(svg,"folder-parent",false);assert.equal(c.getAttribute("display"),"inline");assert.equal(a.getAttribute("display"),"none");setLayerOwnVisibility(svg,b,true);assert.equal(b.getAttribute("display"),"none");
 setFolderHidden(svg,"folder-child",false);assert.equal(a.getAttribute("display"),null);assert.equal(b.getAttribute("display"),null);assert.equal(readLayerFolders(svg).length,2);assert.equal(JSON.parse(svg.getAttribute("data-vf-layer-folders")).version,2);
});
test("dissolving a hidden parent restores own display, nested surviving hide and inserted sibling",()=>{
 const a=layer("vf-a"),b=layer("vf-b","none"),svg=root([a,b]);writeLayerFolders(svg,[{id:"folder-a",name:"A",members:[a.id,b.id]},{id:"folder-b",name:"B",parentId:"folder-a",members:[b.id]}]);setFolderHidden(svg,"folder-a",true);setFolderHidden(svg,"folder-b",true);
 const copy=layer("vf-copy");svg.children.push(copy);insertFolderSibling(svg,b.id,copy.id);assert.equal(copy.getAttribute("display"),"none");
 dissolveLayerFolder(svg,"folder-a");assert.equal(a.getAttribute("display"),null);assert.equal(copy.getAttribute("display"),"none");setFolderHidden(svg,"folder-b",false);assert.equal(copy.getAttribute("display"),null);assert.equal(b.getAttribute("display"),"none");
});
