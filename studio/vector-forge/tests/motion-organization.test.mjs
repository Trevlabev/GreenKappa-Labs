import test from "node:test";
import assert from "node:assert/strict";
import {sceneFromManifest,compileMotion,createMotionHistory,validateMotionScene} from "../motion-scene.mjs";
import {setArtworkAnnotation} from "../artwork-intelligence.mjs";
import {programEdit} from "../motion-program.mjs";
import {localMotionOrganization,canOrganizeMotionGroups,prepareOrganizationInput,validateOrganizationProposal,buildOrganizationRequest,readOrganizationResponse,applyMotionOrganization,previewMotionOrganization} from "../motion-director.mjs";
const source=(n=3)=>sceneFromManifest({format:"inklith.motion-package",version:1,layerOrder:"back-to-front",artboard:{width:800,height:600,units:"pixels",origin:"top-left"},layers:Array.from({length:n},(_,i)=>({index:i,name:i===0?"Insignia / Emblem":i===1?"Insignia / Accent":"Layer "+(i+1),png:"layers/"+i+".png",x:i%10*30,y:100,width:100,height:100})),range:{start:1,end:n},totalComponents:n},{artworkSHA256:"a".repeat(64),manifestSHA256:"b".repeat(64)});
const approved=rows=>rows.map(({id,name,role,family})=>({id,name,role,family}));
const baseline=s=>JSON.stringify(validateMotionScene(s));
const block=(target="layer-00001",effect="float")=>({target,effect,startMs:0,durationMs:2000,strength:25,direction:"right",repeats:1,personality:"organic"});
test("local whole-artwork review and identity motion groups preserve every registered layer and evaluated frame",()=>{
 const s=source(),d=localMotionOrganization(s),before=baseline(s);assert.equal(d.rows.length,3);assert.equal(d.rows[0].family,"Insignia");assert.equal(d.rows[0].role,"focal");assert.match(d.rows[2].name,/Component/);assert.equal(d.rows[2].role,"unknown");
 const next=applyMotionOrganization(s,before,approved(d.rows),{createGroups:true});assert.equal(next.objects.length,4);assert.equal(next.objects[0].parentId,next.objects[1].parentId);assert.equal(next.objects[2].parentId,null);assert.equal(next.objects[3].name,"Insignia");assert.deepEqual(next.objects[3].pivot,[65,150]);
 const frame=x=>compileMotion(x).evaluate(1000).filter(o=>o.kind==="layer").map(o=>[o.id,o.matrix,o.opacity,o.visible]);assert.deepEqual(frame(next),frame(s));assert.deepEqual(next.source,s.source);assert.deepEqual(next.objects.filter(o=>o.kind==="layer").map(o=>[o.id,o.origin,o.asset,o.pivot]),s.objects.map(o=>[o.id,o.origin,o.asset,o.pivot]));
 const history=createMotionHistory(s);history.replace(next);assert.deepEqual(history.undo(),s);assert.deepEqual(history.redo(),next);assert.deepEqual(validateMotionScene(JSON.parse(JSON.stringify(next))),next);assert.equal(baseline(s),before);
});
test("reviewed metadata preserves artist policy and existing motion; stale and duplicate rows rejected",()=>{
 let s=setArtworkAnnotation(source(),{id:"layer-00001",role:"typography",policy:"static",family:"Approved"});s=programEdit(s,[{id:"existing",...block("layer-00002")}]);
 const d=localMotionOrganization(s);assert.equal(d.rows[0].role,"typography");assert.equal(d.rows[0].family,"Approved");assert.equal(canOrganizeMotionGroups(s),false);
 const before=baseline(s),rows=approved(d.rows),next=applyMotionOrganization(s,before,rows);assert.deepEqual(next.tracks,s.tracks);assert.deepEqual(next.program,s.program);assert.equal(next.artwork.layers.find(x=>x.id==="layer-00001").policy,"static");
 assert.throws(()=>applyMotionOrganization(s,"stale",rows),/changed/);assert.throws(()=>applyMotionOrganization(s,before,[rows[0],rows[0]]));assert.throws(()=>applyMotionOrganization(s,before,rows,{createGroups:true}));assert.equal(baseline(s),before);
 assert.ok(d.suggestions.every(x=>x.blocks.every(b=>b.target==="layer-00003")));const p=previewMotionOrganization(next,d.suggestions[0]);assert.equal(p.replacedBlocks,0);assert.equal(p.manualReplacements,0);assert.deepEqual(p.scene.tracks.filter(t=>t.objectId==="layer-00002"),s.tracks);
 assert.throws(()=>previewMotionOrganization(s,{title:"Bad",summary:"No",blocks:[block("layer-00001")]}));
 assert.throws(()=>previewMotionOrganization(s,{title:"Bad",summary:"No",blocks:[block("layer-00002")]}));
});
test("AI organization request is explicit, exact coverage, metadata only by default and no retained provider storage",()=>{
 const s=source(),input=prepareOrganizationInput(s,[],{metadataConsent:true}),local=localMotionOrganization(s),raw={summary:"Review",rows:local.rows,suggestions:local.suggestions};
 const proposal=validateOrganizationProposal(raw,input);assert.equal(proposal.rows.length,3);assert.ok(proposal.suggestions.length);
 const req=buildOrganizationRequest(input);assert.equal(req.store,false);assert.equal(req.input[1].content.length,1);assert.doesNotMatch(JSON.stringify(req),/artworkSHA256|manifestSHA256|layers\/0\.png/);
 assert.throws(()=>prepareOrganizationInput(s));assert.throws(()=>prepareOrganizationInput(s,[],{metadataConsent:true,image:"data:image/jpeg;base64,AAAA"}));assert.equal(buildOrganizationRequest(prepareOrganizationInput(s,[],{metadataConsent:true,includePreview:true,image:"data:image/jpeg;base64,AAAA"})).input[1].content.length,2);
 assert.throws(()=>validateOrganizationProposal({...raw,rows:raw.rows.slice(1)},input));assert.throws(()=>validateOrganizationProposal({...raw,rows:[raw.rows[0],raw.rows[0],raw.rows[2]]},input));assert.throws(()=>validateOrganizationProposal({...raw,suggestions:[{title:"Wrong",summary:"Wrong",blocks:[block("invented")]}]},input));
 const response={status:"completed",output:[{type:"message",content:[{type:"output_text",text:JSON.stringify(raw)}]}]};assert.deepEqual(readOrganizationResponse(response,input),proposal);assert.throws(()=>readOrganizationResponse({...response,status:"incomplete"},input));assert.throws(()=>readOrganizationResponse({status:"completed",output:[{type:"message",content:[{type:"refusal"}]}]},input));
});
test("large local scenes are fully accounted for and provider cap refuses rather than truncates",()=>{
 const s=source(65),d=localMotionOrganization(s);assert.equal(d.rows.length,65);assert.ok(d.suggestions.every(x=>x.blocks.length<=12));assert.throws(()=>prepareOrganizationInput(s,[],{metadataConsent:true}),/1–64/);
 const q=source();q.objects[0].visible=false;const hidden=prepareOrganizationInput(q,["layer-00002"],{metadataConsent:true});assert.equal(hidden.objects[0].eligible,false);assert.equal(hidden.objects[1].eligible,false);
 const locked=setArtworkAnnotation(source(),{id:"layer-00001",role:"focal",policy:"translate",family:"Approved"}),input=prepareOrganizationInput(locked,[],{metadataConsent:true}),raw=localMotionOrganization(locked);assert.throws(()=>validateOrganizationProposal({...raw,rows:raw.rows.map((r,i)=>i===0?{...r,role:"accent"}:r)},input));assert.throws(()=>validateOrganizationProposal({...raw,suggestions:[{title:"Bad",summary:"Bad",blocks:[block("layer-00001","spin")]}]},input));assert.ok(previewMotionOrganization(locked,raw.suggestions[0]).scene.tracks.length);
});
