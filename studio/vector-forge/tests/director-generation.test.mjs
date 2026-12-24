import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {readProposal} from "../worker/worker.mjs";
import {hasEmbeddedRaster} from "../raster-paint.mjs";
import {constructionProgress} from "../finish-presets.mjs";
const app=readFileSync(new URL("../app.mjs",import.meta.url),"utf8");
const handler=app.slice(app.indexOf('$("ai-submit").onclick=async()=>{'),app.indexOf('$("ai-apply").onclick='));
function harness({mode="create",include=false,svg="x".repeat(190000),previewError=false,reference=false,providerError=false,advanced=false,engine="vector",plan="Approved composition",changePlanDuringRequest=false,intent="general",imageConsent=false,changeReferenceDuringPreview=false,duplicateSubmit=false,imageImportError=false,unavailable=false}={}){
 const elements=new Map(),$=id=>{if(!elements.has(id))elements.set(id,{value:"",checked:false,hidden:true,textContent:"",disabled:false});return elements.get(id);};
 $("ai-mode").value=mode;$("ai-workflow").value=advanced?"advanced":"simple";$("ai-engine").value=engine;$("ai-plan-text").value=plan;$("ai-prompt").value="New design";$("ai-include-canvas").checked=include;$("ai-reference").checked=reference;$("reference").hidden=!reference;$("reference").complete=true;$("reference").src="blob:original";$("ai-design-intent").value=intent;$("ai-image-allow-inputs").checked=imageConsent;
 const events={requests:[],messages:[],previews:0,busy:[],disposed:0};
 const run=new Function("$","events","input","hasEmbeddedRaster","constructionProgress",`
 let state={id:"vf-test",version:1,name:"Original",svg:input.svg,effects:{}},selected=null,blank='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"/>',aiMaster,aiFinished,aiFinishNote,aiFinishRequest,aiLocalAssets,aiBase,aiScope,aiOriginalPrompt,aiPortfolio,aiCandidate,reviewView,aiAudit=null,aiRawImage=null;
 let directorGallery=[],directorGalleryIndex=-1,aiConstructionStages=[],directorBusy=false;const syncConstructionReview=()=>{};const syncCandidateGallery=()=>{},captureDirectorCandidate=()=>({}),restoreDirectorCandidate=()=>{};
 let approvedDirectorPlan={key:"brief",text:input.plan};const directorPlanKey=()=>"brief",approvedPlanPrompt=(brief,plan)=>brief+" | "+plan;
 const imageNativeCandidate=async()=>{if(input.imageImportError)throw Error("Invalid generated image.");return {master:{...state,svg:"<svg/>"},dimensions:"2 × 2"};},providerPNG=image=>new Blob([image]);
 const document={body:{classList:{contains:()=>input.unavailable},dataset:{directorUnavailable:String(input.unavailable)}}};
 const window={innerWidth:390},documentBudget=s=>({ai:s.svg.length<=180000}),budgetMessage=()=>"Artwork exceeds AI limit",aiMessage=m=>events.messages.push(m),setBusy=b=>{directorBusy=b;events.busy.push(b);},clearAI=()=>{},readAIFinish=()=>({finish:"none",finishRenderer:"ai",artDirection:"",designIntent:$("ai-design-intent").value}),composeBrief=p=>p,hasBakedTreatment=()=>false,materialAssetSettings=()=>({}),pixelAssetSettings=()=>({}),scenePreview=async()=>{events.previews++;if(input.previewError)throw Error("Canvas preview failed");if(input.changeReferenceDuringPreview)$("reference").src="blob:changed";return "data:image/jpeg;base64,AAAA";},jpegPreview=()=>"data:image/jpeg;base64,BBBB",directorRegionContext=()=>JSON.stringify({registryVersion:1,regions:[]}),parse=x=>x,regions=()=>[],aiSignal=()=>({signal:{},dispose:()=>events.disposed++}),api=async(path,options)=>{events.requests.push(JSON.parse(options.body));if(input.providerError)throw Error("API provider unavailable");if(input.changePlanDuringRequest)approvedDirectorPlan={key:"brief",text:"Unsaved change"};if(path==="/api/ai/image")return {image:"mock PNG",width:2,height:2};return {proposal:{summary:"Created",svg:"<svg/>",operations:[]}};},candidateFromProposal=(p,b)=>({...b,svg:p.svg}),assertVisibleVectorCandidate=async()=>{},renderAIFinish=async()=>({finished:null,note:""}),showAICandidateView=()=>{aiCandidate=aiMaster;};
 ${handler}
 return async()=>{const first=$("ai-submit").onclick();if(input.duplicateSubmit)await Promise.all([first,$("ai-submit").onclick()]);else await first;return {state,events,aiAudit};};`)($,events,{svg,previewError,providerError,plan,changePlanDuringRequest,changeReferenceDuringPreview,duplicateSubmit,imageImportError,unavailable},hasEmbeddedRaster,constructionProgress);return run;
}
test("mobile Create ignores oversized artwork and failed canvas previews unless explicitly included",async()=>{const {state,events}=await harness({previewError:true})();assert.equal(events.requests.length,1);assert.equal(events.previews,0);assert.equal(events.requests[0].mode,"create");assert.equal(events.requests[0].images.length,0);assert.equal(events.requests[0].context,"");assert.ok(events.requests[0].svg.length<100);assert.equal(state.svg.length,190000);assert.deepEqual(events.busy,[true,false]);assert.match(events.messages.at(-1),/Proposal ready/);assert.equal(events.disposed,1);});
test("Create can include a separately loaded reference without rasterizing current artwork",async()=>{const {events}=await harness({reference:true})();assert.equal(events.requests.length,1);assert.deepEqual(events.requests[0].images,["data:image/jpeg;base64,BBBB"]);assert.equal(events.previews,0);});
test("explicit source artwork and revision retain size checks before paid submission",async()=>{for(const options of [{include:true},{mode:"edit"}]){const {events}=await harness(options)();assert.equal(events.requests.length,0);assert.match(events.messages.at(-1),/No paid request sent/);}});
test("preview and provider failures restore controls and distinguish pre-request failure",async()=>{const x=await harness({svg:"<svg/>",include:true,previewError:true})();assert.equal(x.events.requests.length,0);assert.match(x.events.messages.at(-1),/No paid request sent/);assert.deepEqual(x.events.busy,[true,false]);const y=await harness({providerError:true})();assert.equal(y.events.requests.length,1);assert.match(y.events.messages.at(-1),/API provider unavailable/);assert.deepEqual(y.events.busy,[true,false]);assert.equal(y.events.disposed,1);});
test("incomplete model output is diagnosed without returning raw provider payload",()=>{assert.throws(()=>readProposal({status:"incomplete",incomplete_details:{reason:"max_output_tokens"}},{mode:"create"}),/output limit/);assert.throws(()=>readProposal({status:"incomplete",incomplete_details:{reason:"content_filter"}},{mode:"create"}),/content filtering/);});

