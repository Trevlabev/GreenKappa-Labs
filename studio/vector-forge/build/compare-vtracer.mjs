// Research only. Exact externally built VTracer CLI; no customer inputs or output publication.
import {traceRaster} from "../trace-core.mjs";
import {normalizePathData} from "../svg-path.mjs";
import {traceFixtures,pixelMetrics} from "./vtracer-fixtures.mjs";
import {mkdtemp,rm,readFile,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
import {execFileSync} from "node:child_process";
import {chromium} from "playwright";
import {performance} from "node:perf_hooks";
const executable=process.argv[2];if(!executable)throw Error("Provide path to reviewed, exact-source VTracer CLI.");
const bin=resolve(executable),version=execFileSync(bin,["--version"],{encoding:"utf8",timeout:5000}).trim();if(!/vtracer 1\.0\.0$/.test(version))throw Error("Unexpected VTracer CLI version: "+version);
const temp=await mkdtemp(join(tmpdir(),"inklith-vtrace-"));let browser;
try{
 browser=await chromium.launch({headless:true});const context=await browser.newContext(),page=await context.newPage();await page.route("**/*",r=>r.abort());const results=[];
 const raster=async(svg,w,h)=>{
  // Extract only path-only flat-color SVG. Never mount arbitrary candidate markup.
  const parsed=await page.evaluate(({svg,w,h})=>{
   if(svg.length>175000||/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet/i.test(svg))throw Error("Invalid trace document size or markup.");
   const doc=new DOMParser().parseFromString(svg,"image/svg+xml"),root=doc.documentElement;
   if(doc.querySelector("parsererror")||root.localName!=="svg"||root.namespaceURI!=="http://www.w3.org/2000/svg")throw Error("Invalid SVG.");
   if(root.hasAttribute("viewBox")){if(root.getAttribute("viewBox").trim().split(/[\s,]+/).map(Number).join(",")!==[0,0,w,h].join(","))throw Error("Wrong trace viewBox.");}
   else if(Number(root.getAttribute("width"))!==w||Number(root.getAttribute("height"))!==h)throw Error("Wrong trace dimensions.");
   const nodes=[...root.querySelectorAll("*")];if(nodes.length>1501)throw Error("Too many trace regions.");
   for(const el of [root,...nodes]){
    if(el.namespaceURI!==root.namespaceURI||!["svg","g","path","title"].includes(el.localName)||el!==root&&el.localName==="svg")throw Error("Unexpected trace element.");
    for(const a of el.attributes){if(!["xmlns","version","width","height","viewBox","d","fill","fill-rule","id","data-vf-label"].includes(a.name))throw Error("Unexpected trace attribute: "+a.name);}
   }
   return [...root.querySelectorAll("path")].map(el=>{
    let fill=null,rule=null;for(let e=el;e;e=e.parentElement){fill??=e.getAttribute("fill");rule??=e.getAttribute("fill-rule");}
    if(!/^#[0-9a-f]{6}$/i.test(fill||"")||rule&&!["evenodd","nonzero"].includes(rule))throw Error("Unexpected paint.");
    return {d:el.getAttribute("d"),fill,rule:rule||"nonzero"};
   });
  },{svg,w,h});
  if(!parsed.length||parsed.length>1500)throw Error("No bounded trace paths.");
  const paths=parsed.map(p=>({...p,d:normalizePathData(p.d)}));
  const commands=paths.reduce((n,p)=>n+(p.d.match(/[MmLlHhVvCcSsQqTtAaZz]/g)||[]).length,0);
  if(commands>20000)throw Error("Trace geometry budget exceeded.");
  const data=await page.evaluate(({paths,w,h})=>{const c=document.createElement("canvas");c.width=w;c.height=h;const ctx=c.getContext("2d");for(const p of paths){ctx.fillStyle=p.fill;ctx.fill(new Path2D(p.d),p.rule);}return Array.from(ctx.getImageData(0,0,w,h).data);},{paths,w,h});
  return {rgba:Uint8Array.from(data),regions:paths.length,commands,svgBytes:Buffer.byteLength(svg)};
 };
 for(const f of traceFixtures()){
  const png=await page.evaluate(({rgba,w,h})=>{const c=document.createElement("canvas");c.width=w;c.height=h;c.getContext("2d").putImageData(new ImageData(Uint8ClampedArray.from(rgba),w,h),0,0);return c.toDataURL("image/png").split(",")[1];},{rgba:Array.from(f.rgba),w:f.w,h:f.h});
  const input=join(temp,"input.png"),output=join(temp,"output.svg");await writeFile(input,Buffer.from(png,"base64"));
  // Feed the same decoded PNG pixels to both engines (canvas can round low alpha).
  const reference=Uint8Array.from(await page.evaluate(async({png,w,h})=>{const i=new Image();i.src="data:image/png;base64,"+png;await i.decode();const c=document.createElement("canvas");c.width=w;c.height=h;const g=c.getContext("2d");g.drawImage(i,0,0);return Array.from(g.getImageData(0,0,w,h).data);},{png,w:f.w,h:f.h}));
  const variants=[{name:"native",run:()=>traceRaster(reference,f.w,f.h,{colors:16,minArea:3,smoothing:true}).svg},...["stacked","cutout"].map(mode=>({name:"vtracer-"+mode,run:async()=>{await rm(output,{force:true});execFileSync(bin,[input,output,"--preset","poster","--hierarchical",mode,"--mode","spline","--max-colors","16","--filter-speckle","1","--simplify","1.0","--optimize","1"],{timeout:15000,stdio:"pipe"});return readFile(output,"utf8");}}))];
  for(const v of variants){try{const t=performance.now(),svg=await v.run(),elapsedMs=performance.now()-t,r=await raster(svg,f.w,f.h);results.push({fixture:f.name,engine:v.name,elapsedMs,regions:r.regions,commands:r.commands,svgBytes:r.svgBytes,...pixelMetrics(reference,r.rgba)});}catch(e){results.push({fixture:f.name,engine:v.name,error:String(e.message||e).slice(0,400)});}}
 }
 console.log("VTRACER_AUDIT "+JSON.stringify({version,results}));
 // Rendering, fidelity and transparency are separate acceptance questions. Fail on execution/import errors.
 if(results.some(r=>r.error))process.exitCode=1;
}finally{if(browser)await browser.close();await rm(temp,{recursive:true,force:true});}
