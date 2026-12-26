// Candidate evaluation only: exact version, no lifecycle scripts, no runtime publication.
import {readFile,mkdtemp,rm,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {execFileSync} from "node:child_process";
import {chromium} from "playwright";
import {combineMasks,offsetMask} from "../geometry-study.mjs";
import {prepareGeometryRequest,validateGeometryOutput,executePaperGeometry} from "./paper-geometry-adapter.mjs";
const temp=await mkdtemp(join(tmpdir(),"inklith-paper-audit-"));let browser;
try{
 await writeFile(join(temp,"package.json"),JSON.stringify({name:"inklith-paper-audit",version:"1.0.0",private:true,dependencies:{paper:"0.17.0"}}));
 execFileSync("npm",["install","--prefix",temp,"--ignore-scripts","--no-audit","--no-fund","--registry=https://registry.npmjs.org"],{stdio:"inherit"});
 const lock=JSON.parse(await readFile(join(temp,"package-lock.json"),"utf8")),pin=lock.packages["node_modules/paper"],keys=Object.keys(lock.packages).filter(k=>k!=="");
 if(keys.length!==1||pin?.version!=="0.17.0"||pin.resolved!=="https://registry.npmjs.org/paper/-/paper-0.17.0.tgz"||!/^sha512-[A-Za-z0-9+/]{86}==$/.test(pin.integrity||""))throw Error("Unexpected candidate package graph.");
 const root=join(temp,"node_modules","paper"),meta=JSON.parse(await readFile(join(root,"package.json"),"utf8"));if(meta.version!=="0.17.0"||meta.license!=="MIT"||Object.keys(meta.dependencies||{}).length)throw Error("Unexpected Paper metadata.");
 const license=await readFile(join(root,"LICENSE.txt"),"utf8");if(!/Permission is hereby granted/i.test(license))throw Error("Review candidate license.");
 console.log("Paper 0.17.0 observed npm integrity (not pre-approved): "+pin.integrity);
 const fixtures=JSON.parse(await readFile(new URL("./paper-geometry-fixtures.json",import.meta.url),"utf8"));
 browser=await chromium.launch({headless:true});const results=[];
 for(const fixture of fixtures){
  const request=prepareGeometryRequest(fixture),context=await browser.newContext(),page=await context.newPage();
  await page.route("**/*",r=>r.abort());
  try{
   await page.addScriptTag({path:join(root,"dist","paper-core.js")});
   // Check exact version and only path-data API. Each case gets a fresh browser context.
   const version=await page.evaluate(()=>globalThis.paper.version);if(version!=="0.17.0")throw Error("Unexpected browser Paper version "+version);
   const result=validateGeometryOutput(await page.evaluate(executePaperGeometry,request));
   const pixels=await page.evaluate(paths=>{const c=document.createElement("canvas");c.width=c.height=128;const x=c.getContext("2d",{willReadFrequently:true});return paths.map(d=>{x.clearRect(0,0,128,128);if(d)x.fill(new Path2D(d),"nonzero");const p=x.getImageData(0,0,128,128).data;return Array.from({length:128*128},(_,i)=>+(p[i*4+3]>=128));});},[...request.paths,result.d]);
   const actual=pixels.pop(),masks=pixels.map(p=>Uint8Array.from(p)),native=request.operation==="offset"?offsetMask(masks[0],128,128,request.distance):combineMasks(masks,128,128,request.operation);
   let disagree=0;for(let i=0;i<native.length;i++)if(native[i]!==actual[i])disagree++;
   const nativeArea=native.reduce((n,v)=>n+v,0),paperArea=result.area,analyticError=fixture.area===null?null:Math.abs(paperArea-fixture.area);
   results.push({name:fixture.name,paperArea,nativeSampleArea:nativeArea,expectedArea:fixture.area,analyticError,maskDisagreement:disagree,passesAnalytic:analyticError===null?null:analyticError<=0.01,editablePath:result.d.length>0});
  }catch(e){results.push({name:fixture.name,error:String(e.message||e).slice(0,400)});}
  finally{await context.close();}
 }
 console.log("PAPER_GEOMETRY_AUDIT "+JSON.stringify({version:meta.version,integrity:pin.integrity,results}));
 if(results.some(r=>r.error||r.passesAnalytic===false))process.exitCode=1;
}finally{if(browser)await browser.close();await rm(temp,{recursive:true,force:true});}
