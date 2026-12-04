// Actual production surface renderer; no AI, credentials, external artwork or network.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdir,writeFile} from "node:fs/promises";
const output=process.argv[2]||"material-audit";
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage();const base="http://127.0.0.1:8765";
 await page.route("**/*",r=>{const u=new URL(r.request().url());if(u.origin!==base)return r.abort();if(u.pathname==="/material-audit.html")return r.fulfill({contentType:"text/html",body:"<!doctype html><html><head><meta http-equiv='Content-Security-Policy' content=\"default-src 'self'; script-src 'self'; style-src 'unsafe-inline'; img-src data: blob:\"></head><body></body></html>"});return r.continue();});
 await page.goto(base+"/material-audit.html");
 const result=await page.evaluate(async()=>{
  const {createSurfaceRenderer}=await import("/surface-render.mjs"),{generateProceduralSurface}=await import("/procedural-surface.mjs"),{computePrecision,loadPrecisionLibrary}=await import("/precision-geometry.mjs");
  const fixtures=[
   {name:"Curved armor lens",d:"M80 200 Q200 30 320 200 Q200 370 80 200Z",rule:"nonzero",color:"#8060aa",recipe:"metal",profile:"polished"},
   {name:"Perforated enamel medallion",d:"M200 42A158 158 0 1 1 200 358A158 158 0 1 1 200 42Z M200 126A74 74 0 1 0 200 274A74 74 0 1 0 200 126Z",rule:"evenodd",color:"#236f87",recipe:"porcelain",profile:"ceramic"},
   {name:"Angular mechanical plate",d:"M52 98L164 44 340 86 312 252 232 352 74 292 100 192Z",rule:"nonzero",color:"#b59151",recipe:"metal",profile:"brushed"},
   {name:"Elongated curved ornament",d:"M36 219 C78 103 159 93 200 172 S316 268 364 146 L364 190 C320 319 248 323 200 229 S98 166 36 259Z",rule:"nonzero",color:"#9d494c",recipe:"rubber",profile:"ceramic"}
  ];
  const variants=["source","optical","sampled","continuous-3","continuous-8","procedural-continuous"],sizes=[256,768],rows=[],images=[];
  const paper=await loadPrecisionLibrary(),offsets=[];
  for(const [name,d,distance,expected] of [["rectangle","M20 20H120V100H20Z",-10,4800],["circle","M100 40A60 60 0 1 1 100 160A60 60 0 1 1 100 40Z",-10,Math.PI*2500],["lens",fixtures[0].d,-8,null],["ring",fixtures[1].d,-8,null]]){
   try{const t=performance.now(),r=computePrecision(paper,{operation:"offset",operands:[{d,matrix:[1,0,0,1,0,0]}],distance});offsets.push({name,distance,area:r.area,bounds:r.bounds,expected,error:expected?Math.abs(r.area-expected)/expected:null,ms:performance.now()-t});}
   catch(e){offsets.push({name,errorMessage:e.message});}
  }
  const ns="http://www.w3.org/2000/svg",canvas=document.createElement("canvas");
  function svgFor(f,variant){
   const svg=new DOMParser().parseFromString('<svg xmlns="'+ns+'" viewBox="0 0 400 400" width="400" height="400"><path id="vf-audit-shape" d="'+f.d+'" fill-rule="'+f.rule+'" fill="'+f.color+'" stroke="#201b2b" stroke-width="6" stroke-linejoin="round"/></svg>',"image/svg+xml").documentElement;
   let n=0;const renderer=createSurfaceRenderer(()=> "vf-audit-"+(++n)),el=svg.querySelector("path");
   if(variant!=="source"){
    const form=variant==="sampled"?{mode:"bevel",width:.18,strength:.65}:variant.startsWith("continuous")||variant==="procedural-continuous"?{mode:"bevel",engine:"continuous",quality:variant==="continuous-3"?3:8,width:.18,strength:.65}:null;
    const texture=variant==="procedural-continuous"?{...generateProceduralSurface({family:f.profile==="brushed"?"brushed":"ceramic",seed:42,depth:.8,direction:45}),strength:.45,repeat:2}:null;
    const e={recipe:f.recipe,color:f.color,translucency:0,roughness:.28,metallic:f.recipe==="metal"?.85:0,relief:.65,intensity:.85,lightAngle:315,rig:{elevation:45,key:1,fill:.35,rim:.15,temperature:5600},optics:{profile:f.profile,form:"rounded",ior:1.5,anisotropy:.35,reflection:.8},formDetail:form,texture};
    if(form)renderer.contourGeometry(el,true);
    el.setAttribute("fill",renderer.componentSurfacePaint(svg,e,el));
    if(form&&!svg.querySelector('[data-vf-label^="'+(form.engine==="continuous"?"Continuous contour /":"Shape-aware /")+'"] path'))throw Error("Missing actual overlay: "+f.name+" / "+variant);
   }
   if(el.getAttribute("d")!==f.d||el.getAttribute("stroke")!=="#201b2b"||el.getAttribute("fill-rule")!==f.rule)throw Error("Master geometry altered.");
   return new XMLSerializer().serializeToString(svg);
  }
  async function render(svg,size){
   const url=URL.createObjectURL(new Blob([svg],{type:"image/svg+xml"}));
   try{const img=new Image();img.src=url;await img.decode();canvas.width=canvas.height=size;const ctx=canvas.getContext("2d",{willReadFrequently:true});ctx.drawImage(img,0,0,size,size);return {pixels:ctx.getImageData(0,0,size,size).data,png:size===256?canvas.toDataURL("image/png"):null};}finally{URL.revokeObjectURL(url);}
  }
  for(const f of fixtures)for(const size of sizes){
   const baseline=await render(svgFor(f,"source"),size);
   for(const variant of variants){
    const t=performance.now(),svg=svgFor(f,variant),buildMs=performance.now()-t,r=await render(svg,size),again=await render(svgFor(f,variant),size);
    let alphaMax=0,alphaChanged=0,newOpaque=0,colorDelta=0,inside=0,deterministic=true;
    for(let i=0;i<r.pixels.length;i+=4){
     const a=baseline.pixels[i+3],b=r.pixels[i+3],delta=Math.abs(a-b);alphaMax=Math.max(alphaMax,delta);alphaChanged+=+(delta>2);newOpaque+=+(a===0&&b>2);
     if(a===255&&b===255){inside++;colorDelta+=Math.max(...[0,1,2].map(c=>Math.abs(baseline.pixels[i+c]-r.pixels[i+c])));}
     for(let c=0;c<4;c++)if(r.pixels[i+c]!==again.pixels[i+c])deterministic=false;
    }
    const rec={fixture:f.name,variant,size,svgBytes:new TextEncoder().encode(svg).length,buildMs,alphaMax,alphaChanged,newOpaque,meanInteriorColorDelta:inside?colorDelta/inside:0,deterministic};rows.push(rec);
    if(r.png)images.push({name:f.name,variant,png:r.png});
   }
  }
  // Contact sheet assembled from actual rendered PNGs, not conceptual illustrations.
  const sheet=document.createElement("canvas");sheet.width=variants.length*256;sheet.height=fixtures.length*288+32;const g=sheet.getContext("2d");g.fillStyle="#e8e6e4";g.fillRect(0,0,sheet.width,sheet.height);g.fillStyle="#222";g.font="15px sans-serif";
  variants.forEach((v,i)=>g.fillText(v,i*256+12,22));
  for(let row=0;row<fixtures.length;row++){g.fillText(fixtures[row].name,12,32+row*288+18);for(let col=0;col<variants.length;col++){const img=new Image();img.src=images[row*variants.length+col].png;await img.decode();const x=col*256,y=32+row*288+26;g.fillStyle="#c7c4c1";g.fillRect(x,y,256,256);g.drawImage(img,x,y);}}
  return {rows,offsets,contact:sheet.toDataURL("image/png")};
 });
 const {contact,...report}=result;
 await writeFile(output+"/material-contact-sheet.png",Buffer.from(contact.split(",")[1],"base64"));await writeFile(output+"/material-audit.json",JSON.stringify(report,null,2)+"\n");
 console.log("MATERIAL_AUDIT "+JSON.stringify(report));
 assert.equal(report.rows.length,48);for(const row of report.rows){assert.ok(row.deterministic,JSON.stringify(row));assert.equal(row.newOpaque,0,JSON.stringify(row));assert.ok(row.alphaMax<=2,JSON.stringify(row));}
 assert.ok(report.rows.filter(r=>r.variant==="continuous-8").every(r=>r.meanInteriorColorDelta>1));
 assert.ok(report.offsets[0].error<1e-8);assert.ok(report.offsets[1].error<.02);
 console.log("Actual material render audit passed: 48 cases, original silhouettes and outlines, repeat rendering, Paper inset reference.");
}finally{await browser.close();}
