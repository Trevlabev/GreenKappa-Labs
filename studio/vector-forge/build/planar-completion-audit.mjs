// Controlled planar completion experiment using original artistic corpus.
import {chromium} from "playwright";
import {mkdir,writeFile} from "node:fs/promises";
import assert from "node:assert/strict";
import {ART_STUDIES} from "./artistic-studies.mjs";
import {completePlanarQuad,compareCompletion} from "./planar-completion.mjs";
const output=process.argv[2]||"completion-audit";await mkdir(output,{recursive:true});
// Explicit synthetic guide coordinates; some supporting edges are partly or wholly hidden.
// These are supplied priors, NOT recovered from visible pixels; 1–2 unit perturbations model guide error.
const cases=[
 {id:"occlusion",group:"card",guides:[[[155,65],[250,50]],[[285,75],[316,241]],[[294,277],[194,295]],[[162,270],[134,101]]]},
 {id:"composition",group:"left card",guides:[[[72,97],[132,83]],[[159,107],[182,219]],[[166,253],[103,267]],[[81,248],[57,130]]]},
 {id:"composition",group:"right card",guides:[[[280,177],[335,189]],[[345,217],[321,322]],[[303,341],[245,328]],[[236,300],[258,201]]]}
].map(c=>({...c,study:ART_STUDIES.find(s=>s.id===c.id),quad:completePlanarQuad(c.guides,400,400)}));
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage();await page.route("**/*",r=>r.abort());
 const result=await page.evaluate(cases=>{
 const size=320,s=320/400,n=size*size;
 const make=()=>{const c=document.createElement("canvas");c.width=c.height=size;const x=c.getContext("2d",{willReadFrequently:true});x.scale(s,s);return {c,x};};
 const path=(x,p,mask=false)=>{const d=new Path2D(p.d);if(p.fill!=="none"){x.fillStyle=mask?"#fff":p.fill;x.globalAlpha=mask?1:Number(p["fill-opacity"]??1);x.fill(d,p["fill-rule"]||"nonzero");}x.globalAlpha=1;if(p.stroke&&p.stroke!=="none"){x.strokeStyle=mask?"#fff":p.stroke;x.lineWidth=Number(p["stroke-width"]||1);x.stroke(d);}};
 const read=x=>x.getImageData(0,0,size,size).data;
 const rows=[],sheet=document.createElement("canvas");sheet.width=4*size;sheet.height=cases.length*(size+30)+28;const ctx=sheet.getContext("2d");ctx.fillStyle="#e6e2dd";ctx.fillRect(0,0,sheet.width,sheet.height);ctx.font="15px sans-serif";ctx.fillStyle="#221b2c";["Composite","Visible geometry","Guided completion","Known full geometry"].forEach((v,i)=>ctx.fillText(v,i*size+8,20));
 for(const [i,c] of cases.entries()){
  const index=c.study.groups.findIndex(g=>g.name===c.group),target=c.study.groups[index].paths[0];
  const original=make(),truth=make(),foreground=make(),guided=make();
  for(const g of c.study.groups)for(const p of g.paths)path(original.x,p);
  truth.x.fillStyle="#fff";truth.x.fill(new Path2D(target.d),target["fill-rule"]||"nonzero");
  for(const g of c.study.groups.slice(index+1))for(const p of g.paths)path(foreground.x,p,true);
  guided.x.fillStyle="#fff";guided.x.fill(new Path2D(c.quad.d));
  const t=read(truth.x),f=read(foreground.x),a=read(guided.x),T=[],V=[],A=[];
  for(let k=0;k<n;k++){T.push(+(t[k*4+3]>=128));V.push(+(t[k*4+3]>=128&&f[k*4+3]<128));A.push(+(a[k*4+3]>=128));}
  function image(mask){const q=make(),img=q.x.createImageData(size,size);for(let k=0;k<n;k++)if(mask[k]){img.data[k*4]=47;img.data[k*4+1]=124;img.data[k*4+2]=142;img.data[k*4+3]=255;}q.x.putImageData(img,0,0);return q.c;}
  const y=28+i*(size+30);ctx.fillStyle="#221b2c";ctx.fillText(c.id+" / "+c.group,8,y+19);
  [original.c,image(V),image(A),image(T)].forEach((canvas,j)=>{ctx.fillStyle="#d0cbc5";ctx.fillRect(j*size,y+28,size,size);ctx.drawImage(canvas,j*size,y+28);});
  rows.push({id:c.id,group:c.group,guides:c.guides,quad:c.quad,truth:T,visible:V,candidate:A});
 }
 return {rows,png:sheet.toDataURL("image/png")};
 },cases);
 const rows=result.rows.map(({truth,visible,candidate,...meta})=>({...meta,visibleOnly:compareCompletion(truth,visible,visible),guided:compareCompletion(truth,visible,candidate)}));
 await writeFile(output+"/planar-completion.png",Buffer.from(result.png.split(",")[1],"base64"));await writeFile(output+"/planar-completion.json",JSON.stringify({schemaVersion:1,resolution:320,assistance:"explicit synthetic supporting edge guides; no automatic inference",rows},null,2)+"\n");
 console.log("PLANAR_COMPLETION "+JSON.stringify(rows));
 for(const r of rows){assert.ok(r.visibleOnly.hidden>0,JSON.stringify(r));assert.ok(r.guided.iou>.95,JSON.stringify(r));assert.ok(r.guided.hiddenRecall>.90,JSON.stringify(r));assert.ok(r.guided.visibleRecall>.95,JSON.stringify(r));}
}finally{await browser.close();}
