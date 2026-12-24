import test from "node:test";
import assert from "node:assert/strict";
let adapter={};
try{adapter=await import("../procedural-assembly.mjs");}catch(e){if(e.code!=="ERR_MODULE_NOT_FOUND"||!e.url?.endsWith("/procedural-assembly.mjs"))throw e;}
test("one reusable recipe previews and exports the actual assembled hierarchy",()=>{
 assert.equal(typeof adapter.compileAssemblyStudy,"function","assembly recipes need a packaged adapter");
 const source=adapter.exampleAssemblyRecipe();
 const study=adapter.compileAssemblyStudy(source);
 assert.equal(study.asset.recipe.id,"linked-study");
 assert.equal(study.asset.report.partCount,3);
 assert.equal(study.asset.mesh.faces.length,study.asset.mesh.faceMaterials.length);
 assert.ok(Math.max(...study.asset.mesh.positions.map(v=>v[1]))>1);
 const d=new DataView(study.glb.buffer);
 const gltf=JSON.parse(new TextDecoder().decode(study.glb.slice(20,20+d.getUint32(12,true))));
 assert.deepEqual(gltf.nodes.map(n=>[n.name,n.children??[]]),[["base",[1]],["stem",[2]],["head",[]]]);
 assert.equal(gltf.nodes[1].extras.constructionFamily,"sweep");
 assert.deepEqual(study.source,JSON.parse(source));
 assert.deepEqual(study.glb,adapter.compileAssemblyStudy(JSON.stringify(study.source)).glb);
});
test("reject invalid or oversized recipes without a preview or GLB",()=>{
 assert.equal(typeof adapter.compileAssemblyStudy,"function");
 const recipe=JSON.parse(adapter.exampleAssemblyRecipe());
 const cyclic=structuredClone(recipe);cyclic.parts[0].parent="head";cyclic.parts[0].parentAnchor="top";cyclic.parts[0].childAnchor="base";
 const external=structuredClone(recipe);external.parts[2].externalUrl="https://example.invalid";
 for(const input of ["{"," ".repeat(200001),JSON.stringify(cyclic),JSON.stringify(external)])assert.throws(()=>adapter.compileAssemblyStudy(input));
});
test("pose rotates only the selected branch and exports the original rest recipe",()=>{
 const recipe=adapter.exampleAssemblyRecipe(),rest=adapter.compileAssemblyStudy(recipe);
 const source=JSON.parse(recipe);
 source.parts[1].pivot=[.12,.23,0];
 const configured=JSON.stringify(source);
 const neutral=adapter.compileAssemblyStudy(configured);
 const pose=adapter.compileAssemblyStudy(configured,{partId:"stem",axis:"z",degrees:90});
 const nodes=s=>{const glb=s.glb;return JSON.parse(new TextDecoder().decode(glb.slice(20,20+new DataView(glb.buffer).getUint32(12,true)))).nodes;};
 const baseline=nodes(neutral),changed=nodes(pose);
 assert.deepEqual(pose.source,source);
 assert.ok(rest.glb.byteLength>0);
 assert.deepEqual(changed[0],baseline[0]);
 assert.notDeepEqual(changed[1].rotation,baseline[1].rotation);
 assert.notDeepEqual(changed[1].translation,baseline[1].translation);
 assert.deepEqual(changed[2],baseline[2]); // Child keeps local transform; its world points follow the parent.
 const offset=pose.asset.mesh.positions.length-1;
 assert.notDeepEqual(pose.asset.mesh.positions[offset],neutral.asset.mesh.positions[offset]);
 const pivot=[.12,.23,0];const rotated=[-.23,.12,0];
 assert.ok(pivot.every((p,i)=>Math.abs(changed[1].translation[i]+rotated[i]-baseline[1].translation[i]-p)<1e-10));
 assert.deepEqual(adapter.compileAssemblyStudy(configured).glb,neutral.glb);
 for(const bad of [{partId:"missing",axis:"z",degrees:20},{partId:"stem",axis:"q",degrees:90},{partId:"stem",axis:"x",degrees:181}])assert.throws(()=>adapter.compileAssemblyStudy(configured,bad),RangeError);
});
test("the example can use a selected outline as the base without changing any other part",()=>{
 assert.equal(typeof adapter.assemblyFromOutline,"function");
 const operand={d:"M0 0 H20 V40 H0 Z",matrix:[2,0,0,1,3,4]};
 const source=JSON.parse(adapter.assemblyFromOutline(operand,{width:.55,depth:.06}));
 const example=JSON.parse(adapter.exampleAssemblyRecipe());
 assert.deepEqual(source.parts.slice(1),example.parts.slice(1));
 assert.equal(source.parts[0].recipe.family,"artwork-extrusion");
 assert.equal(source.parts[0].recipe.parameters.depth,.06);
 const made=adapter.compileAssemblyStudy(JSON.stringify(source));
 const glb=made.glb, d=new DataView(glb.buffer), gltf=JSON.parse(new TextDecoder().decode(glb.slice(20,20+d.getUint32(12,true))));
 assert.deepEqual(gltf.nodes[0].children,[1]);
 assert.equal(gltf.nodes[0].extras.provenance,"extruded-from-planar-outline");
 assert.equal(gltf.nodes[1].translation[1],.03);
 assert.deepEqual(operand,{d:"M0 0 H20 V40 H0 Z",matrix:[2,0,0,1,3,4]});
 assert.throws(()=>adapter.assemblyFromOutline({...operand,d:"M0 0 C2 2 4 4 4 0 L0 4 Z"},{width:.55,depth:.06}),RangeError);
});

