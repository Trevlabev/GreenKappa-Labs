import {chromium} from "playwright";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const browser=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const evidence=process.env.INKLITH_EVIDENCE_DIR;
try{
 const context=await browser.newContext({viewport:{width:820,height:1180},hasTouch:true,isMobile:true,deviceScaleFactor:1}),page=await context.newPage(),errors=[];
 page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());await page.route("**/api/**",r=>r.fulfill({status:503,json:{error:"Offline fixture"}}));
 const at=s=>page.locator(s),cdp=await context.newCDPSession(page);
 await page.goto("http://127.0.0.1:8765/index.html?experience=1");await at("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 const svg=await readFile(new URL("fixtures/caliber-botanical-crest.svg",import.meta.url),"utf8");
 await at("#import-project").setInputFiles({name:"tablet.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,id:"vf-tablet-crest",name:"Tablet crest",svg,effects:{}}))});
 await at("#stage #vf-petal-east").waitFor({state:"attached"});
 await at('#experience-mode [data-destination="illustrate"]').click();
 async function drawTool(){await at("#experience-tools > summary").click();await at("#experience-tools").getByRole("button",{name:"Draw outline",exact:true}).tap();}
 async function screen(){const b=await at("#stage svg").boundingBox();return {x:b.x+b.width*.35,y:b.y+b.height*.42,span:Math.min(85,b.width*.25)};}
 let raw=[];await page.exposeFunction("tabletPenEvent",e=>raw.push(e));
 await at("#stage").evaluate(e=>e.addEventListener("pointerdown",p=>{if(p.pointerType==="pen")window.tabletPenEvent({id:p.pointerId,pressure:p.pressure,tiltX:p.tiltX,tiltY:p.tiltY});}));
 const pen=async(type,x,y,force=.5,tiltX=20,tiltY=10)=>cdp.send("Input.dispatchMouseEvent",{type,x,y,button:type==="mouseMoved"?"none":"left",buttons:type==="mouseReleased"?0:1,clickCount:1,pointerType:"pen",force,tiltX,tiltY});
 const pathCount=()=>at('#stage path[data-vf-label="Freehand contour"]').count();
 for(const [label,w,h] of [["portrait",820,1180],["landscape",1180,820],["compact-landscape",1110,820]]){
  await page.setViewportSize({width:w,height:h});await page.waitForTimeout(150);await drawTool();
  const b=await screen(),start=await pathCount();
  for(const [j,force] of [[0,.2],[1,.9]]){
   const y=b.y+j*40;await pen("mousePressed",b.x,y,force,40,15);
   for(let k=1;k<=12;k++)await pen("mouseMoved",b.x+b.span*k/12,y,force,40,15);
   await pen("mouseReleased",b.x+b.span,y,0,40,15);
   await at('#stage path[data-vf-label="Freehand contour"]').nth(start+j).waitFor({state:"attached"});
  }
  const low=await at('#stage path[data-vf-label="Freehand contour"]').nth(start).evaluate(e=>e.getBBox().height),high=await at('#stage path[data-vf-label="Freehand contour"]').nth(start+1).evaluate(e=>e.getBBox().height);
  assert.ok(high>low*1.15,`${label} high-pressure outline ${high} should exceed low ${low}`);
  assert.ok(raw.some(e=>e.tiltX===40&&e.tiltY===15&&e.pressure>0),"Browser exposed stylus pressure and tilt.");
  // Simulate lost pointer capture (e.g. OS interrupted pencil event) and require no ghost shape.
  const pathsBefore=await at("#stage svg path").count(),p=await screen();await pen("mousePressed",p.x,p.y+75,.5);
  await pen("mouseMoved",p.x+30,p.y+75,.5);
  const id=raw.at(-1).id;await at("#stage").evaluate((e,id)=>{e.releasePointerCapture(id);e.dispatchEvent(new PointerEvent("lostpointercapture",{pointerId:id,pointerType:"pen",bubbles:true}));},id);
  assert.equal(await at("#stage svg path").count(),pathsBefore,"Interrupted pencil stroke must remove its uncommitted preview.");
  await pen("mouseReleased",p.x+30,p.y+75,0);assert.equal(await pathCount(),start+2);
  // Touch zoom in drawing mode must not create a mark or scroll through the document.
  const r=await at("#viewport").boundingBox(),x=Math.round(r.x+r.width/2),y=Math.round(r.y+r.height/2),before=await at("#stage svg").evaluate(e=>e.outerHTML);
  const touch=(type,ps)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:ps});
  await touch("touchStart",[{x:x-35,y,id:1},{x:x+35,y,id:2}]);await touch("touchMove",[{x:x-65,y:y-8,id:1},{x:x+65,y:y+8,id:2}]);await touch("touchEnd",[]);
  assert.ok(Number(await at("#zoom").inputValue())>100);
  assert.equal(await at("#stage svg").evaluate(e=>e.outerHTML),before);assert.equal(await page.evaluate(()=>window.scrollY),0);
  for(const sel of ["#studio-menu-open","#studio-fullscreen","#experience-tools > summary"]){const rect=await at(sel).boundingBox();assert.ok(rect.width>=44&&rect.height>=44&&rect.x>=0&&rect.x+rect.width<=w+0.5,sel+" touch target "+JSON.stringify(rect));}
  if(evidence)await page.screenshot({path:evidence+"/tablet-"+label+"-pen.png"});
  await at("#fit").evaluate(e=>e.click());console.log(label,"CDP pencil pressure, exposed tilt, interrupted-stroke cancellation, pinch and no artwork mutation PASS");
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
