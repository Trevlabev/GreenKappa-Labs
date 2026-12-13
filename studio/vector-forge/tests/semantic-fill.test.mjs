import test from "node:test";
import assert from "node:assert/strict";
import {sampleSemanticFillPair,SEMANTIC_FILL_GRID,sampleSemanticBoundaryGrid,sampleSemanticBoundaryPair,SEMANTIC_BOUNDARY_SAMPLES} from "../transform-tools.mjs";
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

test("sampled occupancy edge separation preserves bounds, touching, holes and symmetry",()=>{
 const a=sampleSemanticBoundaryGrid(rectangle(box(0,0,16,16))),b=sampleSemanticBoundaryGrid(rectangle(box(20,0,16,16))),c=sampleSemanticBoundaryGrid(rectangle(box(16,0,16,16)));
 assert.equal(a.occupied,256);assert.equal(a.edgeCount,64);
 const gap=sampleSemanticBoundaryPair(a,b);assert.equal(gap.distance,4);assert.equal(gap.comparisons,4096);assert.equal(sampleSemanticBoundaryPair(b,a).distance,4);assert.equal(sampleSemanticBoundaryPair(a,c).distance,0);
 const hole=sampleSemanticBoundaryGrid({bounds:box(0,0,16,16),contains:p=>!(p.x>=4&&p.x<12&&p.y>=4&&p.y<12)});
 assert.equal(hole.occupied,192);assert.equal(hole.edgeCount,96);assert.equal(hole.points.length,64);
 assert.deepEqual(a,sampleSemanticBoundaryGrid(rectangle(box(0,0,16,16))));
});
test("edge sampling is capped, deterministic, and does not infer separation from empty occupancy",()=>{
 let calls=0;const checker=sampleSemanticBoundaryGrid({bounds:box(0,0,16,16),contains:p=>{calls++;return (Math.floor(p.x)+Math.floor(p.y))%2===0;}});
 assert.equal(calls,SEMANTIC_FILL_GRID**2);assert.equal(checker.edgeCount,512);assert.equal(checker.points.length,SEMANTIC_BOUNDARY_SAMPLES);
 const empty=sampleSemanticBoundaryGrid({bounds:box(0,0,16,16),contains:()=>false});
 assert.equal(sampleSemanticBoundaryPair(checker,empty).distance,null);
 assert.throws(()=>sampleSemanticBoundaryPair({...checker,points:[...checker.points,checker.points[0]]},empty));
 assert.throws(()=>sampleSemanticBoundaryPair({...checker,edgeCount:-1},empty));
 assert.throws(()=>sampleSemanticBoundaryGrid({bounds:box(0,0,0,16),contains:()=>true}));
});
