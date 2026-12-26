import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox"]});
const observations=[];
const near=(actual,expected,tol=.2)=>Math.abs(actual-expected)<=tol;
const record=(label,actual,expected,tol=.2)=>{observations.push({label,actual,expected,pass:near(actual,expected,tol)});assert.ok(near(actual,expected,tol),label+" "+actual+" expected "+expected);};
try{
 for(const [width,height] of [[1366,900],[820,1180],[390,844]]){
 const context=await browser.newContext({viewport:{width,height},isMobile:width<600,hasTouch:width<1300});
 const page=await context.newPage(),$=s=>page.locator(s),errors=[];
 page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());await page.route("**/api/**",r=>r.fulfill({json:{}}));
 await page.goto("http://127.0.0.1:8765/?experience=1");await $("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g id="vf-drawing-layer-a-b-c" data-vf-label="Contours"><path id="vf-mark" d="M 30 30 L 70 30 L 70 70 L 30 70 Z" fill="#244660"/></g></svg>';
 await $("#import-project").setInputFiles({name:"precision-gesture.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,id:"vf-precision-gesture",name:"Precision gesture",svg,effects:{}}))});
 await $("#stage #vf-mark").waitFor({state:"attached"});await $('[data-destination="illustrate"]').click();
 const click=id=>page.evaluate(id=>document.getElementById(id).click(),id);
 const coord=async(selector,x,y)=>$(selector).evaluate((e,[x,y])=>{const s=e.ownerSVGElement||e,p=s.createSVGPoint();p.x=x;p.y=y;const q=p.matrixTransform(e.getScreenCTM());return{x:q.x,y:q.y};},[x,y]);
 const cdp=await context.newCDPSession(page);
 const gesture=async(type,selector,x,y,pen=false)=>{const xy=await coord(selector,x,y);await cdp.send("Input.dispatchMouseEvent",{type,...xy,button:type==="mouseMoved"?"none":"left",buttons:type==="mouseReleased"?0:1,clickCount:1,pointerType:pen?"pen":"mouse",force:type==="mouseReleased"?0:.7});};
 const mark="#stage #vf-mark",root="#stage svg",original=()=>$(mark).getAttribute("d");
 // Actual canvas view is rotated and zoomed; only view chrome changes.
 await $("#zoom").evaluate(e=>{e.value=125;e.dispatchEvent(new Event("input",{bubbles:true}));});await click("rotate-right");await click("rotate-right");
 const mid=await coord(root,50,50);await page.mouse.click(mid.x,mid.y);await click("move-mode");await $('[data-vf-transform-handle="se"]').waitFor();
 await $("#transform-lock").evaluate(e=>{e.checked=false;e.dispatchEvent(new Event("change",{bubbles:true}));});await $("#transform-snap").evaluate(e=>{e.checked=false;e.dispatchEvent(new Event("change",{bubbles:true}));});
 const h=$('[data-vf-transform-handle="se"] circle'),r=Number(await h.getAttribute("r")),offset=Math.min(3,r*.66);
 const screenshot=async name=>{if(process.env.INKLITH_EVIDENCE_DIR)await page.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/"+name+"-"+width+".png"});};
 await gesture("mousePressed",root,70-offset,70,true);await gesture("mouseMoved",root,78-offset,70,true);
 const feedback=await $("#transform-feedback").evaluate(e=>{const r=e.getBoundingClientRect(),b=e.closest("#transform-bar").getBoundingClientRect();return {text:e.textContent,visible:r.height>0&&r.top>=b.top&&r.bottom<=b.bottom&&r.top>=0&&r.bottom<=innerHeight};});
 assert.ok(feedback.visible,JSON.stringify(feedback));assert.match(feedback.text,/X 120.0%/);
 assert.equal(await $(mark).evaluate(e=>getComputedStyle(e).filter),"none","transform handles do not obscure true edge with a glow");await screenshot("resize-preview");
 // The final pointerup is at a different location from the last move.
 await gesture("mouseReleased",root,84-offset,70,true);
 const transform=await $(mark).getAttribute("transform");
 const bounds=await $(mark).evaluate(e=>{const m=e.transform.baseVal.consolidate().matrix;const b=e.getBBox();return {left:m.a*b.x+m.e,right:m.a*(b.x+b.width)+m.e};});
 record("resize left anchor "+width,bounds.left,30);record("resize final right "+width,bounds.right,84);await screenshot("resize-commit");
 await click("undo");assert.equal(await $(mark).getAttribute("transform"),null);
 // Node movement must preserve an off-centre grip, not jump to the pointer.
 await click("select-mode");const recenter=await coord(root,50,50);await page.mouse.click(recenter.x,recenter.y);await click("nodes-mode");const node=$('[data-vf-node="0:0"] circle').first();await node.waitFor();
 const nr=Number(await node.getAttribute("r")),grab=Math.min(3,nr*.5);
 await gesture("mousePressed",mark,30+grab,30,true);await gesture("mouseMoved",mark,35+grab,34,true);assert.equal(await $(mark).evaluate(e=>getComputedStyle(e).filter),"none","nodes remain visible without contour glow");await screenshot("node-preview");
 await gesture("mouseReleased",mark,38+grab,36,true);
 const d=await original(),n=d.match(/[-+]?\d+(?:\.\d+)?/g).map(Number);
 record("node final x "+width,n[0],38);record("node final y "+width,n[1],36);await screenshot("node-commit");
 const nodeResult=d;
 await gesture("mousePressed",mark,38+grab,36,true);await gesture("mouseReleased",mark,38+grab,36,true);assert.equal(await original(),nodeResult,"off-center tap does not move a node or consume undo");
 await click("undo");assert.match(await original(),/M\s*30\s+30/);await click("redo");assert.equal(await original(),nodeResult);
 await $("#save-state").filter({hasText:"Unified local draft saved"}).waitFor({state:"attached"});await page.reload();await $("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});assert.equal(await original(),nodeResult);
 await click("draw-mode");await $("#zoom").evaluate(e=>{e.value=125;e.dispatchEvent(new Event("input",{bubbles:true}));});await click("rotate-right");
 await $("#pen-width").evaluate(e=>{e.value=2;e.dispatchEvent(new Event("input",{bubbles:true}));});
 await gesture("mousePressed",root,32,52,true);await gesture("mouseMoved",root,42,52,true);await gesture("mouseReleased",root,53,52,true);
 const stroke=$("#stage path[data-vf-label='Freehand contour']");await stroke.waitFor({state:"attached"});const end=await stroke.evaluate(e=>{const b=e.getBBox();return b.x+b.width;});
 record("freehand final contour x "+width,end,53,.3);await screenshot("contour-commit");
 assert.deepEqual(errors,[]);console.log(JSON.stringify({width,height,transform,nodeResult,feedback,observations:observations.filter(x=>x.label.endsWith(String(width)))}));await context.close();
 }
}finally{await browser.close();}
