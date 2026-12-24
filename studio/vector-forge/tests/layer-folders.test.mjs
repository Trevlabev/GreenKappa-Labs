import test from "node:test";import assert from "node:assert/strict";import {decodeLayerFolders,writeLayerFolders,validateLayerFolders,remapLayerFolders,insertFolderSibling,removeFolderMember,readLayerFolders} from "../layer-folders.mjs";
const fixture=ids=>{const attrs={},el={children:ids.map(id=>({id,localName:"g"})),getAttribute:k=>attrs[k]??null,setAttribute:(k,v)=>attrs[k]=v,removeAttribute:k=>delete attrs[k]};return el};
test("folders are source registries, validated contiguous with unique membership and remapping",()=>{
 const svg=fixture(["vf-a","vf-b","vf-c"]);writeLayerFolders(svg,[{id:"folder-abc",name:"Tattoo",members:["vf-a","vf-b"]}]);assert.equal(validateLayerFolders(svg,()=>true).length,1);
 svg.children.reverse();assert.deepEqual(validateLayerFolders(svg,()=>true)[0].members,["vf-b","vf-a"]);
 insertFolderSibling(svg,"vf-b","vf-x");svg.children.splice(2,0,{id:"vf-x",localName:"g"});assert.deepEqual(validateLayerFolders(svg,()=>true)[0].members,["vf-b","vf-x","vf-a"]);
 removeFolderMember(svg,"vf-x");svg.children.splice(2,1);assert.deepEqual(readLayerFolders(svg)[0].members,["vf-b","vf-a"]);
 remapLayerFolders(svg,new Map([["vf-b","vf-new-b"],["vf-a","vf-new-a"]]));assert.deepEqual(readLayerFolders(svg)[0].members,["vf-new-b","vf-new-a"]);
 assert.throws(()=>decodeLayerFolders(JSON.stringify({version:1,folders:[{id:"folder-a",name:"A",members:["vf-a"]},{id:"folder-b",name:"B",members:["vf-a"]}]})),/one folder/);
 const bad=fixture(["vf-a","vf-b","vf-c"]);writeLayerFolders(bad,[{id:"folder-a",name:"A",members:["vf-a","vf-c"]}]);assert.throws(()=>validateLayerFolders(bad,()=>true),/contiguous/);
});
