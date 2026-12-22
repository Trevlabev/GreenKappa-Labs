import {chromium} from "playwright";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {compileMotion} from "../motion-scene.mjs";
const b=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox"]});
try{
 const c=await b.newContext({viewport:{width:1920,height:1080},acceptDownloads:true,...(process.env.INKLITH_VIDEO_DIR?{recordVideo:{dir:process.env.INKLITH_VIDEO_DIR,size:{width:1280,height:720}}}:{})});await c.route("**/api/**",r=>r.fulfill({json:{}}));const p=await c.newPage();p.on("dialog",d=>d.accept());const at=s=>p.locator(s);
 await p.goto("http://127.0.0.1:8765/index.html?experience=0");await at("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 await at('.workspaces button[data-workspace="studio"]').click();await at('.tabs button[data-tab="geometry"]').click();
 await at("summary").filter({hasText:"Compose editable artwork"}).click();await at("#creative-preview").click();await at("#review-board").waitFor();await at("#review-apply").click();
 await at('#stage [data-vf-label="Left Forewing"]').waitFor({state:"attached"});
 const roles=await at("#stage svg").evaluate(e=>[...new Set([...e.querySelectorAll("[data-vf-art-role]")].map(e=>e.getAttribute("data-vf-art-role")))]);assert.ok(roles.length>=4);
 if(process.env.INKLITH_EVIDENCE_DIR)await p.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/0.84-authored-semantic-artwork.png"});
 const flat=await at("#stage svg").evaluate(e=>e.outerHTML);
 await at("#creative-finish").selectOption("directional");await at("#creative-preview").click();await at("#review-board").waitFor();assert.equal(await at("#stage svg").evaluate(e=>e.outerHTML),flat);await at("#review-apply").click();
 assert.ok(await at("#stage svg linearGradient").count()>10);assert.ok(await at('#stage [data-vf-art-role="detail"]').count()>4);
 if(process.env.INKLITH_EVIDENCE_DIR)await p.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/0.84-dimensional-composition.png"});
 // The new shading must be editable in the actual semantic workflow and survive Motion registration.
 await at('.tabs button[data-tab="layers"]').click();if(!await at("#layer-artistic-objects").evaluate(e=>e.open))await at("#layer-artistic-objects > summary").click();
 const selectedWing=await at("#stage svg").evaluate(s=>{const id=s.querySelector('[data-vf-label="Left Forewing"]').id,g=JSON.parse(s.getAttribute("data-vf-logical-groups")).groups.find(g=>g.members.includes(id));return {id,object:g.id};});
 await at("#logical-group").selectOption(selectedWing.object);if(!await at("#logical-edit").evaluate(e=>e.open))await at("#logical-edit > summary").click();
 const originalPaint=await at("#stage #"+selectedWing.id).getAttribute("fill");await at("#logical-edit-fill").fill("#4b96d1");await at("#logical-edit-preview").click();await at("#logical-edit-status").filter({hasText:"1 fill would change"}).waitFor();await at("#logical-edit-apply").click();
 const newPaint=await at("#stage #"+selectedWing.id).getAttribute("fill");assert.notEqual(newPaint,originalPaint);assert.ok(newPaint.startsWith("url(#vf-semantic-"));
 if(process.env.INKLITH_EVIDENCE_DIR)await p.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/0.88-moth-exact-gradient-edit.png"});
 await at('.workspaces button[data-workspace="production"]').click();await at('.tabs button[data-tab="export"]').click();const pending=c.waitForEvent("page",{timeout:45000});await at("#open-motion-assist").click();const m=await pending,q=s=>m.locator(s);m.on("dialog",d=>d.accept());await q("#motion-project-status").filter({hasText:/Save Motion here/}).waitFor({state:"attached",timeout:45000});
 await q('#motion-workspaces [data-workspace="advanced"]').click();await q("#advanced-motion > summary").click();
 const pivotTarget=await q("#object option").filter({hasText:"Segmented body"}).first().getAttribute("value");await q("#object").selectOption(pivotTarget);
 await q("#motion-viewport-rig").click();const pivot=q(".ik-rig-handle");await pivot.waitFor({state:"visible"});const beforePivot=await q("#object-info").textContent();
 await pivot.press("ArrowRight");assert.notEqual(await q("#object-info").textContent(),beforePivot);
 await q("#undo-motion").click();assert.equal(await q("#object-info").textContent(),beforePivot);
 const pb=await pivot.boundingBox();await m.mouse.move(pb.x+pb.width/2,pb.y+pb.height/2);await m.mouse.down();await m.mouse.move(pb.x+pb.width/2+8,pb.y+pb.height/2,{steps:5});await m.mouse.up();assert.notEqual(await q("#object-info").textContent(),beforePivot);await q("#undo-motion").click();assert.equal(await q("#object-info").textContent(),beforePivot);
 await q("#motion-viewport-rig").click();
 await q("#studio-menu-open").click();await q("#studio-menu-search").fill("authored articulation");await m.getByRole("button",{name:"Suggest authored articulation",exact:true}).click();await q("#semantic-articulation-propose").click();
 const count=await q("#semantic-articulation-list input").count();assert.ok(count>15,String(await q("#semantic-articulation-status").textContent()));await q("#semantic-articulation-none").click();assert.equal(await q("#semantic-articulation-apply").isDisabled(),true);await q("#semantic-articulation-all").click();assert.equal(await q("#semantic-articulation-apply").isEnabled(),true);assert.ok((await q("#semantic-articulation-list").boundingBox()).height<=260);
 if(process.env.INKLITH_EVIDENCE_DIR)await m.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/0.84-semantic-relationship-review.png"});
 await q("#semantic-articulation-apply").click();await q("#semantic-articulation-status").filter({hasText:"editable attachments integrated"}).waitFor({state:"attached"});
 const preview=q(".ik-link-visual");await preview.waitFor({state:"visible"});assert.equal(await preview.locator("canvas").count(),2);
 assert.ok(await preview.locator("canvas").evaluateAll(cs=>cs.every(c=>Array.from(c.getContext("2d").getImageData(0,0,c.width,c.height).data).some((v,i)=>i%4===3&&v>0))),"relationship preview must contain actual registered pixels");
 if(process.env.INKLITH_EVIDENCE_DIR){await preview.scrollIntoViewIfNeeded();await m.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/motion-relationship-preview.png"});}

 await q('#motion-workspaces [data-workspace="advanced"]').click();if(!await q("#advanced-motion").evaluate(e=>e.open))await q("#advanced-motion > summary").click();
 const body=await q("#object option").filter({hasText:"Segmented body"}).first().getAttribute("value");assert.ok(body);
 await q("#object").selectOption(body);await q("#motion-viewport-rig").click();assert.ok(await q(".ik-rig-link").count()>0);if(process.env.INKLITH_EVIDENCE_DIR)await m.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/0.87-viewport-rig.png"});await q("#motion-viewport-rig").click();await q("#channel").selectOption("rotation");
 for(const [ms,v] of [[0,0],[1000,12],[2000,0]]){await q("#key-time").fill(String(ms));await q("#key-value").fill(String(v));await q("#set-key").click();}
 await q("#timeline-collapse").click();assert.equal(await q("#tracks").isVisible(),false);await q("#timeline-collapse").click();
 const marker=q('.track-row').filter({has:q('.track-label').filter({hasText:/^Rotation$/})}).locator('[data-key-ms="1000"]');
 await marker.scrollIntoViewIfNeeded();const bb=await marker.boundingBox(),lane=await marker.locator("..").boundingBox();
 await m.mouse.move(bb.x+bb.width/2,bb.y+bb.height/2);await m.mouse.down();await m.mouse.move(bb.x+bb.width/2+lane.width/8,bb.y+bb.height/2,{steps:8});await m.mouse.up();
 const row=q('.track-row').filter({has:q('.track-label').filter({hasText:/^Rotation$/})});
 const times=await row.locator('[data-key-ms]').evaluateAll(es=>es.map(e=>Number(e.dataset.keyMs)));
 const expected=1000+Number(await q("#scrub").getAttribute("max"))/8;assert.ok(times.some(t=>Math.abs(t-expected)<=2),String(times));assert.ok(!times.includes(1000));
 await q("#undo-motion").click();await row.locator('[data-key-ms="1000"]').waitFor();await q("#redo-motion").click();
 if(process.env.INKLITH_EVIDENCE_DIR)await m.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/0.86-motion-retime.png"});
 await q("#motion-file-menu > summary").click();const dl=m.waitForEvent("download");await q("#save-scene").evaluate(e=>e.click());const scene=JSON.parse(await readFile(await(await dl).path()));assert.equal(scene.links.items.length,count);
 assert.ok(scene.links.items.every(l=>l.mode==="attach"));const wing=scene.links.items.find(l=>l.leader===body);assert.ok(wing);const compiled=compileMotion(scene);assert.notDeepEqual(compiled.evaluate(0).find(x=>x.id===wing.follower).matrix,compiled.evaluate(1000).find(x=>x.id===wing.follower).matrix);console.log("Authored semantic roles and "+count+" reviewed editable attachment links transferred from generated moth through real registered Motion package PASS.");
 if(process.env.INKLITH_EVIDENCE_DIR)await m.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/0.84-semantic-attachments.png"});
 await c.close();
}finally{await b.close()}
