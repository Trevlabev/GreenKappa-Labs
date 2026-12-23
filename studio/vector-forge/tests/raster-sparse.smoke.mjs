import {chromium} from "playwright";
import assert from "node:assert/strict";
import {writeFile} from "node:fs/promises";
const browser=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox"]});
try{
 const page=await browser.newPage();
 await page.route("**/blank.html",r=>r.fulfill({contentType:"text/html",body:"<!doctype html><title>Raster benchmark</title>"}));await page.goto("http://127.0.0.1:8765/blank.html");
 const results=await page.evaluate(async()=>{
  const {createSparseRasterStroke,drawRasterStamp}=await import("/raster-paint.mjs");
  const c=(w,h)=>{const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;return canvas;};
  const tip=c(64,64),tc=tip.getContext("2d"),gradient=tc.createRadialGradient(32,32,4,32,32,32);gradient.addColorStop(0,"#c61a5d");gradient.addColorStop(.6,"#c61a5d99");gradient.addColorStop(1,"#c61a5d00");tc.fillStyle=gradient;tc.fillRect(0,0,64,64);
  const out=[];
  for(const [w,h] of [[1024,1024],[2550,3300],[4096,4096]]){
   const origin=c(w,h),oc=origin.getContext("2d");oc.fillStyle="#d7c6a4";oc.fillRect(0,0,w,h);oc.clearRect(250,240,80,100);
   const dabs=Array.from({length:180},(_,i)=>({x:180+i*1.8,y:250+Math.sin(i/18)*70,diameter:20+i%11,alpha:.25+.5*(i%17)/16,angle:i/50,tiltX:i%90,tiltY:20}));
   for(const erase of [false,true]){
    const sparse=c(w,h),sc=sparse.getContext("2d"),baseline=c(w,h),bc=baseline.getContext("2d"),stamp=c(w,h),st=stamp.getContext("2d");
    sc.drawImage(origin,0,0);const sparseStroke=createSparseRasterStroke(w,h,c);
    let baseMs=0,sparseMs=0;
    for(let i=0;i<dabs.length;i+=12){let t=performance.now();for(const d of dabs.slice(i,i+12))drawRasterStamp(st,tip,d,true);bc.clearRect(0,0,w,h);bc.drawImage(origin,0,0);bc.globalAlpha=.63;bc.globalCompositeOperation=erase?"destination-out":"source-over";bc.drawImage(stamp,0,0);bc.globalAlpha=1;bc.globalCompositeOperation="source-over";baseMs+=performance.now()-t;t=performance.now();for(const d of dabs.slice(i,i+12))sparseStroke.stamp(tip,d,true);sparseStroke.compose(sc,origin,.63,erase);sparseMs+=performance.now()-t;}
    const data=bc.getImageData(0,0,w,h).data,actual=sc.getImageData(0,0,w,h).data;let differing=0,maxDelta=0,alphaDelta=0,premultDelta=0;for(let k=0;k<data.length;k++){const d=Math.abs(data[k]-actual[k]);if(d){differing++;maxDelta=Math.max(maxDelta,d);if(k%4===3)alphaDelta=Math.max(alphaDelta,d);else{const a=k-k%4+3;premultDelta=Math.max(premultDelta,Math.abs(Math.round(data[k]*data[a]/255)-Math.round(actual[k]*actual[a]/255)));}}}
    const stats=sparseStroke.stats();sparseStroke.compose(sc,origin,.63,erase);const after=sc.getImageData(0,0,w,h).data;let repeatDelta=0;for(let k=0;k<after.length;k++)if(after[k]!==actual[k])repeatDelta++;
    out.push({w,h,erase,stats,stampBytes:stats.allocatedPixels*4,baselineStampBytes:w*h*4,baselineMs:+baseMs.toFixed(2),sparseMs:+sparseMs.toFixed(2),differing,maxDelta,alphaDelta,premultDelta,repeatDelta});
    sparseStroke.dispose();if(sparseStroke.stats().allocatedPixels!==0)throw Error("Tile backing leaked");
    for(const x of [sparse,baseline,stamp])x.width=x.height=1;
   }
   origin.width=origin.height=1;
  }
  return out;
 });
 for(const x of results){assert.equal(x.repeatDelta,0);assert.ok(x.alphaDelta<=1&&x.premultDelta<=2,JSON.stringify(x));assert.ok(x.stats.allocatedPixels<x.stats.fullPixels);assert.ok(x.stats.compositedPixels<x.stats.fullPixels*15);}
 console.log(JSON.stringify({environment:browser.version(),scope:"Raster stroke compositor only; does not certify high-resolution project persistence, iPad or device performance",results},null,2));
 if(process.env.INKLITH_EVIDENCE_DIR)await writeFile(process.env.INKLITH_EVIDENCE_DIR+"/raster-sparse-benchmark.json",JSON.stringify(results,null,2));
}finally{await browser.close();}
