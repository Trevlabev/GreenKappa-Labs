import test from "node:test";
import assert from "node:assert/strict";
import {makeDocument,readDocument,normalizeSettings,mergeSettingChanges,readLocalDocument,writeLocalDocument,DOCUMENT_FORMAT,DEFAULT_SETTINGS} from "../document-model.mjs";
const project={version:1,id:"vf-test",name:"Test",svg:'<svg xmlns="http://www.w3.org/2000/svg"/>',effects:{}};
const placement={id:"a",name:"Design",region:"full",u:.5,v:.5,width:.1,height:.05,rotation:23,opacity:.9,visible:true,locked:true,projection:"wrap",warp:Array.from({length:9},(_,i)=>[i%3/2,Math.floor(i/3)/2]),image:"data:image/png;base64,AAAA"};
const anatomy={format:"inklith.anatomy-layout",version:2,bodyHeight:170,region:"full",skin:"#abcdef",placements:[placement]};
test("migrate artwork-only and legacy complete backup without altering anatomy or artwork",()=>{const a=readDocument(project),b=readDocument({format:"inklith.complete-project",version:1,project,anatomy});assert.equal(a.format,DOCUMENT_FORMAT);assert.equal(a.version,2);assert.equal(a.anatomy,null);assert.deepEqual(a.settings,DEFAULT_SETTINGS);assert.deepEqual(b.anatomy,anatomy);assert.deepEqual(b.artwork,project);assert.deepEqual(readDocument(JSON.parse(JSON.stringify(b))),b);});
test("unified documents reject unsupported versions, mismatched identity, invalid layouts and excessive artwork",()=>{const d=makeDocument(project,{anatomy});assert.throws(()=>readDocument({...d,id:"vf-other"}));assert.throws(()=>readDocument({...d,version:3}));assert.throws(()=>readDocument({...d,anatomy:undefined,settings:null}));assert.throws(()=>makeDocument(project,{anatomy:{...anatomy,placements:[{...placement,locked:"yes"}]}}));assert.throws(()=>makeDocument({...project,svg:"x".repeat(3000001)}));});
test("settings round trip and missing asset IDs survive without embedding resources",()=>{const settings=normalizeSettings({production:{unit:"mm",sizeMM:254,paper:"a4",mirror:true,exportEdge:4500},appearance:{material:"clay",gray:true,background:"skin"},assets:{"asset-pen-tip":"missing-brush","asset-material-normal":"core-map",unknown:"discard"},tools:{lightAngle:180}}),doc=makeDocument(project,{anatomy,settings});assert.deepEqual(readDocument(JSON.parse(JSON.stringify(doc))).settings,settings);assert.equal(doc.settings.assets["asset-pen-tip"],"missing-brush");assert.equal(doc.settings.assets.unknown,undefined);assert.equal(normalizeSettings({production:{sizeMM:1200.00000001}}).production.sizeMM,1200);assert.equal(normalizeSettings({production:{sizeMM:NaN}}).production.sizeMM,152.4);});
test("settings changed during migration merge only their explicit fields",()=>{const saved=normalizeSettings({production:{unit:"mm",sizeMM:254,mirror:true},appearance:{background:"dark"},assets:{"asset-pen-tip":"old-brush"}}),pending=normalizeSettings({production:{unit:"in"},appearance:{gray:true}}),next=mergeSettingChanges(saved,pending,["production-units","gray","asset-pen-tip"]);assert.equal(next.production.unit,"in");assert.equal(next.production.sizeMM,254);assert.equal(next.production.mirror,true);assert.equal(next.appearance.background,"dark");assert.equal(next.appearance.gray,true);assert.equal(next.assets["asset-pen-tip"],undefined);});
function fakeDB(){const data={documents:new Map(),projects:new Map()};let abort=false,transactions=0;return {data,fail(){abort=true;},get count(){return transactions;},transaction(names,mode){transactions++;const changes=[],tx={objectStore(name){assert.ok([names].flat().includes(name));return {put(value){changes.push([name,structuredClone(value)]);return {};},get(id){const req={};queueMicrotask(()=>{req.result=structuredClone(data[name].get(id));});return req;}};}};queueMicrotask(()=>queueMicrotask(()=>{if(abort){abort=false;tx.error=Error("injected abort");tx.onabort();return;}for(const [name,value] of changes)data[name].set(value.id,value);tx.oncomplete();}));return tx;}};}
test("document, legacy draft pointer and explicit saved index commit together; failure retains prior data",async()=>{const db=fakeDB(),d=makeDocument(project,{anatomy});await writeLocalDocument(db,d,{named:true,updated:123});assert.equal(db.count,1);assert.deepEqual(db.data.documents.get(project.id).document,d);assert.equal(db.data.projects.get("__draft").draftId,project.id);assert.equal(db.data.projects.get(project.id).updated,123);db.fail();await assert.rejects(writeLocalDocument(db,makeDocument({...project,name:"Changed"}),{named:true}),/abort/);assert.equal(db.data.projects.get(project.id).name,"Test");assert.deepEqual(await readLocalDocument(db,project.id),d);assert.equal(await readLocalDocument(db,"vf-unknown"),null);});

