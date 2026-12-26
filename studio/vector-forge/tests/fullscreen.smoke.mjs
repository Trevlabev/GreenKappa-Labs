import {chromium} from "playwright";
import assert from "node:assert/strict";
const browser=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM,args:["--no-sandbox"]}:{})});
const evidence=process.env.INKLITH_FULLSCREEN_EVIDENCE;
const capture=async (page,name)=>{if(evidence)await page.screenshot({path:evidence+"/"+name+".png"});};
const wait=async (test,description)=>{const deadline=Date.now()+5000;while(Date.now()<deadline){if(await test())return;await new Promise(r=>setTimeout(r,50));}assert.fail(description);};
const view=page=>page.locator("#viewport").boundingBox();
const artwork=page=>page.locator("#stage svg").evaluate(n=>n.outerHTML);
async function open(width,height,{fallback,classic=false}={}){
 const ctx=await browser.newContext({viewport:{width,height},hasTouch:width<=900,isMobile:width<=600,deviceScaleFactor:1,screen:{width,height}});
 if(fallback==="unsupported")await ctx.addInitScript(()=>{Object.defineProperty(document,"fullscreenEnabled",{value:false});});
 if(fallback==="denied")await ctx.addInitScript(()=>{Object.defineProperty(document,"fullscreenEnabled",{value:true});Element.prototype.requestFullscreen=()=>Promise.reject(new DOMException("Denied","NotAllowedError"));});
 const page=await ctx.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.route("**/api/**",r=>r.fulfill({status:200,contentType:"application/json",body:"{}"}));
 await page.goto("http://127.0.0.1:8765/index.html?experience="+(classic?0:1));
 if(!classic)await page.locator("body.experience").waitFor();
 await page.locator("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 return{ctx,page,errors};
}
async function visibleEntry(page,width,height){
 const entry=page.getByRole("button",{name:"Enter full screen",exact:true});
 assert.equal(await entry.count(),1);
 await entry.waitFor({state:"visible"});
 const b=await entry.boundingBox();
 assert.ok(b.width>=43.9&&b.height>=43.9&&b.x>=0&&b.y>=0&&b.x+b.width<=width+0.5&&b.y+b.height<=height+0.5,JSON.stringify(b));
 return entry;
}
try{
 const {ctx,page,errors}=await open(1440,900);
 const entry=await visibleEntry(page,1440,900),source=await artwork(page);
 await capture(page,"desktop-normal");
 await entry.click();
 await wait(()=>page.evaluate(()=>document.fullscreenElement===document.documentElement),"native fullscreen did not enter");
 const exit=page.getByRole("button",{name:"Exit full screen",exact:true});
 assert.equal(await exit.getAttribute("aria-pressed"),"true");
 assert.ok(await page.locator("#experience-mode").isVisible(),"native full screen retains workspace navigation");
 await capture(page,"desktop-fullscreen");
 await exit.click();await wait(()=>page.evaluate(()=>!document.fullscreenElement),"native exit button failed");
 await entry.click();await wait(()=>page.evaluate(()=>!!document.fullscreenElement),"second native entry");
 // Simulate browser-initiated exit using the real Fullscreen API.
 await page.evaluate(()=>document.exitFullscreen());await wait(async()=>await entry.getAttribute("aria-pressed")==="false","native fullscreenchange failed");
 assert.equal(await artwork(page),source);assert.deepEqual(errors,[]);await ctx.close();
 for(const [width,height,fallback] of [[820,1180,"unsupported"],[390,844,"unsupported"],[320,568,"denied"],[844,390,"denied"]]){
  const {ctx,page,errors}=await open(width,height,{fallback});
  const entry=await visibleEntry(page,width,height),source=await artwork(page),before=await view(page);
  const beforeLayout=await page.evaluate(()=>({sheet:document.body.dataset.phoneSheet,closed:document.body.classList.contains("mobile-controls-closed"),collapsed:document.body.classList.contains("inspector-collapsed")}));
  await capture(page,width+"x"+height+"-normal");await entry.click();
  await page.locator("body.studio-fullscreen-fallback.experience-distraction-free").waitFor();
  assert.equal(await page.evaluate(()=>document.fullscreenElement),null,"in-page fallback is not native fullscreen");
  const exit=page.locator("#experience-focus-exit");
  assert.equal(await exit.count(),1);await exit.waitFor();
  const b=await exit.boundingBox(),after=await view(page);
  assert.ok(b.width>=44&&b.height>=44&&b.x>=0&&b.y>=0&&b.x+b.width<=width+0.5&&b.y+b.height<=height+0.5,JSON.stringify(b));
  assert.ok(after.height>before.height,JSON.stringify({before,after}));
  assert.equal(await page.locator("#experience-bar").isVisible(),false);
  assert.equal(await artwork(page),source);await capture(page,width+"x"+height+"-expanded");
  if(width===820)await page.keyboard.press("Escape");else await exit.click();
  await page.locator("body:not(.studio-fullscreen-fallback)").waitFor();
  await entry.waitFor();assert.equal(await entry.getAttribute("aria-pressed"),"false");
  assert.deepEqual(await page.evaluate(()=>({sheet:document.body.dataset.phoneSheet,closed:document.body.classList.contains("mobile-controls-closed"),collapsed:document.body.classList.contains("inspector-collapsed")})),beforeLayout);
  assert.equal(await artwork(page),source);assert.deepEqual(errors,[]);await ctx.close();
 }
 const {ctx:classicCtx,page:classic,errors:classicErrors}=await open(1366,768,{classic:true});
 const classicEntry=await visibleEntry(classic,1366,768);await classicEntry.click();
 await wait(()=>classic.evaluate(()=>!!document.fullscreenElement),"classic native entry");
 await classic.getByRole("button",{name:"Exit full screen",exact:true}).click();
 await wait(()=>classic.evaluate(()=>!document.fullscreenElement),"classic native exit");
 assert.deepEqual(classicErrors,[]);await classicCtx.close();
 console.log("Native entry, explicit/browser exit, classic compatibility; fallback unsupported/denied at tablet, phone and short landscape; canvas area increases, layout and SVG preserved.");
}finally{await browser.close();}