test('rounded artwork parts retain centers, independent thickness and watertight volume',async()=>{
 const {assemblyFromArtwork,compileAssemblyStudy}=await import('../procedural-assembly.mjs');
 const {evaluateFramedJSON}=await import('../frames.mjs');
 const parts=[{id:'body',outline:{d:'M0 0 L80 0 L80 65 L0 65 Z',matrix:[1,0,0,1,0,0]},material:[.2,.3,.5,1]},{id:'eye',parentId:'body',outline:{d:'M85 20 L105 20 L105 40 L85 40 Z',matrix:[1,0,0,1,0,0]},material:[.7,.2,.4,1]}];
 const text=assemblyFromArtwork(parts,{width:.5,depth:.14,rounded:true}),recipe=JSON.parse(text),a=evaluateFramedJSON(text);
 assert.equal(recipe.parts[1].parent,'body');assert.ok(recipe.parts[0].recipe.parameters.depth>recipe.parts[1].recipe.parameters.depth);
 for(const n of a.nodes){assert.equal(n.asset.provenance,'symmetrically-rounded-from-artist-selected-silhouette');assert.ok(n.asset.report.valid);assert.equal(n.asset.report.boundaryEdgeCount,0);}
 assert.ok(Math.abs((a.nodes[1].worldTranslation[0]-a.nodes[0].worldTranslation[0])-55*.5/105)<1e-8);
 assert.ok(Math.abs(a.nodes[1].worldTranslation[1]-a.nodes[0].worldTranslation[1]-.14*.16)<1e-8);
 const glb=compileAssemblyStudy(text).glb;assert.equal(new TextDecoder().decode(glb.slice(0,4)),'glTF');
});

test('transparent image region proposals preserve separate colors and refuse opaque photos',async()=>{
 const {rasterVolumeProposals,assemblyFromArtwork,compileAssemblyStudy}=await import('../procedural-assembly.mjs');
 const w=80,h=80,rgba=new Uint8Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  if(((x-22)/15)**2+((y-40)/25)**2<1)rgba.set([68,141,120,255],4*(y*w+x));
  else if(((x-58)/14)**2+((y-40)/25)**2<1)rgba.set([180,116,54,255],4*(y*w+x));
 }
 const {proposals}=rasterVolumeProposals({rgba,w,h});assert.equal(proposals.length,2);assert.notEqual(proposals[0].hex,proposals[1].hex);
 const built=compileAssemblyStudy(assemblyFromArtwork(proposals,{width:.5,depth:.15,rounded:true}));assert.equal(built.asset.report.partCount,2);
 for(let i=3;i<rgba.length;i+=4)rgba[i]=255;assert.throws(()=>rasterVolumeProposals({rgba,w,h}),/Isolate the subject/);
});

