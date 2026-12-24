// Offline/LAN fallback for the exact bundled Worker. No credential access or AI forwarding.
import { Miniflare,convertV4MiniflareOptions } from 'miniflare';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { mkdirSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { readFile,realpath,stat } from 'node:fs/promises';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(process.env.AF_PARTY_ROOT||path.join(here,'..'));
const port=Number(process.env.AF_PARTY_PORT||8787), lan=process.argv.includes('--lan');
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid local port');
const state=path.resolve(process.env.AF_PARTY_STATE||path.join(root,'party-data'));mkdirSync(state,{recursive:true});
const publicDir=await realpath(path.join(root,'unified-public'));
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.mp3':'audio/mpeg','.ogg':'audio/ogg','.wav':'audio/wav','.webm':'video/webm','.mp4':'video/mp4','.glb':'model/gltf-binary','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf','.txt':'text/plain'};
async function localAsset(request){
 if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405});
 try{const pathname=decodeURIComponent(new URL(request.url).pathname);if(pathname.includes('\\')||pathname.includes('\0'))return new Response('Not found',{status:404});const target=await realpath(path.join(publicDir,'.'+pathname));if(!target.startsWith(publicDir+path.sep)||!(await stat(target)).isFile())return new Response('Not found',{status:404});const bytes=await readFile(target);const headers={'Content-Type':types[path.extname(target)]||'application/octet-stream','X-Content-Type-Options':'nosniff','Accept-Ranges':'bytes','Cache-Control':'no-store'};let body=bytes,status=200;const range=request.headers.get('range');if(range){const m=/^bytes=(\d*)-(\d*)$/.exec(range);if(!m||(!m[1]&&!m[2]))return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+bytes.length}});const start=m[1]?Number(m[1]):Math.max(0,bytes.length-Number(m[2])),end=m[1]&&m[2]?Math.min(bytes.length-1,Number(m[2])):bytes.length-1;if(start>end||start>=bytes.length)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+bytes.length}});body=bytes.subarray(start,end+1);status=206;headers['Content-Range']=`bytes ${start}-${end}/${bytes.length}`;}headers['Content-Length']=String(body.length);return new Response(request.method==='HEAD'?null:body,{status,headers});}catch{return new Response('Not found',{status:404});}
}
const mf=new Miniflare(convertV4MiniflareOptions({host:lan?'0.0.0.0':'127.0.0.1',port,modules:true,scriptPath:path.join(root,'worker-bundle','index.js'),compatibilityDate:'2026-11-18',compatibilityFlags:['nodejs_compat'],durableObjects:{ROOM:{className:'GameRoom',useSQLite:true},BUDGET:{className:'BudgetGate',useSQLite:true},CASCADE_ROOM:{className:'CascadeRoom',useSQLite:true}},durableObjectsPersist:path.join(state,'rooms'),serviceBindings:{ASSETS:localAsset},outboundService:()=>new Response('Offline party mode: provider unavailable',{status:503}),bindings:{AGENT_FAULT_MODEL:'gpt-4.1-mini'}}));
// Do not supply OPENAI_API_KEY or forward provider traffic. Host manual response remains available.
try{const ready=await mf.ready;const health=await mf.dispatchFetch('http://localhost:'+port+'/api/health');if(!health.ok)throw Error('Local health check failed: '+health.status);console.log('AGENT/FAULT ready: '+ready.href);if(lan)console.log('Trusted private Wi-Fi only. Use this laptop’s local IPv4 address for phone QR codes. Never expose this server to the public internet.');console.log('Manual AI replies only. Close this window to stop.');if(process.argv.includes('--open')&&process.platform==='win32'){const url='http://localhost:'+port;const opener=spawn('cmd.exe',['/d','/c','start','',url],{detached:true,stdio:'ignore',windowsHide:true});opener.on('error',()=>{});opener.unref();}}catch(error){console.error('Could not launch AGENT/FAULT:',error.message);await mf.dispose();process.exitCode=1;}
let closing=false;async function stop(){if(closing)return;closing=true;await mf.dispose();process.exit(0)}
process.on('SIGINT',stop);process.on('SIGTERM',stop);
