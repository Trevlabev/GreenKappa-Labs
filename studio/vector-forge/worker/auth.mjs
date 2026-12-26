// Private studio authentication. No external identity provider; no password or raw session token is persisted.
const SESSION="__Host-vf_session",LOGIN_CSRF="__Host-vf_login",TTL=12*60*60*1000,WINDOW=15*60*1000;
const roles=["owner","artist"],hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,"0")).join("");
const validHash=v=>typeof v==="string"&&/^[0-9a-f]{64}$/.test(v);
const encoder=()=>new TextEncoder();
const digest=async s=>hex(await crypto.subtle.digest("SHA-256",encoder().encode(s)));
export function configured(env){
 const a=env.STUDIO_OWNER_PASSWORD,b=env.STUDIO_ARTIST_PASSWORD;
 return !!env.QUOTA&&typeof a==="string"&&typeof b==="string"&&a.length>=8&&a.length<=256&&b.length>=8&&b.length<=256&&a!==b;
}
async function generation(env){return digest(JSON.stringify(["vector-forge-session-v1",env.STUDIO_OWNER_PASSWORD,env.STUDIO_ARTIST_PASSWORD]));}
export async function matchesPassword(candidate,expected){
 if(typeof candidate!=="string"||!candidate.length||candidate.length>256||typeof expected!=="string"||!expected.length)return false;
 const importKey=async s=>crypto.subtle.importKey("raw",await crypto.subtle.digest("SHA-256",encoder().encode(s)),{name:"HMAC",hash:"SHA-256"},false,["sign","verify"]);
 const [a,b]=await Promise.all([importKey(candidate),importKey(expected)]);
 const msg=encoder().encode("Vector Forge password verification v1"),signature=await crypto.subtle.sign("HMAC",a,msg);
 return crypto.subtle.verify("HMAC",b,signature,msg);
}
function readToken(cookie,name){
 const vals=String(cookie||"").split(";").map(s=>s.trim()).filter(s=>s.startsWith(name+"="));
 if(vals.length!==1)return null;const token=vals[0].slice(name.length+1);return validHash(token)?token:null;
}
export function sessionToken(cookie){return readToken(cookie,SESSION);}
// A stable browser-bound challenge survives multiple tabs and top-level links. The session cookie remains Strict.
function loginCookie(token){return LOGIN_CSRF+"="+token+"; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age="+(token?1800:0);}
// The random, host-only cookie and hidden field prove a same-site login page was opened.
// Missing/null Origin is tolerated ONLY with this challenge; explicit foreign origins are rejected.
export function loginOriginOK(request){
 const u=new URL(request.url),origin=request.headers.get("origin"),site=request.headers.get("sec-fetch-site");
 return u.protocol==="https:"&&(!origin||origin==="null"||origin===u.origin)&&(!site||site==="same-origin"||site==="none");
}
export function loginChallengeOK(cookie,submitted){return validHash(submitted)&&readToken(cookie,LOGIN_CSRF)===submitted;}
export function sessionCookie(token){return SESSION+"="+token+"; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age="+(token?TTL/1000:0);}
export function sameOrigin(request){
 const origin=request.headers.get("origin");
 return new URL(request.url).protocol==="https:"&&origin===new URL(request.url).origin;
}
export function securityHeaders(response,{html=false,motionMedia=false}={}){
 const headers=new Headers(response.headers);headers.set("Cache-Control","no-store, private");headers.set("X-Content-Type-Options","nosniff");headers.set("Referrer-Policy","same-origin");headers.set("X-Frame-Options","DENY");headers.set("X-Robots-Tag","noindex,nofollow,noarchive");
 headers.set("Content-Security-Policy","default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; "+(motionMedia?"media-src 'self' blob:; connect-src 'self' blob:; ":"connect-src 'self'; ")+"worker-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
 if(html)headers.set("Content-Type","text/html; charset=utf-8");
 return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
}
const json=(b,status=200)=>securityHeaders(new Response(JSON.stringify(b),{status,headers:{"Content-Type":"application/json; charset=utf-8"}}));
const redirect=(path,cookie)=>securityHeaders(new Response(null,{status:303,headers:{"Location":path,...(cookie?{"Set-Cookie":cookie}:{})}}));
function loginPage(message="",status=200,cookie="",issueChallenge=true){
 // Reuse a valid existing host-only challenge; never replace another tab's form unnecessarily.
 const challenge=readToken(cookie,LOGIN_CSRF)||hex(crypto.getRandomValues(new Uint8Array(32)));
 const body='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex,nofollow,noarchive"><title>INKLITHLite · Private studio</title><style>html{color-scheme:dark}*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;place-items:center;padding:24px;background:#141417;color:#f3efe8;font:16px/1.5 system-ui,sans-serif}main{width:min(100%,420px);background:#202024;border:1px solid #414149;border-radius:16px;padding:26px}small{color:#f26c48;letter-spacing:.12em;font-weight:700}h1{font-size:30px;margin:8px 0}p{color:#bcb9c0}label{display:grid;gap:6px;margin:16px 0}input,select,button{min-height:48px;font:inherit;width:100%;padding:10px;border-radius:8px;border:1px solid #414149;background:#141417;color:#f3efe8}button{background:#f26c48;color:#141417;font-weight:700;cursor:pointer}.error{color:#f4c58d}input:focus,select:focus,button:focus{outline:2px solid #f26c48;outline-offset:2px} .brand-mark{display:block;width:62px;height:70px;margin:18px 0 4px}h1{letter-spacing:.04em}.tagline{margin:0 0 18px;color:#f3efe8} @media(min-width:900px){body{justify-items:start;padding:48px clamp(36px,8vw,150px);background:#141417 url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%221440%22%20height%3D%22960%22%20viewBox%3D%220%200%201440%20960%22%3E%3Crect%20x%3D%220%22%20y%3D%220%22%20width%3D%221440%22%20height%3D%22960%22%20fill%3D%22%23141417%22%20%2F%3E%3Cpath%20d%3D%22M44%2066V44H66%20M1374%2044H1396V66%20M44%20894V916H66%20M1374%20916H1396V894%22%20stroke%3D%22%23393840%22%20stroke-width%3D%221.2%22%20fill%3D%22none%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%20%2F%3E%3Cg%20transform%3D%22translate(825%20153)%20scale(8.1)%22%20opacity%3D%220.75%22%3E%3Cpath%20d%3D%22M10%2061L30%2010L44%2029L61%205L53%2058L34%2077Z%20M30%2010L34%2077L44%2029L23%2048L30%2010%20M10%2061L23%2048L34%2077%22%20stroke%3D%22%2366616D%22%20stroke-width%3D%220.14%22%20fill%3D%22none%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%20%2F%3E%3Cpath%20d%3D%22M10%205V81%20M61%205V81%20M6%205H66%20M6%2077H66%22%20stroke%3D%22%2366616D%22%20stroke-width%3D%220.08%22%20fill%3D%22none%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%20stroke-dasharray%3D%221%201.6%22%2F%3E%3Crect%20x%3D%229.55%22%20y%3D%2260.55%22%20width%3D%220.9%22%20height%3D%220.9%22%20fill%3D%22%2366616D%22%20%2F%3E%3Crect%20x%3D%2229.55%22%20y%3D%229.55%22%20width%3D%220.9%22%20height%3D%220.9%22%20fill%3D%22%2366616D%22%20%2F%3E%3Crect%20x%3D%2243.55%22%20y%3D%2228.55%22%20width%3D%220.9%22%20height%3D%220.9%22%20fill%3D%22%2366616D%22%20%2F%3E%3Crect%20x%3D%2260.55%22%20y%3D%224.55%22%20width%3D%220.9%22%20height%3D%220.9%22%20fill%3D%22%2366616D%22%20%2F%3E%3Crect%20x%3D%2252.55%22%20y%3D%2257.55%22%20width%3D%220.9%22%20height%3D%220.9%22%20fill%3D%22%2366616D%22%20%2F%3E%3Crect%20x%3D%2233.55%22%20y%3D%2276.55%22%20width%3D%220.9%22%20height%3D%220.9%22%20fill%3D%22%2366616D%22%20%2F%3E%3Crect%20x%3D%2222.55%22%20y%3D%2247.55%22%20width%3D%220.9%22%20height%3D%220.9%22%20fill%3D%22%2366616D%22%20%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%22translate(825%20153)%20scale(8.1)%22%3E%3Cpath%20fill%3D%22%23F26C48%22%20d%3D%22M10%2061L30%2010L44%2029L61%205L53%2058L34%2077Z%22%2F%3E%3Cpath%20fill%3D%22%23141417%22%20d%3D%22M30%2010L34%2077L44%2029L23%2048Z%22%2F%3E%3Cpath%20fill%3D%22%23FFC6A7%22%20d%3D%22M10%2061L23%2048L34%2077Z%22%2F%3E%3C%2Fg%3E%3Cpath%20d%3D%22M72%20812H605%22%20stroke%3D%22%2329292E%22%20stroke-width%3D%221%22%20fill%3D%22none%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%20%2F%3E%3Crect%20x%3D%2272%22%20y%3D%22811%22%20width%3D%2274%22%20height%3D%223%22%20fill%3D%22%23F26C48%22%20%2F%3E%3Ctext%20x%3D%2272%22%20y%3D%22851%22%20fill%3D%22%239B979F%22%20text-anchor%3D%22start%22%20font-family%3D%22DejaVu%20Sans%20Mono%2C%20monospace%22%20font-size%3D%2218%22%20font-weight%3D%22400%22%20letter-spacing%3D%222%22%3ETHE%20ART%20OF%20CONSTRUCTION%3C%2Ftext%3E%3C%2Fsvg%3E") center center/cover no-repeat}main{width:min(440px,44vw);background:#202024;border-radius:10px;box-shadow:0 18px 70px #0004}} @media(max-width:500px){body{padding:18px}main{padding:20px;border-radius:10px}} h1{font-weight:800;letter-spacing:.10em}button:hover{background:#ff8968}</style></head><body><main><small>GREENKAPPA LABS</small><svg class="brand-mark" viewBox="0 0 74 84" aria-hidden="true"><path fill="#F26C48" d="M10 61L30 10L44 29L61 5L53 58L34 77Z"/><path fill="#141417" d="M30 10L34 77L44 29L23 48Z"/><path fill="#FFC6A7" d="M10 61L23 48L34 77Z"/></svg><h1>INKLITH<span style="color:#f26c48;font-weight:400">Lite</span></h1><p class="tagline">From first line to living art.</p><p>Private creative studio. Sign in with your assigned account.</p>'+(message?'<p class="error" role="alert">'+message+'</p>':'')+'<form method="post" action="/auth/login"><input type="hidden" name="csrf" value="'+challenge+'"><label>Account<select name="role" autocomplete="username"><option value="artist">Artist</option><option value="owner">Owner</option></select></label><label>Password<input name="password" type="password" maxlength="256" autocomplete="current-password" required></label><button type="submit">Sign in</button></form><p><a href="/login" style="color:#ffc6a7">Open a fresh sign-in page</a></p><p>Local drafts stay in this browser profile. Use a trusted device.</p></main></body></html>';
 return securityHeaders(new Response(body,{status,headers:issueChallenge?{"Set-Cookie":loginCookie(challenge)}:{}}),{html:true});
}
async function authCall(env,b){
 const stub=env.QUOTA.get(env.QUOTA.idFromName("vector-forge-auth-v1"));
 const res=await stub.fetch("https://auth.internal/auth",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(b)});
 if(!res.ok)throw Error("Authentication service unavailable.");return res.json();
}
export async function authorize(request,env){
 if(!configured(env))return null;const token=sessionToken(request.headers.get("cookie"));if(!token)return null;
 try{const r=await authCall(env,{action:"check",hash:await digest(token),generation:await generation(env)});return roles.includes(r.role)?{email:r.role,sub:r.role,role:r.role}:null;}catch{return null;}
}
// One serialized quota-class instance dedicated to authentication, separate from the AI quota.
export async function authState(request,storage,now=Date.now()){
 if(request.method!=="POST")return json({error:"Method not allowed."},405);
 let b;try{b=await request.json();}catch{return json({error:"Invalid request."},400);}
 if(!b||!["reserve","issue","check","revoke"].includes(b.action))return json({error:"Invalid action."},400);
 if(b.action==="reserve"&&!validHash(b.ip)||b.action!=="reserve"&&!validHash(b.hash)||["issue","check"].includes(b.action)&&!validHash(b.generation)||b.action==="issue"&&!roles.includes(b.role))return json({error:"Invalid data."},400);
 if(b.action==="check"){
  const s=(await storage.get("sessions")||[]).find(x=>x.hash===b.hash);
  return json({role:s&&s.expires>now&&s.generation===b.generation?s.role:null});
 }
 const result=await storage.transaction(async tx=>{
  if(b.action==="reserve"){
   let r=await tx.get("attempts");const window=Math.floor(now/WINDOW);
   if(!r||r.window!==window)r={window,total:0,ips:{}};
   const count=r.ips[b.ip]||0;
   if(r.total>=100||count>=8)return {allowed:false};
   r.total++;r.ips[b.ip]=count+1;await tx.put("attempts",r);return {allowed:true};
  }
  let sessions=(await tx.get("sessions")||[]).filter(s=>s.expires>now&&s.hash!==b.hash);
  if(b.action==="issue"){sessions=sessions.filter(s=>s.generation===b.generation);sessions.push({hash:b.hash,generation:b.generation,role:b.role,expires:now+TTL});sessions=sessions.slice(-64);}
  await tx.put("sessions",sessions);return {ok:true};
 });
 return json(result);
}
async function formBody(request){
 const declared=Number(request.headers.get("content-length")||0);if(declared>4096||!request.body)throw Error("Invalid form.");
 const reader=request.body.getReader();let len=0;const chunks=[];
 try{for(;;){const {done,value}=await reader.read();if(done)break;len+=value.length;if(len>4096){await reader.cancel();throw Error("Invalid form.");}chunks.push(value);}}finally{reader.releaseLock();}
 const data=new Uint8Array(len);let off=0;for(const a of chunks){data.set(a,off);off+=a.length;}
 const p=new URLSearchParams(new TextDecoder().decode(data));if(p.getAll("role").length!==1||p.getAll("password").length!==1||p.getAll("csrf").length!==1)throw Error("Invalid form.");return {role:p.get("role"),password:p.get("password"),csrf:p.get("csrf")};
}
export async function authRoute(request,env){
 const url=new URL(request.url),path=url.pathname;
 const cookie=request.headers.get("cookie")||"";
 const page=(message="",status=200,issue=true)=>loginPage(message,status,cookie,issue);
 if(path==="/auth/login"&&request.method==="GET")return redirect("/login");
 if(path==="/login"&&request.method==="GET"){
  if(!configured(env))return page("Studio setup incomplete. The owner must configure two different passwords of at least 8 characters.",503);
  if(await authorize(request,env))return redirect("/");
  return page();
 }
 if(path==="/auth/login"&&request.method==="POST"){
  if(!configured(env))return page("Studio setup incomplete. Contact the owner.",503);
  if(!loginOriginOK(request))return page("Sign-in blocked: origin or navigation context is not trusted (VF-A01). Open the studio directly.",403,false);
  if(!/^application\/x-www-form-urlencoded(?:\s*;|\s*$)/i.test(request.headers.get("content-type")||""))return page("Sign-in blocked: unexpected form format (VF-A02).",403);
  let form;try{form=await formBody(request);}catch{return page("Sign-in form incomplete (VF-A03). Use the new form below.",400);}
  if(!loginChallengeOK(cookie,form.csrf)){
   const message=!readToken(cookie,LOGIN_CSRF)?"Sign-in cookie missing, expired or invalid (VF-A04). Allow cookies for this site, then open a fresh sign-in page.":"This sign-in form is stale (VF-A04). Use the new form below or open a fresh sign-in page.";
   return page(message,403);
  }
  try{
   const {role,password}=form,ip=await digest("vf-login-ip-v1:"+String(request.headers.get("CF-Connecting-IP")||"unknown"));
   const attempt=await authCall(env,{action:"reserve",ip});if(!attempt.allowed)return page("Too many sign-in attempts. Try again after 15 minutes.",429);
   if(!roles.includes(role)||!await matchesPassword(password,role==="owner"?env.STUDIO_OWNER_PASSWORD:env.STUDIO_ARTIST_PASSWORD))return page("Incorrect account or password.",401);
   const token=hex(crypto.getRandomValues(new Uint8Array(32))),gen=await generation(env);
   const old=sessionToken(request.headers.get("cookie"));if(old)await authCall(env,{action:"revoke",hash:await digest(old)});
   const issued=await authCall(env,{action:"issue",hash:await digest(token),generation:gen,role});if(!issued.ok)throw Error("Session unavailable.");
   const response=redirect("/",sessionCookie(token));response.headers.append("Set-Cookie",loginCookie(""));return response;
  }catch{return page("Sign-in unavailable. Contact the owner or try again.",503);}
 }
 if(path==="/auth/logout"&&request.method==="POST"){
  if(!sameOrigin(request))return json({error:"Same-origin request required."},403);
  const token=sessionToken(request.headers.get("cookie"));
  try{if(token&&env.QUOTA)await authCall(env,{action:"revoke",hash:await digest(token)});}catch{return json({error:"Unable to revoke session. Try again."},503);}
  return securityHeaders(new Response(JSON.stringify({ok:true}),{headers:{"Content-Type":"application/json","Set-Cookie":sessionCookie("")}}));
 }
 if(path==="/login"||path.startsWith("/auth/"))return json({error:"Not found."},404);
 return null;
}
export function lockedResponse(request){
 const path=new URL(request.url).pathname;
 if(path.startsWith("/api/")||!["GET","HEAD"].includes(request.method))return json({error:"Sign in to INKLITHLite first."},401);
 return redirect("/login");
}
