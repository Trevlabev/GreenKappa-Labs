import test from "node:test";
import assert from "node:assert/strict";
import {sampleSemanticFillPair,SEMANTIC_FILL_GRID} from "../transform-tools.mjs";
const box=(x,y,width,height)=>({x,y,width,height});
const rectangle=b=>({bounds:b,contains:p=>p.x>=b.x&&p.x<=b.x+b.width&&p.y>=b.y&&p.y<=b.y+b.height});
test("sampled solid fill reports directional containment with bounded work",()=>{
 const a=rectangle(box(0,0,16,16)),b=rectangle(box(4,4,8,8)),p=sampleSemanticFillPair(a,b);
 assert.equal(p.grid,16);assert.equal(p.anchor.inside,256);assert.equal(p.anchor.shared,64);assert.equal(p.anchor.coverage,.25);
 assert.equal(p.neighbor.coverage,1);assert.equal(p.neighbor.shared,256);
 assert.ok(p.anchor.calls+p.neighbor.calls<=4*SEMANTIC_FILL_GRID**2);
 const swapped=sampleSemanticFillPair(b,a);assert.deepEqual(swapped.anchor,p.neighbor);assert.deepEqual(swapped.neighbor,p.anchor);
});
test("identical envelopes do not imply shared fill samples",()=>{
 const bounds=box(0,0,16,16),a={bounds,contains:p=>p.x+p.y<14},b={bounds,contains:p=>p.x+p.y>18};
 const p=sampleSemanticFillPair(a,b);assert.ok(p.anchor.inside>0&&p.neighbor.inside>0);assert.equal(p.anchor.shared,0);assert.equal(p.neighbor.shared,0);
});
test("subsampled geometry is unresolved rather than falsely certain",()=>{
 const a={bounds:box(0,0,16,16),contains:()=>false},b=rectangle(box(0,0,16,16));
 const p=sampleSemanticFillPair(a,b);assert.equal(p.anchor.coverage,null);assert.equal(p.neighbor.coverage,0);
 assert.throws(()=>sampleSemanticFillPair(rectangle(box(0,0,0,16)),b));
});
