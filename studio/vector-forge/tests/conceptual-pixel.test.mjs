import test from "node:test";
import assert from "node:assert/strict";
import {conceptualPixelStudy,pixelStudy} from "../advanced.mjs";

const w=48,h=64,rgba=new Uint8ClampedArray(w*h*4);
for(let y=6;y<58;y++)for(let x=8;x<40;x++){if(x===12&&y===14)continue;rgba.set([x<24?35:210,y<32?180:75,150,255],(y*w+x)*4);}
const area=32*52-1,opts={coverage:.55,protect:.40,colors:16,intensity:.8,seed:17};
const pointInRects=(d,x,y)=>[...d.matchAll(/M(-?[\d.]+) (-?[\d.]+)L(-?[\d.]+) (-?[\d.]+)L(-?[\d.]+) (-?[\d.]+)L(-?[\d.]+) (-?[\d.]+)Z/g)].some(m=>x>=+m[1]&&x<+m[3]&&y>=+m[2]&&y<+m[6]);
for(const mode of ["disintegration","glitch","voxel"]){
 test(mode+" has distinct, finite editable paths and complementary masks",()=>{
  const p=conceptualPixelStudy(rgba,w,h,{...opts,mode});
  assert.ok(p.cells>0&&p.cells<area&&p.colors<=16);
  assert.ok(p.paths.every(q=>/^M[0-9eE.+\-\sMLZ]+$/.test(q.d)&&/^#[a-f0-9]{6}$/.test(q.fill)));
  assert.ok(pointInRects(p.smoothClip,24.5,32.5));assert.ok(!pointInRects(p.pixelClip,24.5,32.5));assert.ok(!pointInRects(p.overlayClip,24.5,32.5));
  assert.ok(pointInRects(p.smoothClip,12.5,14.5));assert.ok(!pointInRects(p.pixelClip,12.5,14.5));
  assert.deepEqual(p,conceptualPixelStudy(rgba,w,h,{...opts,mode}));
  if(mode==="disintegration"){assert.ok(p.fragments>0&&p.paths.some(q=>q.label==="Attached transition clusters"));assert.ok(p.paths.some(q=>q.label==="Displaced coherent fragments"));}
  if(mode==="glitch"){assert.ok(p.bands===4&&p.shifted===p.cells&&p.paths.some(q=>q.label==="Displaced horizontal signal bands"));assert.ok(p.paths.some(q=>q.label==="Cyan channel offset"));}
  if(mode==="voxel"){assert.ok(p.facets>0&&p.paths.some(q=>q.label==="Voxel top plane")&&p.paths.some(q=>q.label==="Voxel side plane")&&p.paths.some(q=>q.label==="Voxel front plane"));}
 });
}
test("selected component scope restricts conversion and projected overlays",()=>{
 const scopeMask=new Uint8Array(w*h);for(let y=15;y<45;y++)for(let x=31;x<39;x++)scopeMask[y*w+x]=1;
 for(const mode of ["disintegration","glitch","voxel"]){const p=conceptualPixelStudy(rgba,w,h,{...opts,mode,scopeMask});assert.ok(p.cells>0&&p.cells<=240);assert.ok(!pointInRects(p.overlayClip,30.5,20.5)&&!pointInRects(p.overlayClip,40.5,20.5));assert.ok(pointInRects(p.overlayClip,35.5,20.5));}
});
test("glitch chroma control disables channel geometry at zero",()=>{const p=conceptualPixelStudy(rgba,w,h,{...opts,mode:"glitch",chroma:0});assert.ok(p.paths.every(q=>q.label==="Displaced horizontal signal bands"));});
test("projection depth changes plane geometry",()=>{const a=conceptualPixelStudy(rgba,w,h,{...opts,mode:"voxel",depth:.25}),b=conceptualPixelStudy(rgba,w,h,{...opts,mode:"voxel",depth:1.5});assert.notEqual(a.paths[0].d,b.paths[0].d);assert.equal(a.cells,b.cells);});
test("direction controls the conversion side",()=>{for(const direction of ["left","right","top","bottom"]){const p=conceptualPixelStudy(rgba,w,h,{mode:"disintegration",direction,coverage:.25});assert.ok(p.cells>0&&p.cells<area);}});
test("empty and invalid selected zones rejected",()=>{assert.throws(()=>conceptualPixelStudy(rgba,w,h,{mode:"voxel",scopeMask:new Uint8Array(1)}));assert.throws(()=>conceptualPixelStudy(rgba,w,h,{mode:"glitch",scopeMask:new Uint8Array(w*h)}));});
test("legacy pixel presets remain available",()=>{for(const mode of ["sprite","detailed","hybrid","tiles"])assert.ok(pixelStudy(rgba,w,h,{mode}).paths.length);});