test("artist-chosen image root preserves all rest positions with named parent hierarchy",async()=>{
 const {assemblyFromArtwork}=await import("../procedural-assembly.mjs"),{evaluateFramedJSON}=await import("../frames.mjs");
 const parts=[{id:"wing",parentId:"body",outline:{d:"M0 0 L40 0 L40 60 L0 60 Z",matrix:[1,0,0,1,0,0]},material:[.7,.4,.2,1]},{id:"body",outline:{d:"M50 0 L60 0 L60 60 L50 60 Z",matrix:[1,0,0,1,0,0]},material:[.3,.4,.2,1]},{id:"detail",parentId:"wing",outline:{d:"M10 10 L20 10 L20 20 L10 20 Z",matrix:[1,0,0,1,0,0]},material:[.9,.8,.2,1]}];
 const a=evaluateFramedJSON(assemblyFromArtwork(parts,{width:.5,depth:.15,rounded:true,rootId:"body"}));assert.equal(a.nodes[0].id,"body");assert.equal(a.nodes.find(n=>n.id==="detail").parent,"wing");assert.ok(a.nodes.find(n=>n.id==="wing").worldTranslation[0]<a.nodes[0].worldTranslation[0]);
});

test("pixel contour simplification remains in the original large artboard coordinates",async()=>{
 const {smoothRasterVolumeContour}=await import("../procedural-assembly.mjs");
 const raw=[[140,140],[170,140],[170,141],[180,141],[180,142],[190,142],[190,180],[188,180],[188,190],[140,190],[140,180],[139,180],[139,150],[140,150]];
 const refined=smoothRasterVolumeContour(raw);
 assert.ok(refined.length>=4&&refined.length<raw.length);
 assert.ok(refined.every(([x,y])=>x>=138&&x<=191&&y>=139&&y<=191));
 assert.throws(()=>smoothRasterVolumeContour(Array.from({length:4097},()=>[0,0])),/budget/);
});

test("flat background isolation preserves enclosed matching subject colors and input",async()=>{
 const {isolateFlatBackground}=await import("../procedural-assembly.mjs"),w=9,h=9,rgba=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)rgba.set([255,255,255,255],(y*w+x)*4);
 for(let y=2;y<7;y++)for(let x=2;x<7;x++)if(x===2||y===2||x===6||y===6)rgba.set([0,0,0,255],(y*w+x)*4);
 const original=rgba.slice(),out=isolateFlatBackground({rgba,w,h},[255,255,255],0);
 assert.equal(out.rgba[3],0);assert.equal(out.rgba[(4*w+4)*4+3],255);assert.deepEqual(rgba,original);
 assert.throws(()=>isolateFlatBackground({rgba:new Uint8ClampedArray(4).fill(255),w:1,h:1},[255,255,255],0),/whole image/);
});

test("one isolated subject becomes an editable single-root dimensional study",async()=>{
 const {rasterVolumeProposals,assemblyFromArtwork,compileAssemblyStudy}=await import("../procedural-assembly.mjs");
 const w=60,h=60,rgba=new Uint8Array(w*h*4);for(let y=10;y<50;y++)for(let x=14;x<46;x++)rgba.set([70,135,115,255],(y*w+x)*4);
 const {proposals}=rasterVolumeProposals({rgba,w,h});assert.equal(proposals.length,1);
 const recipe=assemblyFromArtwork(proposals,{width:.4,depth:.08,rounded:true,inflated:true,rootId:proposals[0].id});
 const result=compileAssemblyStudy(recipe);assert.equal(result.source.parts.length,1);assert.equal(result.source.parts[0].parent,null);assert.equal(result.asset.report.partCount,1);
});

