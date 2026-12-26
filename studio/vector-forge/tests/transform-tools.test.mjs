import test from "node:test";
import assert from "node:assert/strict";
import {IDENTITY,multiply,inverse,apply,translation,about,bounds,corners,transformInParent,gestureMatrix,svgMatrix,intersects} from "../transform-tools.mjs";
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
const pointNear=(a,b)=>{near(a.x,b.x);near(a.y,b.y);};
test("inverse and composition preserve coordinates across rotated and scaled parent",()=>{const p=[0,2,-3,0,100,40],l=[1,.2,.4,1,9,-3],d=translation(12,-8),q={x:7,y:4};pointNear(apply(multiply(p,transformInParent(d,p,l)),q),apply(d,apply(multiply(p,l),q)));multiply(p,inverse(p)).forEach((v,i)=>near(v,IDENTITY[i]));assert.throws(()=>inverse([0,0,0,0,0,0]));});
test("corner scale anchors opposite corner and supports aspect lock",()=>{const b={x:10,y:20,width:100,height:50},s={x:110,y:70},p={x:160,y:80},m=gestureMatrix("se",s,p,b);pointNear(apply(m,{x:10,y:20}),{x:10,y:20});pointNear(apply(m,s),p);const q=gestureMatrix("se",s,p,b,{lock:true});near(q[0],q[3]);});
test("edge scale and center scaling",()=>{const b={x:0,y:0,width:100,height:50},m=gestureMatrix("e",{x:100,y:25},{x:150,y:25},b,{center:true});pointNear(apply(m,{x:50,y:25}),{x:50,y:25});near(m[0],2);near(m[3],1);});
test("rotation uses selection pivot and snaps to 15 degrees",()=>{const b={x:0,y:0,width:100,height:100},m=gestureMatrix("rotate",{x:50,y:0},{x:100,y:50},b,{angleSnap:true});pointNear(apply(m,{x:50,y:0}),{x:100,y:50});pointNear(apply(m,{x:50,y:50}),{x:50,y:50});});
test("translation snap and bounds",()=>{const b={x:0,y:0,width:10,height:20};assert.deepEqual(gestureMatrix("move",{x:0,y:0},{x:12,y:-8},b,{snap:5}),[1,0,0,1,10,-10]);assert.deepEqual(bounds(corners(b)),b);assert.ok(intersects(b,{x:9,y:19,width:5,height:5}));assert.ok(!intersects(b,{x:11,y:0,width:5,height:5}));});
test("no accidental reflection; valid bounded SVG matrix",()=>{const b={x:0,y:0,width:10,height:10};near(gestureMatrix("e",{x:10,y:5},{x:-20,y:5},b)[0],.01);assert.equal(svgMatrix(IDENTITY),"matrix(1 0 0 1 0 0)");assert.throws(()=>svgMatrix([NaN,0,0,1,0,0]));});

// Continuous gesture ownership and cancellation rules.
import {touchHistoryHoldAction} from "../transform-tools.mjs";
test("continuous history holds honor finger count, motion, release and QuickMenu",()=>{
 const base={peak:2,contacts:2,travel:0};assert.equal(touchHistoryHoldAction(base),"undo");assert.equal(touchHistoryHoldAction({...base,peak:3,contacts:3}),"redo");assert.equal(touchHistoryHoldAction({...base,peak:3,contacts:3,quickHold:true}),null);assert.equal(touchHistoryHoldAction({...base,quickHold:true}),"undo");
 for(const change of [{contacts:1},{travel:11},{cancelled:true},{released:true},{enabled:false},{peak:4,contacts:4}])assert.equal(touchHistoryHoldAction({...base,...change}),null);
});

import {transformFeedback,transformHandleRadius} from "../transform-tools.mjs";
test("configurable angle snap and delta feedback",()=>{const b={x:0,y:0,width:100,height:100},p={x:50,y:0},r=40*Math.PI/180,q={x:50+50*Math.sin(r),y:50-50*Math.cos(r)};near(transformFeedback("rotate",gestureMatrix("rotate",p,q,b,{angleSnap:true,angleStep:30})).degrees,30);assert.deepEqual(transformFeedback("move",translation(12,-8)),{kind:"move",dx:12,dy:-8});assert.deepEqual(transformFeedback("se",[1.5,0,0,.5,0,0]),{kind:"scale",xPercent:150,yPercent:50});});
test("transform hit radii scale with screen zoom and limit overlap",()=>{near(transformHandleRadius(300,200,1,true),22);near(transformHandleRadius(300,200,2,true)*2,22);near(transformHandleRadius(300,200,1,false),12.5);assert.ok(transformHandleRadius(20,20,1,true)<5);assert.throws(()=>transformHandleRadius(10,10,0,true));});

