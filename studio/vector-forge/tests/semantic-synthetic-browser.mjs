import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const locked=JSON.parse(readFileSync(new URL("../build/semantic-synthetic-v1-baseline.json",import.meta.url),"utf8"));
import {manifest,fixtureSHA256,engineSHA256,syntheticSVG,evaluateCase,aggregate} from "../build/semantic-synthetic-benchmark.mjs";
export async function verifySemanticSyntheticBenchmark(page){
 const families=new Set();const report={version:manifest.version,fixtureSHA256,engineSHA256,settings:manifest.settings,environment:{node:process.version,platform:process.platform,arch:process.arch,chromium:page.context().browser().version()},scope:manifest.scope,groups:{}};
 const splitRows={development:{},evaluation:{}};
 for(const fixture of manifest.cases){
  assert.ok(!families.has(fixture.family));families.add(fixture.family);
  const owners=fixture.shapes.flatMap((s,i)=>s[7]==="protected"?[["vf-"+i,"soi-protected"]]:[]);
  // Only SVG, owner information and method options cross into the predictor, never labels.
  const result=await page.evaluate(async ({svg,owners,settings})=>{
   const {measureSemanticSources,proposeSemanticGroups}=await import("./transform-tools.mjs");
   const host=document.createElement("div");host.style.cssText="position:absolute;left:-10000px;top:0;pointer-events:none;";
   const root=new DOMParser().parseFromString(svg,"image/svg+xml").documentElement;
   host.append(document.importNode(root,true));document.body.append(host);
   try{
    const source=host.firstElementChild,before=source.outerHTML,els=[...source.querySelectorAll('[id^="vf-"]')];
    const measured=measureSemanticSources(source,els,new Map(owners)),outputs={},timings={};
    for(const method of settings.methods){
     const options={threshold:settings.threshold,maxGroups:settings.maxGroups,method};
     outputs[method]=proposeSemanticGroups(measured.records,options);
     const original=JSON.stringify(outputs[method]);
     if(JSON.stringify(proposeSemanticGroups([...measured.records].reverse(),options))!==original)throw Error("Nondeterministic grouping");
     const samples=[];for(let i=0;i<7;i++){const start=performance.now();proposeSemanticGroups(measured.records,options);samples.push(performance.now()-start);}
     timings[method]=samples.sort((a,b)=>a-b);
    }
    if(source.outerHTML!==before)throw Error("Source SVG modified");
    return {...measured,outputs,timings};
   }finally{host.remove();}
  },{svg:syntheticSVG(fixture),owners,settings:manifest.settings});
  const excluded=fixture.shapes.flatMap((s,i)=>["clipped-masked-filtered","hidden","generated"].includes(s[7])?[{id:"vf-"+i,reason:s[7]}]:[]);
  assert.deepEqual(result.excluded,excluded);
  for(const method of manifest.settings.methods){
   const row=evaluateCase(fixture,result,method);
   (splitRows[fixture.split][method]??=[]).push({family:fixture.family,...row,timingMs:{median:result.timings[method][3],max:result.timings[method][6]}});
  }
 }
 for(const [split,methods] of Object.entries(splitRows)){report.groups[split]={};for(const [method,rows] of Object.entries(methods))report.groups[split][method]={...aggregate(rows),families:rows};}
 assert.ok(report.groups.development["complete-link"].cases>0&&report.groups.evaluation["complete-link"].cases>0);
 assert.equal(report.fixtureSHA256,locked.fixtureSHA256,"locked fixture digest");
 const stable=({families,...totals})=>({...totals,families:families.map(({timingMs,...row})=>row)});
 for(const split of ["development","evaluation"])for(const method of locked.settings.methods)assert.deepEqual(stable(report.groups[split][method]),stable(locked.groups[split][method]),"incumbent baseline changed: "+split+"/"+method);
 console.log("CI-02A synthetic baseline "+JSON.stringify(report));
}
