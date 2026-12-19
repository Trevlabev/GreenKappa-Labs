import test from "node:test";
import assert from "node:assert/strict";
import {prepareGeometryRequest,validateGeometryOutput} from "../build/paper-geometry-adapter.mjs";
import {readFile} from "node:fs/promises";
const paths=["M0 0H10V10Z","M1 1H5V5Z"];
test("Paper research adapter accepts only bounded validated path operands",()=>{
 assert.equal(prepareGeometryRequest({operation:"union",paths}).paths.length,2);
 for(const raw of [{operation:"__proto__",paths},{operation:"union",paths:["M1e999 0",paths[0]]},{operation:"union",paths:["<svg/>",paths[0]]},{operation:"union",paths:[paths[0]]},{operation:"offset",paths:[paths[0]],distance:25},{operation:"offset",paths,distance:2},{operation:"union",paths:Array(13).fill(paths[0])},{operation:"union",paths:["M0 0"+"L1 1".repeat(1001),paths[1]]}])assert.throws(()=>prepareGeometryRequest(raw));
});
test("Paper result is validated before any future import; empty geometry is explicit",()=>{
 assert.deepEqual(validateGeometryOutput({d:"",area:0}),{d:"",area:0});
 assert.equal(validateGeometryOutput({d:"M0 0H10V10Z",area:50}).area,50);
 for(const bad of [{d:"",area:1},{d:"M1e999 0",area:5},{d:"<svg/>",area:2},{d:"M0 0",area:Infinity}])assert.throws(()=>validateGeometryOutput(bad));
});
test("geometry benchmark fixtures satisfy request policy",async()=>{
 const cases=JSON.parse(await readFile(new URL("../build/paper-geometry-fixtures.json",import.meta.url),"utf8"));assert.equal(cases.length,13);for(const f of cases)assert.doesNotThrow(()=>prepareGeometryRequest(f),f.name);
});
