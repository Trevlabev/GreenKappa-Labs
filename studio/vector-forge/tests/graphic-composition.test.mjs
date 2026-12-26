import test from "node:test";
import assert from "node:assert/strict";
import {planGraphicCard} from "../quality.mjs";
const fixture=()=>({brand:"FIELD NOTES",title:"A new expedition",ink:"#17172b",paper:"#faf3e5",accent:"#b991e8",sections:[{heading:"ASSIGNMENT",body:"Describe the task and setting."},{heading:"CONSTRAINT",body:"State a rule."},{heading:"OBJECTIVE",body:"Define success."}]});
const measure=(t,size)=>t.length*size*.54;
test("graphic plan preserves input and wording; all geometry fits fixed artboard",()=>{
 const input=fixture(),before=JSON.stringify(input),p=planGraphicCard(input,measure);
 assert.deepEqual(p.viewBox,[0,0,500,700]);assert.equal(p.rects.length,10);assert.equal(p.blocks.length,8);
 assert.equal(JSON.stringify(input),before);assert.equal(p.blocks[1].wording,input.title);assert.equal(p.blocks[7].wording,input.sections[2].body);
 for(const r of p.rects){assert.ok(r.x>=0&&r.y>=0&&r.x+r.w<=500&&r.y+r.h<=700);}
 for(const b of p.blocks){assert.ok(b.lines.length*b.step<=b.h);assert.ok(b.lines.every(l=>measure(l,b.size)<=b.w));assert.equal(b.lines.join(" "),b.wording.trim().replace(/ +/g," "));}
 assert.deepEqual(planGraphicCard(input,measure),p);
});
test("graphic plan wraps rather than dropping text and refuses unreadable overflow",()=>{
 const input=fixture();input.sections[0].body="A very long assignment with several words that must wrap across multiple lines.";
 const p=planGraphicCard(input,measure),b=p.blocks[3];assert.ok(b.lines.length>1);assert.equal(b.lines.join(" "),input.sections[0].body);
 input.sections[0].body="x".repeat(200);assert.throws(()=>planGraphicCard(input,measure),/does not fit/);
});
test("graphic plan rejects malformed colors, empty unsupported text, count and invalid metrics",()=>{
 for(const change of [{ink:"url(#x)"},{title:" "},{title:"🎨"},{brand:"x".repeat(43)},{sections:[]}])assert.throws(()=>planGraphicCard({...fixture(),...change},measure));
 assert.throws(()=>planGraphicCard(fixture(),()=>NaN),/measurement unavailable/);
});
