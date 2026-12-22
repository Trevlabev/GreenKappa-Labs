import {chromium} from "playwright";
import assert from "node:assert/strict";
import {readFile,writeFile} from "node:fs/promises";
const browser=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox"]});
const evidence=process.env.INKLITH_EVIDENCE_DIR;
async function grab(tab,id,name){const pending=tab.waitForEvent("download",{timeout:60000});await tab.locator(id).click();const bytes=await readFile(await(await pending).path());if(evidence&&name)await writeFile(evidence+"/"+name,bytes);return bytes;}
try{
 const context=await browser.newContext({viewport:{width:1366,height:900},acceptDownloads:true});
 const page=await context.newPage(),editor=await context.newPage(),errors=[];
 for(const p of [page,editor]){p.on("pageerror",e=>errors.push(e.message));p.on("dialog",d=>d.accept());await p.route("**/api/**",r=>r.fulfill({status:503,json:{error:"Offline fixture"}}));}
 const at=s=>page.locator(s),el=id=>editor.locator("#"+id),workspace=id=>editor.locator('#motion-workspaces [data-workspace="'+id+'"]').click();
 await page.goto("http://127.0.0.1:8765/index.html?experience=0");
 await at("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 await at(".account-menu > summary").click();await at("#studio-diagnostics > summary").click();await at("#diagnostics-start").click();await at(".account-menu > summary").click();
 let svg=await readFile(new URL("fixtures/beta-botanical-moth.svg",import.meta.url),"utf8");
 svg=svg.replace('id="vf-left-wing"','id="vf-left-wing" data-vf-label="Left wing"').replace('id="vf-right-wing"','id="vf-right-wing" data-vf-label="Right wing"').replace('d="M193 177','id="vf-left-panel" data-vf-label="Left wing detail" d="M193 177').replace('d="M207 177','id="vf-right-panel" data-vf-label="Right wing detail" d="M207 177');
 const registry={version:2,groups:[{id:"soi-left-wing",parentId:null,kind:"other",name:"Left wing",members:["vf-left-wing","vf-left-panel"]},{id:"soi-right-wing",parentId:null,kind:"other",name:"Right wing",members:["vf-right-wing","vf-right-panel"]}]};
 svg=svg.replace('viewBox="0 0 400 360"','viewBox="0 0 400 360" data-vf-logical-groups=\''+JSON.stringify(registry)+'\'');
 await at("#import-project").setInputFiles({name:"beta-moth.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,id:"vf-beta-moth",name:"Botanical moth",svg,effects:{}}))});
 await at("#stage #vf-left-wing").waitFor({state:"attached"});
 await at('.workspaces button[data-workspace="studio"]').click();await at('.tabs button[data-tab="layers"]').click();
 await at("#layer-artistic-objects > summary").click();await at("#logical-group").selectOption("soi-left-wing");await at("#logical-edit > summary").click();
 await at("#logical-edit-channel").selectOption("move");await at("#logical-edit-x").fill("5");await at("#logical-edit-preview").click();await at("#logical-edit-apply").click();
 assert.equal(await at("#stage #vf-left-wing").getAttribute("transform"),"matrix(1 0 0 1 5 0)");
 assert.equal(await at("#stage #vf-left-panel").getAttribute("transform"),"matrix(1 0 0 1 5 0)");
 assert.equal(await at("#stage #vf-right-wing").getAttribute("transform"),null);
 // Deliberately use one exact selected component for the 3D experiment, not a raster reconstruction.
 await at('.tabs button[data-tab="geometry"]').click();
 const module=at('[data-panel="geometry"] details.inspector-module').filter({has:at("summary").filter({hasText:"Shape construction studies"})});
 if(!await module.evaluate(e=>e.open))await module.locator(":scope > summary").click();
 await at("#procedural-geometry > summary").click();
 await at("#regions").evaluate(e=>{e.value="vf-left-wing";e.dispatchEvent(new Event("change",{bubbles:true}));});
 await at("#procedural-geometry-family").selectOption("artwork-extrusion");
 await at("#procedural-geometry-curves").check();
 const master=await at("#stage svg").evaluate(e=>e.outerHTML);
 await at("#procedural-geometry-build").click();
 await at("#procedural-geometry-status").filter({hasText:"closed solid"}).waitFor({timeout:12000});
 const glb=await grab(page,"#procedural-geometry-glb","moth-wing.glb"),recipe=JSON.parse(await grab(page,"#procedural-geometry-source","moth-wing-geometry.json"));
 assert.equal(glb.subarray(0,4).toString(),"glTF");assert.ok(recipe.report.valid&&recipe.report.boundaryEdgeCount===0);
 assert.equal(await at("#stage svg").evaluate(e=>e.outerHTML),master);
 if(evidence)await page.screenshot({path:evidence+"/moth-wing-geometry.png"});
 await at("#procedural-geometry-reopen").setInputFiles({name:"moth-wing-geometry.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(recipe))});
 await at("#procedural-geometry-status").filter({hasText:"closed solid"}).waitFor({timeout:12000});
 const reopened=JSON.parse(await grab(page,"#procedural-geometry-source"));assert.deepEqual(reopened.recipe,recipe.recipe);
 await at('#procedural-geometry-parameters [data-parameter="depth"]').fill("0.04");
 await at("#procedural-geometry-build").click();await at("#procedural-geometry-status").filter({hasText:"closed solid"}).waitFor({timeout:12000});
 const edited=JSON.parse(await grab(page,"#procedural-geometry-source"));assert.equal(edited.recipe.parameters.depth,.04);assert.deepEqual(edited.recipe.parameters.profile,recipe.recipe.parameters.profile);
 console.log("Moth geometry source re-open and actual depth edit validated.");
 await at('.workspaces button[data-workspace="body"]').click();
 await at("#native-uv-region-info").filter({hasText:"0/12 tattoos"}).waitFor({state:"attached"});
 await at("#native-uv-capture").click();await at("#native-uv-list option").nth(1).waitFor({state:"attached"});
 await at("#save-state").filter({hasText:"Unified local draft saved"}).waitFor({state:"attached"});
 assert.equal(await at("#stage svg").evaluate(e=>e.outerHTML),master);
 console.log("Moth Illustration semantic wing move and opt-in curved closed GLB pass.");
 await at('.workspaces button[data-workspace="production"]').click();await at('.tabs button[data-tab="export"]').click();
 await at("#motion-edge").selectOption("750");const pkg=await grab(page,"#export-motion","moth-motion-source.zip");
 await at(".account-menu > summary").click();
 const report=JSON.parse(await grab(page,"#diagnostics-export"));
 for(const name of ["document.save","document.reopen","body.project","geometry.build","motion.export"])assert.ok(report.payload.events.some(e=>e.function===name&&e.kind==="success"),name);
 assert.equal(report.payload.manifest.sourceAttachments,false);
 assert.doesNotMatch(JSON.stringify(report),/Botanical moth|Left wing|<svg|data:image/i);
 if(evidence)await writeFile(evidence+"/convergence-redacted-diagnostic.json",JSON.stringify(report,null,2));
 await at("#diagnostics-stop").click();
 await editor.goto("http://127.0.0.1:8765/motion-assist.html");
 const openArtwork=async()=>{await el("package-file").setInputFiles({name:"moth-motion-source.zip",mimeType:"application/zip",buffer:pkg});await el("motion-notice").filter({hasText:"Artwork verified against master"}).waitFor();};
 await openArtwork();
 async function save(){const menu=el("motion-file-menu > summary");if(!await menu.evaluate(e=>e.parentElement.open))await menu.click();return JSON.parse(await grab(editor,"#save-scene"));}
 const initial=await save();assert.ok(initial.objects.length>=4);
 await workspace("relationships");await el("art-intelligence > summary").click();
 const a=initial.objects.find(o=>o.name==="g / Left wing"),b=initial.objects.find(o=>o.name==="g / Right wing");
 assert.ok(a&&b,initial.objects.map(o=>o.name).join(", "));
 for(const [layer,family] of [[a,"soi-left-wing"],[b,"soi-right-wing"]]){
  await el("art-target").selectOption(layer.id);assert.match(await el("source-family-detail").textContent(),new RegExp(family));await el("source-family-apply").click();
  await el("anchor-x").fill(layer===a?"96":"4");await el("anchor-y").fill("55");await el("art-set-pivot").click();
 }
 await el("link-panel > summary").click();
 for(const leader of [a,b]){
  const pair=initial.objects.find(o=>o.name===leader.name+" detail");
  assert.ok(pair);await el("link-follower").selectOption(pair.id);await el("link-leader").selectOption(leader.id);await el("link-mode").selectOption("attach");await el("link-family").click();
 }
 await workspace("advanced");await el("advanced-motion > summary").click();
 for(const [layer,angle] of [[a,25],[b,-25]]){
  await el("object").selectOption(layer.id);await el("channel").selectOption("rotation");
  for(const [ms,value] of [[0,0],[1000,angle],[2000,0]]){await el("key-time").fill(String(ms));await el("key-value").fill(String(value));await el("set-key").click();}
 }
 const scene=await save();assert.equal(scene.tracks.filter(t=>t.channel==="rotation").length,2);
 assert.equal(scene.links.items.length,2);
 await editor.reload();await el("motion-file-menu > summary").click();await el("motion-diagnostics-menu > summary").click();await el("motion-diag-capture").click();await openArtwork();await el("scene-file").setInputFiles({name:"moth.motion.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(scene))});await el("motion-notice").filter({hasText:"Motion scene restored"}).waitFor();
 assert.deepEqual(await save(),scene);
 if(evidence)await writeFile(evidence+"/moth.motion.json",JSON.stringify(scene,null,2));
 // Test actual evolving frame pixels from the package and sidecar, not only keyframe counts.
 const changed=await editor.evaluate(async({pkg,scene})=>{const {openMotionPackage}=await import("/motion-preview.mjs");const session=await openMotionPackage(Uint8Array.from(atob(pkg),x=>x.charCodeAt(0)));try{const canvas=document.createElement("canvas");canvas.width=canvas.height=500;const renderer=session.renderer(scene);renderer.render(canvas,0);const a=canvas.toDataURL();renderer.render(canvas,1000);return a!==canvas.toDataURL();}finally{session.dispose();}},{pkg:pkg.toString("base64"),scene});
 assert.equal(changed,true);if(evidence)await editor.screenshot({path:evidence+"/moth-motion.png"});
 await workspace("export");await el("export-format").selectOption("gif");await el("export-video").click();await el("export-result").waitFor({state:"visible",timeout:60000});
 const gif=await grab(editor,"#export-download","moth-motion.gif");assert.equal(gif.subarray(0,3).toString(),"GIF");
 await el("export-format").selectOption("auto");await el("export-video").click();await el("export-result").waitFor({state:"visible",timeout:60000});
 const mp4=await grab(editor,"#export-download","moth-motion.mp4");assert.equal(mp4.subarray(4,8).toString(),"ftyp");
 await el("motion-file-menu > summary").click();
 if(!await el("motion-diagnostics-menu").evaluate(e=>e.open))await el("motion-diagnostics-menu > summary").click();const motionReport=JSON.parse(await grab(editor,"#motion-diag-export"));
 for(const op of ["motion.evaluate","document.reopen","motion.export"])assert.ok(motionReport.payload.events.some(e=>e.function===op&&e.kind==="success"),op);
 assert.equal(motionReport.payload.events.filter(e=>e.function==="motion.export"&&e.kind==="success").length,2);
 assert.doesNotMatch(JSON.stringify(motionReport),/Left wing|Botanical moth|<svg|data:image|moth-motion-source/i);
 if(evidence)await writeFile(evidence+"/motion-redacted-diagnostic.json",JSON.stringify(motionReport,null,2));
 assert.deepEqual(errors,[]);console.log("Moth Motion: exact registration, two separately hinged families, changing visual frames, exact saved scene reopen, GIF and MP4 exported.");
}finally{await browser.close();}
