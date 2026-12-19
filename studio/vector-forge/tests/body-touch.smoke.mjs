import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium } from "playwright";
import {verifyUnifiedRoundtrip} from "./unified-roundtrip-browser.mjs";
const browser=await chromium.launch({headless:true,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 const context=await browser.newContext({viewport:{width:820,height:1180},isMobile:true,hasTouch:true,deviceScaleFactor:1,acceptDownloads:true});
 const page=await context.newPage();const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.route("**/api/**",r=>r.fulfill({status:503,contentType:"application/json",body:JSON.stringify({error:"Offline fixture"})}));
 await page.goto("http://127.0.0.1:8765/?experience=0",{waitUntil:"networkidle"});
 await page.locator("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached",timeout:30000});
 await page.locator('.workspaces button[data-workspace="body"]').click();
 await page.locator("#native-save-state").filter({hasText:/Composition autosave ready|Restored unified composition|Composition saved with project/}).waitFor({state:"attached",timeout:30000});
 const canvas=page.locator("#native-uv-preview");
 await page.locator("#native-uv-region-info").filter({hasText:"0/12 tattoos"}).waitFor({state:"attached",timeout:30000});
 await page.locator("#native-mode-orbit").click();
 await canvas.scrollIntoViewIfNeeded();
 const box=await canvas.boundingBox();assert.ok(box&&box.width>120&&box.height>120);
 const x=Math.round((Math.max(0,box.x)+Math.min(820,box.x+box.width))/2),y=Math.round((Math.max(0,box.y)+Math.min(1180,box.y+box.height))/2);assert.ok(x-56>=box.x&&x+56<=box.x+box.width);assert.equal(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.id,{x,y}),"native-uv-preview","Touch point must hit the actual viewport");
 const zoom=Number(await page.locator("#native-zoom").inputValue());
 const cdp=await context.newCDPSession(page);
 await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:x-30,y,id:1},{x:x+30,y,id:2}]});
 await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:x-56,y,id:1},{x:x+56,y,id:2}]});
 await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
 const zoomDeadline=Date.now()+10000;
 while(Number(await page.locator("#native-zoom").inputValue())<=zoom&&Date.now()<zoomDeadline)await new Promise(resolve=>setTimeout(resolve,100));
 assert.ok(Number(await page.locator("#native-zoom").inputValue())>zoom,"Tablet pinch must increase camera zoom");
 console.log("Tablet two-finger camera zoom PASS");
 await page.locator("#native-camera-reset").click();
 const png=await page.evaluate(()=>{const c=document.createElement("canvas");c.width=96;c.height=72;const g=c.getContext("2d");g.fillStyle="#341d49";g.fillRect(6,6,84,60);g.fillStyle="#ece4d3";g.fillRect(18,18,60,36);return c.toDataURL().split(",")[1];});
 await page.locator("#native-uv-image").setInputFiles({name:"body-test.png",mimeType:"image/png",buffer:Buffer.from(png,"base64")});
 await page.locator("#native-uv-list option").nth(1).waitFor({state:"attached",timeout:30000});
 assert.equal(await page.locator("#native-uv-list option").count(),2);
 const first=await page.locator("#native-uv-list").inputValue();assert.ok(first);
 // Inspector controls are real DOM controls; open the mobile inspector if collapsed.
 const inspector=page.locator("#mobile-controls");if(await inspector.count()&&await inspector.isVisible()&&await inspector.getAttribute("aria-expanded")==="false")await inspector.click();
 await page.locator("#native-uv-duplicate").click();
 await page.locator("#native-uv-list option").nth(2).waitFor({state:"attached",timeout:30000});
 assert.equal(await page.locator("#native-uv-list option").count(),3);
 const second=await page.locator("#native-uv-list").inputValue();assert.notEqual(first,second);
 await page.locator("#native-uv-lock").uncheck();
 const h=Number(await page.locator("#native-uv-art-height").inputValue());
 await page.locator("#native-uv-width").fill("3.50");await page.locator("#native-uv-width").press("Tab");
 assert.ok(Math.abs(Number(await page.locator("#native-uv-width").inputValue())-3.5)<.02);
 assert.ok(Math.abs(Number(await page.locator("#native-uv-art-height").inputValue())-h)<.02);
 await page.locator("#native-rotate-cw").click();
 const d=page.waitForEvent("download");await page.locator("#native-uv-save").click();
 const doc=JSON.parse(await readFile(await (await d).path(),"utf8"));
 assert.equal(doc.format,"inklith.anatomy-layout");assert.equal(doc.placements.length,2);
 assert.notEqual(doc.placements[0].id,doc.placements[1].id);
 assert.notEqual(doc.placements[0].rotation,doc.placements[1].rotation);

 // CI-01E: exercise actual captured artwork gestures and their cancellation paths.
 const readLayout=async()=>{const pending=page.waitForEvent("download");await page.locator("#native-uv-save").evaluate(el=>el.click());return JSON.parse(await readFile(await (await pending).path(),"utf8"));};
 const pointerTarget=async locator=>{
  await locator.scrollIntoViewIfNeeded();
  const r=await locator.boundingBox();assert.ok(r&&r.width>0&&r.height>0);
  return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)};
 };
 const cancelPointer=async (target,x,y,dx,event)=>{
  await target.evaluate(el=>{el.addEventListener("pointerdown",e=>{el.dataset.qaPointer=String(e.pointerId);},{once:true});});
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+dx,y,{steps:3});
  const during=await readLayout();assert.notDeepEqual(during,doc,"gesture must actually alter artwork before cancellation");
  await target.evaluate((el,type)=>{const pointerId=Number(el.dataset.qaPointer);if(!Number.isInteger(pointerId)||pointerId<1)throw Error("Missing real pointer");el.dispatchEvent(new PointerEvent(type,{pointerId,bubbles:true,pointerType:"mouse"}));delete el.dataset.qaPointer;},event);
  await page.mouse.up();
  assert.deepEqual(await readLayout(),doc,"cancel restores complete layout without committing");
 };
 await page.locator("#native-mode-rotate").click();
 const center=await pointerTarget(canvas);
 assert.equal(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.id,center),"native-uv-preview");
 await cancelPointer(canvas,center.x,center.y,45,"pointercancel");
 // Chart handles are actual SVG elements; use the centre pin and lost capture path.
 await page.locator("#native-uv-list").selectOption(second);
 await page.locator("#native-mode-warp").click();
 const pin=page.locator('#native-warp-grid [data-warp-point="4"]'),pinCenter=await pointerTarget(pin);
 await cancelPointer(page.locator("#native-warp-grid"),pinCenter.x,pinCenter.y,12,"lostpointercapture");
 await page.locator("#native-undo").evaluate(el=>el.click());
 const waitHistory=async (undo,redo)=>{const limit=Date.now()+30000;while(Date.now()<limit){if((await page.locator("#native-undo").isEnabled())===undo&&(await page.locator("#native-redo").isEnabled())===redo)return;await new Promise(r=>setTimeout(r,50));}throw Error("History restore timeout");};
 await waitHistory(true,true);
 const undone=await readLayout();assert.equal(undone.placements.length,2);assert.notDeepEqual(undone,doc,"undo must reach last committed rotation, not a cancelled gesture");
 await page.locator("#native-redo").evaluate(el=>el.click());
 await waitHistory(true,false);
 assert.deepEqual(await readLayout(),doc,"redo restores last committed layout");
 console.log("CI-01E actual stage rotation and chart warp cancellation, layout equality and undo/redo PASS");

 await mkdir("/tmp/inklith-body-touch",{recursive:true});
 await page.screenshot({path:"/tmp/inklith-body-touch/tablet.png",fullPage:true});
 await verifyUnifiedRoundtrip(page);
 assert.deepEqual(errors,[]);console.log("Body Studio tablet import, independent duplicate, inch width/height, rotation and layout export PASS");
}finally{await browser.close();}
