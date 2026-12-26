import {chromium} from "playwright";
import assert from "node:assert/strict";
const browser=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM,args:["--no-sandbox"]}:{})});
try{
 const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1});
 const page=await context.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.route("**/api/**",r=>r.fulfill({status:200,contentType:"application/json",body:'{}'}));
 await page.goto("http://127.0.0.1:8765/index.html?experience=1");
 await page.locator("body.experience").waitFor();await page.locator("#stage svg").waitFor();
 await page.locator("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 const count=()=>page.locator("#object-list .object-row").count();
 // Poll through locators rather than CSP-blocked string evaluation.
 const untilCount=async predicate=>{const deadline=Date.now()+8000;while(Date.now()<deadline){if(predicate(await count()))return;await page.waitForTimeout(50);}assert.fail("Continuous gesture did not reach expected layer count; actual "+await count());};
 const initial=await count();
 const addEllipse=async()=>{await page.evaluate(()=>document.getElementById("add-shape").click());await page.getByRole("dialog",{name:"Add shape",exact:true}).getByRole("button",{name:"Ellipse",exact:true}).tap();};
 await addEllipse();
 assert.equal(await count(),initial+1);
 await page.keyboard.press("d");assert.equal(await page.locator("#draw-mode").getAttribute("aria-pressed"),"true");
 const cdp=await context.newCDPSession(page);
 const pts=async offsets=>{
  const b=await page.locator("#viewport").boundingBox();
  return offsets.map(([x,y],i)=>({x:Math.round(b.x+b.width/2+x),y:Math.round(b.y+b.height/2+y),id:i+1}));
 };
 const touch=async(type,touchPoints)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints});
 const tap=async offsets=>{await touch("touchStart",await pts(offsets));await touch("touchEnd",[]);};
 await tap([[-24,0],[24,0]]);assert.equal(await count(),initial,"two-finger undo");assert.match(await page.locator("#status").textContent(),/two-finger tap/);
 await tap([[-30,0],[0,0],[30,0]]);assert.equal(await count(),initial+1,"three-finger redo");assert.match(await page.locator("#status").textContent(),/three-finger tap/);
 // Hold twice, release without an extra transaction, then repeat redo.
 await addEllipse();await addEllipse();assert.equal(await count(),initial+3);
 await touch("touchStart",await pts([[-24,0],[24,0]]));
 await untilCount(n=>n<=initial+1);
 await touch("touchEnd",[]);const heldUndoCount=await count();assert.ok(heldUndoCount<=initial+1);await page.waitForTimeout(350);assert.equal(await count(),heldUndoCount,"release stops undo repetition");
 await touch("touchStart",await pts([[-30,0],[0,0],[30,0]]));await untilCount(n=>n>=initial+3);await touch("touchEnd",[]);assert.equal(await count(),initial+3,"three-finger hold restores history");await page.waitForTimeout(350);assert.equal(await count(),initial+3,"release stops redo repetition");
 await tap([[-24,0],[24,0]]);await tap([[-24,0],[24,0]]);assert.equal(await count(),initial+1);
 await touch("touchStart",await pts([[-35,0],[35,0]]));
 await touch("touchMove",await pts([[-50,-25],[50,25]]));
 await touch("touchEnd",[]);
 assert.ok(Number(await page.locator("#zoom").inputValue())>100,"pinch zoom in drawing mode");
 assert.notEqual((await page.locator("#rotation-value").textContent()).trim(),"0°","rotation in drawing mode");
 assert.equal(await count(),initial+1,"navigation must not create artwork");
 await page.evaluate(()=>document.getElementById("fit").click());
 await tap([[-45,0],[-15,0],[15,0],[45,0]]);await page.locator("body.experience-distraction-free").waitFor();assert.ok(await page.locator("#experience-focus-exit").isVisible());assert.equal(await page.locator("#experience-bar").isVisible(),false);await page.locator("#experience-focus-exit").click();assert.equal(await page.locator("body.experience-distraction-free").count(),0);assert.equal(await count(),initial+1,"focus is view-only");
 await page.locator("#experience-view summary").click();await page.locator('[data-actions-category="preferences"]').click();
 await page.locator('[aria-label="Finger input"]').selectOption("navigate");
 await page.locator('[aria-label="Continuous history gestures"]').selectOption("off");
 await page.locator('[aria-label="QuickMenu gesture"]').selectOption("hold");
 await page.keyboard.press("Escape");
 await touch("touchStart",await pts([[-24,0],[24,0]]));await page.waitForTimeout(900);await touch("touchEnd",[]);assert.equal(await count(),initial+1,"disabled continuous history leaves artwork unchanged");
 const single=await pts([[0,-30]]);
 await touch("touchStart",single);
 await touch("touchMove",[{...single[0],x:single[0].x+40,y:single[0].y+25}]);
 await touch("touchEnd",[]);
 assert.equal(await count(),initial+1,"Pencil-first finger movement must not paint");
 await touch("touchStart",await pts([[-30,0],[0,0],[30,0]]));await page.waitForTimeout(750);await touch("touchEnd",[]);
 await page.locator("#experience-shortcuts[open]").waitFor();
 assert.equal(await count(),initial+1,"QuickMenu hold must not redo or paint");
 await page.keyboard.press("Escape");
 assert.deepEqual(errors,[]);
 console.log("Experience multi-touch, history, pencil-first finger navigation and QuickMenu hold passed (Chromium CDP)");
}finally{await browser.close();}

// Same actual browser release gate covers single-finger ink sampling as well as multi-touch.
await import("./canvas-ink-pick.smoke.mjs");
await import("./color-drop.smoke.mjs");
await import("./raster-shape-assist.smoke.mjs");
