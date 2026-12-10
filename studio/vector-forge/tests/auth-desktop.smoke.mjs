// Real Chromium cookie acceptance over local HTTPS; never use real studio credentials.
import assert from "node:assert/strict";
import {mkdtempSync,readFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {execFileSync} from "node:child_process";
import {createServer} from "node:https";
import {chromium} from "playwright";
import {authRoute,authState,authorize} from "../worker/auth.mjs";
const tmp=mkdtempSync(join(tmpdir(),"inklith-auth-"));let server,browser;
try{
 execFileSync("openssl",["req","-x509","-newkey","rsa:2048","-nodes","-days","1","-subj","/CN=localhost","-keyout",join(tmp,"key.pem"),"-out",join(tmp,"cert.pem")],{stdio:"ignore"});
 const env={STUDIO_OWNER_PASSWORD:"fixture-owner-only-123",STUDIO_ARTIST_PASSWORD:"fixture-artist-only-456"};
 const values=new Map(),tx={get:async k=>values.get(k),put:async(k,v)=>values.set(k,structuredClone(v))};
 const storage={...tx,transaction:fn=>fn(tx)};
 env.QUOTA={idFromName:s=>s,get:()=>({fetch:(url,init)=>authState(new Request(url,init),storage)})};
 server=createServer({key:readFileSync(join(tmp,"key.pem")),cert:readFileSync(join(tmp,"cert.pem"))},async(req,res)=>{
  try{
   const chunks=[];for await(const chunk of req)chunks.push(chunk);
   const request=new Request("https://localhost:"+server.address().port+req.url,{method:req.method,headers:req.headers,...(["GET","HEAD"].includes(req.method)?{}:{body:Buffer.concat(chunks)})});
   const reply=await authRoute(request,env)||new Response(await authorize(request,env)?"Authenticated fixture":"Not authenticated",{status:200});
   res.statusCode=reply.status;
   for(const [k,v] of reply.headers)if(k!=="set-cookie")res.setHeader(k,v);
   const cookies=reply.headers.getSetCookie();if(cookies.length)res.setHeader("Set-Cookie",cookies);
   res.end(Buffer.from(await reply.arrayBuffer()));
  }catch{res.statusCode=500;res.end("Fixture error");}
 });
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 const origin="https://localhost:"+server.address().port;
 browser=await chromium.launch({headless:true});
 const context=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width:1440,height:900}});
 const first=await context.newPage();await first.goto(origin+"/login");
 const old=await first.locator('input[name="csrf"]').inputValue();
 const second=await context.newPage();await second.goto(origin+"/login");
 assert.equal(await second.locator('input[name="csrf"]').inputValue(),old);
 await first.locator('select[name="role"]').selectOption("owner");
 await first.locator('input[name="password"]').fill(env.STUDIO_OWNER_PASSWORD);
 await Promise.all([first.waitForURL(origin+"/"),first.getByRole("button",{name:"Sign in"}).click()]);
 assert.match(await first.locator("body").innerText(),/Authenticated fixture/);
 const cookies=await context.cookies();assert.equal(cookies.find(c=>c.name==="__Host-vf_session").sameSite,"Strict");assert.equal(cookies.some(c=>c.name==="__Host-vf_login"),false);
 await context.clearCookies();await second.goto(origin+"/login");await context.clearCookies();
 await second.locator('input[name="password"]').fill(env.STUDIO_ARTIST_PASSWORD);await second.getByRole("button",{name:"Sign in"}).click();
 assert.match(await second.getByRole("alert").innerText(),/cookie missing, expired or invalid/);
 await second.getByRole("link",{name:"Open a fresh sign-in page"}).click();
 await second.locator('input[name="password"]').fill(env.STUDIO_ARTIST_PASSWORD);
 await Promise.all([second.waitForURL(origin+"/"),second.getByRole("button",{name:"Sign in"}).click()]);
 assert.match(await second.locator("body").innerText(),/Authenticated fixture/);
 console.log("Desktop HTTPS authentication: multi-tab, cookie recovery, session protection PASS");
}finally{if(browser)await browser.close();if(server)await new Promise(resolve=>server.close(resolve));rmSync(tmp,{recursive:true,force:true});}
