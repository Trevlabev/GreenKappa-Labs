import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {readProposal} from "../worker/worker.mjs";
import {hasEmbeddedRaster} from "../raster-paint.mjs";
import {constructionProgress} from "../finish-presets.mjs";
const app=readFileSync(new URL("../app.mjs",import.meta.url),"utf8");
const handler=app.slice(app.indexOf('$("ai-submit").onclick=async()=>{'),app.indexOf('$("ai-apply").onclick='));
function harness({mode="create",include=false,svg="x".repeat(190000),previewError=false,reference=false,providerError=false}={}){
 const elements=new Map(),$=id=>{if(!elements.has(id))elements.set(id,{value:"",checked:false,hidden:true,textContent:"",disabled:false});return elements.get(id);};
 $("ai-mode").value=mode;$("ai-prompt").value="New design";$("ai-include-canvas").checked=include;$("ai-reference").checked=reference;$("reference").hidden=!reference;$("reference").complete=true;
 const events={requests:[],messages:[],previews:0,busy:[],disposed:0};
 const run=new Function("$","events","input","hasEmbeddedRaster","constructionProgress",`
 let state={id:"vf-test",version:1,name:"Original",svg:input.svg,effects:{}},selected=null,blank='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"/>',aiMaster,aiFinished,aiFinishNote,aiFinishRequest,aiLocalAssets,aiBase,aiScope,aiOriginalPrompt,aiPortfolio,aiCandidate,reviewView;
 let directorGallery=[],directorGalleryIndex=-1,aiConstructionStages=[];const syncConstructionReview=()=>{};const syncCandidateGallery=()=>{},captureDirectorCandidate=()=>({}),restoreDirectorCandidate=()=>{};
 const window={innerWidth:390},documentBudget=s=>({ai:s.svg.length<=180000}),budgetMessage=()=>"Artwork exceeds AI limit",aiMessage=m=>events.messages.push(m),setBusy=b=>events.busy.push(b),clearAI=()=>{},readAIFinish=()=>({finish:"none",finishRenderer:"ai",artDirection:""}),composeBrief=p=>p,hasBakedTreatment=()=>false,materialAssetSettings=()=>({}),pixelAssetSettings=()=>({}),scenePreview=async()=>{events.previews++;if(input.previewError)throw Error("Canvas preview failed");return "data:image/jpeg;base64,AAAA";},jpegPreview=()=>"data:image/jpeg;base64,BBBB",parse=x=>x,regions=()=>[],aiSignal=()=>({signal:{},dispose:()=>events.disposed++}),api=async(path,options)=>{events.requests.push(JSON.parse(options.body));if(input.providerError)throw Error("API provider unavailable");return {proposal:{summary:"Created",svg:"<svg/>",operations:[]}};},candidateFromProposal=(p,b)=>({...b,svg:p.svg}),renderAIFinish=async()=>({finished:null,note:""}),showAICandidateView=()=>{aiCandidate=aiMaster;};
 ${handler}
 return async()=>{await $("ai-submit").onclick();return {state,events};};`)($,events,{svg,previewError,providerError},hasEmbeddedRaster,constructionProgress);return run;
}
test("mobile Create ignores oversized artwork and failed canvas previews unless explicitly included",async()=>{const {state,events}=await harness({previewError:true})();assert.equal(events.requests.length,1);assert.equal(events.previews,0);assert.equal(events.requests[0].mode,"create");assert.equal(events.requests[0].images.length,0);assert.equal(events.requests[0].context,"");assert.ok(events.requests[0].svg.length<100);assert.equal(state.svg.length,190000);assert.deepEqual(events.busy,[true,false]);assert.match(events.messages.at(-1),/Proposal ready/);assert.equal(events.disposed,1);});
test("Create can include a separately loaded reference without rasterizing current artwork",async()=>{const {events}=await harness({reference:true})();assert.equal(events.requests.length,1);assert.deepEqual(events.requests[0].images,["data:image/jpeg;base64,BBBB"]);assert.equal(events.previews,0);});
test("explicit source artwork and revision retain size checks before paid submission",async()=>{for(const options of [{include:true},{mode:"edit"}]){const {events}=await harness(options)();assert.equal(events.requests.length,0);assert.match(events.messages.at(-1),/No paid request sent/);}});
test("preview and provider failures restore controls and distinguish pre-request failure",async()=>{const x=await harness({svg:"<svg/>",include:true,previewError:true})();assert.equal(x.events.requests.length,0);assert.match(x.events.messages.at(-1),/No paid request sent/);assert.deepEqual(x.events.busy,[true,false]);const y=await harness({providerError:true})();assert.equal(y.events.requests.length,1);assert.match(y.events.messages.at(-1),/API provider unavailable/);assert.deepEqual(y.events.busy,[true,false]);assert.equal(y.events.disposed,1);});
test("incomplete model output is diagnosed without returning raw provider payload",()=>{assert.throws(()=>readProposal({status:"incomplete",incomplete_details:{reason:"max_output_tokens"}},{mode:"create"}),/output limit/);assert.throws(()=>readProposal({status:"incomplete",incomplete_details:{reason:"content_filter"}},{mode:"create"}),/content filtering/);});

test("hybrid artwork remains local and blocks paid Director requests",async()=>{for(const options of [{mode:"create",include:true},{mode:"edit"}]){const {events}=await harness({...options,svg:'<svg><image data-vf-raster="paint"/></svg>'})();assert.equal(events.requests.length,0);assert.match(events.messages.at(-1),/local-only/);}});

test("independent Create from hybrid artwork excludes source pixels",async()=>{const {events}=await harness({svg:'<svg><image data-vf-raster="paint"/></svg>'})();assert.equal(events.requests.length,1);assert.equal(events.requests[0].images.length,0);assert.doesNotMatch(events.requests[0].svg,/<image/);});
