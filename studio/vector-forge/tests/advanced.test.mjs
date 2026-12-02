import test from "node:test";
import assert from "node:assert/strict";
import {roundPolygon,fitRasterContour,deformSegments,smoothSamples,flowStitches,edgeStitches,hexToOklch,oklchToHex,colorRamp,pixelStudy,alphaStudy} from "../advanced.mjs";
import {traceRaster} from "../trace-core.mjs";
import {encodePSD} from "../psd.mjs";
test("native curve fitting preserves a closed finite contour",()=>{const p=[[0,0],[10,0],[10,10],[0,10]],d=roundPolygon(p,.28);assert.match(d,/^M.*C.*Z$/);assert.doesNotMatch(d,/NaN|Infinity/);assert.equal(roundPolygon(p,0),"M0 0L10 0L10 10L0 10Z");assert.match(fitRasterContour(p),/^M.*Z$/);});
test("trace smooth mode emits editable cubic geometry, retaining a compound hole",()=>{const a=new Uint8Array(9*4);for(let i=0;i<9;i++){a[i*4]=200;a[i*4+3]=i===4?0:255;}const r=traceRaster(a,3,3,{minArea:1,smoothing:true});assert.equal(r.regions,1);assert.match(r.svg,/fill-rule="evenodd"/);const d=r.svg.match(/d="(M[^"]+)"/)[1];assert.equal(d.match(/M/g).length,2);assert.match(d,/C/);});
test("organic deformation changes anchors and handles without changing segment types",()=>{const s=[{cmd:"M",values:[0,0]},{cmd:"C",values:[0,5,10,5,10,10]},{cmd:"Z",values:[]}];assert.deepEqual(deformSegments(s,0),s);for(const kind of ["bulge","stretch","lean"]){const p=deformSegments(s,.5,kind);assert.deepEqual(p.map(a=>a.cmd),s.map(a=>a.cmd));assert.notDeepEqual(p,s);assert.ok(p.every(a=>a.values.every(Number.isFinite)));}});
test("freehand smoothing retains endpoints and moderates pressure spikes",()=>{const p=[{x:0,y:0,p:.2},{x:10,y:10,p:1},{x:20,y:0,p:.2}],s=smoothSamples(p);assert.deepEqual(s[0],p[0]);assert.deepEqual(s[2],p[2]);assert.equal(s[1].y,5);assert.ok(s[1].p<1);});
test("curved fill and edge stitches are bounded and react to boundary geometry",()=>{const b={x:0,y:0,width:40,height:30},e={angle:35,spacing:4,length:10},f=flowStitches(b,e),g=flowStitches(b,e,[[0,0],[10,0],[20,0],[30,0],[40,0]]);assert.ok(f.count>0&&f.count<=10000);assert.match(f.dark,/Q/);assert.notEqual(f.dark,g.dark);assert.match(edgeStitches([[0,0],[10,0],[20,0]],5,4),/Q/);});
test("OKLCH conversion round trip and gamut-bounded chromatic ramps",()=>{for(const hex of ["#ff0000","#00ff00","#0000ff","#123456","#ffffff","#000000"]){const p=hexToOklch(hex);assert.equal(oklchToHex(p.l,p.c,p.h),hex);}const r=colorRamp("#18aacc",50,1.5);assert.equal(r.length,5);assert.ok(r.every(h=>/^#[0-9a-f]{6}$/.test(h)));assert.ok(hexToOklch(r[0]).l>hexToOklch(r[4]).l);});
test("PSD header, declared lengths, layer count and compressed merged RGB planes",()=>{const a=new Uint8Array([255,0,0,255,0,0,0,0]),b=new Uint8Array([0,0,0,0,0,0,255,255]),m=new Uint8Array([255,0,0,255,0,0,255,255]),out=encodePSD(2,1,[{name:"Red",rgba:a},{name:"Blue",rgba:b}],m),v=new DataView(out.buffer);assert.equal(String.fromCharCode(...out.slice(0,4)),"8BPS");assert.equal(v.getUint16(12),4);assert.equal(v.getUint32(18),2);assert.equal(v.getInt16(42),-2);const start=38+v.getUint32(34);assert.equal(v.getUint16(start),1);let pos=start+2+8;const planes=[];for(let c=0;c<4;c++){const n=v.getUint16(start+2+2*c),end=pos+n,row=[];while(pos<end){const h=out[pos++];if(h<128){for(let i=0;i<=h;i++)row.push(out[pos++]);}else if(h>128){const x=out[pos++];for(let i=0;i<257-h;i++)row.push(x);}}assert.equal(pos,end);assert.equal(row.length,2);planes.push(...row);}assert.equal(pos,out.length);assert.deepEqual(planes,[255,0,0,0,0,255,255,255]);assert.throws(()=>encodePSD(1501,1,[{name:"Red",rgba:a}],m));});

test("pixel modes generate finite editable cluster paths, retain transparency and limit colors",()=>{
 const w=24,h=32,rgba=new Uint8ClampedArray(w*h*4);
 for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){if(x===3&&y===4)continue;rgba.set([x<w/2?20+y*3:220,y<h/2?180:50+x*2,x<w/2?190:35,255],(y*w+x)*4);}
 const a=alphaStudy(rgba,w,h);assert.equal(a.count,20*28-1);assert.equal(a.mask[3],0);
 for(const mode of ["sprite","detailed","hybrid","tiles"]){
  const p=pixelStudy(rgba,w,h,{mode,colors:16});
  assert.ok(p.paths.length&&p.colors<=16&&p.cells<=a.count);
  assert.ok(p.paths.every(q=>/^M[0-9eE.+\-\sMLZ]+$/.test(q.d)&&!q.d.includes("NaN")&&/^#[a-f0-9]{6}$/.test(q.fill)));
  if(mode==="hybrid")assert.ok(p.smoothClip&&p.pixelClip&&p.cells<a.count);
  else assert.equal(p.cells,a.count);
  if(mode==="tiles")assert.equal(p.paths.filter(q=>q.label.startsWith("Raised pixel")).length,2);
 }
 for(const direction of ["left","right","top","bottom"]){const p=pixelStudy(rgba,w,h,{mode:"hybrid",direction,coverage:.3});assert.ok(p.cells>0&&p.cells<a.count&&p.smoothClip&&p.pixelClip);}
 const silhouette=traceRaster(a.mask,w,h,{colors:2,minArea:1,smoothing:true});assert.equal(silhouette.colors,1);assert.match(silhouette.svg,/<path/);assert.doesNotMatch(silhouette.svg,/<image/);
 assert.throws(()=>pixelStudy(new Uint8ClampedArray(16),2,2));
 assert.throws(()=>pixelStudy(new Uint8ClampedArray(97*97*4),97,97));
});
