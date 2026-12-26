import {chromium} from "playwright";import assert from "node:assert/strict";
const browser=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
for(const [width,height,exp] of [[1366,900,0],[1366,900,1],[390,844,1],[844,390,1]]){
 const ctx=await browser.newContext({viewport:{width,height},isMobile:width<900,hasTouch:width<900});await ctx.route("**/api/**",r=>r.fulfill({status:503,json:{error:"Offline fixture"}}));const p=await ctx.newPage(),at=s=>p.locator(s),errors=[];p.on("pageerror",e=>errors.push(e.message));p.on("dialog",d=>d.accept());await p.goto("http://127.0.0.1:8765/index.html?experience="+exp);await at("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});await at("#asset-pen-tip option").nth(48).waitFor({state:"attached"});
 // The current vector and raster layer controls both have one authoritative source target.
 const call=id=>p.evaluate(id=>document.getElementById(id).click(),id);
 if(exp){await at("#experience-layers").click();await at("#experience-layer-create").click();await at(".experience-layer-create-actions").getByRole("button",{name:"Vector layer",exact:true}).click();}else{await at('.tabs button[data-tab="layers"]').click();await at("#drawing-layer-new").click();}
 const vector=await at("#drawing-layer-target").inputValue();assert.match(vector,/^vf-drawing-layer-/);
 if(exp){await at("#experience-active-layer-paint").click();}else await call("draw-mode");
 // The artboard may be partially off-screen with the classic inspector; use the visible center.
 async function stroke(){const b=await at("#stage svg").boundingBox(),v=await at("#viewport").boundingBox();const left=Math.max(b.x,v.x,0),right=Math.min(b.x+b.width,v.x+v.width,width),top=Math.max(b.y,v.y,0),bottom=Math.min(b.y+b.height,v.y+v.height,height);assert.ok(right-left>50&&bottom-top>50);await p.mouse.move(left+(right-left)*.35,top+(bottom-top)*.35);await p.mouse.down();await p.mouse.move(left+(right-left)*.55,top+(bottom-top)*.5,{steps:10});await p.mouse.up();}
 await stroke();assert.equal(await at('#stage svg > g[id="'+vector+'"] > path').count(),1,"draw must commit to selected vector layer");
 if(exp){if(!await at("#experience-layer-create").isVisible())await at("#experience-layers").click();await at("#experience-layer-create").click();await at(".experience-layer-create-actions").getByRole("button",{name:"Raster layer",exact:true}).click();}else{await at('.tabs button[data-tab="layers"]').click();await at("#layer-add-raster").click();}
 const raster=await at("#raster-layer-list").inputValue(),image=at('#stage svg > image[id="'+raster+'"]');assert.ok(raster);
 if(exp)await at("#experience-direct-draw-mode").click();else await call("draw-mode");
 assert.equal(await at("#raster-paint-mode").getAttribute("aria-pressed"),"true","Draw must map to pixels on selected raster layer");
 await at('.tabs button[data-tab="brush"]').evaluate(e=>e.click());assert.equal(await at("#raster-paint-mode").getAttribute("aria-pressed"),"true","opening brush controls must not switch active raster target");
 const before=await image.getAttribute("href");
 // Canvas-first direct tool closes the inspector, then the actual stroke changes raster pixels only.
 if(exp)await at("#experience-direct-draw-mode").click();else await call("draw-mode");
 await stroke();for(let i=0;i<30&&await image.getAttribute("href")===before;i++)await p.waitForTimeout(100);
 assert.notEqual(await image.getAttribute("href"),before,"selected raster receives pixels");assert.equal(await at('#stage svg > g[id="'+vector+'"] > path').count(),1);
 assert.ok(await at("#asset-pen-tip option").count()>=149,"all 48 studio tips, 100 Core tips and Round ink should be available");
 if(exp){await at("#experience-brush-library > summary").click();await at("#experience-brush-library[open]").waitFor({state:"attached"});await at("#experience-raw-brush-tips > summary").click();if(process.env.INKLITH_EVIDENCE_DIR)await p.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/brush-library-"+width+".png"});await p.getByRole("searchbox",{name:"Search brushes"}).fill("expressive inking 15");await p.getByRole("button",{name:/Select Core · expressive inking 15/}).click();assert.match(await at("#asset-pen-tip").inputValue(),/^core-/);await p.keyboard.press("Escape");const initial=await image.getAttribute("href");await stroke();for(let i=0;i<30&&await image.getAttribute("href")===initial;i++)await p.waitForTimeout(100);assert.notEqual(await image.getAttribute("href"),initial,"Core brush paints on raster");
  if(width===1366){const rasterPixels=await image.getAttribute("href");if(!await at("#experience-layer-create").isVisible())await at("#experience-layers").click();await at('[data-drawing-layer-id="'+vector+'"] .drawing-layer-select').click();if(await at("#experience-layer-create").isVisible())await at("#experience-layers").click();assert.equal(await at("#brush-mode").getAttribute("aria-pressed"),"true","switching to vector preserves logical brush intent");await stroke();await at('#stage svg > g[id="'+vector+'"] > rect[data-vf-label^="Brush /"]').waitFor({state:"attached"});assert.equal(await image.getAttribute("href"),rasterPixels,"vector brush must not touch previous raster target");}}

 if(process.env.INKLITH_EVIDENCE_DIR)await p.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/paint-layer-"+width+"-"+exp+".png"});assert.deepEqual(errors,[]);console.log(width+"×"+height+" experience "+exp+" vector and raster active target and complete brush library PASS");await ctx.close();
}
}finally{await browser.close()}
