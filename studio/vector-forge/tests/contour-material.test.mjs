import test from "node:test";import assert from "node:assert/strict";
import {contourField,contourLayers,normalizeFormDetail,FORM_DETAILS,continuousContourPlan} from "../contour-material.mjs";
import {surfaceSettings,materialRecipe,parseMaterialRecipe,relightSurfaceEffects} from "../core.mjs";
const size=32,mask=Uint8Array.from({length:size*size},(_,i)=>{const x=i%size,y=Math.floor(i/size);return +(x>=4&&x<28&&y>=4&&y<28&&!(x>=12&&x<20&&y>=12&&y<20));});
test("contour field includes holes, outward normals and interior distance",()=>{const f=contourField(mask,size),at=(x,y)=>f.field[y*size+x];assert.equal(at(16,16),null);assert.equal(at(3,16),null);assert.equal(at(4,16).nx,-1);assert.equal(at(11,16).nx,1);assert.ok(at(8,16).distance>at(4,16).distance);assert.equal(at(4,16).distance,1/64);assert.throws(()=>contourField(mask,size,13));});
test("bounded deterministic contour layers react to light and preserve interior exclusions",()=>{let count=0;for(const mode of Object.keys(FORM_DETAILS))for(const aspect of [.25,1,4])for(const width of [.04,.12,.25])for(const angle of [0,90,180,315]){const field=contourField(mask,size,aspect),o={mode,width,strength:.65,seed:42},a=contourLayers(field,o,angle);assert.deepEqual(a,contourLayers(field,o,angle));assert.ok(a.length<=12&&a.every(p=>p.opacity>=0&&p.opacity<=.65));for(const p of a)for(const m of p.d.matchAll(/M(\d+) (\d+)h1v1h-1Z/g)){const i=Number(m[2])*size+Number(m[1]);assert.equal(mask[i],1);assert.ok(field.field[i].distance<=width);}count++;}assert.equal(count,144);const f=contourField(mask,size),o={mode:"bevel",width:.2,strength:.6};assert.notDeepEqual(contourLayers(f,o,0),contourLayers(f,o,180));assert.deepEqual(contourLayers(f,o,0,0),[]);});
test("shape-aware surface settings and portable recipes retain optional metadata; legacy unchanged",()=>{const raw={mode:"wear",width:.12,strength:.4,seed:123};const s=surfaceSettings({recipe:"metal",formDetail:raw});assert.deepEqual(s.formDetail,normalizeFormDetail(raw));assert.equal(surfaceSettings({recipe:"matte"}).formDetail,undefined);assert.deepEqual(parseMaterialRecipe(materialRecipe("Worn metal",s)).effect.formDetail,s.formDetail);assert.deepEqual(relightSurfaceEffects({a:s},{lightAngle:90,intensity:.8}).a.formDetail,s.formDetail);assert.throws(()=>materialRecipe("Invalid",{...s,formDetail:{version:2,mode:"bevel"}}));});

test("continuous bands preserve bounds, adapt detail, and react to light without sampled cells",()=>{
 const bounds={x:80,y:115,width:240,height:170},o={mode:"bevel",engine:"continuous",quality:5,width:.2,strength:.65,seed:42},p=continuousContourPlan(bounds,o,0);
 assert.equal(p.bands.length,5);assert.equal(p.bands[0].width,68);assert.ok(p.bands.every((b,i)=>b.opacity>=0&&b.opacity<=.65&&(!i||b.width<p.bands[i-1].width)));
 assert.notDeepEqual(p.axis,continuousContourPlan(bounds,o,180).axis);assert.equal(continuousContourPlan(bounds,{...o,quality:8}).bands.length,8);assert.equal(continuousContourPlan(bounds,o,0,0),null);
 assert.throws(()=>continuousContourPlan({...bounds,height:1},o));
 for(const mode of Object.keys(FORM_DETAILS)){const a=continuousContourPlan(bounds,{...o,mode},315);assert.deepEqual(a,continuousContourPlan(bounds,{...o,mode},315));assert.ok(a.bands.length<=8);}
 const wear=continuousContourPlan(bounds,{...o,mode:"wear"});assert.notDeepEqual(wear,continuousContourPlan(bounds,{...o,mode:"wear",seed:43}));assert.ok(wear.bands.every(b=>b.dash.every(d=>d>0)));
 const saved=parseMaterialRecipe(materialRecipe("Smooth bevel",surfaceSettings({recipe:"metal",formDetail:o})));assert.equal(saved.effect.formDetail.engine,"continuous");assert.equal(saved.effect.formDetail.quality,5);
});

test("contour engraving preserves gaps, is deterministic and refuses excessive sampling",async()=>{
 const {planContourEngraving}=await import("../contour-material.mjs"),assert=(await import("node:assert/strict")).default;
 const bounds={x:0,y:0,width:100,height:100},contains=(x,y)=>x>=0&&x<=100&&y>=0&&y<=100&&!(x>35&&x<65&&y>35&&y<65);
 const settings={bounds,contains,angle:0,width:1,spacing:8,style:"even"},a=planContourEngraving(settings);
 assert.ok(a.segments.length>10);assert.deepEqual(a,planContourEngraving(settings));assert.ok(a.segments.some(([p,q])=>p[1]>35&&p[1]<65&&q[0]<35));assert.ok(a.segments.some(([p,q])=>p[1]>35&&p[1]<65&&p[0]>65));
 for(const [p,q] of a.segments)for(let i=0;i<=20;i++)assert.ok(contains(p[0]+(q[0]-p[0])*i/20,p[1]+(q[1]-p[1])*i/20));
 const cross=planContourEngraving({...settings,style:"cross"});assert.ok(cross.segments.length>0);const flow=planContourEngraving({...settings,style:"flow",bend:.6});assert.ok(flow.curves.some(Boolean));assert.match(flow.d,/ Q/);const stipple=planContourEngraving({...settings,style:"stipple",seed:37,width:3});assert.ok(stipple.dots.length>20);assert.match(stipple.d,/ A/);assert.deepEqual(stipple,planContourEngraving({...settings,style:"stipple",seed:37,width:3}));assert.notDeepEqual(stipple.dots,planContourEngraving({...settings,style:"stipple",seed:38,width:3}).dots);for(const dot of stipple.dots)assert.ok(contains(dot.x,dot.y));
 assert.throws(()=>planContourEngraving({...settings,bounds:{x:0,y:0,width:4000,height:4000},spacing:1,width:.3}),/lines|budget/);
 assert.throws(()=>planContourEngraving({...settings,width:8}),/line width/);
});
