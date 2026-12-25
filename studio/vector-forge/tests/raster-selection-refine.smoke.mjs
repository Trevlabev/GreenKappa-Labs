import {chromium} from "playwright";import assert from "node:assert/strict";import {readFile} from "node:fs/promises";
const b=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox"]});
const evidence=process.env.INKLITH_EVIDENCE_DIR;
const wait=x=>x.filter({hasText:"pixels selected"}).waitFor({state:"attached",timeout:30000});
async function ready(p){await p.locator("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached",timeout:30000});}
async function selection(p,points){const box=await p.locator("#stage svg").boundingBox();await p.mouse.move(box.x+box.width*points[0][0],box.y+box.height*points[0][1]);await p.mouse.down();for(const [x,y] of points.slice(1))await p.mouse.move(box.x+box.width*x,box.y+box.height*y,{steps:12});await p.mouse.up();await wait(p.locator("#status"));}
const guide=p=>p.locator('#stage [data-vf-pixel-selection] image').getAttribute("href");
const snapshot=p=>p.locator("#stage svg").evaluate(e=>{const c=e.cloneNode(true);for(const g of c.querySelectorAll("[data-vf-pixel-selection],[data-vf-symmetry-guide]"))g.remove();return c.outerHTML});
async function alphaCounts(layer){return layer.evaluate(async el=>{const im=new Image();im.src=el.getAttribute("href");await im.decode();const c=document.createElement("canvas");c.width=im.width;c.height=im.height;const ctx=c.getContext("2d");ctx.drawImage(im,0,0);const d=ctx.getImageData(0,0,c.width,c.height).data;let opaque=0,partial=0,transparent=0;for(let i=3;i<d.length;i+=4)if(d[i]===255)opaque++;else if(!d[i])transparent++;else partial++;return {opaque,partial,transparent}})}
try{
 const p=await b.newPage({viewport:{width:1366,height:900},acceptDownloads:true}),$=s=>p.locator(s),errors=[],paid=[];p.on("pageerror",e=>errors.push(e.message));p.on("dialog",d=>d.accept());await p.route("**/api/**",r=>{if(r.request().url().includes("/api/ai/propose"))paid.push(r.request().url());return r.fulfill({json:{}})});
 await p.goto("http://127.0.0.1:8765/index.html?experience=0");await ready(p);
 await $('[data-workspace="library"]').click();await $('[data-tab="project"]').click();await $("#import-project").setInputFiles({name:"selection.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,id:"vf-selection-refine",name:"Pixel selection study",svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"/>',effects:{}}))});
 await $('[data-workspace="studio"]').click();await $('[data-tab="brush"]').click();await $("#raster-paint-mode").click();await $("#raster-storage").selectOption("embedded");await $("#raster-layer-add").click();const layer=$('#stage svg > image[data-vf-raster="paint"]');await layer.waitFor({state:"attached"});const blank=await layer.getAttribute("href");
 await $("#raster-selection-shape").selectOption("ellipse");await $("#raster-select-pixels").click();await selection(p,[[.16,.17],[.83,.84]]);const hard=await guide(p);
 // Match baseline: antialiased ellipse no explicit feather now fills partial pixels.
 await $("#brush-color").fill("#b83c64");await $("#raster-fill-tolerance").fill("0");await $("#raster-fill").click();let box=await $("#stage svg").boundingBox();await p.mouse.click(box.x+box.width*.5,box.y+box.height*.5);await $("#status").filter({hasText:"Filled"}).waitFor({state:"attached"});const edge=await alphaCounts(layer);assert.ok(edge.partial>0,JSON.stringify(edge));
 await $("#undo").click();assert.equal(await layer.getAttribute("href"),blank);if(await $("#stage [data-vf-pixel-selection] image").count()===0){await $("#raster-select-pixels").click();await selection(p,[[.16,.17],[.83,.84]]);}let prior=await guide(p);
 // Hold the actual image decoder while the artist clears selection: fill must
 // reject the retired mask rather than flood the now-unselected layer.
 await p.evaluate(uri=>{const d=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,"src");window.__restoreSelectionFill=()=>Object.defineProperty(HTMLImageElement.prototype,"src",d);Object.defineProperty(HTMLImageElement.prototype,"src",{...d,set(v){if(v===uri)setTimeout(()=>d.set.call(this,v),600);else d.set.call(this,v);}})},blank);
 await $("#raster-fill").click();box=await $("#stage svg").boundingBox();await p.mouse.click(box.x+box.width*.5,box.y+box.height*.5);await $("#raster-clear-selection").click();await $("#status").filter({hasText:"Layer or selection changed during fill"}).waitFor({state:"attached",timeout:10000});await p.evaluate(()=>window.__restoreSelectionFill());assert.equal(await layer.getAttribute("href"),blank);
 await $("#raster-select-pixels").click();await selection(p,[[.16,.17],[.83,.84]]);prior=await guide(p);
 await $('[data-panel="brush"] .raster-refine-panel > summary').click();await $("#raster-selection-radius").fill("32");
 assert.equal(await $("#layer-raster-selection-radius").inputValue(),"32");assert.equal(await $("#layer-raster-selection-shape").inputValue(),"ellipse");
 async function refine(action){await $("#raster-selection-"+action).click();await wait($("#status"));assert.equal(await layer.getAttribute("href"),blank);}
 await refine("grow");const grown=await guide(p);assert.notEqual(grown,prior);
 await $("#raster-selection-undo").click();assert.equal(await guide(p),prior);
 await refine("shrink");assert.notEqual(await guide(p),prior);await $("#raster-selection-undo").click();assert.equal(await guide(p),prior);
 await refine("invert");assert.notEqual(await guide(p),prior);await $("#raster-selection-undo").click();assert.equal(await guide(p),prior);
 await refine("all");assert.notEqual(await guide(p),prior);await $("#raster-selection-undo").click();assert.equal(await guide(p),prior);
 await refine("feather");assert.notEqual(await guide(p),prior);
 if(evidence){await $("#raster-selection-feather").scrollIntoViewIfNeeded();await p.screenshot({path:evidence+"/after-refine-ellipse.png"});}
 await $("#raster-fill").click();box=await $("#stage svg").boundingBox();await p.mouse.click(box.x+box.width*.5,box.y+box.height*.5);await $("#status").filter({hasText:"Filled"}).waitFor({state:"attached"});const soft=await alphaCounts(layer);assert.ok(soft.partial>edge.partial*10&&soft.opaque>0&&soft.transparent>0,JSON.stringify({edge,soft}));
 const painted=await layer.getAttribute("href");await $("#raster-clear-selection").click();assert.equal(await $("#stage [data-vf-pixel-selection]").count(),0);
 if(evidence)await p.screenshot({path:evidence+"/after-feather-fill.png"});
 await $("#undo").click();assert.equal(await layer.getAttribute("href"),blank);await $("#redo").click();assert.equal(await layer.getAttribute("href"),painted);
 await $("#save-state").filter({hasText:"Unified local draft saved"}).waitFor({state:"attached",timeout:30000});await p.reload();await ready(p);assert.equal(await layer.getAttribute("href"),painted);assert.equal(await $("#stage [data-vf-pixel-selection]").count(),0);
 console.log("Actual 1024 native ellipse antialias",edge,"feather",soft,"exact undo/redo, reopen, transient guide excluded.");
 assert.deepEqual(errors,[]);assert.deepEqual(paid,[]);await p.close();
 // Full-size 300 PPI sparse selection on the actual canvas; Layers controls,
 // not only the old Brush panel. Tablet viewport and native worker cancellation.
 const q=await b.newPage({viewport:{width:820,height:1180},hasTouch:true,isMobile:true,acceptDownloads:true}),a=s=>q.locator(s),err=[];q.on("pageerror",e=>err.push(e.message));q.on("dialog",d=>d.accept());await q.route("**/api/**",r=>r.fulfill({json:{}}));await q.goto("http://127.0.0.1:8765/?experience=1");await ready(q);
 await a("#experience-mode [data-destination=gallery]").click();await a("#project-stage [data-action=new-named-project]").click();await a("#project-rename-input").fill("Native 300 PPI selection");await a("#project-canvas-preset").selectOption("custom");await a("#project-canvas-width").fill("8.5");await a("#project-canvas-height").fill("11");await a("#project-rename-form [type=submit]").click();await a("#project-rename-dialog").waitFor({state:"hidden"});await ready(q);
 await a("#experience-mode [data-destination=illustrate]").click();await a("#experience-layers").click();await a("#experience-layer-create").click();await a(".experience-layer-create").getByRole("button",{name:"Raster layer",exact:true}).click();
 const tiled=a('#stage svg > g[data-vf-raster="tile-layer"]');await tiled.waitFor({state:"attached"});assert.equal(await tiled.getAttribute("data-vf-raster-grid"),"2550 3300");assert.equal(await tiled.locator("image").count(),0);
 const id=await tiled.getAttribute("id");const more=a('#object-list .object-entry').filter({has:a('.object-row[data-layer-type="raster"]')}).locator(".object-more");if(await more.getAttribute("aria-expanded")!=="true")await more.click();
 await a('[data-panel="layers"] .raster-refine-panel > summary').click();await a("#layer-raster-selection-radius").fill("48");
 // In default mobile shell the Layers panel can close to return to canvas;
 // worker button is visible and controls operate on the same native layer.
 const selectAll=a("#layer-raster-selection-all");assert.ok(await selectAll.isVisible());await selectAll.click();await wait(a("#status"));assert.equal(await tiled.locator("image").count(),0);
 assert.match(await a("#status").textContent(),/8,415,000 pixels selected/);
 const full=await guide(q);await a("#layer-raster-selection-invert").click();await wait(a("#status"));assert.match(await a("#status").textContent(),/^0 pixels selected/);await a("#layer-raster-selection-undo").click();assert.equal(await guide(q),full);
 // actual high-resolution worker plus cancellation before its result
 await a("#layer-raster-selection-feather").click();await a("#status").filter({hasText:"Refining native pixel selection"}).waitFor({state:"attached"});await q.keyboard.press("Escape");await q.waitForTimeout(1000);assert.equal(await guide(q),full);assert.match(await a("#status").textContent(),/cancelled/);
 await a("#layer-raster-clear-selection").click();assert.equal(await a("#stage [data-vf-pixel-selection]").count(),0);
 // Layer-side method/operator controls are native and mirrored; no duplicate state.
 await a("#layer-raster-selection-shape").selectOption("ellipse");await a("#layer-raster-selection-operation").selectOption("replace");assert.equal(await a("#raster-selection-shape").inputValue(),"ellipse");assert.equal(await a("#raster-selection-operation").inputValue(),"replace");
 await a("#layer-raster-select").click();await selection(q,[[.32,.32],[.65,.64]]);const before=await tiled.evaluate(e=>e.outerHTML);if(!await a('[data-panel="layers"] .raster-refine-panel > summary').isVisible()){await a("#experience-layers").click();if(await more.getAttribute("aria-expanded")!=="true")await more.click();}if(!await a('[data-panel="layers"] .raster-refine-panel').evaluate(e=>e.open))await a('[data-panel="layers"] .raster-refine-panel > summary').click();
 await a("#layer-raster-selection-feather").click();await wait(a("#status"));assert.match(await a("#status").textContent(),/partial coverage/);assert.equal(await tiled.evaluate(e=>e.outerHTML),before);
 if(evidence){await a("#layer-raster-selection-feather").scrollIntoViewIfNeeded();await q.screenshot({path:evidence+"/tablet-print-refinement.png"});}
 assert.equal(await tiled.getAttribute("id"),id);assert.equal(await tiled.locator("image").count(),0);assert.deepEqual(err,[]);await q.close();
 console.log("Actual tablet 2550×3300 worker refine, selection-only layer state, cancellation and exact undo; no raster tile allocated.");
}finally{await b.close();}
