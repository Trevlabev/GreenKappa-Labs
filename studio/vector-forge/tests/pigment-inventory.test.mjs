import test from 'node:test';
import assert from 'node:assert/strict';
import {readPigmentCatalog,mergePigmentCatalog,rankPigments,comparePigmentPair} from '../pigment-inventory.mjs';
const ink=(brand,name,hex,owned)=>({brand,name,hex,...(owned===undefined?{}:{owned})});
test('catalog import validates independently and preserves ownership on refresh',()=>{
 const initial=readPigmentCatalog({version:1,inks:[ink('Fixture','Forest','#123456',true),ink('Fixture','Red','#ff0000',false)]});
 const refreshed=mergePigmentCatalog(initial,readPigmentCatalog({version:1,inks:[ink('fixture','forest','#244668'),ink('Fixture','Gold','#ffe000')]}));
 assert.equal(refreshed.length,3);
 assert.equal(refreshed.find(x=>x.name==='forest').owned,true);
 assert.equal(initial[0].hex,'#123456');
 assert.throws(()=>readPigmentCatalog({version:1,inks:[ink('Fixture','Red','javascript:bad')]}),/hex/);
 assert.throws(()=>readPigmentCatalog({version:1,inks:[ink('A','B','#000000'),ink('a','b','#ffffff')]}),/duplicate/i);
});
test('palette comparisons prioritize only available pigments and keep digital mix separate',()=>{
 const rows=readPigmentCatalog({version:1,inks:[ink('Fixture','Unavailable','#123456',false),ink('Fixture','Near','#143555',true),ink('Fixture','Far','#ffffff',true)]});
 const matches=rankPigments(['#123456'],rows);
 assert.equal(matches[0].matches[0].name,'Near');
 assert.equal(rankPigments(['#123456'],rows,{ownedOnly:false})[0].matches[0].name,'Unavailable');
 assert.equal(rankPigments(['#123456'],[])[0].matches.length,0);
 assert.equal(comparePigmentPair('#123456','#ffffff',0),'#123456');
 assert.equal(comparePigmentPair('#123456','#ffffff',1),'#ffffff');
 assert.equal(comparePigmentPair('#000000','#ffffff',.5),'#bcbcbc');
});
test('experimental comparison suggests only owned pairs and reports digital distance',async()=>{
 const {suggestPigmentPair}=await import('../pigment-inventory.mjs');
 const rows=readPigmentCatalog({version:1,inks:[ink('Fixture','Dark','#000000',true),ink('Fixture','Light','#ffffff',true),ink('Fixture','Unavailable','#bcbcbc',false)]});
 const result=suggestPigmentPair('#bcbcbc',rows);
 assert.equal(result.hex,'#bcbcbc');assert.equal(result.fraction,.5);assert.equal(result.distance,0);assert.ok(result.a.owned&&result.b.owned);
 assert.equal(suggestPigmentPair('#bcbcbc',rows.slice(0,1)),null);
});

test('manufacturer digital references, snapshots and reference sheet preserve provenance and ownership',async()=>{
 const {ETERNAL_REFERENCE}=await import('../eternal-ink-reference.mjs');
 const {normalizePigmentProject,pigmentReferenceSheet,digitalSkinPreview,pigmentEnvelope}=await import('../pigment-inventory.mjs');
 const rows=readPigmentCatalog(ETERNAL_REFERENCE);assert.equal(rows.length,296);assert.ok(rows.every(r=>r.source.includes('display approximation')&&r.reference&&r.owned===undefined));
 const initial=mergePigmentCatalog([],rows),a=initial.find(r=>r.name==='Bright Orange'),b=initial.find(r=>r.name==='Baby Blue');assert.ok(a&&b&&a.hex!==b.hex);
 const project=normalizePigmentProject({version:1,selected:a,recipes:[{name:'<warm & cool>',a,b,weight:40}],palette:[{target:'#abcdef',pigment:b}],skin:'#a17663',opacity:68});
 const copy=normalizePigmentProject(JSON.parse(JSON.stringify(project)));assert.deepEqual(project,copy);
 assert.ok(pigmentReferenceSheet(project).includes('&lt;warm &amp; cool&gt;'));assert.ok(pigmentReferenceSheet(project).includes('Not physical ink ratios'));assert.equal(digitalSkinPreview(a.hex,project.skin,0),project.skin);
 assert.equal(pigmentEnvelope([a]).inks[0].reference,a.reference);
});

test("multiswatch reference, quoted manufacturer CSV and artwork skin preview stay digital and portable",async()=>{
 const {comparePigmentMixture,readPigmentCSV,normalizePigmentProject,pigmentRecipeColor,pigmentReferenceSheet,compositeArtworkSkin}=await import("../pigment-inventory.mjs");
 const inks=readPigmentCSV('brand,name,hex,reference,source,owned\r\n"Studio, Inc.","Red ""A""",#ff0000,R1,"Artist reference",true\r\nStudio,Blue,#0000ff,B1,Custom,true\r\nStudio,White,#ffffff,W1,Custom,true');
 assert.equal(inks[0].brand,"Studio, Inc.");assert.equal(inks[0].name,'Red "A"');assert.equal(inks[0].reference,"R1");
 const ingredients=inks.map((pigment,i)=>({pigment,weight:i+1}));const result=comparePigmentMixture(ingredients);assert.ok(Math.abs(result.weights.reduce((a,b)=>a+b,0)-1)<1e-9);
 const p=normalizePigmentProject({version:1,recipes:[{name:"Three colors",ingredients}]});assert.equal(pigmentRecipeColor(p.recipes[0]),result.hex);assert.ok(pigmentReferenceSheet(p).includes("Three colors")&&pigmentReferenceSheet(p).includes("parts"));
 const src=new Uint8ClampedArray([255,0,0,255,0,0,0,0]);assert.deepEqual([...compositeArtworkSkin(src,2,1,"#806040",100)],[255,0,0,255,128,96,64,255]);assert.deepEqual([...compositeArtworkSkin(src,2,1,"#806040",0)],[128,96,64,255,128,96,64,255]);assert.deepEqual([...src],[255,0,0,255,0,0,0,0]);
 assert.throws(()=>readPigmentCSV("brand,name,hex\nA,B,nope"),/hex/);
});

