import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {surfaceLighting} from "../asset-core.mjs";
import {decodeMap,downsample64} from "../asset-core-runtime.mjs";
const n=4,normal={kind:"normal",size:n,values:Array.from({length:n*n},(_,i)=>i%2?[220,128,220]:[36,128,220]).flat()},map=(kind,v)=>({kind,size:n,values:Array(n*n).fill(v)});
test("surface lighting is directional and bounded",()=>{const a=surfaceLighting({normal,angle:0,strength:.5}),b=surfaceLighting({normal,angle:180,strength:.5});assert.ok(a.length);assert.notDeepEqual(a,b);assert.ok(a.every(p=>p.opacity>0&&p.opacity<=.5&&/^M[0-9 hHvVzZ-]+(?:M[0-9 hHvVzZ-]+)*$/.test(p.d)));assert.deepEqual(surfaceLighting({normal,strength:0}),[]);});
test("height, metallic and fill affect surface geometry",()=>{const base={normal,angle:0,strength:.5,roughness:map("roughness",90)},a=surfaceLighting(base);assert.notDeepEqual(surfaceLighting({...base,height:map("height",0)}),a);assert.notDeepEqual(surfaceLighting({...base,metallic:map("metallic",255)}),a);assert.notDeepEqual(surfaceLighting({...base,fill:1}),a);});
test("actual Core material maps decode into finite bounded SVG lighting",()=>{const pack=JSON.parse(readFileSync(new URL("../../asset-core/original/material-maps-1.json",import.meta.url),"utf8"));for(const a of pack.assets){const maps=Object.fromEntries(["normal","roughness","height","metallic"].map(kind=>{const c=kind==="normal"?3:1;return [kind,{kind,size:32,values:downsample64(decodeMap(a.maps[kind],4096*c),c)}];}));const p=surfaceLighting({...maps,strength:.65,angle:45});assert.ok(p.length<=12&&p.every(v=>Number.isFinite(v.opacity)&&v.opacity<=.65));}});
