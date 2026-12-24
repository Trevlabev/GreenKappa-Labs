import test from "node:test";
import assert from "node:assert/strict";
import worker,{authorize,validateInput,validateProposal,buildRequest,readProposal,StudioQuota,proposalTimeoutMs,proposalOutputTokens} from "./worker.mjs";
const base={mode:"edit",prompt:"Recolor red iris",svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"/>',context:"{}",selected:"vf-red-iris",selectedOnly:true,images:[]};
const op={action:"fill",target:"vf-red-iris",label:"",text:"",colors:["#ff3355"],numbers:[]};
const p={summary:"Red iris recolored.",svg:"",operations:[op]};
test("strict request boundaries",()=>{assert.deepEqual(validateInput(base),{finish:"none",finishRenderer:"ai",...base});assert.throws(()=>validateInput({...base,prompt:""}));assert.throws(()=>validateInput({...base,images:["https://example.com/image.jpg"]}));assert.throws(()=>validateInput({...base,svg:"a".repeat(180001)}));assert.throws(()=>validateInput({...base,selected:""}));});
test("edit proposal scope, paint and mode",()=>{assert.equal(validateProposal(p,base),p);assert.throws(()=>validateProposal({...p,operations:[{...op,target:"vf-green"}]},base));assert.throws(()=>validateProposal({...p,operations:[{...op,colors:["url(https://example.com)"]}]},base));assert.throws(()=>validateProposal({...p,svg:"<svg/>"},base));assert.throws(()=>validateProposal(p,{...base,mode:"critique"}));});
test("structured API request with bounded output",()=>{const r=buildRequest(base,{});assert.equal(r.model,"gpt-6.2-sol");assert.equal(r.store,false);assert.equal(r.text.format.strict,true);assert.equal(r.max_output_tokens,16000);assert.equal(buildRequest({...base,mode:"create"},{}).max_output_tokens,32000);assert.equal(buildRequest({...base,mode:"critique"},{}).max_output_tokens,2500);});
test("no model partial or refusal is applied",()=>{const response={status:"completed",output:[{type:"message",content:[{type:"output_text",text:JSON.stringify(p)}]}]};assert.deepEqual(readProposal(response,base),p);assert.throws(()=>readProposal({...response,status:"incomplete"},base));assert.throws(()=>readProposal({status:"completed",output:[{type:"message",content:[{type:"refusal",refusal:"No."}]}]},base));});
test("password auth, same-origin login, expiry generation, logout and protected routes",async()=>{
 const env={STUDIO_OWNER_PASSWORD:"test-only-owner-strong-phrase",STUDIO_ARTIST_PASSWORD:"test-only-artist-strong-phrase"};
 const values=new Map(),tx={get:async k=>values.get(k),put:async(k,v)=>values.set(k,structuredClone(v))};
 const auth=new StudioQuota({storage:{...tx,transaction:fn=>fn(tx)}},env);
 env.QUOTA={idFromName:s=>s,get:()=>({fetch:(url,init)=>auth.fetch(new Request(url,init))})};
 env.ASSETS={fetch:async()=>new Response("private runtime asset")};
 const site="https://studio.example.test";
 const get=(path,cookie)=>new Request(site+path,{headers:cookie?{cookie}:{}});
 const post=(path,data,origin=site,cookie="",siteHeader="same-origin")=>new Request(site+path,{method:"POST",headers:{...(origin===undefined?{}:{origin}),cookie,"Sec-Fetch-Site":siteHeader,"Content-Type":"application/x-www-form-urlencoded","CF-Connecting-IP":"192.0.2.1"},body:new URLSearchParams(data)});
 async function signIn(data,origin=site,siteHeader="same-origin"){
  const page=await worker.fetch(get("/login"),env);
  assert.equal(page.status,200);
  const csrf=(await page.text()).match(/name="csrf" value="([0-9a-f]{64})"/)[1];
  const cookie=page.headers.get("set-cookie").split(";")[0];
  assert.equal(cookie,"__Host-vf_login="+csrf);
  return worker.fetch(post("/auth/login",{...data,csrf},origin,cookie,siteHeader),env);
 }
 // Multiple desktop tabs must keep the same valid challenge; cross-site POST must not replace it.
 const first=await worker.fetch(get("/login"),env);
 const firstCookie=first.headers.get("set-cookie").split(";")[0];
 const firstCsrf=(await first.text()).match(/name="csrf" value="([0-9a-f]{64})"/)[1];
 assert.match(first.headers.get("set-cookie"),/Secure; HttpOnly; SameSite=Lax; Max-Age=1800/);
 const second=await worker.fetch(get("/login",firstCookie),env);
 assert.equal(second.headers.get("set-cookie").split(";")[0],firstCookie);
 assert.equal((await second.text()).match(/name="csrf" value="([0-9a-f]{64})"/)[1],firstCsrf);
 assert.equal((await worker.fetch(get("/auth/login"),env)).headers.get("location"),"/login");
 const fields={role:"owner",password:env.STUDIO_OWNER_PASSWORD,csrf:firstCsrf};
 const blocked=await worker.fetch(post("/auth/login",fields,"https://other.example.test",firstCookie,"cross-site"),env);
 assert.equal(blocked.status,403);
 assert.equal(blocked.headers.get("set-cookie"),null);
 const missing=await worker.fetch(post("/auth/login",fields,site,""),env);
 assert.equal(missing.status,403);assert.match(await missing.text(),/cookie missing, expired or invalid/);
 const stale=await worker.fetch(post("/auth/login",{...fields,csrf:"0".repeat(64)},site,firstCookie),env);
 assert.equal(stale.status,403);assert.match(await stale.text(),/form is stale/);
 assert.equal(stale.headers.get("set-cookie").split(";")[0],firstCookie);
 const duplicate=await worker.fetch(post("/auth/login",fields,site,firstCookie+"; "+firstCookie),env);
 assert.equal(duplicate.status,403);
 assert.equal(values.has("attempts"),false,"Rejected challenges must not reserve password attempts");
 const fromFirst=await worker.fetch(post("/auth/login",fields,site,firstCookie),env);
 assert.equal(fromFirst.status,303);
 assert.match(fromFirst.headers.get("set-cookie"),/Secure; HttpOnly; SameSite=Strict/);
 assert.equal((await authorize(get("/",fromFirst.headers.get("set-cookie").split(";")[0]),env)).role,"owner");
 assert.equal(await authorize(get("/"),env),null);
 assert.equal((await worker.fetch(get("/api/library"),env)).status,401);
 assert.equal((await worker.fetch(get("/app.mjs"),env)).headers.get("location"),"/login");
 assert.equal((await worker.fetch(get("/login"),{})).status,503);
 assert.equal((await worker.fetch(get("/login"),{...env,STUDIO_OWNER_PASSWORD:"short"})).status,503);
 assert.equal((await worker.fetch(get("/login"),{...env,STUDIO_OWNER_PASSWORD:"test1234",STUDIO_ARTIST_PASSWORD:"test5678"})).status,200);
 assert.equal((await signIn({role:"owner",password:env.STUDIO_OWNER_PASSWORD},"https://other.example.test")).status,403);
 assert.equal((await signIn({role:"owner",password:env.STUDIO_ARTIST_PASSWORD})).status,401);
 assert.equal((await worker.fetch(post("/auth/login",{role:"owner",password:env.STUDIO_OWNER_PASSWORD,csrf:"a".repeat(64)}),env)).status,403);
 assert.equal((await signIn({role:"owner",password:env.STUDIO_OWNER_PASSWORD},"null","cross-site")).status,403);
 const login=await signIn({role:"artist",password:env.STUDIO_ARTIST_PASSWORD},"null");
 assert.equal(login.status,303);const raw=login.headers.get("set-cookie");assert.match(raw,/Secure; HttpOnly; SameSite=Strict/);
 const cookie=raw.split(";")[0];assert.match(cookie,/^__Host-vf_session=[a-f0-9]{64}$/);
 assert.equal((await authorize(get("/",cookie),env)).role,"artist");
 assert.equal(await authorize(get("/","__Host-vf_session="+"0".repeat(64)),env),null);
 assert.equal(await authorize(get("/",cookie+"; "+cookie),env),null);
 assert.equal((await worker.fetch(get("/app.mjs",cookie),env)).headers.get("cache-control"),"no-store, private");
 // Authenticated production response policy: the HTML meta CSP cannot loosen this header.
 for(const path of ["/motion-assist","/motion-assist.html"]){
  const r=await worker.fetch(get(path,cookie),env),csp=r.headers.get("content-security-policy");
  assert.equal(r.status,200);assert.match(csp,/media-src 'self' blob:;/);assert.match(csp,/connect-src 'self' blob:;/);
  assert.match(csp,/script-src 'self';/);assert.match(csp,/frame-ancestors 'none';/);
  assert.equal((await worker.fetch(get(path),env)).headers.get("location"),"/login");
 }
 for(const path of ["/","/app.mjs","/login"]){const csp=(await worker.fetch(get(path,cookie),env)).headers.get("content-security-policy");assert.ok(csp);assert.doesNotMatch(csp,/media-src[^;]*blob:|connect-src[^;]*blob:/);}

 assert.deepEqual(await (await worker.fetch(get("/api/session",cookie),env)).json(),{role:"artist"});
 const motionPost=(origin=site,sessionCookie=cookie,body={})=>new Request(site+"/api/ai/motion",{method:"POST",headers:{origin,cookie:sessionCookie,"Content-Type":"application/json"},body:JSON.stringify(body)});
 assert.equal((await worker.fetch(motionPost(site,""),env)).status,401);
 assert.equal((await worker.fetch(motionPost("https://other.example.test"),env)).status,403);
 assert.equal((await worker.fetch(motionPost(),env)).status,503);
 assert.equal((await worker.fetch(motionPost(),{...env,OPENAI_API_KEY:"test-only-not-a-real-key"})).status,400);
 // New organization route inherits exactly the same authentication/origin and provider configuration gates.
 const organize=(body={},origin=site,sessionCookie=cookie)=>new Request(site+"/api/ai/motion-organize",{method:"POST",headers:{origin,cookie:sessionCookie,"Content-Type":"application/json"},body:JSON.stringify(body)});
 assert.equal((await worker.fetch(organize({},site,""),env)).status,401);
 assert.equal((await worker.fetch(organize({},"https://other.example.test"),env)).status,403);
 assert.equal((await worker.fetch(organize(),env)).status,503);
 const aiEnv={...env,OPENAI_API_KEY:"test-only-not-a-real-key"};
 assert.equal((await worker.fetch(organize(),aiEnv)).status,400);
 const input={durationMs:4000,width:800,height:600,metadataConsent:true,includePreview:false,image:null,objects:[{id:"layer-00001",name:"Emblem",bounds:[0,0,100,100],pose:{x:0,y:0,rotation:0,scaleX:1,scaleY:1,opacity:1},role:"unknown",suggestion:"focal",family:"",policy:"free",visible:true,possibleWhiteField:false,eligible:true}]};
 const response={summary:"Fixture",rows:[{id:"layer-00001",name:"Emblem",role:"focal",family:"Insignia",note:"Name evidence"}],suggestions:[]};const oldFetch=globalThis.fetch;let calls=0;
 try{globalThis.fetch=async(url,opts)=>{calls++;assert.equal(url,"https://api.openai.com/v1/responses");const request=JSON.parse(opts.body);assert.equal(request.store,false);assert.equal(request.text.format.name,"inklith_motion_organization");assert.equal(request.input[1].content.length,1);return new Response(JSON.stringify({status:"completed",model:"mock",output:[{type:"message",content:[{type:"output_text",text:JSON.stringify(response)}]}]}),{headers:{"Content-Type":"application/json"}});};
  assert.equal((await worker.fetch(organize({...input,metadataConsent:false}),aiEnv)).status,400);assert.equal(calls,0);
  const result=await worker.fetch(organize(input),aiEnv);assert.equal(result.status,200);assert.deepEqual((await result.json()).proposal,response);assert.equal(calls,1);
 }finally{globalThis.fetch=oldFetch;}
 const geometry=(body={},origin=site,sessionCookie=cookie)=>new Request(site+"/api/ai/geometry-plan",{method:"POST",headers:{origin,cookie:sessionCookie,"Content-Type":"application/json"},body:JSON.stringify(body)});
 assert.equal((await worker.fetch(geometry({},site,""),env)).status,401);
 assert.equal((await worker.fetch(geometry({},"https://other.example.test"),env)).status,403);
 assert.equal((await worker.fetch(geometry(),env)).status,503);
 const geometryInput={layers:[{id:"atom-1",name:"Emblem",kind:"vector",bounds:[0,0,.5,.5],role:"base",owner:null,ownerName:null,parentOwner:null,locked:false}],proposals:[],metadataConsent:true,includePreview:false,image:null};
 const geometryPlan={summary:"Fixture",parts:[{id:"subject",name:"Emblem",members:["atom-1"],parent:null,procedure:"inflated",depthScale:1,frontShare:.5}]};let geometryCalls=0;
 try{globalThis.fetch=async(url,opts)=>{geometryCalls++;assert.equal(url,"https://api.openai.com/v1/responses");const request=JSON.parse(opts.body);assert.equal(request.store,false);assert.equal(request.text.format.name,"inklith_geometry_production_plan");assert.equal(request.input[1].content.length,1);return new Response(JSON.stringify({status:"completed",model:"mock",output:[{type:"message",content:[{type:"output_text",text:JSON.stringify(geometryPlan)}]}]}),{headers:{"Content-Type":"application/json"}});};
  assert.equal((await worker.fetch(geometry({...geometryInput,metadataConsent:false}),aiEnv)).status,400);assert.equal(geometryCalls,0);
  const result=await worker.fetch(geometry(geometryInput),aiEnv);assert.equal(result.status,200);assert.deepEqual((await result.json()).proposal,geometryPlan);assert.equal(geometryCalls,1);
 }finally{globalThis.fetch=oldFetch;}
 const reimagine=(body={},origin=site,sessionCookie=cookie)=>new Request(site+"/api/ai/geometry-reimagine",{method:"POST",headers:{origin,cookie:sessionCookie,"Content-Type":"application/json"},body:JSON.stringify(body)});
 assert.equal((await worker.fetch(reimagine({},site,""),env)).status,401);
 assert.equal((await worker.fetch(reimagine({},"https://other.example.test"),env)).status,403);
 assert.equal((await worker.fetch(reimagine(),env)).status,503);
 const scene={summary:"A real faceted medallion",parts:[{id:"medallion",label:"Faceted emblem",groupId:"subject",parent:null,kind:"crest",dimensions:[.65,.12,.65],position:[0,0,0],rotation:[90,0,0],pivot:[0,0,0],color:[.1,.3,.4],edgeColor:[.9,.7,.2],detail:.4,path:[],scales:[]}],unresolvedGroups:[]};let reimagineCalls=0,proposal={plan:geometryPlan,scene};
 try{globalThis.fetch=async(url,opts)=>{reimagineCalls++;assert.equal(url,"https://api.openai.com/v1/responses");const request=JSON.parse(opts.body);assert.equal(request.store,false);assert.equal(request.text.format.name,"inklith_semantic_reimagination");assert.equal(request.input[1].content.length,1);return new Response(JSON.stringify({status:"completed",model:"mock",output:[{type:"message",content:[{type:"output_text",text:JSON.stringify(proposal)}]}]}),{headers:{"Content-Type":"application/json"}});};
  assert.equal((await worker.fetch(reimagine({...geometryInput,metadataConsent:false}),aiEnv)).status,400);assert.equal(reimagineCalls,0);
  const result=await worker.fetch(reimagine(geometryInput),aiEnv);assert.equal(result.status,200);assert.deepEqual((await result.json()).proposal,proposal);assert.equal(reimagineCalls,1);
  proposal=structuredClone(proposal);proposal.scene.parts[0].groupId="unknown";assert.equal((await worker.fetch(reimagine(geometryInput),aiEnv)).status,502);assert.equal(reimagineCalls,2);
 }finally{globalThis.fetch=oldFetch;}
 assert.equal(await authorize(get("/",cookie),{...env,STUDIO_OWNER_PASSWORD:"test-only-rotated-owner-password"}),null);
 assert.equal((await worker.fetch(post("/auth/logout",{},"https://other.example.test",cookie),env)).status,403);
 assert.equal((await worker.fetch(post("/auth/logout",{},site,cookie),env)).status,200);
 assert.equal(await authorize(get("/",cookie),env),null);
 const owner=await signIn({role:"owner",password:env.STUDIO_OWNER_PASSWORD});
 assert.equal(owner.status,303);assert.equal((await authorize(get("/",owner.headers.get("set-cookie").split(";")[0]),env)).role,"owner");
});
test("authentication rate limit and session expiration",async()=>{
 const values=new Map(),tx={get:async k=>values.get(k),put:async(k,v)=>values.set(k,structuredClone(v))};const storage={...tx,transaction:fn=>fn(tx)};
 const {authState}=await import("./auth.mjs");
 const call=async (b,now)=> (await authState(new Request("https://auth.internal/auth",{method:"POST",body:JSON.stringify(b)}),storage,now)).json();
 const hash="a".repeat(64),generation="b".repeat(64),ip="c".repeat(64),now=1800000;
 for(let i=0;i<8;i++)assert.equal((await call({action:"reserve",ip},now)).allowed,true);
 assert.equal((await call({action:"reserve",ip},now)).allowed,false);
 assert.equal((await call({action:"reserve",ip},now+900000)).allowed,true);
 await call({action:"issue",hash,generation,role:"owner"},now);
 assert.equal((await call({action:"check",hash,generation},now+1)).role,"owner");
 assert.equal((await call({action:"check",hash,generation},now+43200000)).role,null);
 assert.equal((await call({action:"check",hash,generation:"d".repeat(64)},now)).role,null);
 await call({action:"revoke",hash},now);
 assert.equal((await call({action:"check",hash,generation},now)).role,null);
});
test("daily generation cap is disabled even with a stale configured limit and exhausted counter",async()=>{const values=new Map([["quota",{day:new Date().toISOString().slice(0,10),count:1000}]]);const storage={get:async k=>values.get(k),put:async(k,v)=>values.set(k,v),transaction:async()=>{throw Error("Generation must not read quota storage");}};const quota=new StudioQuota({storage},{DAILY_REQUEST_LIMIT:"2"});for(let i=0;i<105;i++){const response=await quota.fetch(new Request("https://quota.internal/",{method:"POST"}));assert.equal(response.status,200);assert.deepEqual(await response.json(),{allowed:true,remaining:null});}assert.equal(values.get("quota").count,1000);});

test("explicit AI finish presets are validated and sent with bounded direction",()=>{
 const request=validateInput({...base,selectedOnly:false,finish:"embroidered",finishRenderer:"procedural"});
 assert.equal(request.finish,"embroidered");assert.equal(request.finishRenderer,"procedural");
 const built=buildRequest(request,{});
 assert.match(built.input[0].content,/curved satin stitches/);
 assert.match(built.input[0].content,/uncoated, editable color master/);
 const payload=JSON.parse(built.input[1].content[0].text);
 assert.equal(payload.finish,"embroidered");assert.equal(payload.finishRenderer,"procedural");assert.equal(built.store,false);
 assert.throws(()=>validateInput({...base,finish:"unknown"}));
 assert.throws(()=>validateInput({...base,finish:"__proto__"}));
 assert.throws(()=>validateInput({...base,finish:"enamel",finishRenderer:"procedural"}));
 assert.throws(()=>validateInput({...base,selectedOnly:false,mode:"critique",finish:"enamel",finishRenderer:"procedural"}));
 assert.throws(()=>validateInput({...base,selectedOnly:false,finish:"none",finishRenderer:"procedural"}));
 assert.equal(validateInput({...base,finish:"enamel",finishRenderer:"ai"}).finish,"enamel");
 const material={action:"material",target:"vf-red-iris",label:"",text:"satin",colors:[],numbers:[35,4,12,.7,5]};
 assert.throws(()=>validateProposal({...p,operations:[material]},request));
 assert.equal(validateProposal(p,request),p);
});

test("advanced planning is text only and cannot return artwork operations",()=>{const b=validateInput({...base,mode:"plan",svg:"",selected:"",selectedOnly:false,context:"",finish:"chrome",finishRenderer:"ai"});assert.equal(b.mode,"plan");const req=buildRequest(b,{});assert.equal(req.max_output_tokens,2500);assert.match(req.input[0].content,/PLANNING MODE/);assert.equal(validateProposal({summary:"Three approaches",svg:"",operations:[]},b).summary,"Three approaches");assert.throws(()=>validateProposal({...p},b));assert.throws(()=>validateProposal({summary:"Plan",svg:"<svg/>",operations:[]},b));for(const patch of [{svg:"<svg/>"},{selected:"vf-x"},{context:"{}"},{portfolio:true},{finishRenderer:"procedural"},{images:["data:image/jpeg;base64,AAAA"]}])assert.throws(()=>validateInput({...b,...patch}));});

test("public release probe exposes only the fixed public commit, never private assets",async()=>{const commit="a".repeat(40),env={ASSETS:{fetch:async req=>{assert.equal(new URL(req.url).pathname,"/release.json");return new Response(JSON.stringify({commit,private:"not exposed"}));}}};const r=await worker.fetch(new Request("https://studio.example.test/api/release"),env);assert.equal(r.status,200);assert.deepEqual(await r.json(),{commit});assert.equal(r.headers.get("cache-control"),"no-store");const invalid=await worker.fetch(new Request("https://studio.example.test/api/release"),{ASSETS:{fetch:async()=>new Response(JSON.stringify({commit:"not a commit"}))}});assert.equal(invalid.status,503);assert.equal((await worker.fetch(new Request("https://studio.example.test/api/release",{method:"POST"}),env)).status,401);});

test("complex vector construction and revision have independent bounded time budgets",()=>{assert.equal(proposalTimeoutMs("create"),600000);assert.equal(proposalTimeoutMs("edit"),420000);assert.equal(proposalTimeoutMs("plan"),150000);assert.equal(proposalTimeoutMs("critique"),150000);});

test("restored Rebuild mode returns complete native vector proposals without changing protected regions",()=>{
 const b=validateInput({...base,mode:"reconstruct",selectedOnly:false,selected:""});
 const full={summary:"Rebuilt",svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path d="M0 0 L10 0 L10 10 Z" fill="#000000"/></svg>',operations:[]};
 assert.equal(validateProposal(full,b),full);
 assert.throws(()=>validateInput({...b,selectedOnly:true,selected:"vf-region"}));
 assert.throws(()=>validateProposal(full,{...b,selectedOnly:true}));
 assert.throws(()=>validateProposal({...full,svg:"   "},b));
 assert.throws(()=>validateProposal(full,{...b,mode:"edit"}));
 const built=buildRequest(b,{});
 assert.equal(built.max_output_tokens,32000);
 assert.equal(built.reasoning.effort,"medium");
 assert.equal(proposalTimeoutMs("reconstruct"),600000);
 assert.match(built.input[0].content,/Reconstruct: return a complete new self-contained SVG/);
});

test("advanced construction passes are mode-scoped and preserve existing defaults",()=>{
 const create=validateInput({...base,mode:"create",selectedOnly:false,selected:"",stage:"structure"});
 assert.equal(create.stage,"structure");
 assert.match(buildRequest(create,{}).input[0].content,/EXPLICIT CONSTRUCTION PASS: Build a complete/);
 const revision=validateInput({...base,mode:"edit",selectedOnly:false,selected:"",stage:"materials"});
 assert.equal(revision.stage,"materials");
 assert.match(buildRequest(revision,{}).input[0].content,/Differentiate materials/);
 assert.throws(()=>validateInput({...base,mode:"edit",stage:"structure"}));
 assert.throws(()=>validateInput({...revision,selectedOnly:true,selected:"vf-test"}));
 assert.throws(()=>validateInput({...revision,stage:"__proto__"}));
 assert.throws(()=>validateInput({...create,stage:"polish"}));
 assert.equal(validateInput({...base}).stage,undefined);
});

import {validateInput as validateSceneInput,validateProposal as validateSceneProposal,buildRequest as buildSceneRequest} from "./worker.mjs";
test("semantic scope is bounded and enforced at provider boundary",()=>{
 const b=validateSceneInput({mode:"edit",prompt:"Change ceramic color",svg:"<svg/>",context:"",selected:"",selectedOnly:false,images:[],finish:"none",finishRenderer:"ai",componentScope:["vf-a","vf-b"]});
 assert.deepEqual(b.componentScope,["vf-a","vf-b"]);
 const request=buildSceneRequest(b,{});assert.deepEqual(JSON.parse(request.input[1].content[0].text).componentScope,["vf-a","vf-b"]);
 const op={action:"fill",target:"vf-a",text:"",label:"",colors:["#112233"],numbers:[]},proposal={summary:"paint",svg:"",operations:[op]};
 assert.doesNotThrow(()=>validateSceneProposal(proposal,b));assert.throws(()=>validateSceneProposal({...proposal,operations:[{...op,target:"vf-c"}]},b));assert.throws(()=>validateSceneProposal({...proposal,operations:[{...op,action:"delete",colors:[]}]},b));
 assert.throws(()=>validateSceneInput({...b,mode:"create"}));assert.throws(()=>validateSceneInput({...b,componentScope:["vf-a","vf-a"]}));
});

test("detailed artwork has a higher bounded budget, while planning and critique stay unchanged",()=>{for(const [mode,tokens,ms] of [["create",32000,600000],["reconstruct",32000,600000],["edit",16000,420000],["plan",2500,150000],["critique",2500,150000]]){assert.equal(proposalOutputTokens(mode),tokens);assert.equal(proposalTimeoutMs(mode),ms);assert.equal(buildRequest({...base,mode},{}).max_output_tokens,tokens);}assert.throws(()=>readProposal({status:"incomplete",incomplete_details:{reason:"max_output_tokens"}},{mode:"create"}),/output limit.*no automatic paid retry/);});

 test("new artwork contract forbids placeholder-only SVG and distinguishes empty response text",()=>{for(const mode of ["create","reconstruct"])assert.match(buildRequest({...base,mode},{}).input[0].content,/REQUIRED NONEMPTY ARTWORK/);assert.doesNotMatch(buildRequest(base,{}).input[0].content,/REQUIRED NONEMPTY ARTWORK/);assert.throws(()=>readProposal({status:"completed",output:[]},base),/no proposal text/);});

test("Director outlined text replacement uses exact registry IDs and isolated operations",()=>{
 const b={...base,selected:"",selectedOnly:false,context:JSON.stringify({registryVersion:1,complete:true,regions:[{id:"vf-glyph-a"},{id:"vf-glyph-b"},{id:"vf-logo"}]})};
 const a={action:"replace_text",target:"vf-glyph-a",label:"",text:"is slow AF today.",colors:["#000000"],numbers:[]};
 const d={action:"delete",target:"vf-glyph-b",label:"",text:"",colors:[],numbers:[]};
 const candidate={summary:"Replace lettering only",svg:"",operations:[a,d]};
 assert.equal(validateProposal(candidate,b),candidate);
 assert.throws(()=>validateProposal({...candidate,operations:[{...a,target:"vf-invented"},d]},b),/unknown or noneditable/);
 assert.throws(()=>validateProposal({...candidate,operations:[a,{...d,target:a.target}]},b));
 assert.throws(()=>validateProposal({...candidate,operations:[a,{...op,target:"vf-logo"}]},b));
 assert.throws(()=>validateProposal({...candidate,operations:[{...a,text:"\n"},d]},b));
 assert.throws(()=>validateProposal(candidate,{...b,selectedOnly:true,selected:a.target}));
 assert.throws(()=>validateProposal({...candidate,operations:[d,{...op,target:d.target}]},b));
 assert.match(buildRequest(b,{}).input[0].content,/verbatim/);
});

import {validateImageInput as validateIntentImageInput,imageProviderRequest as intentImageProviderRequest} from "./worker.mjs";

// General-purpose routing retains the legacy explicit tattoo contract, and rejects unknown intent.
test("general vector creation uses medium-aware direction and retains strict SVG constraints",()=>{
 const b=validateInput({...base,mode:"create",selected:"",selectedOnly:false,designIntent:"general"});
 const req=buildRequest(b,{}),direction=req.input[0].content;
 assert.equal(b.designIntent,"general");assert.match(direction,/cards, posters, interfaces/);assert.match(direction,/exact supplied wording/);assert.match(direction,/no CSS, images, filters, text elements/);assert.doesNotMatch(direction,/Develop original, expressive New School tattoo art/);
 assert.match(buildRequest({...b,designIntent:"tattoo"},{}).input[0].content,/New School tattoo art/);
 assert.throws(()=>validateInput({...b,designIntent:"unknown"}),/Invalid design intent/);
});
test("general image creation and edits avoid mandatory tattoo styling",()=>{
 const b=validateIntentImageInput({prompt:"Create a label with the exact wording TEST PANEL",finish:"none",aspect:"portrait",background:"opaque",designIntent:"general"});
 const r=intentImageProviderRequest(b,{});assert.match(r.prompt,/exact supplied wording/);assert.match(r.prompt,/TEST PANEL/);assert.doesNotMatch(r.prompt,/Create an original artist-directed New School tattoo illustration/);assert.equal(r.size,"1024x1536");
 assert.match(intentImageProviderRequest({...b,designIntent:"tattoo"},{}).prompt,/New School tattoo illustration/);assert.throws(()=>validateIntentImageInput({...b,designIntent:"unknown"}),/Invalid design intent/);
});
