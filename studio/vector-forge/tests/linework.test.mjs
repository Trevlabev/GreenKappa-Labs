import test from "node:test";
import assert from "node:assert/strict";
import {extractLinework,foregroundMask} from "../linework.mjs";
const w=96,h=96;
function fixture(opaque=false){
 const rgba=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let p=[255,255,255,opaque?255:0];
  if(x>=12&&x<84&&y>=10&&y<86){
   p=x<48?[220,50,80,255]:[35,195,175,255];
   if(x<15||x>=81||y<13||y>=83)p=[8,8,8,255];
   if((x-32)**2+(y-42)**2<100)p=[255,255,255,255];
   if((x-64)**2+(y-42)**2<64)p=[0,0,0,255];
   if(y>63&&y<68&&x>20&&x<76)p=[30,30,30,255];
  }rgba.set(p,(y*w+x)*4);
 }return rgba;
}
const opts={background:"alpha",detail:4,sensitivity:60,outer:1.2,inner:.5};
for(const mode of ["contour","structural","full","tattoo","ink"]){
 test(mode+" produces black editable path geometry with classified line roles",()=>{
  const p=extractLinework(fixture(),w,h,{...opts,mode});
  assert.ok(p.paths.length);
  assert.ok(p.paths.every(q=>["none","#000000"].includes(q.fill)&&["none","#000000"].includes(q.stroke)&&/^M[0-9eE.+\-\sMLCQZ]+$/.test(q.d)&&!q.d.includes("NaN")));
  if(mode==="ink")assert.ok(p.groups.every(g=>g[0]==="Existing black ink"));
  else if(mode==="contour")assert.ok(p.groups.every(g=>g[0]==="Outer contour"));
  else {assert.ok(p.groups.some(g=>g[0]==="Outer contour"));assert.ok(p.groups.some(g=>g[0]==="Structural lines"));}
 });
}
test("light background isolation preserves enclosed white features",()=>{
 const mask=foregroundMask(fixture(true),w,h,"light");
 assert.equal(mask[0],0);assert.equal(mask[42*w+32],1);assert.equal(mask[42*w+64],1);
});
test("opaque source in alpha-only contour mode is rejected instead of tracing the page",()=>{
 assert.throws(()=>extractLinework(fixture(true),w,h,{mode:"contour",background:"alpha"}),/No isolated silhouette/);
 assert.ok(extractLinework(fixture(true),w,h,{mode:"ink",background:"alpha"}).paths.length);
});
test("tapered structural geometry and optional existing ink are independent",()=>{
 const p=extractLinework(fixture(),w,h,{...opts,mode:"tattoo",strokeStyle:"tapered"});
 assert.ok(p.paths.some(q=>q.group==="Structural lines"&&q.fill==="#000000"));
 assert.ok(extractLinework(fixture(),w,h,{...opts,mode:"tattoo",blackMasses:true}).groups.some(g=>g[0]==="Existing black ink"));
});
test("empty or oversized input rejected",()=>{
 assert.throws(()=>extractLinework(new Uint8ClampedArray(16),2,2));
 assert.throws(()=>extractLinework(new Uint8ClampedArray(321*321*4),321,321));
});