test("perforated image region retains real open hole, editable depth and native solid",async()=>{
 const {rasterVolumeProposals,assemblyFromArtwork,compileAssemblyStudy}=await import("../procedural-assembly.mjs"),{evaluateFramedJSON}=await import("../frames.mjs");
 const w=100,h=100,rgba=new Uint8Array(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const r=Math.hypot(x-50,y-50);if(r<37&&r>17)rgba.set([190,120,55,255],(y*w+x)*4);}
 const image=rasterVolumeProposals({rgba,w,h});assert.equal(image.proposals.length,1);assert.equal(image.proposals[0].holeCount,1);
 const text=assemblyFromArtwork(image.proposals,{width:.4,depth:.08,rounded:true,inflated:true,preserveColor:true});
 const a=evaluateFramedJSON(text).nodes[0].asset;assert.ok(a.report.valid);assert.equal(a.report.euler,0);assert.equal(a.report.boundaryEdgeCount,0);
 // Nothing spans the open central cut-out; its rays must not contact either surface.
 assert.ok(a.mesh.faces.every(f=>{const points=f.map(i=>a.mesh.positions[i]);return !(Math.min(...points.map(p=>p[0]))<=0&&Math.max(...points.map(p=>p[0]))>=0&&Math.min(...points.map(p=>p[2]))<=0&&Math.max(...points.map(p=>p[2]))>=0);}));
 const changed=JSON.parse(text);changed.parts[0].recipe.parameters.depth=.12;
 const c=evaluateFramedJSON(JSON.stringify(changed)).nodes[0].asset;assert.equal(c.report.euler,0);assert.ok(c.report.valid);assert.ok(c.report.bounds[1][1]>a.report.bounds[1][1]);
 assert.equal(new TextDecoder().decode(compileAssemblyStudy(text).glb.slice(0,4)),"glTF");
});

test("perforated mask refuses topology changes and invalid serialized input",async()=>{
 const {evaluateRecipe}=await import("../procedural-geometry-core.mjs");
 const r={version:1,id:"cutout",family:"artwork-inflated-volume",parameters:{profile:[[-.2,-.2],[.2,-.2],[.2,.2],[-.2,.2]],depth:.1,subdivisions:2,mask:{w:3,h:3,bits:"111101111"}},material:[.2,.4,.8,1]};
 const a=evaluateRecipe(r);assert.equal(a.report.euler,0);assert.equal(a.provenance,"perforated-mask-distance-field-volume");
 for(const mask of [null,{w:3,h:3,bits:"111111111"},{w:3,h:3,bits:"101010101"},{w:3,h:3,bits:"11110111x"},{w:33,h:1,bits:"1".repeat(33)}])assert.throws(()=>evaluateRecipe({...r,parameters:{...r.parameters,mask}}));
});

test("source tone sculpting is opt-in, generated from actual region samples and retained without color projection",async()=>{
 const {rasterVolumeProposals,assemblyFromArtwork}=await import("../procedural-assembly.mjs"),{evaluateFramedJSON}=await import("../frames.mjs");
 const w=80,h=80,rgba=new Uint8Array(w*h*4);for(let y=12;y<66;y++)for(let x=12;x<66;x++){const v=80+Math.floor((x-12)*.7);rgba.set([v,v,v,255],(y*w+x)*4);}
 const proposals=rasterVolumeProposals({rgba,w,h},{tolerance:80}).proposals;assert.equal(proposals.length,1);
 const source=assemblyFromArtwork(proposals,{width:.4,depth:.08,rounded:true,inflated:true,sculpt:{frontShare:.7,relief:.6}});
 const part=JSON.parse(source).parts[0];assert.ok(part.recipe.parameters.surface.heightField);assert.ok(!part.recipe.parameters.colorField);assert.ok(new Set(part.recipe.parameters.surface.heightField.gray.match(/../g)).size>1);
 assert.ok(evaluateFramedJSON(source).nodes[0].asset.report.valid);
 const baseline=JSON.parse(assemblyFromArtwork(proposals,{width:.4,depth:.08,rounded:true,inflated:true}));assert.ok(!baseline.parts[0].recipe.parameters.surface);
});

