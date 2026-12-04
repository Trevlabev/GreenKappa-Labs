import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {PACKS,validateCorePack,adaptCoreSample,parseBodyOBJ,interpolateCurve} from "../asset-core-runtime.mjs";
import {lineWeightProfile} from "../linework.mjs";
import {dabPlanner} from "../brush.mjs";
import {combineMasks} from "../geometry-study.mjs";
import {physicalSize,pixelMetrics} from "../production.mjs";
const read=p=>readFileSync(new URL("../../asset-core/"+p,import.meta.url),"utf8");
const pack=k=>validateCorePack(k,JSON.parse(read("original/"+PACKS[k][0])));
test("all 12 original packs validate and contain 612 candidate records",()=>{assert.equal(Object.keys(PACKS).reduce((n,k)=>n+pack(k).length,0),612);});
test("canonical shared runtime and Lite mirror match",()=>assert.equal(read("runtime.mjs"),readFileSync(new URL("../asset-core-runtime.mjs",import.meta.url),"utf8")));
test("brush and material samples convert to existing 32 px engine format",()=>{for(const [k,kind] of [["brush","brush"],["material1","normal"],["material1","roughness"]])for(const a of pack(k)){const r=adaptCoreSample(a,kind,"0".repeat(64));assert.equal(r.size,32);assert.equal(r.values.length,1024*(kind==="normal"?3:1));assert.ok(r.values.every(v=>Number.isInteger(v)&&v>=0&&v<=255));}});
test("acquired mesh body group excludes helper groups",()=>{const m=parseBodyOBJ(read("vendor/makehuman/base.obj"));assert.equal(m.vertices,13380);assert.equal(m.faces,13378);assert.equal(m.indices.length/3,26756);assert.ok(m.indices.every(i=>i<m.vertices));assert.ok(m.positions.every(Number.isFinite));});
test("pressure asset actually changes sampled diameter",()=>{const out=[];const p=dabPlanner({size:40,pressureCurve:[[0,0],[1,1]]},d=>out.push(d));p.add({x:0,y:0,p:.5});assert.equal(out[0].diameter,20);});
test("open contour asset controls width, not closed rings",()=>{const pts=[[0,0],[10,0],[20,0]],r=lineWeightProfile(pts,2,{variance:0,profilePoints:[[0,.2],[.5,1],[1,.4]]});assert.ok(Math.abs(r.widths[0]-.4)<1e-6);assert.ok(Math.abs(r.widths.at(-1)-.8)<1e-6);});
for(const f of pack("qa"))test(f.id,()=>{const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6);
 if(f.suite==="boolean-mask"){const masks=f.operands.map(o=>{const a=new Uint8Array(f.width*f.height),[x,y,w,h]=o.rect;for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)a[j*f.width+i]=1;return a;});for(const [op,v] of Object.entries(f.expected))assert.equal(combineMasks(masks,f.width,f.height,op==="intersection"?"intersect":op).reduce((a,b)=>a+b,0),v);}
 else if(f.suite==="alpha-mask"){const p=new Uint8ClampedArray(f.width*f.height*4),[x,y,w,h]=f.foreground.rect;for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)p.set(f.foreground.rgba,(j*f.width+i)*4);const m=pixelMetrics(p,f.width,f.height,45);assert.equal(m.visible,f.expected.visible);assert.equal(f.width*f.height-m.visible,f.expected.transparent);near(m.coverage,f.expected.coverage);}
 else if(f.suite==="constant-centerline-taper"){const r=lineWeightProfile(f.points,f.settings.width,f.settings);near(r.widths[0],f.expected.startWidth);near(r.widths.at(-1),f.expected.endWidth);near(Math.max(...r.widths),f.expected.maximumWidth);}
 else if(f.suite==="physical-artboard"){const r=physicalSize(f.viewBox,f.longEdgeMm);near(r.width,f.expected.widthMm);near(r.height,f.expected.heightMm);near(r.scale,f.expected.scale);}
 else throw Error("Unknown fixture");});
