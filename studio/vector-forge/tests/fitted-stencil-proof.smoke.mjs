import {chromium} from "playwright";
import assert from "node:assert/strict";
import {readFile,writeFile} from "node:fs/promises";
import {readMotionZip} from "../motion-preview.mjs";
import {waitForPredicate} from "./csp-poll.mjs";
import {inflateSync} from "node:zlib";
import {createHash} from "node:crypto";
const browser=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const dir=process.env.INKLITH_EVIDENCE_DIR;
try{
const p=await browser.newPage({viewport:{width:1366,height:900},acceptDownloads:true,hasTouch:true}),$=s=>p.locator(s),errors=[],posts=[];
p.on("pageerror",e=>errors.push(e.message));p.on("dialog",d=>d.accept());await p.route("**/api/**",r=>{if(r.request().method()!=="GET")posts.push(r.request().url());return r.fulfill({status:503,json:{error:"Offline fixture"}});});
const click=id=>$(id).evaluate(e=>e.click()),change=(id,v)=>$(id).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event("change",{bubbles:true}));},v),dl=async id=>{const d=p.waitForEvent("download");await click(id);return readFile(await(await d).path());};
const ready=()=>$("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached",timeout:30000});
const svg=await readFile(new URL("fixtures/caliber-botanical-crest.svg",import.meta.url),"utf8");
await p.goto("http://127.0.0.1:8765/?experience=1");await ready();
await $("#import-project").setInputFiles({name:"crest.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,id:"vf-proof-crest",name:"Botanical crest",svg,effects:{}}))});await $("#stage #vf-petal-east").waitFor({state:"attached"});
await $('[data-destination="tattoo"]').click();await $("#native-uv-region-info").filter({hasText:"0/12 tattoos"}).waitFor({state:"attached"});
await click("#native-uv-capture");await $("#native-uv-list option").nth(1).waitFor({state:"attached"});await change("#native-uv-width","8");await change("#native-uv-art-height","8");
const id=await $("#native-uv-list").inputValue(),before=JSON.parse(await dl("#native-uv-save"));
await $("#experience-tattoo-steps").getByRole("button",{name:"Stencil & print"}).click();await $("#fitted-print-select").waitFor({state:"visible"});await $("#fitted-print-select").selectOption(id);
const screenshot=async name=>{if(dir)await p.screenshot({path:dir+"/"+name+".png"});};
 const proof=$("#fitted-stencil-preview"),caption=$("#fitted-stencil-caption"),threshold=$("#fitted-stencil-threshold");
 await proof.waitFor({state:"visible"});assert.equal(await proof.getAttribute("data-proof-source"),"snapshot");assert.deepEqual(await proof.evaluate(c=>[c.width,c.height]),[560,560],"square fitted frame must display square, even with a non-square source");
 const originalCoverage=Number(await proof.getAttribute("data-coverage"));assert.ok(originalCoverage>0&&originalCoverage<1);assert.match(await caption.textContent(),/2 pages/);
 await screenshot("after-desktop");
 await $("#fitted-stencil-view-toggle").click();assert.equal(await $("#fitted-proof-board").isVisible(),false);await $("#fitted-stencil-view-toggle").click();assert.ok(await $("#fitted-proof-board").isVisible());
 await threshold.fill("0");await threshold.dispatchEvent("change");await caption.filter({hasText:"No dark coverage"}).waitFor();
 assert.equal(await $("#preflight-black").inputValue(),"0");
 await $("#fitted-print-snapshot").click();await $("#fitted-print-feedback").filter({hasText:"No dark coverage"}).waitFor();
 await threshold.fill("45");await threshold.dispatchEvent("change");assert.equal(await proof.getAttribute("data-coverage"),String(originalCoverage));
 const normal=await proof.evaluate(c=>c.toDataURL());
 await $("#print-mirror").evaluate(e=>{e.checked=true;e.dispatchEvent(new Event("change",{bubbles:true}));});
 await caption.filter({hasText:"mirrored"}).waitFor();assert.notEqual(await proof.evaluate(c=>c.toDataURL()),normal);
 const snapshot=readMotionZip(await dl("#fitted-print-snapshot")),sm=JSON.parse(Buffer.from(snapshot.read("04-placement-print.json")));
 assert.equal(sm.stencilEncoding,"lossless grayscale PDF");assert.equal(sm.darkCoverage,originalCoverage);assert.equal(sm.mirror,true);
 // Independently extract PDF Flate streams and compare each exact grayscale
 // raster against a separately constructed native-source pixel oracle.
 const verify=async(zip,meta,png)=>{
  const pdf=Buffer.from(zip.read("01-selected-dark-stencil.pdf")),str=pdf.toString("latin1"),pages=[];
  const rx=/\/Subtype \/Image \/Width (\d+) \/Height (\d+) \/ColorSpace \/DeviceGray \/BitsPerComponent 8 \/Filter \/FlateDecode \/Length (\d+) >>\nstream\n/g;
  for(const m of str.matchAll(rx)){const start=m.index+m[0].length,bytes=inflateSync(pdf.subarray(start,start+Number(m[3])));assert.equal(bytes.length,Number(m[1])*Number(m[2]));pages.push({w:Number(m[1]),h:Number(m[2]),sha:createHash("sha256").update(bytes).digest("hex")});}
  assert.equal(pages.length,meta.pages);assert.doesNotMatch(str,/DCTDecode/);assert.match(str,/50 mm check - actual size/);
  const oracle=await p.evaluate(async({encoded,meta})=>{
   const im=new Image();im.src="data:image/png;base64,"+encoded;await im.decode();
   const source=document.createElement("canvas");source.width=im.width;source.height=im.height;
   const ctx=source.getContext("2d",{willReadFrequently:true});ctx.drawImage(im,0,0);
   const raw=ctx.getImageData(0,0,im.width,im.height),a=raw.data;
   for(let i=0;i<a.length;i+=4){if(.2126*a[i]+.7152*a[i+1]+.0722*a[i+2]>meta.darkThreshold)a[i+3]=0;a[i]=a[i+1]=a[i+2]=0;}
   const mask=document.createElement("canvas");mask.width=im.width;mask.height=im.height;mask.getContext("2d").putImageData(raw,0,0);
   const [pw,ph]=meta.paper==="a4"?[210,297]:[215.9,279.4],cw=pw-24,ch=ph-32,
   starts=(len,cap)=>{const arr=[0];while(arr.at(-1)+cap<len-1e-7)arr.push(arr.at(-1)+cap-meta.overlapMM);return arr;}, out=[];
   for(const y of starts(meta.heightMM,ch))for(const x of starts(meta.widthMM,cw)){
    const tw=Math.min(cw,meta.widthMM-x),th=Math.min(ch,meta.heightMM-y),c=document.createElement("canvas");
    c.width=Math.max(1,Math.round(tw/meta.widthMM*im.width));c.height=Math.max(1,Math.round(th/meta.heightMM*im.height));
    const d=c.getContext("2d");d.fillStyle="#fff";d.fillRect(0,0,c.width,c.height);
    const sx=(meta.mirror?meta.widthMM-x-tw:x)/meta.widthMM*im.width;
    if(meta.mirror){d.translate(c.width,0);d.scale(-1,1);}
    d.drawImage(mask,sx,y/meta.heightMM*im.height,tw/meta.widthMM*im.width,th/meta.heightMM*im.height,0,0,c.width,c.height);
    const data=d.getImageData(0,0,c.width,c.height).data,gray=new Uint8Array(c.width*c.height);for(let i=0;i<gray.length;i++)gray[i]=data[i*4];
    const digest=await crypto.subtle.digest("SHA-256",gray);out.push({w:c.width,h:c.height,sha:Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,"0")).join("")});c.width=c.height=1;
   }
   return out;
  },{encoded:Buffer.from(png).toString("base64"),meta});assert.deepEqual(pages,oracle,"exact source-derived grayscale pixels of every native PDF tile");console.log("Independent exact PDF tile digests",meta.source,pages);
  return pdf;
 };
 const snapshotPdf=await verify(snapshot,sm,snapshot.read("02-selected-color-reference.png"));
 if(dir)await writeFile(dir+"/snapshot-lossless.pdf",snapshotPdf);
 await $("#fitted-stencil-review-matching").click();await waitForPredicate(p,()=>document.querySelector("#fitted-stencil-preview")?.dataset.proofSource==="matching",null,{timeout:60000});
 assert.match(await caption.textContent(),/300 minimum PPI/);await screenshot("after-matching-desktop");
 const matching=readMotionZip(await dl("#fitted-print-native")),mm=JSON.parse(Buffer.from(matching.read("04-placement-print.json")));
 assert.equal(mm.source,"verified matching editable artwork render");assert.ok(mm.sourcePPI.every(x=>x>=299.8));assert.equal(mm.darkCoverage,Number(await proof.getAttribute("data-coverage")));
 const finalPdf=await verify(matching,mm,matching.read("05-matching-print-render.png"));
 if(dir){await writeFile(dir+"/matching-lossless.pdf",finalPdf);await writeFile(dir+"/matching-color.png",matching.read("05-matching-print-render.png"));await writeFile(dir+"/proof-pdf-results.json",JSON.stringify({snapshot:sm,matching:mm},null,2));}
 // Change paper/threshold invalidates the matching proof; the same source
 // cannot silently masquerade as the prior verified render.
 await change("#print-paper","a4");assert.equal(await proof.getAttribute("data-proof-source"),"snapshot");
 await p.setViewportSize({width:820,height:1180});await screenshot("after-tablet");
 await p.setViewportSize({width:390,height:844});await proof.scrollIntoViewIfNeeded();await screenshot("after-phone");
 assert.deepEqual(JSON.parse(await dl("#native-uv-save")),before);assert.equal(await $("#native-uv-list").inputValue(),id);
 await $("#save-state").filter({hasText:"Unified local draft saved"}).waitFor({state:"attached",timeout:30000});await p.reload();await ready();
 await $('[data-destination="tattoo"]').click();await $("#native-uv-region-info").filter({hasText:"1/12 tattoos"}).waitFor({state:"attached"});await $("#experience-tattoo-steps").getByRole("button",{name:"Stencil & print"}).click();await $("#fitted-print-select").selectOption(id);await proof.waitFor({state:"visible"}).catch(async e=>{console.error("Proof state",await p.evaluate(()=>({panel:document.body.dataset.activePanel,sheet:document.body.dataset.phoneSheet,viewport:getComputedStyle(document.querySelector("#viewport")).display,board:document.querySelector("#fitted-proof-board").hidden,classes:document.body.className})));await screenshot("reload-hidden");throw e;});
 assert.equal(await proof.getAttribute("data-proof-source"),"snapshot");assert.equal(await threshold.inputValue(),"45");assert.match(await caption.textContent(),/mirrored/);
 assert.deepEqual(JSON.parse(await dl("#native-uv-save")),before);assert.deepEqual(errors,[]);assert.deepEqual(posts,[]);
 console.log("Fitted tattoo proof: native mask/blank refusal, mirror, direct threshold, exact grayscale PDF tile digests, matching artwork verification, paper invalidation, tablet/phone, reload and unchanged anatomy passed.");
}finally{await browser.close();}
