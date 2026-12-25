import {chromium} from "playwright";
import assert from "node:assert/strict";
import {readFile,writeFile} from "node:fs/promises";
import {readMotionZip} from "../motion-preview.mjs";
const b=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const evidence=process.env.INKLITH_EVIDENCE_DIR;
try{
 const p=await b.newPage({viewport:{width:1366,height:900},acceptDownloads:true}),$=s=>p.locator(s),errors=[];p.on("pageerror",e=>errors.push(e.message));p.on("dialog",d=>d.accept());await p.route("**/api/**",r=>r.fulfill({status:503,json:{error:"Offline fixture"}}));
 const click=id=>$(id).evaluate(e=>e.click()),change=(id,v)=>$(id).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event("change",{bubbles:true}));},v);
 const dl=async id=>{const promise=p.waitForEvent("download",{timeout:30000});await click(id);return readFile(await(await promise.catch(async e=>{console.log("download failed",id,await $("#native-uv-status").textContent(),errors);throw e;})).path());};
 const layout=async()=>JSON.parse(await dl("#native-uv-save")),ready=()=>$("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached",timeout:30000});
 const pngSize=bytes=>[Buffer.from(bytes).readUInt32BE(16),Buffer.from(bytes).readUInt32BE(20)];
 const source=await readFile(new URL("fixtures/caliber-botanical-crest.svg",import.meta.url),"utf8");
 await p.goto("http://127.0.0.1:8765/index.html?experience=0");await ready();
 await $("#import-project").setInputFiles({name:"crest.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,id:"vf-native-print",name:"Botanical crest",svg:source,effects:{}}))});await $("#stage #vf-petal-east").waitFor({state:"attached"});
 await $('.workspaces button[data-workspace="body"]').click();await $("#native-uv-region-info").filter({hasText:"0/12 tattoos"}).waitFor({state:"attached"});
 await $("#native-uv-capture").click();await $("#native-uv-list option").nth(1).waitFor({state:"attached"});await change("#native-uv-width","8");await change("#native-uv-art-height","8");const prior=await layout();
 assert.equal(await $("#native-uv-print-source").count(),1,"No explicit matching-native-source print action");
 assert.equal(prior.placements[0].sourceArtwork.projectId,JSON.parse(await dl("#export-complete")).artwork.id);assert.match(prior.placements[0].sourceArtwork.revision,/^[a-f0-9]{64}$/);
 assert.equal(await $("#native-uv-print-source").isEnabled(),true);
 const sourceBefore=await $("#stage svg").evaluate(e=>e.outerHTML);
 const packet=await dl("#native-uv-print-source"),zip=readMotionZip(new Uint8Array(packet)),meta=JSON.parse(Buffer.from(zip.read("04-placement-print.json")).toString());
 assert.equal(meta.source,"verified matching editable artwork render");assert.ok(meta.sourcePPI.every(v=>v>=299.8));assert.deepEqual(meta.placementSnapshotPixels,[701,768]);assert.deepEqual(pngSize(zip.read("05-matching-print-render.png")),meta.sourcePixels);assert.ok(Math.max(...meta.sourcePixels)>=2400);
 assert.deepEqual(Buffer.from(zip.read("02-selected-color-reference.png")),Buffer.from(prior.placements[0].image.split(",")[1],"base64"));assert.deepEqual(await layout(),prior);
 assert.equal(await $("#stage svg").evaluate(e=>e.outerHTML),sourceBefore);
 if(evidence){await writeFile(evidence+"/actual-native-large-packet.zip",packet);await writeFile(evidence+"/actual-native-large-stencil.pdf",zip.read("01-selected-dark-stencil.pdf"));await writeFile(evidence+"/actual-native-large-color.png",zip.read("05-matching-print-render.png"));await p.screenshot({path:evidence+"/actual-large-print-desktop.png"});}
 // Independent import contains identical pixels but has NO provenance. Never infer from thumbnail equality.
 await $("#native-uv-image").setInputFiles({name:"independent-crest.png",mimeType:"image/png",buffer:Buffer.from(prior.placements[0].image.split(",")[1],"base64")});await $("#native-uv-list option").nth(2).waitFor({state:"attached"});const independent=await layout();assert.equal(independent.placements[1].sourceArtwork,undefined);assert.equal(await $("#native-uv-print-source").isDisabled(),true);
 const snapshot=readMotionZip(new Uint8Array(await dl("#native-uv-print-packet")));assert.equal(JSON.parse(Buffer.from(snapshot.read("04-placement-print.json")).toString()).source,"selected isolated placement snapshot");
 await $('.workspaces button[data-workspace="studio"]').click();await $('.tabs button[data-tab="geometry"]').click();await change("#regions","vf-petal-east");const path=await $("#path-data").inputValue();await $("#path-data").fill(path.replace("296 112","300 103"));await $("#apply-path").click();
 await $('.workspaces button[data-workspace="body"]').click();await $("#native-uv-list").selectOption({index:1});await click("#native-uv-print-source");await $("#native-uv-status").filter({hasText:"Editable artwork has changed"}).waitFor({state:"attached"});assert.deepEqual(await layout(),independent);
 const old=readMotionZip(new Uint8Array(await dl("#native-uv-print-packet")));assert.deepEqual(Buffer.from(old.read("02-selected-color-reference.png")),Buffer.from(prior.placements[0].image.split(",")[1],"base64"));
 await $("#native-uv-revise").click();await $("#native-uv-status").filter({hasText:"Revised selected tattoo"}).waitFor({state:"attached"});const revised=await layout();assert.notEqual(revised.placements[0].sourceArtwork.revision,prior.placements[0].sourceArtwork.revision);
 await $("#save-state").filter({hasText:"Unified local draft saved"}).waitFor({state:"attached",timeout:30000});await p.setViewportSize({width:390,height:844});await p.goto("http://127.0.0.1:8765/index.html?experience=1");await ready();await $('[data-destination="tattoo"]').click();await $("#native-uv-region-info").filter({hasText:"2/12 tattoos"}).waitFor({state:"attached"});await change("#native-uv-list",revised.placements[0].id);await $("#experience-body-more > summary").click();const menu=$('[data-body-command="native-uv-print-source"]');assert.ok(await menu.isVisible()&&await menu.isEnabled());if(evidence)await p.screenshot({path:evidence+"/matching-native-phone.png"});
 const pending=p.waitForEvent("download",{timeout:30000});await menu.click();const after=readMotionZip(new Uint8Array(await readFile(await(await pending).path())));assert.equal(JSON.parse(Buffer.from(after.read("04-placement-print.json")).toString()).source,"verified matching editable artwork render");assert.deepEqual(await layout(),revised);
 // The existing exact portable archive creates a new local project ID. Only
 // the verified current revision is deliberately rebound; independent stays detached.
 const archive=await dl("#export-studio-archive");await $("#import-complete").setInputFiles({name:"verified-crest.inklith.zip",mimeType:"application/zip",buffer:archive});await $("#status").filter({hasText:"Portable project restored"}).waitFor({state:"attached",timeout:30000});await ready();await $('[data-destination="tattoo"]').click();await $("#native-uv-region-info").filter({hasText:"2/12 tattoos"}).waitFor({state:"attached"});await change("#native-uv-list",revised.placements[0].id);
 const restored=await layout();assert.notEqual(restored.placements[0].sourceArtwork.projectId,revised.placements[0].sourceArtwork.projectId);assert.equal(restored.placements[0].sourceArtwork.revision,revised.placements[0].sourceArtwork.revision);assert.equal(restored.placements[1].sourceArtwork,undefined);
 const restoredPacket=await dl("#native-uv-print-source");assert.deepEqual(Buffer.from(readMotionZip(new Uint8Array(restoredPacket)).read("05-matching-print-render.png")),Buffer.from(after.read("05-matching-print-render.png")));assert.deepEqual(await layout(),restored);assert.deepEqual(errors,[]);
 console.log("Actual 8×8 fitted authored crest rendered at ~300PPI, exact snapshot retained, same-pixel independent import refused, stale edit refused, revised source and phone reopen high-res PASS");
}finally{await b.close();}