test("explicit local reference, notes, print canvas mode and symmetry survive exact settings merge",()=>{
 const png="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGMAAQAABQABDQottAAAAABJRU5ErkJggg==";
 const pending=normalizeSettings({reference:{uri:png,name:"Reference",opacity:32},notes:"Tattoo size and placement",production:{rasterQuality:"print"},tools:{rasterSymmetry:"quad"}});
 const merged=mergeSettingChanges(DEFAULT_SETTINGS,pending,["reference-project-state","project-notes","raster-quality","raster-symmetry"]);
 assert.equal(merged.reference.uri,png);assert.equal(merged.notes,pending.notes);assert.equal(merged.production.rasterQuality,"print");assert.equal(merged.tools.rasterSymmetry,"quad");
 const cleared=mergeSettingChanges(merged,DEFAULT_SETTINGS,["reference-project-state"]);assert.equal(cleared.reference,undefined);assert.equal(cleared.notes,pending.notes);
 assert.throws(()=>normalizeSettings({reference:{uri:"https://example.test/p.png"}}),/invalid/);
});

test("project brush dynamics are bounded, portable and merge explicit fields without replacing the active instrument",()=>{
 const source=normalizeSettings({brush:{size:70,flow:.35,spacing:.21,pressureCurve:[[0,.1],[.5,.45],[1,1]],hardness:61,tilt:true},assets:{"asset-pen-tip":"my-tip","asset-pen-grain":"my-grain"}});
 const reopened=readDocument(JSON.parse(JSON.stringify(makeDocument(project,{settings:source})))).settings;
 assert.deepEqual(reopened.brush,source.brush);assert.equal(reopened.brush.hardness,61);assert.equal(reopened.brush.tilt,true);
 const resized=mergeSettingChanges(source,normalizeSettings({brush:{size:12}}),["brush-size"]);assert.equal(resized.brush.size,12);assert.equal(resized.brush.flow,.35);assert.deepEqual(resized.brush.pressureCurve,source.brush.pressureCurve);assert.equal(resized.assets["asset-pen-tip"],"my-tip");
 const preset=mergeSettingChanges(source,normalizeSettings({brush:{size:5,flow:1},assets:{"asset-pen-tip":"fine"}}),["brush-instrument-state"]);assert.equal(preset.brush.size,5);assert.equal(preset.assets["asset-pen-tip"],"fine");assert.equal(preset.assets["asset-pen-grain"],undefined);assert.equal(preset.brush.pressureCurve,null);
 const invalid=normalizeSettings({brush:{size:999,pressureCurve:[[0,0],[1,9999]],hardness:-2,tilt:"yes"}}).brush;assert.equal(invalid.size,160);assert.equal(invalid.pressureCurve,null);assert.equal(invalid.hardness,85);assert.equal(invalid.tilt,false);
});

test("paint target is portable as a typed identity; invalid targets are discarded",()=>{
 const saved=normalizeSettings({paintTarget:{kind:"raster",id:"vf-liner"}});
 assert.deepEqual(readDocument(makeDocument(project,{settings:saved})).settings.paintTarget,{kind:"raster",id:"vf-liner"});
 assert.equal(normalizeSettings({paintTarget:{kind:"raster",id:"<script>"}}).paintTarget,undefined);
 const cleared=mergeSettingChanges(saved,{paintTarget:{kind:"none"}},["paint-target-state"]);assert.deepEqual(cleared.paintTarget,{kind:"none"});
});

test("portable editing protections normalize, preserve independent layer and folder identities, and distinguish explicit clear from absent legacy settings",async()=>{
 const {normalizeSettings,normalizeEditingLocks,mergeSettingChanges}=await import("../document-model.mjs");
 assert.equal(normalizeSettings({}).editingLocks,undefined);
 assert.deepEqual(normalizeEditingLocks({layers:["vf-one","vf-one","wrong","vf-x:y"],folders:["folder-parent","folder-parent","wrong"]}),{layers:["vf-one","vf-x:y"],folders:["folder-parent"]});
 const first=normalizeSettings({editingLocks:{layers:["vf-one"],folders:["folder-parent"]}});
 assert.deepEqual(mergeSettingChanges(first,{},["brush-size"]).editingLocks,first.editingLocks);
 assert.deepEqual(mergeSettingChanges(first,{editingLocks:{layers:[],folders:[]}},["editing-locks"]).editingLocks,{layers:[],folders:[]});
});
