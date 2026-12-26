import test from "node:test";
import assert from "node:assert/strict";
import {planStructuredLayout,readStructuredLayout,planGraphicCard} from "../quality.mjs";
const measure=(t,size)=>t.length*size*.54;
const panel={key:"base",parent:null,label:"Base",type:"rect",x:4,y:4,w:300,h:200,fill:"#111111",radius:12,stroke:"none",strokeWidth:0};
const text={key:"copy",parent:"base",label:"Copy",type:"text",x:20,y:30,w:220,h:130,fill:"#ffffff",wording:"Read the original instructions before leaving the station.",maxSize:22,minSize:12,weight:"normal"};
const ellipse={key:"badge",parent:"base",label:"Badge",type:"ellipse",x:250,y:30,w:36,h:36,fill:"#aabbcc",stroke:"#ffffff",strokeWidth:2};
const fixture=()=>({version:1,name:"Layout",width:400,height:300,elements:[text,ellipse,panel]});
test("arbitrary ordered layout preserves forward semantic references, wording and source",()=>{
 const f=fixture(),before=JSON.stringify(f),p=planStructuredLayout(f,measure);
 assert.deepEqual(p.viewBox,[0,0,400,300]);assert.deepEqual(p.elements.map(e=>e.key),["copy","badge","base"]);assert.equal(p.elements[0].parent,"base");assert.equal(p.elements[0].block.lines.join(" "),text.wording);assert.ok(p.elements[0].block.lines.length>1);assert.equal(p.textCount,1);assert.equal(JSON.stringify(f),before);assert.deepEqual(readStructuredLayout(before,measure),p);
});
test("layout rejects unknown fields, unsafe paints, dimensions, duplicates and cycles",()=>{
 const bad=[{...fixture(),version:2},{...fixture(),width:63},{...fixture(),extra:1},{...fixture(),elements:[panel,panel]},{...fixture(),elements:[{...panel,parent:"missing"}]},{...fixture(),elements:[{...panel,parent:"copy"},text]},{...fixture(),elements:[{...panel,fill:"url(#x)"}]},{...fixture(),elements:[{...panel,x:300}]},{...fixture(),elements:[{...panel,radius:200}]},{...fixture(),elements:[{...panel,x:0,stroke:"#ffffff",strokeWidth:2}]},{...fixture(),elements:[{...panel,script:"bad"}]},{...fixture(),elements:[{...panel,label:"https://example.com"}]}];
 for(const f of bad)assert.throws(()=>planStructuredLayout(f,measure));
 assert.throws(()=>readStructuredLayout("{",measure),/Invalid layout JSON/);assert.throws(()=>readStructuredLayout(" ".repeat(32001),measure),/exceeds/);
});
test("layout refuses text overflow, unsupported characters, nonfinite metrics and excessive elements",()=>{
 for(const t of [{...text,wording:"x".repeat(200)},{...text,wording:"é"},{...text,minSize:24},{...text,w:0},{...text,wording:" "},{...text,weight:"heavy"}])assert.throws(()=>planStructuredLayout({...fixture(),elements:[panel,t]},measure));
 assert.throws(()=>planStructuredLayout(fixture(),()=>NaN),/measurement unavailable/);
 assert.throws(()=>planStructuredLayout({...fixture(),elements:Array.from({length:33},(_,i)=>({...panel,key:"p"+i}))},measure));
 assert.throws(()=>planStructuredLayout({...fixture(),elements:[panel,...Array.from({length:13},(_,i)=>({...text,key:"t"+i}))]},measure));
});
test("structured artwork plans support bounded editable contour commands without arbitrary SVG",()=>{
 const wing={key:"wing",parent:"base",label:"Curved wing",type:"path",x:10,y:10,w:120,h:100,fill:"#557a60",stroke:"none",strokeWidth:0,d:"M10 50 Q40 10 100 10 C130 40 100 110 10 50 Z"};
 const f={...fixture(),elements:[panel,wing]},plan=planStructuredLayout(f,measure);
 assert.equal(plan.elements[1].d,wing.d);assert.equal(plan.elements[1].parent,"base");
 for(const d of ["M10 50 Q40 0 100 10 L10 50 Z","M10 10 l20 20 L30 10 Z","M10 10 L20 20 Z M30 30 L40 40 Z","M10 10 A20 20 0 0 1 50 50 Z","M10 10 L20 20","M10 10 L20 20 Z<script>"]){
  assert.throws(()=>planStructuredLayout({...f,elements:[panel,{...wing,d}]},measure));
 }
});