test("source contours refine perforated rim without silently changing topology",async()=>{
 const {rasterVolumeProposals,assemblyFromArtwork}=await import("../procedural-assembly.mjs"),{evaluateFramedJSON}=await import("../frames.mjs");
 const w=100,h=100,rgba=new Uint8Array(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const r=Math.hypot(x-49.5,y-49.5);if(r<37&&r>17)rgba.set([170,110,50,255],(y*w+x)*4);}
 const p=rasterVolumeProposals({rgba,w,h}).proposals[0];assert.ok(p.mask?.guides?.length===2);
 const source=JSON.parse(assemblyFromArtwork([p],{width:.4,depth:.08,rounded:true,inflated:true}));
 const a=evaluateFramedJSON(JSON.stringify(source)).nodes[0].asset;assert.equal(a.report.euler,0);assert.ok(a.report.valid);
 const plain=structuredClone(source);delete plain.parts[0].recipe.parameters.mask.guides;
 const b=evaluateFramedJSON(JSON.stringify(plain)).nodes[0].asset;
 assert.equal(a.report.euler,b.report.euler);assert.deepEqual(a.mesh.faces,b.mesh.faces);assert.notDeepEqual(a.mesh.positions,b.mesh.positions);
 const rimError=asset=>{const vertices=asset.mesh.positions.filter(q=>Math.abs(q[1])<.0065);return vertices.reduce((n,[x,y,z])=>{const r=Math.hypot(x,z);return n+Math.min(Math.abs(r-.2),Math.abs(r-.2*17/37));},0)/vertices.length;};
 assert.ok(rimError(a)<rimError(b),"guide improves analytic ring rim error");
});

test("whole-silhouette mode keeps multicolored connected art together while separating disconnected subjects",async()=>{
 const {rasterVolumeProposals,assemblyFromArtwork}=await import("../procedural-assembly.mjs");
 const w=100,h=90,rgba=new Uint8Array(w*h*4);
 for(let y=10;y<70;y++)for(let x=9;x<62;x++)rgba.set(x<35?[215,35,50,255]:[25,150,200,255],(y*w+x)*4);
 for(let y=35;y<58;y++)for(let x=75;x<91;x++)rgba.set([180,110,35,255],(y*w+x)*4);
 const color=rasterVolumeProposals({rgba,w,h},{mode:"color"}),whole=rasterVolumeProposals({rgba,w,h},{mode:"alpha"});
 assert.equal(color.proposals.length,3);assert.equal(whole.proposals.length,2);assert.equal(whole.proposals[0].mask.kind,"solid");assert.ok(whole.proposals[0].samples>color.proposals[0].samples);
 assert.ok(new Set(whole.proposals[0].colorField.rgb.match(/.{6}/g)).size===2);
 const recipe=assemblyFromArtwork(whole.proposals.slice(0,1),{width:.4,depth:.1,rounded:true,inflated:true,preserveColor:true});assert.ok(JSON.parse(recipe).parts[0].recipe.parameters.colorField);const {evaluateFramedJSON}=await import("../frames.mjs");const asset=evaluateFramedJSON(recipe).nodes[0].asset;assert.ok(asset.report.valid);assert.equal(asset.report.euler,2);assert.ok(asset.mesh.vertexColors.length);
 assert.throws(()=>rasterVolumeProposals({rgba,w,h},{mode:"unknown"}));
});

