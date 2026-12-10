// Actual packaged renderer + independent layer compositing on original vector studies.
// This is a deterministic engineering benchmark, not an artistic quality score.
import {chromium} from "playwright";
import {mkdir,writeFile} from "node:fs/promises";
import assert from "node:assert/strict";
import {ART_STUDIES} from "./artistic-studies.mjs";
const output=process.argv[2]||"artistic-audit";
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage(),base="http://127.0.0.1:8765";
 await page.route("**/*",r=>{const u=new URL(r.request().url());if(u.origin!==base)return r.abort();if(u.pathname==="/artistic-audit.html")return r.fulfill({contentType:"text/html",body:"<!doctype html><html><head><meta http-equiv='Content-Security-Policy' content=\"default-src 'self'; script-src 'self'; img-src data: blob:; style-src 'unsafe-inline'\"></head><body></body></html>"});return r.continue();});
 await page.goto(base+"/artistic-audit.html");
 const result=await page.evaluate(async studies=>{
 const {createSurfaceRenderer}=await import("/surface-render.mjs");
 const {layerAtoms,isolatePSDLayer}=await import("/psd-export.mjs");
 const ns="http://www.w3.org/2000/svg",size=400,variants=["source","optical","continuous-3","continuous-8"],rows=[],pictures=[];
 const n=(tag,attrs={})=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));return e;};
 const serialize=e=>new XMLSerializer().serializeToString(e);
 function source(study){const svg=n("svg",{viewBox:"0 0 400 400",width:400,height:400});for(const [i,group] of study.groups.entries()){const g=n("g",{id:"art-"+i,"data-vf-label":group.name});for(const [j,path] of group.paths.entries())g.append(n("path",{...path,id:"art-"+i+"-"+j}));svg.append(g);}return svg;}
 function signature(svg){return Array.from(svg.querySelectorAll("g[id^='art-'] > path")).map(e=>[e.id,e.parentElement.id,e.getAttribute("d"),e.getAttribute("stroke"),e.getAttribute("stroke-width"),e.getAttribute("fill-rule"),e.getAttribute("fill-opacity")]);}
 function variant(study,mode){const svg=source(study);if(mode==="source")return svg;const [name,index]=study.material,g=Array.from(svg.children).find(e=>e.getAttribute("data-vf-label")===name),el=g.children[index];let id=0;const r=createSurfaceRenderer(()=> "vf-study-"+(++id));const form=mode==="optical"?null:{mode:"bevel",engine:"continuous",quality:mode==="continuous-3"?3:8,width:.14,strength:.55};if(form)r.contourGeometry(el,true);
 el.setAttribute("fill",r.componentSurfacePaint(svg,{recipe:"metal",color:el.getAttribute("fill"),roughness:.35,metallic:.65,relief:.65,intensity:.85,lightAngle:315,rig:{elevation:45,key:1,fill:.35,rim:.15,temperature:5600},optics:{profile:"polished",form:"rounded",ior:1.5,anisotropy:.35,reflection:.8},formDetail:form},el));
 if(form&&!svg.querySelector('[data-vf-label^="Continuous contour /"] path'))throw Error("Missing contour overlay: "+study.id);
 return svg;}
 async function raster(svg){const url=URL.createObjectURL(new Blob([serialize(svg)],{type:"image/svg+xml"}));try{const im=new Image();im.src=url;await im.decode();const c=document.createElement("canvas");c.width=c.height=size;const ctx=c.getContext("2d",{willReadFrequently:true});ctx.drawImage(im,0,0,size,size);return {canvas:c,pixels:ctx.getImageData(0,0,size,size).data};}finally{URL.revokeObjectURL(url);}}
 const sheet=document.createElement("canvas");sheet.width=variants.length*250;sheet.height=studies.length*277+30;const sc=sheet.getContext("2d");sc.fillStyle="#e8e5df";sc.fillRect(0,0,sheet.width,sheet.height);sc.font="14px sans-serif";sc.fillStyle="#231b2c";variants.forEach((v,i)=>sc.fillText(v,i*250+8,20));
 for(const [i,s] of studies.entries()){
  const master=source(s),sig=JSON.stringify(signature(master)),original=await raster(master),atoms=layerAtoms(master,"groups");
  const stack=document.createElement("canvas");stack.width=stack.height=size;const cx=stack.getContext("2d",{willReadFrequently:true}),coverage=new Uint8Array(size*size);let overlappingPixels=0;
  for(let j=0;j<atoms.length;j++){const layer=await raster(isolatePSDLayer(master,"groups",j,j+1));cx.drawImage(layer.canvas,0,0);for(let k=0;k<coverage.length;k++)if(layer.pixels[k*4+3]>127){if(coverage[k]===1)overlappingPixels++;coverage[k]++;}}
  const recomposed=cx.getImageData(0,0,size,size).data;let layerMaxAlpha=0,layerMaxPremul=0,layerMismatch=0;
  for(let k=0;k<recomposed.length;k+=4){const a=original.pixels[k+3],b=recomposed[k+3];layerMaxAlpha=Math.max(layerMaxAlpha,Math.abs(a-b));let d=Math.abs(a-b);for(let c=0;c<3;c++){const q=Math.abs(original.pixels[k+c]*a-recomposed[k+c]*b)/255;layerMaxPremul=Math.max(layerMaxPremul,q);d=Math.max(d,q);}layerMismatch+=+(d>3);}
  const layerStats={groups:atoms.length,paths:signature(master).length,overlappingPixels,layerMaxAlpha,layerMaxPremul,layerMismatch,layerMismatchFraction:layerMismatch/(size*size)};
  sc.fillStyle="#231b2c";sc.fillText(s.title,8,30+i*277+17);
  for(const [j,mode] of variants.entries()){
   const t=performance.now(),svg=variant(s,mode),buildMs=performance.now()-t,structural=JSON.stringify(signature(svg))===sig,rendered=await raster(svg),repeat=await raster(variant(s,mode));
   let maxAlpha=0,newExterior=0,deterministic=true,interiorDelta=0,inside=0;
   for(let k=0;k<rendered.pixels.length;k+=4){const a=original.pixels[k+3],b=rendered.pixels[k+3];maxAlpha=Math.max(maxAlpha,Math.abs(a-b));newExterior+=+(a===0&&b>2);if(a===255&&b===255){inside++;interiorDelta+=Math.max(...[0,1,2].map(c=>Math.abs(original.pixels[k+c]-rendered.pixels[k+c])));}for(let c=0;c<4;c++)if(rendered.pixels[k+c]!==repeat.pixels[k+c])deterministic=false;}
   rows.push({id:s.id,title:s.title,focus:s.focus,variant:mode,svgBytes:new TextEncoder().encode(serialize(svg)).length,buildMs,structural,maxAlpha,newExterior,deterministic,meanInteriorColorDelta:inside?interiorDelta/inside:0,...layerStats});
   const x=j*250,y=30+i*277+25;sc.fillStyle="#c8c4c0";sc.fillRect(x,y,250,250);sc.drawImage(rendered.canvas,x,y,250,250);
  }
 }
 return {rows,contact:sheet.toDataURL("image/png")};
 },ART_STUDIES);
 const {contact,rows}=result;
 await writeFile(output+"/artistic-contact-sheet.png",Buffer.from(contact.split(",")[1],"base64"));
 await writeFile(output+"/artistic-audit.json",JSON.stringify({schemaVersion:1,artboard:400,fixtureCount:ART_STUDIES.length,rows},null,2)+"\n");
 console.log("ARTISTIC_AUDIT "+JSON.stringify(rows));
 assert.equal(rows.length,40);
 for(const r of rows){assert.ok(r.structural&&r.deterministic,JSON.stringify(r));assert.equal(r.newExterior,0,JSON.stringify(r));assert.ok(r.maxAlpha<=2,JSON.stringify(r));assert.ok(r.groups>=2&&r.paths>=2,JSON.stringify(r));assert.ok(r.layerMismatchFraction<=.005,JSON.stringify(r));}
 assert.ok(rows.find(r=>r.id==="occlusion"&&r.variant==="source").overlappingPixels>100);
 console.log("Artistic corpus: 40 rendered cases; structural preservation, deterministic rendering, transparency and independent group recomposition passed.");
}finally{await browser.close();}
