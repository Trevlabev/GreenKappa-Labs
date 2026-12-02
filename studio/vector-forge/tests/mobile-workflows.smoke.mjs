// Real browser workflow against the packaged private studio assets. No live credentials or paid API calls.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {WORKSPACES,stageFor} from "../workspace-routes.mjs";
const browser=await chromium.launch({headless:true,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const candidate='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><path id="vf-smoke" data-vf-label="Browser smoke artwork" d="M80 200 Q200 30 320 200 Q200 370 80 200Z" fill="#8060aa" stroke="#202020" stroke-width="8"/></svg>';
try{
 for(const [name,width,height,mobile] of [["desktop",1366,900,false],["phone",390,844,true],["tablet",820,1180,true]]){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,acceptDownloads:true});
  const page=await ctx.newPage(),errors=[],requests=[];page.setDefaultTimeout(20000);page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
  await page.route("**/api/**",async route=>{const path=new URL(route.request().url()).pathname;let body={};if(path==="/api/assets")body={revision:0,pack:null};else if(path==="/api/ai/status")body={configured:true,model:"mock-model"};else if(path==="/api/ai/propose"){requests.push(route.request().postDataJSON());body={proposal:{summary:"Mock design generated",svg:candidate,operations:[]},model:"mock-model",remaining:19};}await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify(body)});});
  const click=async selector=>{await page.locator(selector).click();};
  const visible=async selector=>{await page.locator(selector).waitFor({state:"visible"});const b=await page.locator(selector).boundingBox();assert.ok(b&&b.width>0&&b.height>0,name+" "+selector+" has zero area");};
  const controls=async()=>{if(mobile&&await page.locator("#mobile-controls").getAttribute("aria-expanded")==="false")await click("#mobile-controls");};
  const route=async (w,p)=>{await click('.workspaces button[data-workspace="'+w+'"]');await controls();await click('.tabs button[data-tab="'+p+'"]');};
  await page.goto("http://127.0.0.1:8765/index.html");await page.waitForFunction(()=>document.querySelector("#document-status")?.textContent.includes("Unified local project ready"));
  await visible("#stage svg");await visible(".workspaces");
  if(mobile){assert.equal(await page.locator("#mobile-controls").getAttribute("aria-expanded"),"false");await click("#mobile-controls");await visible("#studio-inspector");await click("#mobile-controls");assert.equal(await page.locator("#studio-inspector").isVisible(),false);await click("#mobile-tools");assert.equal(await page.locator(".tool-rail").isVisible(),false);await click("#mobile-tools");await visible(".tool-rail");}
  for(const [w,config] of Object.entries(WORKSPACES))for(const p of config.panels){await route(w,p);assert.equal(await page.locator("body").getAttribute("data-active-panel"),p);assert.equal(await page.locator("body").getAttribute("data-active-workspace"),w);assert.equal(await page.locator("body").getAttribute("hidden"),null);await visible('.inspector section[data-panel="'+p+'"]');const stage=stageFor(p);await visible(stage==="artwork"?"#viewport":stage==="body3d"?"#native-stage":"#"+stage+"-stage");assert.equal(await page.locator(".inspector section[data-panel]:visible").count(),1);if(mobile)assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"horizontal page overflow "+p);console.log(name+" route "+w+"/"+p+" passed");}
  await route("ai","ai");await click('[data-task="create"]');await page.locator("#ai-prompt").fill("Create an original geometric design.");await page.locator("#ai-finish").selectOption("none");await page.locator("#ai-finish-renderer").selectOption("ai");await page.locator("#ai-include-canvas").uncheck();
  await click("#ai-submit");await visible("#review-board");await visible("#review-after svg");assert.equal(requests.length,1);assert.equal(requests[0].mode,"create");assert.equal(requests[0].images.length,0);await click("#review-apply");await page.waitForFunction(()=>document.querySelector("#stage [data-vf-label='Browser smoke artwork']")!==null);
  await page.waitForFunction(()=>document.querySelector("#save-state")?.textContent.includes("Unified local draft saved"));await page.reload();await page.waitForFunction(()=>document.querySelector("#document-status")?.textContent.includes("Unified local project ready"));await page.waitForFunction(()=>document.querySelector("#stage [data-vf-label='Browser smoke artwork']")!==null);
  await route("production","export");await page.locator("#resolution").selectOption("1500");const dl=page.waitForEvent("download");await click("#export-transparent");const downloaded=await dl;const bytes=await readFile(await downloaded.path());assert.deepEqual([...bytes.subarray(0,8)],[137,80,78,71,13,10,26,10]);assert.deepEqual(errors,[]);console.log(name+" mocked Director proposal/apply, actual IndexedDB reload, PNG export passed");await ctx.close();
 }
}finally{await browser.close();}
