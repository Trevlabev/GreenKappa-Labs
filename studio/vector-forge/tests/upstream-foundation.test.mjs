import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {isValidPathData} from "../svg-path.mjs";
import {readUpstreamRegistry,validateUpstreamRegistry,verifyPSDLock} from "../build/upstream-policy.mjs";
const r=validateUpstreamRegistry(await readUpstreamRegistry());
test("research archive metadata does not confer runtime approval",()=>{assert.equal(r.candidates.length,28);assert.equal(r.candidates.filter(c=>c.archiveIntegrity==="sha256-and-zip-verified").length,5);const copy=structuredClone(r);copy.candidates[0].approvedForRuntime=true;assert.throws(()=>validateUpstreamRegistry(copy));});
test("SVG ingress policy retains strict bounds and known typo normalization",async()=>{const cases=JSON.parse(await readFile(new URL("../build/path-policy-fixtures.json",import.meta.url),"utf8"));for(const c of cases)assert.equal(isValidPathData(c.d),c.expected,c.name);});
test("PSD build checks exact graph and transitive integrity",()=>{
 const pin=r.existingRuntime[0],all=[{package:pin.package,version:pin.version,integrity:pin.rootIntegrity},...pin.dependencies],lock={lockfileVersion:3,packages:{"":{}}};
 for(const p of all)lock.packages["node_modules/"+p.package]={version:p.version,integrity:p.integrity,resolved:"https://registry.npmjs.org/"+p.package+"/-/"+p.package+"-"+p.version+".tgz"};
 lock.packages["node_modules/ag-psd"].dependencies=Object.fromEntries(pin.dependencies.map(p=>[p.package,p.version]));
 const result=verifyPSDLock(lock,pin);assert.equal(result.length,3);assert.equal(result[0].integrityPinned,true);assert.equal(result[1].integrityPinned,true);
 for(const mutate of [x=>{x.packages["node_modules/ag-psd"].integrity="sha512-"+"A".repeat(86)+"==";},x=>{x.packages["node_modules/pako"].version="2.2.0";},x=>{x.packages["node_modules/pako"].integrity="sha512-WRONG";},x=>{x.packages["node_modules/extra"]={};},x=>{x.packages["node_modules/ag-psd"].resolved="https://example.com/package.tgz";}]){const bad=structuredClone(lock);mutate(bad);assert.throws(()=>verifyPSDLock(bad,pin));}
});

test("committed PSD package lock matches every pinned dependency",async()=>{const lock=JSON.parse(await readFile(new URL("../build/psd-runtime/package-lock.json",import.meta.url),"utf8")),pkg=JSON.parse(await readFile(new URL("../build/psd-runtime/package.json",import.meta.url),"utf8"));assert.deepEqual(lock.packages[""].dependencies,pkg.dependencies);assert.ok(verifyPSDLock(lock,r.existingRuntime[0]).every(x=>x.integrityPinned));});