test("owned multi-swatch digital search discovers three-color target and discloses nearest single",async()=>{
 const {suggestPigmentMixture,comparePigmentMixture,readPigmentCatalog,normalizePigmentProject}=await import("../pigment-inventory.mjs");
 const rows=readPigmentCatalog({version:1,inks:[{brand:"Fixture",name:"red",hex:"#ff0000",owned:true},{brand:"Fixture",name:"green",hex:"#00ff00",owned:true},{brand:"Fixture",name:"blue",hex:"#0000ff",owned:true},{brand:"Other",name:"unowned",hex:"#959595",owned:false}]});
 const target=comparePigmentMixture(rows.slice(0,3).map((pigment,i)=>({pigment,weight:[30,30,40][i]}))).hex;
 const best=suggestPigmentMixture(target,rows);
 assert.equal(best.hex,target);assert.equal(best.ingredients.length,3);assert.equal(best.distance,0);assert.ok(best.single.distance>0);assert.ok(best.ingredients.every(x=>x.pigment.owned));
 assert.deepEqual(suggestPigmentMixture(target,[...rows].reverse()),best);
 const state=normalizePigmentProject({version:1,recipes:[{name:"reference",target,ingredients:best.ingredients}]});
 assert.equal(state.recipes[0].target,target);
});

test("local chart median sample ignores transparent neighbors and rejects empty selections",async()=>{
 const {samplePigmentReference}=await import("../pigment-inventory.mjs"),data=new Uint8ClampedArray(7*7*4);
 for(let y=1;y<6;y++)for(let x=1;x<6;x++){const i=(y*7+x)*4;data.set([90,120,150,255],i);}
 data.set([255,255,255,255],(3*7+3)*4);assert.equal(samplePigmentReference(data,7,7,3,3),"#5a7896");assert.throws(()=>samplePigmentReference(new Uint8Array(7*7*4),7,7,0,0),/opaque/);
});

test("artwork coverage ranks alpha-weighted sampled colors and shows actual owned/catalog reference gaps",async()=>{
 const {artworkPigmentCoverage,artworkInkPlan}=await import("../pigment-inventory.mjs");
 const rgba=new Uint8Array([255,0,0,255,255,0,0,255,0,0,255,128,0,255,0,0]);
 const coverage=artworkPigmentCoverage(rgba,2,2,["#ff0000","#0000ff"]);assert.equal(coverage[0].target,"#ff0000");assert.ok(Math.abs(coverage[0].fraction-510/638)<1e-10);assert.ok(Math.abs(coverage[1].fraction-128/638)<1e-10);
 const rows=readPigmentCatalog({version:1,inks:[{brand:"Fixture",name:"Owned red",hex:"#ff0000",owned:true},{brand:"Fixture",name:"Catalog blue",hex:"#0000ff",owned:false}]});
 const plan=artworkInkPlan(coverage,rows);assert.equal(plan[0].owned.name,"Owned red");assert.equal(plan[1].catalog.name,"Catalog blue");assert.equal(plan[1].owned.name,"Owned red");assert.ok(plan[1].owned.distance>plan[1].catalog.distance);
 assert.throws(()=>artworkPigmentCoverage(rgba,3,2,["#ff0000"]));assert.throws(()=>artworkPigmentCoverage(new Uint8Array(4),1,1,["#ff0000"]));
});
test("perceptual zone maps include translucent artwork, and digital reference substitution preserves source alpha and input",async()=>{
 const {inkMapPalette,artworkInkRegionMap,renderInkRegionMap,recolorTattooReferencePixels}=await import("../pigment-inventory.mjs");
 const rgba=Uint8ClampedArray.from([128,0,0,32,0,128,0,64,255,255,255,0]),raw=rgba.slice(),palette=inkMapPalette(rgba,4);assert.deepEqual(new Set(palette),new Set(["#800000","#008000"]));const map=artworkInkRegionMap(rgba,3,1,palette);assert.equal(map.labels[2],255);assert.deepEqual(map.coverage.map(r=>r.fraction),[2/3,1/3]);const zone=renderInkRegionMap(map,rgba,"#800000");assert.equal(zone[3],32);assert.equal(zone[7],13);assert.equal(zone[11],0);
 const owned=readPigmentCatalog({version:1,inks:[ink("Fixture","Teal","#006060",true),ink("Fixture","Coral","#aa5555",true)]}),study=recolorTattooReferencePixels(rgba,3,1,palette,owned);assert.deepEqual(study.rgba.filter((_,i)=>i%4===3),rgba.filter((_,i)=>i%4===3));assert.deepEqual(rgba,raw);assert.notDeepEqual(study.rgba,rgba);assert.throws(()=>recolorTattooReferencePixels(rgba,3,1,palette,[]),/owned/);
});
