import {chromium} from "playwright";
import assert from "node:assert/strict";
import {readFile,writeFile} from "node:fs/promises";
const b=await chromium.launch({headless:true});
try{
 const context=await b.newContext({viewport:{width:1920,height:1080},acceptDownloads:true,...(process.env.INKLITH_RECORD_DIR?{recordVideo:{dir:process.env.INKLITH_RECORD_DIR,size:{width:1920,height:1080}}}:{})});const p=await context.newPage(),at=s=>p.locator(s),errors=[];p.on("pageerror",e=>errors.push(e.message));p.on("dialog",d=>d.accept());await p.route("**/api/**",r=>r.fulfill({json:{}}));
 await p.goto("http://127.0.0.1:8765/index.html?experience=1");await at("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 const art='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200"><path id="vf-body" data-vf-label="Body" fill="#53574a" d="M140 40 Q165 25 175 65 L165 165 Q150 180 140 165 Z"/><path id="vf-wing" data-vf-label="Wing" fill="#af7b58" d="M137 65 Q60 15 32 70 Q15 125 95 152 Q122 130 137 65 Z"/><path id="vf-right-wing" data-vf-label="Right wing" fill="#728c75" d="M177 65 Q255 15 277 70 Q285 125 205 152 Q195 130 177 65 Z"/></svg>';
 await at("#import-project").setInputFiles({name:"native-motion-fixture.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,id:"vf-geometry-motion-fixture",name:"3D wing study",svg:art,effects:{}}))});await at("#stage #vf-body").waitFor({state:"attached"});
 await at("#studio-menu-open").click();await at("#studio-menu-search").fill("edit semantic objects");await p.getByRole("button",{name:"Edit semantic objects",exact:true}).click();await at("#logical-edit > summary").waitFor({state:"visible"});await at("#layer-view-switch [data-layer-view=layers]").click();await p.getByRole("button",{name:"Multi-select",exact:true}).click();for(const name of ["Body","Wing","Right wing"])await p.getByRole("checkbox",{name:"Include "+name+" in batch",exact:true}).check();
 async function route(page=p){await page.locator("#studio-menu-open").click();await page.locator("#studio-menu-search").fill("editable 3d");await page.getByRole("button",{name:"Build editable 3D geometry",exact:true}).click();await page.locator("#procedural-geometry > summary").waitFor({state:"visible"});}
 await route();await at("#procedural-geometry-family").selectOption("linked-assembly");await at("#procedural-assembly-rounded").click();await at("#procedural-geometry-status").filter({hasText:"linked parts"}).waitFor();
 for(const id of ["vf-wing","vf-right-wing"]){await at("#geometry-edit-part").selectOption(id);await at("#geometry-pivot-toward").click();await at("#procedural-geometry-status").filter({hasText:"pivot proposed"}).waitFor();assert.ok(Math.abs(Number(await at("#geometry-pivot-x").inputValue()))+Math.abs(Number(await at("#geometry-pivot-z").inputValue()))>0);await at("#geometry-edit-apply").click();await at("#procedural-geometry-status").filter({hasText:"linked parts"}).waitFor();}
 await p.getByText("Animate 3D parts",{exact:true}).click();
 const cv=at("#procedural-geometry-preview"),before=await cv.evaluate(e=>e.toDataURL());
 for(const [id,angle] of [["vf-wing","50"],["vf-right-wing","-50"]]){await at("#geometry-motion-part").selectOption(id);await at("#geometry-motion-axis").selectOption("x");await at("#geometry-motion-middle").fill(angle);await at("#geometry-motion-track").click();}
 await at("#geometry-motion-time").fill("1");const mid=await cv.evaluate(e=>e.toDataURL());assert.notEqual(mid,before);await at("#geometry-motion-time").fill("2");assert.notEqual(await cv.evaluate(e=>e.toDataURL()),mid);
 if(process.env.INKLITH_EVIDENCE_DIR){await at("#geometry-motion-time").fill("1");await p.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/native-3d-motion-wing.png"});await cv.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/native-3d-motion-wing-mid.png"});}
 await at("#geometry-large-preview-open").click();await at("#geometry-large-preview").waitFor({state:"visible"});await at("#geometry-large-time").fill("1");const lg=at("#geometry-large-canvas");const big=await lg.evaluate(e=>e.toDataURL());await at("#geometry-large-time").fill("0");assert.notEqual(await lg.evaluate(e=>e.toDataURL()),big);if(process.env.INKLITH_EVIDENCE_DIR)await at("#geometry-large-preview").screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/native-3d-motion-large-preview.png"});if(process.env.INKLITH_RECORD_DIR){await at("#geometry-large-play").click();await p.waitForTimeout(4500);await at("#geometry-large-pause").click();}await at("#geometry-large-close").click();
 const grab=async id=>{const d=p.waitForEvent("download");await at(id).evaluate(e=>e.click());return readFile(await(await d).path());};
 const motionSource=await grab("#geometry-motion-source"),glb=await grab("#geometry-motion-glb"),len=glb.readUInt32LE(12),g=JSON.parse(glb.subarray(20,20+len).toString());assert.equal(g.animations[0].channels.length,4);assert.ok(g.nodes.some(n=>n.children?.length===2));if(process.env.INKLITH_EVIDENCE_DIR)await writeFile(process.env.INKLITH_EVIDENCE_DIR+"/native-3d-motion-wing.glb",glb);
 await at("#geometry-motion-save").click();await at("#geometry-motion-status").filter({hasText:"Editable 3D motion study saved"}).waitFor();
 const portable=await grab("#export-studio-archive");await p.reload();await at("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});await route();await at("#geometry-project-status").filter({hasText:"1 saved local study"}).waitFor();await at("#geometry-project-studies").selectOption({index:1});await at("#geometry-load-project").click();await at("#geometry-motion-status").filter({hasText:"restored"}).waitFor();assert.deepEqual(await grab("#geometry-motion-glb"),glb);
 const fresh=await b.newContext({viewport:{width:1366,height:900},acceptDownloads:true}),q=await fresh.newPage();q.on("dialog",d=>d.accept());await q.route("**/api/**",r=>r.fulfill({json:{}}));await q.goto("http://127.0.0.1:8765/index.html?experience=1");await q.locator("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});await q.locator("#import-complete").setInputFiles({name:"wing-study.inklith.zip",mimeType:"application/zip",buffer:portable});await q.locator("#stage #vf-body").waitFor({state:"attached"});await route(q);await q.locator("#geometry-project-status").filter({hasText:"1 saved local study"}).waitFor();await q.locator("#geometry-project-studies").selectOption({index:1});await q.locator("#geometry-load-project").click();await q.locator("#geometry-motion-status").filter({hasText:"restored"}).waitFor();const d=q.waitForEvent("download");await q.locator("#geometry-motion-glb").click();assert.deepEqual(await readFile(await(await d).path()),glb);
 // The same portable copy exposes its exact dimensional study inside Motion
 // Studio, without replacing the 2D scene. Export an actual transparent still
 // and GIF, then place the still on the native anatomical surface.
 const original=await q.locator("#stage svg").evaluate(e=>e.outerHTML);
 await q.locator("#studio-menu-open").click();await q.locator("#studio-menu-search").fill("animate artwork from");await q.getByRole("button",{name:"Animate artwork from layers",exact:true}).click();
 const incoming=fresh.waitForEvent("page",{timeout:45000});await q.locator("#open-motion-assist").click();const m=await incoming;m.on("pageerror",e=>errors.push(e.message));m.on("dialog",d=>d.accept());
 await m.locator("#motion-project-status").filter({hasText:/Save Motion here|Recovered saved Motion/}).waitFor({state:"attached",timeout:45000});
 await m.locator("#studio-menu-open").click();await m.locator("#studio-guide-cards [data-guide=motion-3d]").click();await m.locator("#studio-guide-steps").getByRole("button",{name:"Open a 3D study",exact:true}).press("Enter");await m.locator("#motion-geometry-status").filter({hasText:"Select a saved study"}).waitFor();assert.equal(await m.locator("#studio-guide-coach").evaluate(e=>e.hidden),true);await m.locator("#motion-geometry-study").selectOption({index:1});await m.locator("#motion-geometry-status").filter({hasText:"editable parts"}).waitFor();const originalStudy=await m.locator("#motion-geometry-study").inputValue();
 const a=await m.locator("#motion-geometry-canvas").evaluate(c=>c.toDataURL());await m.locator("#motion-geometry-time").fill("1");assert.notEqual(await m.locator("#motion-geometry-canvas").evaluate(c=>c.toDataURL()),a);
 if(process.env.INKLITH_EVIDENCE_DIR)await m.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/motion-studio-dimensional-shot.png"});
 const mediaGrab=async selector=>{const pending=m.waitForEvent("download",{timeout:90000});await m.locator(selector).click();return readFile(await(await pending).path());};
 assert.deepEqual(await mediaGrab("#motion-geometry-glb"),glb);
 const shot=await mediaGrab("#motion-geometry-png"),gif=await mediaGrab("#motion-geometry-gif");assert.equal(shot.subarray(1,4).toString(),"PNG");assert.equal(gif.subarray(0,6).toString(),"GIF89a");
 await m.locator("#motion-geometry-status").filter({hasText:"GIF exported"}).waitFor();
 if(process.env.INKLITH_EVIDENCE_DIR){await writeFile(process.env.INKLITH_EVIDENCE_DIR+"/dimensional-shot-frame.png",shot);await writeFile(process.env.INKLITH_EVIDENCE_DIR+"/motion-studio-dimensional-shot.gif",gif);}
 // Real editable Motion workbench: revise the native track, add an independent
 // key, retime all tracks, undo/redo and save a separate exact-project variant.
 await m.locator("#motion-geometry-guide-edit").press("Enter");assert.equal(await m.locator("#motion-geometry-editor").evaluate(e=>e.open),true);assert.equal(await m.locator("#motion-geometry-study").inputValue(),originalStudy);
 if(process.env.INKLITH_EVIDENCE_DIR)await m.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/dimensional-motion-original-tracks.png"});
 await m.locator("#motion-geometry-part").selectOption("vf-wing");
 const beforeHighlight=await m.locator("#motion-geometry-canvas").evaluate(c=>c.toDataURL());
 await m.locator("#motion-geometry-highlight").check();assert.notEqual(await m.locator("#motion-geometry-canvas").evaluate(c=>c.toDataURL()),beforeHighlight);
 const highlightGLB=await mediaGrab("#motion-geometry-glb");assert.deepEqual(highlightGLB,glb);assert.deepEqual(await mediaGrab("#motion-geometry-png"),shot);
 if(process.env.INKLITH_EVIDENCE_DIR)await m.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/dimensional-part-highlight.png"});
 await m.locator("#motion-geometry-highlight").uncheck();assert.equal(await m.locator("#motion-geometry-canvas").evaluate(c=>c.toDataURL()),beforeHighlight);
 assert.match(await m.locator("#motion-geometry-part option:checked").innerText(),/Wing/);
 await m.locator("#motion-geometry-part-label").fill("Left wing hinge");await m.locator("#motion-geometry-rename-part").click();assert.match(await m.locator("#motion-geometry-part option:checked").innerText(),/Left wing hinge/);
 await m.locator("#motion-geometry-undo").click();assert.match(await m.locator("#motion-geometry-part option:checked").innerText(),/Wing/);

 await m.locator("#motion-geometry-duration").fill("3");await m.locator("#motion-geometry-retime").click();
 await m.locator("#motion-geometry-add-key").click();
 const editableKeys=m.locator("#motion-geometry-keys .geometry-motion-key");
 assert.equal(await editableKeys.count(),4);
 await editableKeys.nth(2).locator("[data-key-time]").fill("2.25");await editableKeys.nth(2).locator("[data-key-angle]").fill("-18");
 await m.locator("#motion-geometry-apply-track").click();
 await m.locator("#motion-geometry-edit-status").filter({hasText:"Unsaved motion variation"}).waitFor();
 const revised=JSON.parse((await mediaGrab("#motion-geometry-editable-json")).toString());
 assert.deepEqual(revised.recipe,JSON.parse(motionSource.toString()).recipe);
 assert.deepEqual(revised.animation.tracks.find(t=>t.partId==="vf-wing").keys.map(k=>[k.time,k.degrees]),[[0,0],[1.5,50],[2.25,-18],[3,0]]);
 assert.equal(revised.animation.tracks.find(t=>t.partId==="vf-right-wing").keys[1].time,1.5);
 await m.locator("#motion-geometry-undo").click();assert.equal(JSON.parse((await mediaGrab("#motion-geometry-editable-json")).toString()).animation.tracks.find(t=>t.partId==="vf-wing").keys.length,3);
 await m.locator("#motion-geometry-redo").click();assert.deepEqual(JSON.parse((await mediaGrab("#motion-geometry-editable-json")).toString()),revised);
 const revisedGlb=await mediaGrab("#motion-geometry-glb");assert.notDeepEqual(revisedGlb,glb);
 const editorRect=await m.locator("#motion-geometry-editor").boundingBox(),renderRect=await m.locator("#motion-geometry-canvas").boundingBox();assert.ok(renderRect.x+renderRect.width<=editorRect.x+2);assert.ok(renderRect.y>=0&&renderRect.y+renderRect.height<=900);
 if(process.env.INKLITH_EVIDENCE_DIR){await m.locator("#motion-geometry-time").fill("2.25");await m.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/dimensional-motion-four-keys.png"});await writeFile(process.env.INKLITH_EVIDENCE_DIR+"/dimensional-motion-revised.glb",revisedGlb);}
 await m.locator("#motion-geometry-part-label").fill("Left wing hinge");await m.locator("#motion-geometry-rename-part").click();assert.equal(await m.locator("#motion-geometry-part").inputValue(),"vf-wing");assert.deepEqual(await mediaGrab("#motion-geometry-glb"),revisedGlb);
 await m.locator("#motion-geometry-guide-save").press("Enter");assert.equal(await m.locator("#motion-geometry-study").inputValue(),originalStudy);assert.equal(await m.evaluate(()=>document.activeElement.id),"motion-geometry-save-variation");await m.locator("#motion-geometry-save-variation").press("Enter");await m.locator("#motion-geometry-edit-status").filter({hasText:"Variation saved alongside"}).waitFor();
 assert.equal(await m.locator("#motion-geometry-study option").count(),3);
 await m.locator("#motion-geometry-study").selectOption({index:1});assert.deepEqual(await mediaGrab("#motion-geometry-glb"),glb);
 await m.locator("#motion-geometry-study").selectOption({index:2});assert.deepEqual(await mediaGrab("#motion-geometry-glb"),revisedGlb);assert.match(await m.locator("#motion-geometry-part option[value=vf-wing]").textContent(),/Left wing hinge/);
 await m.locator("#motion-geometry-close").click();await m.close();
 // Both revisions use the same authoritative geometry store and are portable.
 await route(q);await q.locator("#geometry-project-status").filter({hasText:"2 saved local studies"}).waitFor();
 await q.locator("#geometry-project-studies").selectOption({index:2});await q.locator("#geometry-load-project").click();await q.locator("#geometry-motion-status").filter({hasText:"restored"}).waitFor();
 const revisedFromIllustration=q.waitForEvent("download");await q.locator("#geometry-motion-glb").click();assert.deepEqual(await readFile(await(await revisedFromIllustration).path()),revisedGlb);assert.match(await q.locator("#geometry-motion-part option[value=vf-wing]").textContent(),/Left wing hinge/);
 assert.equal(await q.locator("#stage svg").evaluate(e=>e.outerHTML),original);
 await q.locator('#studio-menu-open').click();await q.locator('#studio-menu-search').fill('place existing tattoo');await q.getByRole('button',{name:'Place existing tattoo',exact:true}).click();await q.locator("#native-uv-image").setInputFiles({name:"3d-shot.png",mimeType:"image/png",buffer:shot});await q.locator("#native-uv-list option").nth(1).waitFor({state:"attached"});await q.locator("#native-uv-region-info").filter({hasText:"1/12 tattoos"}).waitFor({state:"attached"});
 if(process.env.INKLITH_EVIDENCE_DIR)await q.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/dimensional-shot-body-placement.png"});
 assert.equal(await q.locator("#stage svg").evaluate(e=>e.outerHTML),original);
 await route(q);await q.locator("#geometry-project-studies option").nth(1).waitFor({state:"attached"});await q.locator("#geometry-project-studies").selectOption({index:1});await q.locator("#geometry-load-project").click();await q.locator("#geometry-motion-status").filter({hasText:"restored"}).waitFor();await q.locator("#geometry-motion-time").fill("1");await q.locator("#geometry-body-frame").click();await q.locator("#native-uv-list option").nth(2).waitFor({state:"attached"});await q.locator("#native-uv-region-info").filter({hasText:"2/12 tattoos"}).waitFor({state:"attached"});assert.equal(await q.locator("#stage svg").evaluate(e=>e.outerHTML),original);
 if(process.env.INKLITH_EVIDENCE_DIR)await q.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/direct-dimensional-frame-body-placement.png"});
 // An imported/rest linked assembly can begin motion without first authoring
 // an animation in Illustration. The original rest recipe is untouched.
 await fresh.close();
 for(const [w,h,label] of [[820,1180,"tablet-portrait"],[1180,820,"tablet-landscape"],[390,844,"phone"]]){
  const viewport=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true}),small=await viewport.newPage();small.on("pageerror",e=>errors.push(e.message));await small.goto("http://127.0.0.1:8765/motion-assist.html?experience=1");
  await small.locator("#motion-geometry-library").click();await small.locator("#motion-geometry-import").setInputFiles({name:"editable-3d-study.json",mimeType:"application/json",buffer:motionSource});await small.locator("#motion-geometry-status").filter({hasText:"fixed camera"}).waitFor();
  const rect=await small.locator("#motion-geometry-dialog").boundingBox();assert.ok(rect.x>=-1&&rect.y>=-1&&rect.x+rect.width<=w+2&&rect.y+rect.height<=h+2,label+" dialog fits viewport");
  await small.locator("#motion-geometry-time").fill("1");
  await small.locator("#motion-geometry-editor > summary").click();await small.locator("#motion-geometry-part").selectOption("vf-wing");
  const target=await small.locator("#motion-geometry-apply-track").boundingBox();assert.ok(target.height>=44);
  if(process.env.INKLITH_EVIDENCE_DIR)await small.locator("#motion-geometry-editor").screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/dimensional-editor-"+label+".png"});
  await small.locator("#motion-geometry-editor > summary").click();
  if(process.env.INKLITH_EVIDENCE_DIR)await small.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/motion-dimensional-"+label+".png"});
  await small.locator("#motion-geometry-close").click();await small.locator("#motion-geometry-dialog").waitFor({state:"hidden"});
  if(label==="tablet-landscape"){
   small.on("dialog",d=>d.accept());await small.locator("#motion-geometry-library").click();
   const rest=JSON.parse(motionSource.toString()).recipe;
   await small.locator("#motion-geometry-import").setInputFiles({name:"rest-assembly.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(rest))});
   await small.locator("#motion-geometry-status").filter({hasText:"1 motion tracks"}).waitFor();
   await small.locator("#motion-geometry-part").selectOption("vf-wing");await small.locator("#motion-geometry-add-key").click();
   await small.locator("#motion-geometry-keys [data-key-angle]").nth(1).fill("35");await small.locator("#motion-geometry-apply-track").click();
   await small.locator("#motion-geometry-status").filter({hasText:"2 motion tracks"}).waitFor();
   const saved=small.waitForEvent("download");await small.locator("#motion-geometry-editable-json").click();const json=JSON.parse((await readFile(await(await saved).path())).toString());assert.deepEqual(json.recipe,rest);assert.equal(json.animation.tracks.find(t=>t.partId==="vf-wing").keys[1].degrees,35);
   await small.locator("#motion-geometry-close").click();await small.locator("#motion-geometry-dialog").waitFor({state:"hidden"});
  }
  await viewport.close();
 }
 assert.deepEqual(errors,[]);await context.close();console.log("3D wing tracks, fixed shot, Motion Studio native GLB/PNG/GIF, direct Body placement, portable exact reload and three responsive dimensional views PASS");
}finally{await b.close();}