test("source projection preserves detailed opaque texture in multi-part GLB and animated GLB",async()=>{
 const {rasterVolumeProposals,assemblyFromArtwork,compileAssemblyStudy}=await import("../procedural-assembly.mjs");
 const {exportGeometryMotion}=await import("../geometry-motion.mjs"),{inflateSync}=await import("node:zlib");
 const w=100,h=90,rgba=new Uint8Array(w*h*4);
 for(let y=10;y<72;y++)for(let x=8;x<63;x++)rgba.set(x%7<3?[20,40,200,255]:[220,160,20,255],(y*w+x)*4);
 for(let y=35;y<58;y++)for(let x=75;x<91;x++)rgba.set([180,110,35,255],(y*w+x)*4);
 const proposals=rasterVolumeProposals({rgba,w,h},{mode:"alpha"}).proposals;
 assert.equal(proposals.length,2);assert.ok(proposals[0].projectedField.grid>16);
 const draft=assemblyFromArtwork(proposals,{width:.4,depth:.08,rounded:true,inflated:true,preserveColor:true});
 const {glb,asset}=compileAssemblyStudy(draft);assert.ok(asset.mesh.faceTextures.every(Boolean));
 const motion=exportGeometryMotion(JSON.parse(draft),{duration:1,tracks:[{partId:proposals[1].id,axis:"z",keys:[{time:0,degrees:0},{time:1,degrees:20}]}]});
 for(const bytes of [glb,motion]){
  const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),len=d.getUint32(12,true),g=JSON.parse(new TextDecoder().decode(bytes.slice(20,20+len)));
  assert.equal(g.images.length,2);assert.equal(g.textures.length,2);assert.equal(g.materials[1].pbrMetallicRoughness.baseColorTexture.index,1);
  assert.ok(g.meshes.every(m=>m.primitives[0].attributes.COLOR_0===undefined));
  for(const [i,image] of g.images.entries()){
   const v=g.bufferViews[image.bufferView],png=Buffer.from(bytes.slice(28+len+v.byteOffset,28+len+v.byteOffset+v.byteLength));assert.equal(png.toString("hex",0,8),"89504e470d0a1a0a");
   const n=png.readUInt32BE(16);assert.equal(n,proposals[i].projectedField.grid);const raw=inflateSync(png.subarray(41,41+png.readUInt32BE(33)));assert.equal(raw.length,n*(1+3*n));assert.equal(raw.subarray(1,1+n*3).toString("hex"),proposals[i].projectedField.rgb.slice(0,n*6));
  }
 }
});

test("artist-selected structural branches retain every authored member exactly once at either level",async()=>{
 const {authoredStructuralBranches}=await import("../procedural-assembly.mjs");
 const groups=[{id:"shell",members:[],parentId:null},{id:"root",members:["r"],parentId:"shell"},{id:"arm",members:["a"],parentId:"root"},{id:"joint",members:["j"],parentId:"arm"},{id:"detail",members:["d"],parentId:"joint"},{id:"other",members:["o"],parentId:"shell"}];
 const original=structuredClone(groups),major=authoredStructuralBranches(groups,1),nested=authoredStructuralBranches(groups,2);
 assert.deepEqual(groups,original);assert.deepEqual(major.find(x=>x.id==="arm").members,["a","j","d"]);assert.equal(nested.find(x=>x.id==="joint").parentId,"arm");assert.deepEqual(nested.find(x=>x.id==="joint").members,["j","d"]);
 for(const parts of [major,nested])assert.deepEqual(parts.flatMap(p=>p.members).sort(),["a","d","j","o","r"]);
 assert.throws(()=>authoredStructuralBranches(groups.map(g=>g.id==="root"?{...g,parentId:"joint"}:g)),/hierarchy/);
 assert.throws(()=>authoredStructuralBranches([...groups,{id:"duplicate",members:["d"],parentId:null}]),/exactly one/);
});

