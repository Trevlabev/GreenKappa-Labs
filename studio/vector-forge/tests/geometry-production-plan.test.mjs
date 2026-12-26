import test from "node:test";import assert from "node:assert/strict";
import {localGeometryProductionPlan,validateGeometryProductionPlan,buildGeometryPlanRequest,readGeometryPlanResponse,validateGeometryProductionReport} from "../geometry-production-plan.mjs";
const l=(id,name,bounds,owner=null,ownerName=null,parentOwner=null,role="other",locked=false)=>({id,name,bounds,owner,ownerName,parentOwner,role,locked,kind:"vector"});
const source={layers:[l("a","Body",[.2,.1,.6,.8],"body","Body",null,"base"),l("b","Paint detail",[.3,.3,.2,.1],"body","Body",null,"detail"),l("c","Left wing",[.02,.1,.25,.4],"wing","Left wing","body","base"),l("d","path-4",[.7,.1,.12,.1]),l("e","path-5",[.73,.11,.08,.06]),l("f","Protected mark",[.9,.9,.05,.05],null,null,null,"detail",true)],proposals:[["d","e"]],metadataConsent:true,includePreview:false,image:null};
test("whole-subject local production plans account for every exact component, preserve ownership, name parts and attach to one root",()=>{
 const old=structuredClone(source),p=localGeometryProductionPlan(source);assert.deepEqual(source,old);assert.equal(p.parts.length,4);assert.deepEqual(p.parts.flatMap(x=>x.members).sort(),source.layers.map(x=>x.id).sort());assert.equal(p.parts.filter(x=>x.parent===null).length,1);const body=p.parts.find(x=>x.name==="Body"),wing=p.parts.find(x=>x.name==="Left wing");assert.deepEqual(body.members,["a","b"]);assert.equal(wing.parent,body.id);assert.ok(p.parts.find(x=>x.members.includes("d")).members.includes("e"));assert.equal(p.parts.find(x=>x.members.includes("f")).name,"Protected mark");assert.deepEqual(validateGeometryProductionPlan(p,source),p);
});
test("provider geometry plan refuses loss, duplicate IDs, protected merges, cycles, unbounded procedures and unconsented previews",()=>{
 const p=localGeometryProductionPlan(source),next=()=>structuredClone(p);
 let a=next();a.parts.pop();assert.throws(()=>validateGeometryProductionPlan(a,source),/incomplete/);
 a=next();a.parts[1].members.push("a");assert.throws(()=>validateGeometryProductionPlan(a,source),/assigned once/);
 a=next();a.parts[0].name="Changed";assert.throws(()=>validateGeometryProductionPlan(a,source),/name/);
 a=next();a.parts[0].parent=a.parts[1].id;assert.throws(()=>validateGeometryProductionPlan(a,source),/root|Cyclic/);
 a=next();a.parts[0].depthScale=40;assert.throws(()=>validateGeometryProductionPlan(a,source),/Invalid procedural/);
 assert.throws(()=>buildGeometryPlanRequest({...source,image:"data:image/jpeg;base64,abc="}),/consent/);
 assert.throws(()=>buildGeometryPlanRequest({...source,metadataConsent:false}),/consent/);const request=buildGeometryPlanRequest(source);assert.equal(request.store,false);assert.equal(request.input[1].content.length,1);const raw={status:"completed",output:[{type:"message",content:[{type:"output_text",text:JSON.stringify(p)}]}]};assert.deepEqual(readGeometryPlanResponse(raw,source),p);
});
test("saved plan report is bound to the complete executed assembly and remains inert across a Motion envelope",()=>{
 const p=localGeometryProductionPlan(source),recipe={version:2,parts:p.parts.map((g,i)=>({id:"mesh-"+i,label:g.name,recipe:{family:"artwork-inflated-volume"}}))};
 const report={format:"inklith.geometry-production-report",version:1,origin:"local semantic evidence",summary:p.summary,visibleLayers:source.layers.length,hiddenRegions:2,sourceRetention:.98,frontProjection:{recall:.92,iou:.88,precision:.96},refinedGroups:[],parts:p.parts.map((g,i)=>({...g,produced:[{id:"mesh-"+i,label:g.name,family:"artwork-inflated-volume"}]})),recovery:[],unresolved:[]};
 assert.deepEqual(validateGeometryProductionReport(report,recipe),report);assert.deepEqual(validateGeometryProductionReport(report,{version:1,format:"inklith.geometry-motion",recipe,animation:{}}),report);
 for(const modify of [r=>r.parts[0].produced.pop(),r=>r.parts[0].produced[0].label="Wrong mesh",r=>r.parts[0].members.push(r.parts[1].members[0]),r=>r.parts[0].produced[0].family="sphere",r=>r.frontProjection.recall=5,r=>r.unresolved.push({sourceId:"a",label:"a",rejected:0,code:"arbitrary"}),r=>r.image="private-data"]){const copy=structuredClone(report);modify(copy);assert.throws(()=>validateGeometryProductionReport(copy,recipe),/mismatched/);}
 const changed=structuredClone(recipe);changed.parts[0].label="Edited";assert.throws(()=>validateGeometryProductionReport(report,changed),/mismatched/);
});
