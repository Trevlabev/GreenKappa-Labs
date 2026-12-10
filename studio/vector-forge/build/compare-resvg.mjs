// Research only. No install or network; requires locally reviewed acquired WASM files and Playwright.
// node build/compare-resvg.mjs /path/to/extracted/wasm
import {readFile} from "node:fs/promises";
import {resolve,join} from "node:path";
import {pathToFileURL} from "node:url";
import {createHash} from "node:crypto";
import {chromium} from "playwright";
import {readUpstreamRegistry} from "./upstream-policy.mjs";
const dir=process.argv[2];if(!dir)throw Error("Provide reviewed acquired wasm directory.");
const record=(await readUpstreamRegistry()).candidates.find(c=>c.repository==="thx/resvg-js").researchArtifacts;
const file=resolve(dir,"index.mjs"),moduleBytes=await readFile(file),wasm=await readFile(join(dir,"index_bg.wasm")),hash=a=>createHash("sha256").update(a).digest("hex");
if(hash(moduleBytes)!==record.moduleSha256||hash(wasm)!==record.wasmSha256)throw Error("Research binary digest mismatch.");
const {Resvg,initWasm}=await import(pathToFileURL(file).href);await initWasm(wasm);
const fixtures=JSON.parse(await readFile(new URL("./resvg-fixtures.json",import.meta.url),"utf8"));
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage();await page.route("**/*",r=>r.abort());const results=[];
 const decode=async url=>page.evaluate(async src=>{const i=new Image();i.src=src;await i.decode();const c=document.createElement("canvas");c.width=c.height=32;const ctx=c.getContext("2d");ctx.drawImage(i,0,0);return Array.from(ctx.getImageData(0,0,32,32).data);},url);
 for(const [name,body] of Object.entries(fixtures)){
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">'+body+'</svg>';
  const r=new Resvg(svg,{font:{loadSystemFonts:false}});try{const image=r.render();try{
   if(image.width!==32||image.height!==32)throw Error("Unexpected renderer dimensions");
   const raw=Array.from(image.pixels),a=await decode("data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg)),b=await decode("data:image/png;base64,"+Buffer.from(image.asPng()).toString("base64"));
   if(name==="overlap"){const j=(24*32+24)*4;if(raw[j+2]!==128||raw[j+3]!==128||b[j+2]!==255||b[j+3]!==128)throw Error("Unexpected alpha association; review renderer adapter.");}
   let max=0,sum=0,over8=0,over32=0;
   for(let i=0;i<a.length;i+=4){const d=Math.max(Math.abs(a[i+3]-b[i+3]),...[0,1,2].map(c=>Math.abs(a[i+c]*a[i+3]/255-b[i+c]*b[i+3]/255)));max=Math.max(max,d);sum+=d;if(d>8)over8++;if(d>32)over32++;}
   results.push({name,max,mean:sum/1024,over8,over32});
  }finally{image.free();}}finally{r.free();}
 }
 console.log(JSON.stringify({chromium:browser.version(),results},null,2));
}finally{await browser.close();}