test("fine sparse masks keep actual multiple cutouts within the existing topology and mesh limits",async()=>{
 const {evaluateRecipe,regionMaskTopology}=await import("../procedural-geometry-core.mjs"),w=48,h=48;
 const bits=Array.from({length:w*h},(_,i)=>{const x=i%w,y=Math.floor(i/w);return x>=5&&x<43&&y>=5&&y<43&&!(x>=12&&x<19&&y>=11&&y<37)&&!(x>=28&&x<35&&y>=11&&y<37)?"1":"0";}).join(""),mask={w,h,bits};
 const topology=regionMaskTopology(mask);assert.deepEqual(topology,{components:1,holes:2,ambiguous:0});
 const recipe={version:1,id:"fine-openwork",family:"artwork-inflated-volume",parameters:{profile:[[-.3,-.3],[.3,-.3],[.3,.3],[-.3,.3]],depth:.04,subdivisions:2,mask},material:[.2,.35,.42,1]};
 const a=evaluateRecipe(recipe);assert.ok(a.report.valid);assert.equal(a.report.euler,-2);assert.ok(a.report.vertexCount<=12000&&a.report.faceCount<=24000);
 assert.throws(()=>evaluateRecipe({...recipe,parameters:{...recipe.parameters,subdivisions:3,mask:{w:64,h:64,bits:"1".repeat(64*64),kind:"solid",guides:[[[0,0],[1,0],[1,1],[0,1]]]}}}),/budget/);
});
test("artist-directed overlapping shells retain X/Z registration while moving visible front surface toward camera",async()=>{
 const {evaluateFramedJSON,rotate}=await import("../frames.mjs"),src=[{id:"base",outline:{d:"M0 0 L100 0 L100 100 L0 100 Z",matrix:[1,0,0,1,0,0]},material:[.1,.1,.1,1]},{id:"cover",parentId:"base",paintFrontOf:["base"],outline:{d:"M15 15 L85 15 L85 85 L15 85 Z",matrix:[1,0,0,1,0,0]},material:[.8,.7,.3,1]}],original=structuredClone(src);
 const options={width:.3,depth:.05,rounded:true,inflated:true},legacy=evaluateFramedJSON(adapter.assemblyFromArtwork(src,options)),ordered=evaluateFramedJSON(adapter.assemblyFromArtwork(src,{...options,paintOrder:true}));
 const front=n=>Math.min(...n.asset.mesh.positions.map(q=>rotate(n.worldRotation,q)[1]+n.worldTranslation[1]));assert.ok(front(ordered.nodes[1])<front(ordered.nodes[0]));assert.ok(front(ordered.nodes[1])<front(legacy.nodes[1]));
 for(const n of ordered.nodes){const old=legacy.nodes.find(x=>x.id===n.id);assert.deepEqual([n.worldTranslation[0],n.worldTranslation[2]],[old.worldTranslation[0],old.worldTranslation[2]]);assert.deepEqual(n.asset.mesh,old.asset.mesh);}
 assert.deepEqual(src,original);
});

test("whole-design recovery uses disjoint source-visible patches without inventing semantic ownership",async()=>{
 const {semanticRasterVolumeProposals,assemblyFromArtwork}=await import("../procedural-assembly.mjs"),{evaluateFramedJSON}=await import("../frames.mjs");
 const w=64,h=48,rgba=new Uint8ClampedArray(w*h*4),part=(id,x,y,parentId=null)=>{const data=new Uint8ClampedArray(rgba.length);for(let j=y;j<y+12;j++)for(let i=x;i<x+14;i++){const n=4*(j*w+i);data.set([60,120,90,255],n);rgba.set([60,120,90,255],n);}return {id,label:id,parentId,w,h,rgba:data};};
 const a=part("root",5,6),b=part("branch",32,7,"root");part("unassigned",22,28);
 const baseline=semanticRasterVolumeProposals([a,b],{w,h,rgba});const recovered=semanticRasterVolumeProposals([a,b],{w,h,rgba},{recoverVisible:true});
 assert.ok(baseline.coverage<.8&&recovered.coverage===1);assert.equal(recovered.recovered,1);assert.equal(recovered.recoveredSamples,168);assert.equal(recovered.proposals.length,3);assert.match(recovered.proposals.at(-1).label,/Unresolved visible patch/);
 const recipe=assemblyFromArtwork(recovered.proposals,{rootId:recovered.rootId,width:.3,depth:.04,inflated:true,rounded:true,preserveColor:true});assert.equal(evaluateFramedJSON(recipe).nodes.length,3);
 assert.equal(baseline.proposals[0].label,recovered.proposals[0].label);
});

