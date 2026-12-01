import test from "node:test";
import assert from "node:assert/strict";
import {traceRaster} from "../trace-core.mjs";
function raster(w,h,fn){const a=new Uint8Array(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++)a.set(fn(x,y),4*(y*w+x));return a;}
test("adjacent color regions become independent paths",()=>{const r=traceRaster(raster(4,4,(x)=>x<2?[255,0,0,255]:[0,0,255,255]),4,4,{colors:2,minArea:1});assert.equal(r.regions,2);assert.equal(r.commands,8);assert.match(r.svg,/#ff0000/);assert.match(r.svg,/#0000ff/);assert.doesNotMatch(r.svg,/<image|data:image/);});
test("transparent hole stays open using evenodd compound path",()=>{const r=traceRaster(raster(3,3,(x,y)=>[200,0,0,x===1&&y===1?0:255]),3,3,{minArea:1});assert.equal(r.regions,1);assert.equal(r.commands,8);assert.match(r.svg,/fill-rule="evenodd"/);assert.equal((r.svg.match(/d="M[^"]+"/)[0].match(/M/g)||[]).length,2);});
test("disconnected areas with same color remain separate editable regions",()=>{const r=traceRaster(raster(3,3,(x,y)=>[40,50,60,x===0&&y===0||x===2&&y===2?255:0]),3,3,{minArea:1});assert.equal(r.regions,2);});
test("white removal opt-in",()=>{const a=raster(2,1,x=>x?[255,255,255,255]:[10,20,30,255]);assert.equal(traceRaster(a,2,1,{minArea:1}).regions,2);assert.equal(traceRaster(a,2,1,{minArea:1,removeWhite:true}).regions,1);});
test("tiny color island merges into adjacent visible region",()=>{const r=traceRaster(raster(5,5,(x,y)=>x===2&&y===2?[255,0,0,255]:[0,0,255,255]),5,5,{minArea:2,colors:2});assert.equal(r.regions,1);});
test("reject empty and over-budget input",()=>{assert.throws(()=>traceRaster(new Uint8Array(4),1,1),/No visible/);assert.throws(()=>traceRaster(new Uint8Array(4),321,320),/budget/);});
test("deterministic reconstruction for a varied raster",()=>{const a=raster(32,32,(x,y)=>[(x*23+y*3)%256,(x*11+y*31)%256,(x*7+y*17)%256,(x+y)%7?255:0]);assert.equal(traceRaster(a,32,32,{minArea:5,colors:8}).svg,traceRaster(a,32,32,{minArea:5,colors:8}).svg);});
