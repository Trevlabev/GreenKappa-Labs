import test from "node:test";
import assert from "node:assert/strict";
import {webcrypto} from "node:crypto";
import {authorize,validateInput,validateProposal,buildRequest,readProposal,StudioQuota} from "./worker.mjs";
const base={mode:"edit",prompt:"Recolor red iris",svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"/>',context:"{}",selected:"vf-red-iris",selectedOnly:true,images:[]};
const op={action:"fill",target:"vf-red-iris",label:"",text:"",colors:["#ff3355"],numbers:[]};
const p={summary:"Red iris recolored.",svg:"",operations:[op]};
test("strict request boundaries",()=>{assert.deepEqual(validateInput(base),base);assert.throws(()=>validateInput({...base,prompt:""}));assert.throws(()=>validateInput({...base,images:["https://example.com/image.jpg"]}));assert.throws(()=>validateInput({...base,svg:"a".repeat(180001)}));assert.throws(()=>validateInput({...base,selected:""}));});
test("edit proposal scope, paint and mode",()=>{assert.equal(validateProposal(p,base),p);assert.throws(()=>validateProposal({...p,operations:[{...op,target:"vf-green"}]},base));assert.throws(()=>validateProposal({...p,operations:[{...op,colors:["url(https://example.com)"]}]},base));assert.throws(()=>validateProposal({...p,svg:"<svg/>"},base));assert.throws(()=>validateProposal(p,{...base,mode:"critique"}));});
test("structured API request with bounded output",()=>{const r=buildRequest(base,{});assert.equal(r.model,"gpt-6.2-sol");assert.equal(r.store,false);assert.equal(r.text.format.strict,true);assert.equal(r.max_output_tokens,6500);assert.equal(buildRequest({...base,mode:"create"},{}).max_output_tokens,14000);assert.equal(buildRequest({...base,mode:"critique"},{}).max_output_tokens,2500);});
test("no model partial or refusal is applied",()=>{const response={status:"completed",output:[{type:"message",content:[{type:"output_text",text:JSON.stringify(p)}]}]};assert.deepEqual(readProposal(response,base),p);assert.throws(()=>readProposal({...response,status:"incomplete"},base));assert.throws(()=>readProposal({status:"completed",output:[{type:"message",content:[{type:"refusal",refusal:"No."}]}]},base));});
test("auth fails closed, verifies signature, issuer, audience and allowlist",async()=>{
 const env={ACCESS_ISSUER:"https://studio-test.cloudflareaccess.com",ACCESS_AUD:"audience-test",STUDIO_EMAILS:"artist@example.test"};
 const keys=await webcrypto.subtle.generateKey({name:"RSASSA-PKCS1-v1_5",modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:"SHA-256"},true,["sign","verify"]);
 const jwk={...await webcrypto.subtle.exportKey("jwk",keys.publicKey),kid:"test-key",alg:"RS256"};
 const fetcher=async()=>new Response(JSON.stringify({keys:[jwk]}),{headers:{"Content-Type":"application/json"}});
 const enc=x=>Buffer.from(JSON.stringify(x)).toString("base64url"),ts=Math.floor(Date.now()/1000);
 async function token(changes={}){const h=enc({alg:"RS256",kid:"test-key"}),c=enc({iss:env.ACCESS_ISSUER,aud:[env.ACCESS_AUD],email:"artist@example.test",sub:"artist",exp:ts+300,iat:ts,...changes});const signature=Buffer.from(await webcrypto.subtle.sign("RSASSA-PKCS1-v1_5",keys.privateKey,Buffer.from(h+"."+c))).toString("base64url");return h+"."+c+"."+signature;}
 const req=t=>new Request("https://studio.example.test/api/ai/status",{headers:t?{"Cf-Access-Jwt-Assertion":t}:{}});
 assert.equal(await authorize(req(),env,fetcher),null);assert.equal(await authorize(req(await token()),{},fetcher),null);
 const valid=await token();assert.deepEqual(await authorize(req(valid),env,fetcher),{email:"artist@example.test",sub:"artist"});
 assert.equal(await authorize(req(await token({email:"other@example.test"})),env,fetcher),null);assert.equal(await authorize(req(await token({aud:["other"]})),env,fetcher),null);assert.equal(await authorize(req(await token({exp:ts-1})),env,fetcher),null);
 const bits=valid.split(".");bits[1]=enc({iss:env.ACCESS_ISSUER,aud:[env.ACCESS_AUD],email:"artist@example.test",sub:"forged",exp:ts+300});assert.equal(await authorize(req(bits.join(".")),env,fetcher),null);
});
test("quota refuses requests after allowance",async()=>{const values=new Map();const tx={get:async k=>values.get(k),put:async(k,v)=>values.set(k,v)};const quota=new StudioQuota({storage:{transaction:fn=>fn(tx)}},{DAILY_REQUEST_LIMIT:"2"});const req=new Request("https://quota.internal/",{method:"POST"});assert.deepEqual(await (await quota.fetch(req)).json(),{allowed:true,remaining:1});assert.deepEqual(await (await quota.fetch(req)).json(),{allowed:true,remaining:0});assert.equal((await quota.fetch(req)).status,429);});