test("selective branch refinement preserves intact sibling grouping, every member and attachment ancestry",async()=>{
 const {authoredStructuralBranches}=await import("../procedural-assembly.mjs");
 const groups=[{id:"root",members:["root-detail"],parentId:null},{id:"left",members:["left-stem"],parentId:"root"},{id:"left-leaf",members:["l1"],parentId:"left"},{id:"left-vein",members:["l2"],parentId:"left-leaf"},{id:"right",members:["right-stem"],parentId:"root"},{id:"right-leaf",members:["r1"],parentId:"right"}];
 const original=structuredClone(groups),refined=authoredStructuralBranches(groups,1,{refineIds:["left"]});
 assert.deepEqual(refined.find(x=>x.id==="right").members,["right-stem","r1"]);
 assert.deepEqual(refined.find(x=>x.id==="left-leaf").members,["l1","l2"]);assert.equal(refined.find(x=>x.id==="left-leaf").parentId,"left");assert.deepEqual(groups,original);
 assert.deepEqual(refined.flatMap(x=>x.members).sort(),groups.flatMap(x=>x.members).sort());
 assert.throws(()=>authoredStructuralBranches(groups,1,{refineIds:["unknown"]}),/Unknown/);
});

test("actual mesh projection distinguishes front-mask recall from precision and source-sample retention",async()=>{
 const {projectedAssemblyCoverage,assemblyFromArtwork}=await import("../procedural-assembly.mjs"),{evaluateFramedJSON}=await import("../frames.mjs");
 const w=50,h=50,sourceMask=Uint8Array.from({length:w*h},(_,i)=>i%w>=10&&i%w<30&&Math.floor(i/w)>=10&&Math.floor(i/w)<30?1:0);
 const p={id:"rectangle",outline:{d:"M10 10 L30 10 L30 30 L10 30 Z",matrix:[1,0,0,1,0,0]},material:[.2,.3,.4,1]},width=.3;
 const mesh=evaluateFramedJSON(assemblyFromArtwork([p],{width,depth:.02,inflated:true}));
 const exact=projectedAssemblyCoverage(mesh,[p],{w,h,width,sourceMask});assert.equal(exact.recall,1);assert.equal(exact.precision,1);assert.equal(exact.iou,1);
 const missing=Uint8Array.from(sourceMask,(v,i)=>v||i%w>=30&&i%w<40&&Math.floor(i/w)>=10&&Math.floor(i/w)<30?1:0);
 const score=projectedAssemblyCoverage(mesh,[p],{w,h,width,sourceMask:missing});assert.ok(Math.abs(score.recall-2/3)<1e-9);assert.equal(score.precision,1);assert.ok(Math.abs(score.iou-2/3)<1e-9);
});

test("explicit small authored contours use their own occupied-area threshold, not the full canvas",async()=>{
 const {semanticRasterVolumeProposals}=await import("../procedural-assembly.mjs"),w=160,h=160,rgba=new Uint8ClampedArray(w*h*4);
 function part(id,x,y,n){const a=new Uint8ClampedArray(rgba.length);for(let j=y;j<y+n;j++)for(let i=x;i<x+n;i++){a.set([100,140,80,255],(j*w+i)*4);rgba.set([100,140,80,255],(j*w+i)*4);}return {id,label:id,w,h,rgba:a};}
 const parts=[part("master",30,30,20),part("small-authored-leaf",80,80,6)];
 const baseline=semanticRasterVolumeProposals(parts,{w,h,rgba}),refined=semanticRasterVolumeProposals(parts,{w,h,rgba},{refineSmall:true,preferOutline:true});
 assert.equal(baseline.proposals.length,1);assert.equal(refined.proposals.length,2);assert.equal(refined.coverage,1);assert.ok(refined.proposals.some(p=>p.label==="small-authored-leaf"));
});