test("hybrid artwork remains local and blocks paid Director requests",async()=>{for(const options of [{mode:"create",include:true},{mode:"edit"}]){const {events}=await harness({...options,svg:'<svg><image data-vf-raster="paint"/></svg>'})();assert.equal(events.requests.length,0);assert.match(events.messages.at(-1),/local-only/);}});

test("independent Create from hybrid artwork excludes source pixels",async()=>{const {events}=await harness({svg:'<svg><image data-vf-raster="paint"/></svg>'})();assert.equal(events.requests.length,1);assert.equal(events.requests[0].images.length,0);assert.doesNotMatch(events.requests[0].svg,/<image/);});

test("Simple Create audit omits a previously approved plan that was not sent",async()=>{const {events,aiAudit}=await harness()();assert.equal(events.requests[0].prompt,"New design");assert.equal(aiAudit.plan,"");});
test("advanced vector and image Create audits retain the approved plan actually sent",async()=>{for(const engine of ["vector","image"]){const {events,aiAudit}=await harness({advanced:true,engine,changePlanDuringRequest:true})();assert.equal(events.requests.length,1);assert.equal(events.requests[0].prompt,"New design | Approved composition");assert.equal(aiAudit.engine,engine);assert.equal(aiAudit.plan,"Approved composition");}});

test("Simple image Create works without plan and keeps design intent, explicit reference consent and single request",async()=>{
 const blocked=await harness({engine:"image",reference:true})();assert.equal(blocked.events.requests.length,0);assert.match(blocked.events.messages.at(-1),/Explicitly allow/);
 const x=await harness({engine:"image",reference:true,imageConsent:true,duplicateSubmit:true})();
 assert.equal(x.events.requests.length,1);assert.equal(x.events.requests[0].designIntent,"general");assert.deepEqual(x.events.requests[0].inputs,[{role:"reference",image:"data:image/jpeg;base64,BBBB"}]);assert.equal(x.events.previews,0);assert.equal(x.aiAudit.plan,"");assert.equal(x.aiAudit.designIntent,"general");assert.deepEqual(x.events.busy,[true,false]);assert.equal(x.state.svg.length,190000);
});
test("vector Create captures reference identity before async preview and refuses a changed reference",async()=>{
 const x=await harness({svg:"<svg/>",include:true,reference:true,changeReferenceDuringPreview:true})();
 assert.equal(x.events.requests.length,0);assert.equal(x.events.previews,1);assert.match(x.events.messages.at(-1),/Reference or permission changed/);assert.match(x.events.messages.at(-1),/Stage: input preparation/);assert.match(x.events.messages.at(-1),/No paid request sent/);assert.deepEqual(x.events.busy,[true,false]);
});
test("duplicate vector submission remains guarded and selected design intent reaches audit",async()=>{
 const x=await harness({intent:"tattoo",duplicateSubmit:true})();
 assert.equal(x.events.requests.length,1);assert.equal(x.events.requests[0].designIntent,"tattoo");assert.equal(x.aiAudit.designIntent,"tattoo");assert.deepEqual(x.events.busy,[true,false]);
});
test("generation diagnostics distinguish image provider failure from local import failure",async()=>{
 const service=await harness({engine:"image",providerError:true})();assert.equal(service.events.requests.length,1);assert.match(service.events.messages.at(-1),/Stage: image service/);assert.match(service.events.messages.at(-1),/No automatic retry/);assert.deepEqual(service.events.busy,[true,false]);
 const imported=await harness({engine:"image",imageImportError:true})();assert.equal(imported.events.requests.length,1);assert.match(imported.events.messages.at(-1),/Stage: image decoding and candidate import/);assert.match(imported.events.messages.at(-1),/No automatic retry/);assert.deepEqual(imported.events.busy,[true,false]);assert.equal(imported.state.svg.length,190000);
});

test("contextual Director unavailable state refuses request before preview or provider action",async()=>{const {events}=await harness({unavailable:true})();assert.equal(events.requests.length,0);assert.equal(events.previews,0);assert.match(events.messages.at(-1),/No paid request sent/);});
