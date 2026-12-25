import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import * as api from "../brush.mjs";
const assets=JSON.parse(readFileSync(new URL("../studio-assets-v1.json",import.meta.url),"utf8")).assets;

const {brushSettings,stampAlpha,dabPlanner,alphaRuns}=api;
const masks=assets.filter(a=>a.kind==="brush"),grains=assets.filter(a=>a.kind==="grain");
test("All 48 committed tips retain every sampled alpha value",()=>{assert.equal(masks.length,48);for(const m of masks){const r=stampAlpha(m,null,0);assert.equal(r.size,m.size);assert.deepEqual([...r.alpha],m.values);}});
test("Airbrush has graded opacity, not a hard outline",()=>{const tip=masks.find(a=>a.name==="soft-airbrush-5");const p=stampAlpha(tip);assert.ok(new Set(p.alpha).size>10);assert.ok(p.alpha.some(v=>v>0&&v<255));});
test("Stipple, bristle, dry ink and calligraphy preserve different actual masks",()=>{const v=["stipple-1","bristle-1","dry-ink-1","calligraphy-1"].map(n=>JSON.stringify([...stampAlpha(masks.find(a=>a.name===n)).alpha]));assert.equal(new Set(v).size,4);});
test("Grain modulates pigment spatially, never increases opacity",()=>{const tip=masks.find(a=>a.name==="hard-ink-1"),a=stampAlpha(tip),b=stampAlpha(tip,grains[0],1);assert.ok(b.alpha.some((v,i)=>v<a.alpha[i]));assert.ok(b.alpha.every((v,i)=>v<=a.alpha[i]));});
test("Dab spacing independent of sampling rate with stabilization off",()=>{const run=step=>{const out=[],p=dabPlanner({size:20,spacing:.25,pressureSize:false,stabilization:0},d=>out.push(d));for(let x=0;x<=100;x+=step)p.add({x,y:0,p:.5});p.finish();return out;};const a=run(1),b=run(10);assert.equal(a.length,21);assert.deepEqual(a.map(d=>Math.round(d.x*100)),b.map(d=>Math.round(d.x*100)));});
test("Tap creates one real dab",()=>{const out=[],p=dabPlanner({size:20},d=>out.push(d));p.add({x:10,y:10,p:.5});p.finish();assert.equal(out.length,1);});
test("Pressure controls size and flow",()=>{const a=[],b=[];dabPlanner({size:40,pressureSize:true,pressureFlow:true},d=>a.push(d)).add({x:0,y:0,p:.1});dabPlanner({size:40,pressureSize:true,pressureFlow:true},d=>b.push(d)).add({x:0,y:0,p:1});assert.ok(a[0].diameter<b[0].diameter&&a[0].alpha<b[0].alpha);});
test("Nib rotation follows stroke direction or tilt",()=>{const a=[],p=dabPlanner({size:10,rotation:"direction",stabilization:0},d=>a.push(d));p.add({x:0,y:0,p:1});p.add({x:0,y:30,p:1});assert.ok(Math.abs(a.at(-1).angle-Math.PI/2)<1e-6);const b=[];dabPlanner({rotation:"tilt"},d=>b.push(d)).add({x:0,y:0,p:1,tiltX:0,tiltY:30});assert.ok(Math.abs(b[0].angle-Math.PI/2)<1e-6);});
test("Transparent mask encodes alpha and crops bounds",()=>{const rgba=new Uint8ClampedArray(8*8*4);rgba[(2*8+3)*4+3]=255;rgba[(2*8+4)*4+3]=128;const r=alphaRuns(rgba,8,8);assert.deepEqual(r.bounds,[3,2,2,1]);assert.equal(r.pixels,2);assert.equal(r.paths.length,2);assert.ok(r.paths.some(p=>p.opacity===1));assert.ok(r.paths.some(p=>p.opacity>0&&p.opacity<1));assert.equal(alphaRuns(new Uint8ClampedArray(4*4*4),4,4),null);});
test("Mask budget enforced",()=>{const rgba=new Uint8ClampedArray(4*4*4);rgba.fill(255);assert.throws(()=>alphaRuns(rgba,4,4,16,1));});

test("Tip family presets vary actual spacing, flow and scatter",()=>{
 const {brushPreset}=api;
 assert.equal(brushPreset("hard-ink-1").flow,1);
 assert.ok(brushPreset("soft-airbrush-1").flow<.3);
 assert.ok(brushPreset("stipple-1").scatter>.1);
 assert.equal(brushPreset("bristle-2").rotation,"direction");
});
test("Seeded scatter and spin vary stamps deterministically",()=>{
 const run=()=>{const d=[],p=api.dabPlanner({size:20,spacing:.2,pressureSize:false,stabilization:0,scatter:.2,rotationJitter:45},v=>d.push(v));p.add({x:0,y:0,p:1});p.add({x:80,y:0,p:1});p.finish();return d;};
 const a=run();assert.deepEqual(a,run());assert.ok(a.some(v=>Math.abs(v.y)>.1));assert.ok(a.some(v=>Math.abs(v.angle)>.1));
});
test("Equal-alpha consecutive runs merge without changing coverage",()=>{
 const rgba=new Uint8ClampedArray(32*32*4);
 for(let y=5;y<25;y++)for(let x=7;x<22;x++)rgba[(y*32+x)*4+3]=255;
 const m=api.alphaRuns(rgba,32,32);assert.deepEqual(m.bounds,[7,5,15,20]);assert.equal(m.pixels,300);assert.equal(m.paths.length,1);assert.equal(m.paths[0].d,"M7 5h15v20h-15Z");
});

test("personal instruments preserve bounded settings and asset identities",async()=>{
 const {normalizePersonalBrushes}=await import("../brush.mjs"),input={name:"My liner",tip:"core-tip-1",grain:"",settings:{size:18,opacity:.55,pressureSize:true,stabilization:.31},hardness:72,tilt:true};
 const [p]=normalizePersonalBrushes([input,input,{...input,name:"Bad",tip:"javascript:alert(1)"}]);assert.equal(p.name,input.name);assert.equal(p.settings.size,18);assert.equal(p.settings.opacity,.55);assert.equal(p.hardness,72);assert.equal(p.tilt,true);assert.equal(normalizePersonalBrushes([input,input]).length,1);
});

test("portable instrument settings preserve same-name originals, missing tip identities and limits",async()=>{
 const {mergePersonalBrushLibrary,normalizePersonalBrushes}=await import("../brush.mjs");
 const item=(name,tip="",size=10)=>({name,tip,grain:"",settings:{size},hardness:70,tilt:true});
 const current=normalizePersonalBrushes([item("Existing","round")]);
 const raw={format:"inklith.instrument-library",version:1,instruments:[item("Existing","other"),item("Missing","private-absent"),item("New","round",27)]};
 const result=mergePersonalBrushLibrary(current,raw,t=>t==="round");assert.deepEqual(result.conflicts,["Existing"]);assert.deepEqual(result.missing,["Missing"]);assert.deepEqual(result.added,["New"]);assert.equal(result.next[0].tip,"round");assert.equal(result.next[1].settings.size,27);assert.equal(result.next[1].tilt,true);
 assert.throws(()=>mergePersonalBrushLibrary(current,{...raw,instruments:[item("Duplicate"),item("Duplicate")]}),/invalid or duplicate/i);
 assert.throws(()=>mergePersonalBrushLibrary(current,{...raw,version:2}),/Invalid/);
});
