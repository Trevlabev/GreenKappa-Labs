import {chromium} from "playwright";
import assert from "node:assert/strict";
const browser=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM,args:["--no-sandbox"]}:{})});
try{
 const context=await browser.newContext({viewport:{width:820,height:1180},hasTouch:true,isMobile:true,deviceScaleFactor:1});
 const page=await context.newPage(),$=s=>page.locator(s),errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
 await page.route("**/api/**",r=>r.fulfill({json:{}}));
 await page.goto("http://127.0.0.1:8765/index.html?experience=1");
 await $("body.experience").waitFor();await $("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect id="vf-teal" x="10" y="10" width="35" height="80" fill="#32aabb"/><rect id="vf-red" x="55" y="10" width="35" height="80" fill="#b22c36"/></svg>';
 await $("#import-project").setInputFiles({name:"ink-study.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({id:"vf-ink-study",version:1,name:"Ink study",svg,effects:{}}))});
 await $("#stage #vf-teal").waitFor({state:"attached",timeout:5000}).catch(async e=>{console.log("import",await $("#status").textContent(),await $("#stage svg").getAttribute("viewBox"),await $("#stage svg").evaluate(x=>x.outerHTML.slice(0,500)));throw e});await $("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 await page.keyboard.press("d");assert.equal(await $("#draw-mode").getAttribute("aria-pressed"),"true");
 const point=async(x,y,id=1)=>page.evaluate(([x,y,id])=>{const s=document.querySelector("#stage svg"),p=s.createSVGPoint();p.x=x;p.y=y;const q=p.matrixTransform(s.getScreenCTM());return{x:Math.round(q.x),y:Math.round(q.y),id};},[x,y,id]);
 const cdp=await context.newCDPSession(page),touch=(type,touchPoints)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints});
 const count=()=>$("#object-list .object-row").count(),initial=await count(),undo=await $("#undo").isDisabled();
 const hold=async(x,y)=>{await touch("touchStart",[await point(x,y)]);await $("#status").filter({hasText:"release to sample"}).waitFor({state:"attached",timeout:3000});};
 await hold(25,50);assert.ok(await $("#canvas-ink-guide").isVisible());if(process.env.INKLITH_EVIDENCE_DIR)await page.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/canvas-ink-hold.png"});await touch("touchMove",[await point(75,50)]);await touch("touchEnd",[]);
 await $("#status").filter({hasText:"Sampled ink #B22C36"}).waitFor({state:"attached",timeout:12000});assert.equal(await $("#pen-color").inputValue(),"#b22c36");
 assert.equal(await count(),initial);assert.equal(await $("#undo").isDisabled(),undo);assert.equal(await $("#canvas-ink-guide").isVisible(),false);
 await hold(25,50);await touch("touchEnd",[]);await $("#status").filter({hasText:"Sampled ink #32AABB"}).waitFor({state:"attached"});assert.equal(await $("#pen-color").inputValue(),"#32aabb");
 assert.equal(await count(),initial);
 const dir=process.env.INKLITH_EVIDENCE_DIR;
 if(dir)await page.screenshot({path:dir+"/canvas-ink-sampled.png"});
 await $("#experience-ink summary").click();await page.getByRole("button",{name:"Recent ink #32aabb",exact:true}).waitFor();await page.getByRole("button",{name:"Recent ink #b22c36",exact:true}).waitFor();
 if(dir)await page.screenshot({path:dir+"/canvas-ink-palette.png"});
 await page.getByRole("button",{name:"Pick from canvas",exact:true}).click();const red=await point(75,50);await page.mouse.click(red.x,red.y);await $("#status").filter({hasText:"Sampled ink #B22C36"}).waitFor({state:"attached"});assert.equal(await count(),initial);
 // Transparent point does not replace active ink.
 await $("#experience-ink summary").click();await page.getByRole("button",{name:"Pick from canvas",exact:true}).click();const empty=await point(50,50);await page.mouse.click(empty.x,empty.y);await $("#status").filter({hasText:"No pigment"}).waitFor({state:"attached"});assert.equal(await $("#pen-color").inputValue(),"#b22c36");assert.equal(await count(),initial);
 // A new second touch consumes a pending picker, never paints or samples.
 await hold(25,50);await touch("touchStart",[await point(25,50),await point(75,50,2)]);await touch("touchEnd",[]);await page.waitForTimeout(700);assert.equal(await $("#pen-color").inputValue(),"#b22c36");assert.equal(await count(),initial);
 // Real single-finger freehand before hold threshold still commits one drawable contour.
 await touch("touchStart",[await point(25,20)]);await touch("touchMove",[await point(30,35)]);await touch("touchMove",[await point(40,45)]);await touch("touchEnd",[]);assert.equal(await count(),initial+1);
 // Existing Pencil-first mode still permits finger pickup while preventing finger strokes.
 await $("#experience-view summary").click();await $('[data-actions-category="preferences"]').click();
 await $('[aria-label="Finger input"]').selectOption("navigate");await page.keyboard.press("Escape");
 await hold(75,60);await touch("touchEnd",[]);await $("#status").filter({hasText:"Sampled ink #B22C36"}).waitFor({state:"attached"});assert.equal(await count(),initial+1);
 await $("#experience-view summary").click();await $('[data-actions-category="preferences"]').click();
 await $('[aria-label="Finger input"]').selectOption("edit");
 await $('[aria-label="Hold to pick canvas color"]').selectOption("off");await page.keyboard.press("Escape");
 await touch("touchStart",[await point(25,75)]);await page.waitForTimeout(720);await touch("touchMove",[await point(35,77)]);await touch("touchEnd",[]);assert.equal(await count(),initial+2,"disabled hold must continue drawing");
 await $("#experience-view summary").click();await $('[data-actions-category="preferences"]').click();
 await $('[aria-label="Hold to pick canvas color"]').selectOption("on");await page.keyboard.press("Escape");
 // A selected raster layer gets the sampled ink, not the vector pen color. 
 await $("#experience-layers").click();await $("#experience-layer-create").click();await page.getByRole("button",{name:"Raster layer",exact:true}).click();
 await $("#stage svg>g[data-vf-raster=tile-layer],#stage svg>image[data-vf-raster]").first().waitFor({state:"attached"});await page.keyboard.press("Escape");
 await $("#raster-paint-mode").getAttribute("aria-pressed").then(v=>assert.equal(v,"true"));
 const rasterCount=await count();await hold(75,65);await touch("touchEnd",[]);await $("#status").filter({hasText:"Sampled ink #B22C36"}).waitFor({state:"attached"});assert.equal(await $("#brush-color").inputValue(),"#b22c36");assert.equal(await count(),rasterCount);
 assert.deepEqual(errors,[]);
 console.log("Canvas ink pickup: touch hold and slide, release, exact two colors, recent palette, explicit mouse sample, transparent rejection, second-finger cancellation, preserved history and immediate drawing.");
}finally{await browser.close();}
