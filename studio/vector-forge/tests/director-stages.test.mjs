import test from "node:test";
import assert from "node:assert/strict";
import {compositionAlternatives,constructionProgress,constructionStage} from "../finish-presets.mjs";
test("Nulve-style numbered alternatives isolate one approach and preserve shared constraints",()=>{
 const plans=compositionAlternatives("All plans preserve the 4:5 arrangement.\n\n1. Reference-first sweep — recommended. Skull, hand and ceramic crescent.\n\n2. Steeper forecast fan. Lift the middle card.\n\n3. Open ceramic sweep. Widen shell gaps.\n\nFor any option, retain black eye sockets.");
 assert.equal(plans.length,3);
 assert.match(plans[0].text,/Reference-first sweep/);
 assert.doesNotMatch(plans[0].text,/Steeper forecast|Open ceramic sweep/);
 assert.match(plans[1].text,/retain black eye sockets/);
 assert.equal(compositionAlternatives("A manual plan").length,0);
});
test("lettered provider alternatives remain selectable",()=>{
 const p=compositionAlternatives("Alternative A: diagonal. Alternative B: triangular. Alternative C: circular.");
 assert.equal(p.length,3);assert.equal(p[1].text,"triangular.");
});
test("construction stages record actual changes, not attempted requests",()=>{
 assert.deepEqual(constructionProgress(["structure"],"materials",false),["structure"]);
 assert.deepEqual(constructionProgress(["structure"],"materials",true),["structure","materials"]);
 assert.deepEqual(constructionProgress(["structure","materials"],"materials",true),["structure","materials"]);
 assert.throws(()=>constructionStage("contours","create"));
 assert.throws(()=>constructionStage("materials","edit",true));
 assert.equal(constructionStage(undefined,"create"),"");
});
