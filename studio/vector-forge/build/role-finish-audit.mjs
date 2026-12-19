import {chromium} from "playwright";
import {mkdir,writeFile} from "node:fs/promises";
import assert from "node:assert/strict";
import {ART_STUDIES} from "./artistic-studies.mjs";
const output=process.argv[2]||"role-finish-audit";await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage(),base="http://127.0.0.1:8765";
 await page.route("**/*",r=>{const u=new URL(r.request().url());if(u.origin!==base)return r.abort();if(u.pathname==="/role-audit.html")return r.fulfill({contentType:"text/html",body:"<!doctype html><html><body></body></html>"});return r.continue()});
 await page.goto(base+"/role-audit.html");
 const report=await page.evaluate(async studies=>{
 const {planSceneMaterial}=await import("/scene-material.mjs"),{createSurfaceRenderer}=await import("/surface-render.mjs");
 const material={helmet:"metal",skull:"ceramic",armor:"metal",blackwork:"matte",composition:"ceramic"},variants=["source","rounded","directional","diffuse"],ns="http://www.w3.org/2000/svg",rows=[];
 const make=(tag,attrs)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e};
 const sheet=document.createElement("canvas");sheet.width=variants.length*240;sheet.height=studies.length*264+26;const c=sheet.getContext("2d");c.fillStyle="#e8e5df";c.fillRect(0,0,sheet.width,sheet.height);c.fillStyle="#231b2c";c.font="14px sans-serif";variants.forEach((v,i)=>c.fillText(v,12+240*i,18));
 function build(s,variant){
  const svg=make("svg",{viewBox:"0 0 400 400",width:"400",height:"400"}),members=[],paths=[];
  for(const [i,g] of s.groups.entries()){const node=make("g",{id:"study-"+i});svg.append(node);for(const [j,p] of g.paths.entries()){const id="vf-study-"+i+"-"+j,e=make("path",{...p,id});node.append(e);paths.push(e);
   const role=g.name===s.material[0]&&j===s.material[1]?"base":g.name===s.material[0]&&j===1&&s.id==="armor"?"plane":"detail";
   members.push({id,role,color:p.fill,eligible:/^#[0-9a-f]{6}$/i.test(p.fill)});
  }}
  let changed=0,protectedCount=0;
  if(variant!=="source"){const plan=planSceneMaterial(members,{}, {material:material[s.id],strength:.7,angle:315,form:variant,protectInk:true});changed=plan.changed;protectedCount=plan.rows.filter(x=>x.status==="protected dark ink").length;let i=0;const renderer=createSurfaceRenderer(()=> "vf-role-paint-"+(++i));for(const e of paths){if(plan.effects[e.id])e.setAttribute("fill",renderer.componentSurfacePaint(svg,plan.effects[e.id],e));}}
  const signature=paths.map(e=>[e.id,e.getAttribute("d"),e.getAttribute("stroke"),e.getAttribute("stroke-width"),e.getAttribute("fill-rule"),e.getAttribute("fill-opacity")]);
  const protectedFills=paths.filter((e,i)=>members[i].role!=="base"&&members[i].role!=="plane").map(e=>[e.id,e.getAttribute("fill")]);
  return{svg,signature,protectedFills,changed,protectedCount}
 }
 async function raster(svg,size){const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:"image/svg+xml"}));try{const im=new Image();im.src=url;await im.decode();const cv=document.createElement("canvas");cv.width=cv.height=size;const ctx=cv.getContext("2d");ctx.drawImage(im,0,0,size,size);return{cv,pixels:ctx.getImageData(0,0,size,size).data}}finally{URL.revokeObjectURL(url)}}
 for(const [i,s] of studies.entries()){
  const baseline=build(s,"source"),original=await raster(baseline.svg,400);
  c.fillStyle="#231b2c";c.fillText(s.title,10,26+i*264+17);
  for(const [j,v] of variants.entries()){const b=build(s,v),r=await raster(b.svg,400),small=await raster(b.svg,128);let maxAlpha=0,delta=0,count=0;for(let k=0;k<r.pixels.length;k+=4){maxAlpha=Math.max(maxAlpha,Math.abs(r.pixels[k+3]-original.pixels[k+3]));if(r.pixels[k+3]===255&&original.pixels[k+3]===255){delta+=Math.max(...[0,1,2].map(q=>Math.abs(r.pixels[k+q]-original.pixels[k+q])));count++}}const x=j*240,y=26+i*264+24;c.fillStyle="#c8c4c0";c.fillRect(x,y,240,240);c.drawImage(r.cv,x,y,240,240);rows.push({id:s.id,variant:v,changed:b.changed,protectedInk:b.protectedCount,geometryPreserved:JSON.stringify(b.signature)===JSON.stringify(baseline.signature),protectedFillsPreserved:JSON.stringify(b.protectedFills)===JSON.stringify(baseline.protectedFills),maxAlpha,meanInteriorDelta:count?delta/count:0,smallRasterPixels:small.pixels.length/4})}
 }
 return{rows,contact:sheet.toDataURL("image/png")};
 },ART_STUDIES.filter(s=>["helmet","skull","armor","blackwork","composition"].includes(s.id)));
 const {rows,contact}=report;await writeFile(output+"/role-finish-contact-sheet.png",Buffer.from(contact.split(",")[1],"base64"));await writeFile(output+"/role-finish-report.json",JSON.stringify(rows,null,2));
 assert.equal(rows.length,20);for(const r of rows){assert.ok(r.geometryPreserved&&r.protectedFillsPreserved);assert.ok(r.maxAlpha<=2);if(r.id==="blackwork"&&r.variant!=="source"){assert.equal(r.protectedInk,1);assert.equal(r.changed,0);assert.equal(r.meanInteriorDelta,0)}}
 console.log("ROLE FINISH PASS: 20 rendered studies; protected geometry, fills, alpha and dark ink preserved.");
}finally{await browser.close()}
