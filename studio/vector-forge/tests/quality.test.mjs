import test from "node:test";
import assert from "node:assert/strict";
import {LIMITS,documentBudget,budgetMessage,composeBrief,printResolution,darkThickness} from "../quality.mjs";
test("local and remote document budgets are distinct",()=>{assert.equal(documentBudget({svg:"x".repeat(180000),effects:{}}).shared,true);const b=documentBudget({svg:"x".repeat(180001),effects:{}});assert.equal(b.local,true);assert.equal(b.ai,false);assert.equal(b.shared,true);assert.match(budgetMessage(b),/AI over 180,000/);assert.equal(documentBudget({svg:"x".repeat(600001),effects:{}}).shared,false);assert.equal(documentBudget({svg:"x".repeat(LIMITS.localSvg+1)}).local,false);});
test("effect budget is separate from AI SVG budget",()=>{const b=documentBudget({svg:"x",effects:{a:"x".repeat(70001)}});assert.equal(b.ai,true);assert.equal(b.shared,false);assert.match(budgetMessage(b),/SVG\/effect\/byte budget/);});
test("creative direction is not silently truncated",()=>{assert.equal(composeBrief("Create a fox","Use teal"),"Create a fox\n\nArtistic controls:\nUse teal");assert.equal(composeBrief("x".repeat(8000)).length,8000);assert.throws(()=>composeBrief("x".repeat(8000),"a"),/nothing was submitted/);assert.throws(()=>composeBrief(" "));});
test("print resolution reports real capped ppi",()=>{assert.equal(printResolution(1200).edge,4500);assert.equal(printResolution(1200).ppi,95.25);assert.ok(Math.abs(printResolution(150).ppi-300)<.1);assert.throws(()=>printResolution(0));});
const mask=(w,h,fn)=>{const a=new Uint8ClampedArray(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(fn(x,y))a[(y*w+x)*4+3]=255;return a;};
test("thin filled dark region is measured even without SVG strokes",()=>{const a=mask(9,9,(x,y)=>x===4&&y>0&&y<8),r=darkThickness(a,9,9,.1,.1,.2);assert.equal(r.dark,7);assert.equal(r.ridges,7);assert.equal(r.narrow,7);assert.ok(Math.abs(r.min-.1)<1e-6);assert.equal(r.border,false);});
test("empty, light and transparent pixels do not create thickness results",()=>{const a=new Uint8ClampedArray([255,255,255,255,0,0,0,0]);const r=darkThickness(a,2,1,.2,.2,.1);assert.equal(r.ridges,0);assert.equal(r.min,null);assert.equal(r.thresholdBelowSample,true);});
test("edge-touching and invalid samples flagged",()=>{assert.equal(darkThickness(mask(4,4,()=>true),4,4,.1,.1,.2).border,true);assert.throws(()=>darkThickness(new Uint8Array(1),2,2,.1,.1,.2));});

test("shared project byte limit is independent of character limit",()=>{const b=documentBudget({svg:"é".repeat(500000),effects:{}});assert.equal(b.ai,false);assert.equal(b.shared,false);assert.ok(b.sharedBytes>850000);});