import {objectAreaContains,combineObjectSelection,toolbarTransformMatrix} from "../transform-tools.mjs";
test("object selection methods use component centers and combine without artwork mutation",()=>{const p=[{x:0,y:0},{x:10,y:10}],b={x:2,y:2,width:2,height:2};assert.ok(objectAreaContains("rectangle",p,b));assert.ok(objectAreaContains("ellipse",p,b));assert.ok(!objectAreaContains("ellipse",p,{x:0,y:0,width:0,height:0}));assert.ok(objectAreaContains("lasso",[{x:0,y:0},{x:10,y:0},{x:0,y:10}],b));assert.deepEqual(combineObjectSelection(["a","b"],["b","c"],"add"),["a","b","c"]);assert.deepEqual(combineObjectSelection(["a","b"],["b"],"remove"),["a"]);assert.deepEqual(combineObjectSelection(["a"],["c"],"replace"),["c"]);});
test("toolbar transforms preserve centers and fit proportionally",()=>{const b={x:10,y:20,width:40,height:20},center={x:30,y:30};pointNear(apply(toolbarTransformMatrix("rotate45",b),center),center);pointNear(apply(toolbarTransformMatrix("flip-x",b),{x:10,y:20}),{x:50,y:20});const fit=toolbarTransformMatrix("fit",b,[0,0,100,100]);assert.deepEqual(bounds(corners(b).map(p=>apply(fit,p))),{x:0,y:25,width:100,height:50});});

import {touchGestureAction as classifyTouchGesture} from "../transform-tools.mjs";
test("four-finger focus requires a stationary uncancelled tap",()=>{const base={peak:4,travel:0,elapsed:100};assert.equal(classifyTouchGesture(base),"focus");assert.equal(classifyTouchGesture({...base,travel:15}),null);assert.equal(classifyTouchGesture({...base,elapsed:700}),null);assert.equal(classifyTouchGesture({...base,cancelled:true}),null);assert.equal(classifyTouchGesture({...base,peak:5}),null);});
 
import {fitViewportSize} from "../transform-tools.mjs";
test("viewport fit accounts for every padding boundary without changing zoom semantics",()=>{
 for(const [vw,vh,pad,expected] of [[1000,680,[15,15,108,66],{width:514,height:557}],[1000,680,[15,66,108,4],{width:514,height:557}],[844,230,[4,4,60,4],{width:153,height:166}]])assert.deepEqual(fitViewportSize(vw,vh,600,650,1,pad),expected);
 assert.deepEqual(fitViewportSize(1000,680,600,650,2,[15,66,108,4]),{width:1028,height:1114});
 assert.equal(fitViewportSize(100,100,600,650,1,[50,0,50,0]),null);
 assert.equal(fitViewportSize(100,100,0,650,1,[0,0,0,0]),null);
});

import {precisionTransformMatrix} from "../transform-tools.mjs";
test("absolute position and dimensions on true artboard content bounds",()=>{
 const b={x:20,y:10,width:60,height:30};
 let m=precisionTransformMatrix("position",b,{x:-5,y:40});pointNear(apply(m,{x:20,y:10}),{x:-5,y:40});
 m=precisionTransformMatrix("size",b,{width:120,height:15,anchor:"top-left"});pointNear(apply(m,{x:20,y:10}),{x:20,y:10});pointNear(apply(m,{x:80,y:40}),{x:140,y:25});
 m=precisionTransformMatrix("size",b,{width:30,height:999,uniform:true,anchor:"center"});pointNear(apply(m,{x:50,y:25}),{x:50,y:25});near(m[0],.5);near(m[3],.5);
 assert.throws(()=>precisionTransformMatrix("size",b,{width:0,height:20}));
 assert.throws(()=>precisionTransformMatrix("size",{...b,width:0},{width:10,height:20}));
});
test("precise rotation and affine shear keep chosen anchor and shared coordinates",()=>{
 const b={x:20,y:10,width:60,height:30};
 let m=precisionTransformMatrix("rotate",b,{degrees:30,anchor:"bottom-right"});pointNear(apply(m,{x:80,y:40}),{x:80,y:40});near(m[0],Math.sqrt(3)/2);
 m=precisionTransformMatrix("shear-x",b,{degrees:45,anchor:"top-left"});pointNear(apply(m,{x:20,y:10}),{x:20,y:10});pointNear(apply(m,{x:20,y:40}),{x:50,y:40});
 m=precisionTransformMatrix("shear-y",b,{degrees:30,anchor:"center"});pointNear(apply(m,{x:50,y:25}),{x:50,y:25});near(m[1],Math.tan(Math.PI/6));
 assert.throws(()=>precisionTransformMatrix("shear-x",b,{degrees:90}));assert.throws(()=>precisionTransformMatrix("rotate",b,{degrees:NaN}));
 assert.throws(()=>precisionTransformMatrix("position",b,{x:1e10,y:0}));
});

test("offset resize grip preserves exact edge displacement for all eight handles",()=>{
 const b={x:10,y:20,width:40,height:30};
 for(const kind of ["n","s","e","w","ne","nw","se","sw"]){
  const x=kind.includes("e")?50:kind.includes("w")?10:30;
  const y=kind.includes("s")?50:kind.includes("n")?20:35;
  const handle={x,y},start={x:x+2.5,y:y-3},current={x:start.x+7,y:start.y+5};
  const m=gestureMatrix(kind,start,current,b);
  const end=apply(m,handle);
  pointNear(end,{x:x+(/[ew]/.test(kind)?7:0),y:y+(/[ns]/.test(kind)?5:0)});
  const center=gestureMatrix(kind,start,current,b,{center:true});
  pointNear(apply(center,{x:30,y:35}),{x:30,y:35});
  pointNear(apply(center,handle),end);
  const snap=gestureMatrix(kind,start,current,b,{snap:4});
  pointNear(apply(snap,handle),{x:x+(/[ew]/.test(kind)?8:0),y:y+(/[ns]/.test(kind)?4:0)});
 }
});
