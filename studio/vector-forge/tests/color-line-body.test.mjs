import test from "node:test";
import assert from "node:assert/strict";
import {chromaCurve,harmony,extractPalette,paletteMap,paletteText} from "../color-lab.mjs";
import {BODY_PARTS,bodyMesh,placementUV} from "../body-studio.mjs";
import {extractLinework,foregroundMask} from "../linework.mjs";
test("chroma curve has ordered stops and gamut-mapped hex",()=>{const c=chromaCurve("#32b9af",{stops:7});assert.equal(c.length,7);assert.equal(c[0].offset,0);assert.equal(c.at(-1).offset,1);assert.ok(c.every((p,i)=>/^#[a-f0-9]{6}$/.test(p.hex)&&(!i||p.l<=c[i-1].l)));assert.equal(c[3].hex,"#32b9af");});
test("harmonies and palettes preserve usable values",()=>{assert.equal(harmony("#32b9af","triadic").length,3);assert.equal(harmony("#32b9af","tetradic").length,4);assert.deepEqual(paletteText("#123456, #123456"),["#123456"]);assert.throws(()=>paletteText("red"));assert.equal(paletteMap("#ff0000",["#0000ff"],false),"#0000ff");assert.ok(/^#[a-f0-9]{6}$/.test(paletteMap("#ff0000",["#0000ff"],true)));});
test("palette extraction skips transparent pixels",()=>{const a=new Uint8ClampedArray([255,0,0,255,0,0,255,255,0,255,0,0]);assert.deepEqual(new Set(extractPalette(a,3)),new Set(["#ff0000","#0000ff"]));});
test("all anatomical templates generate bounded indexed meshes",()=>{for(const [key,p] of Object.entries(BODY_PARTS)){const m=bodyMesh(key,p.length,p.circ);assert.equal(m.positions.length,65*65*3);assert.equal(m.uv.length,65*65*2);assert.equal(m.indices.length,64*64*6);assert.ok(m.positions.every(Number.isFinite));assert.ok(m.indices.every(i=>i<65*65));}assert.deepEqual(placementUV(13,13,26,26),[.5,.5]);assert.throws(()=>bodyMesh("unknown",20,20));});
test("five sampled linework modes and role filtering",()=>{const px=new Uint8ClampedArray(32*32*4);for(let y=6;y<26;y++)for(let x=6;x<26;x++)px.set([x<16?0:255,0,0,255],(y*32+x)*4);for(const mode of ["contour","ink","tattoo","structural","full"])assert.ok(extractLinework(px,32,32,{mode,background:"alpha"}).paths.length);assert.ok(extractLinework(px,32,32,{mode:"contour",background:"alpha",roles:["Outer contour"]}).paths.every(p=>p.group==="Outer contour"));});
test("adjustable border-connected background",()=>{const p=new Uint8ClampedArray([230,230,230,255,0,0,0,255]);assert.deepEqual([...foregroundMask(p,2,1,"light",{backgroundTolerance:32})],[0,1]);assert.deepEqual([...foregroundMask(p,2,1,"light",{backgroundTolerance:10})],[1,1]);});

test("body appearance studies validate explicit digital skin and ink display controls without mutation",async()=>{
 const {bodyAppearanceProfile,bodyAppearanceOptions}=await import("../body-studio.mjs");
 const raw={skin:"#90654d",coverage:65,saturation:80,brightness:110},saved=structuredClone(raw);
 const profile=bodyAppearanceProfile(raw);assert.deepEqual(profile,raw);assert.deepEqual(raw,saved);
 const options=bodyAppearanceOptions(profile);assert.deepEqual(options.skin,[144/255,101/255,77/255]);assert.equal(options.opacity,.65);assert.equal(options.inkSaturation,.8);assert.equal(options.inkBrightness,1.1);
 assert.deepEqual(bodyAppearanceOptions({skin:"#c3987c",coverage:100,saturation:100,brightness:100}),{skin:[195/255,152/255,124/255],opacity:1,inkSaturation:1,inkBrightness:1});
 for(const bad of [{...raw,skin:"red"},{...raw,coverage:101},{...raw,saturation:-1},{...raw,brightness:150},{...raw,extra:"secret"}])assert.throws(()=>bodyAppearanceProfile(bad));
});
