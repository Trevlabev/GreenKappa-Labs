// Real packaged PSD encoder + original SVG fixtures, no network AI calls.
import {chromium} from "playwright";
import {mkdir,writeFile} from "node:fs/promises";
import assert from "node:assert/strict";
import {ART_STUDIES} from "./artistic-studies.mjs";
const output=process.argv[2]||"psd-interchange";await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage(),base="http://127.0.0.1:8765";
 await page.route("**/*",r=>{const u=new URL(r.request().url());if(u.origin!==base)return r.abort();if(u.pathname==="/psd-audit.html")return r.fulfill({contentType:"text/html",body:"<!doctype html><html><body></body></html>"});return r.continue()});
 await page.goto(base+"/psd-audit.html");
 const results=await page.evaluate(async study=>{
  const {layerAtoms,isolatePSDLayer,cropPSDLayer,writeVerifiedPSD}=await import("/psd-export.mjs");
  const {comparePSDComposite}=await import("/psd.mjs");
  const fixtures=[
   {id:"isolated-colors",markup:'<g id="shapes"><rect id="Red" x="8" y="8" width="35" height="34" fill="#d52b40"/><rect id="Blue" x="66" y="12" width="37" height="40" fill="#335fbc" opacity=".5"/></g><path id="Green" d="M20 77L55 58 78 110Z" fill="#38aa7b"/>'},
   {id:"overlapping-glass",markup:'<rect data-vf-label="01 — Cobalt" x="12" y="12" width="70" height="80" rx="9" fill="#2764af"/><circle data-vf-label="02 — 紫" cx="72" cy="65" r="43" fill="#db48bc" opacity=".48"/><path data-vf-label="03 — Glint" d="M52 23L88 32 68 41Z" fill="#fff0dc" opacity=".7"/>'},
   {id:"masked-opacity-group",markup:'<defs><mask id="cut"><rect width="128" height="128" fill="white"/><circle cx="65" cy="65" r="15" fill="black"/></mask></defs><rect id="Base" x="15" y="15" width="85" height="90" fill="#275c7c"/><g data-vf-label="Protected mask" mask="url(#cut)" opacity=".6"><circle cx="56" cy="56" r="38" fill="#e58f47"/><circle cx="80" cy="76" r="32" fill="#aa58b5"/></g><g data-vf-label="Protected style" style="opacity:.55"><rect x="4" y="83" width="62" height="24" fill="#ead8ae"/><rect x="36" y="94" width="36" height="20" fill="#dd7335"/></g>'},
   {id:"component-64",markup:Array.from({length:64},(_,i)=>'<rect data-vf-label="Component '+String(i+1).padStart(2,"0")+'" x="'+(2+i%8*16)+'" y="'+(2+Math.floor(i/8)*16)+'" width="10" height="10" fill="'+(i%2?"#ba6cda":"#56bdb0")+'" opacity="'+(i%3?.65:1)+'"/>').join("")}
  ];
  const records=[];
  // Production-scale synthetic high-component and authored-geometry cases.
  const esc=s=>String(s).replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;");
  fixtures.push({id:"registered-127",w:960,h:1200,vb:"0 0 128 160",markup:Array.from({length:127},(_,i)=>'<rect data-vf-label="Region '+(i+1)+'" x="'+(3+i%10*12)+'" y="'+(3+Math.floor(i/10)*12)+'" width="8" height="8" rx="1" fill="'+(i%2?"#3668ad":"#ba65c7")+'" opacity="'+(i%3?.7:1)+'"/>').join("")});
  fixtures.push({id:"oracle-composition",w:960,h:1200,vb:"0 0 400 500",markup:study.groups.map(g=>'<g data-vf-label="'+esc(g.name)+'">'+g.paths.map((p,i)=>'<path data-vf-label="Plane '+(i+1)+'" '+Object.entries(p).map(([k,v])=>k+'="'+esc(v)+'"').join(" ")+'/>').join("")+'</g>').join("")});
  const toB64=b=>{let s="";for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s)};
  async function raster(svg,w,h){svg.setAttribute("width",w);svg.setAttribute("height",h);const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:"image/svg+xml"}));try{const im=new Image();im.src=url;await im.decode();const c=document.createElement("canvas");c.width=w;c.height=h;const ctx=c.getContext("2d");ctx.drawImage(im,0,0);return{c,pixels:ctx.getImageData(0,0,w,h).data}}finally{URL.revokeObjectURL(url)}}
  for(const f of fixtures){
   const w=f.w??128,h=f.h??128;
   const svg=new DOMParser().parseFromString('<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+(f.vb||"0 0 128 128")+'">'+f.markup+'</svg>',"image/svg+xml").documentElement;
   const atoms=layerAtoms(svg,"components"),master=await raster(svg.cloneNode(true),w,h),layers=[],expected=[],stack=document.createElement("canvas");stack.width=w;stack.height=h;const g=stack.getContext("2d");
   for(let i=0;i<atoms.length;i++){const l=await raster(isolatePSDLayer(svg,"components",i,i+1),w,h);g.drawImage(l.c,0,0);l.c.width=l.c.height=1;const p=cropPSDLayer(atoms[i].name,l.pixels,w,h);layers.push(p);expected.push({name:p.name,left:p.left,top:p.top,width:p.width,height:p.height,rgba:toB64(p.rgba)})}
   const merged=g.getImageData(0,0,w,h).data,comparison=comparePSDComposite(master.pixels,merged);
   if(!comparison.acceptable)throw Error(f.id+" source recomposition mismatch "+JSON.stringify(comparison));
   const bytes=await writeVerifiedPSD(w,h,layers,merged);if(bytes.byteLength<26)throw Error('Empty PSD bytes');
   records.push({id:f.id,w,h,expectedCount:atoms.length,comparison,bytes:toB64(bytes instanceof Uint8Array?bytes:new Uint8Array(bytes)),source:master.c.toDataURL("image/png"),merged:toB64(merged),layers:expected});
  }
  return records;
 },ART_STUDIES.find(s=>s.id==="composition"));
 const counts={"isolated-colors":3,"overlapping-glass":3,"masked-opacity-group":3,"component-64":64,"registered-127":127,"oracle-composition":11};
 for(const f of results){assert.equal(f.expectedCount,counts[f.id]);const {bytes,source,...metadata}=f;await writeFile(output+"/"+f.id+".psd",Buffer.from(bytes,"base64"));await writeFile(output+"/"+f.id+"-reference.png",Buffer.from(source.split(",")[1],"base64"));await writeFile(output+"/"+f.id+".json",JSON.stringify(metadata));}
 console.log("PSD audit generated "+results.length+" files, "+results.reduce((n,x)=>n+x.layers.length,0)+" isolated layers.");
}finally{await browser.close()}
