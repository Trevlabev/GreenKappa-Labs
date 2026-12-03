import test from "node:test";
import assert from "node:assert/strict";
import {completePlanarQuad,compareCompletion,readPlanarGuides,planarArtboardPath} from "../planar-completion.mjs";
const rect=[[[20,10],[80,10]],[[90,20],[90,70]],[[80,80],[20,80]],[[10,70],[10,20]]];
test("ordered edge guides extrapolate exact rectangle",()=>{const q=completePlanarQuad(rect,100,100);assert.deepEqual(q.vertices,[[10,10],[90,10],[90,80],[10,80]]);assert.equal(q.area,5600);assert.equal(q.d,"M10 10L90 10L90 80L10 80Z");});
test("rejects malformed, out-of-bounds, tiny or parallel guides",()=>{for(const g of [[],[...rect.slice(0,3),[[0,0],[1,1]]],[...rect.slice(0,3),[[10,0],[10,90]]],[...rect.slice(0,3),[[10,5],[90,5]]],[...rect.slice(0,3),[[10,-1],[10,20]]]])assert.throws(()=>completePlanarQuad(g,100,100));});
test("completion metrics distinguish hidden recovery from visible retention",()=>{const t=[1,1,1,0],v=[1,0,0,0];const a=compareCompletion(t,v,v),b=compareCompletion(t,v,[1,1,1,1]);assert.equal(a.hiddenRecall,0);assert.equal(a.visibleRecall,1);assert.equal(b.hiddenRecall,1);assert.equal(b.iou,.75);assert.equal(b.falsePositive,1);assert.throws(()=>compareCompletion(t,[1,0,0,1],v));});

test("percent guides preserve nonzero artboard origin and aspect",()=>{const g=readPlanarGuides("20 20 80 20\n80 20 80 80\n80 80 20 80\n20 80 20 20");const q=planarArtboardPath(g,[-100,50,200,100]);assert.deepEqual(q.vertices,[[-60,70],[60,70],[60,130],[-60,130]]);assert.equal(q.area,7200);});
test("guide text rejects malformed coordinates and excessive edges",()=>{for(const s of ["20 20 80","20 20 NaN 20","20 20 101 20","-1 20 80 20",Array(5).fill("20 20 80 20").join("\n")])assert.throws(()=>readPlanarGuides(s));assert.deepEqual(readPlanarGuides(""),[]);});
