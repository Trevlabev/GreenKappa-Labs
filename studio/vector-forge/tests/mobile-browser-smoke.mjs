import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile,stat} from "node:fs/promises";
import {resolve,sep,extname} from "node:path";
import {chromium,webkit} from "playwright";
const root=resolve(process.cwd(),"worker/public"),assets=resolve(root,"asset-core");
const mime={".html":"text/html",".mjs":"text/javascript",".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml",".json":"application/json",".png":"image/png",".obj":"text/plain"};
let paidCalls=0;
const proposal={summary:"Mock candidate",svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path id="vf-smoke" data-vf-label="Phone smoke triangle" d="M 10 10 L 90 10 L 50 90 Z" fill="#682ad4"/></svg>',operations:[]};
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,"http://127.0.0.1");
  if(url.pathname.startsWith("/api/")){
   if(url.pathname==="/api/ai/propose"){paidCalls++;res.writeHead(200,{"Content-Type":"application/json"});return res.end(JSON.stringify({proposal,model:"mock-no-cost",remaining:null,usage:{input_tokens:0,output_tokens:0},referenceIds:[]}));}
   res.writeHead(200,{"Content-Type":"application/json"});return res.end(JSON.stringify({authenticated:false,projects:[],references:[],assets:[],items:[]}));
  }
  const base=url.pathname.startsWith("/asset-core/")?assets:root;
  const relative=decodeURIComponent(base===assets?url.pathname.slice("/asset-core/".length):url.pathname.slice(1))||"index.html";
  const path=resolve(base,relative);
  if(!path.startsWith(base+sep)||!(await stat(path)).isFile())throw Error("Not found");
  res.writeHead(200,{"Content-Type":mime[extname(path)]||"application/octet-stream"});
  res.end(await readFile(path));
 }catch{res.writeHead(404);res.end("Not found");}
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const origin="http://127.0.0.1:"+server.address().port;
try{
 for(const engine of [chromium,webkit]){
  const browser=await engine.launch(engine.name()==="chromium"?{headless:true,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]}:{headless:true});
  try{
   const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,deviceScaleFactor:2});
   const page=await context.newPage(),errors=[];
   page.on("pageerror",e=>errors.push(e.message));
   const sheet=state=>page.locator('[data-sheet="'+state+'"]');
   const state=expected=>page.locator('body[data-phone-sheet="'+expected+'"]').waitFor({state:"attached"});
   await page.goto(origin+"/?experience=0",{waitUntil:"domcontentloaded"});
   await page.locator("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
   await page.locator("#stage svg").waitFor({state:"visible"});
   await state("canvas");
   await sheet("split").click();await state("split");
   assert.equal(await page.locator("#studio-inspector").isVisible(),true);
   await sheet("controls").click();await state("controls");
   await page.locator("#phone-sheet-handle").click();await state("split");
   await sheet("canvas").click();await state("canvas");
   assert.equal(await page.locator("#studio-inspector").isVisible(),false);
   await page.locator('[data-workspace="ai"]').click();await state("controls");
   assert.equal(await page.locator("#ai-prompt").isVisible(),true);
   assert.equal(await page.locator("#ai-construction-profile").isVisible(),false);
   await page.locator("#phone-director-settings").click();
   assert.equal(await page.locator("#ai-construction-profile").isVisible(),true);
   await page.locator("#phone-director-settings").click();
   await page.locator('[data-task="create"]').click();
   await page.locator("#ai-prompt").fill("Mock local regression triangle");
   await page.locator("#ai-submit").click();
   await page.locator("#review-board").waitFor({state:"visible",timeout:20000});
   await state("canvas");
   assert.equal(await page.locator("#review-original").isVisible(),false);
   await page.locator("#review-apply").click();
   await page.locator('#stage [data-vf-label="Phone smoke triangle"]').waitFor({state:"attached"});
   await page.locator('[data-workspace="body"]').click();await state("split");
   await page.locator("#native-stage").waitFor({state:"visible"});
   await page.locator("#native-mode-orbit").click();
   assert.equal(await page.locator("#native-mode-orbit").getAttribute("aria-pressed"),"true");
   await page.locator('[data-workspace="studio"]').click();
   await sheet("canvas").click();await state("canvas");
   for(const width of [320,768,1280,390]){
    await page.setViewportSize({width,height:844});
    await page.locator(width<=600?"body.phone-shell":"body:not(.phone-shell)").waitFor({state:"attached"});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,"horizontal page overflow at "+width);
   }
   assert.deepEqual(errors,[],"Uncaught browser errors: "+engine.name());
   await context.close();
   console.log(engine.name()+": phone layout, Director mock generation/apply, Body Studio route, viewport transitions passed");
  }finally{await browser.close();}
 }
 assert.equal(paidCalls,2,"Exactly one mock generation per browser");
}finally{await new Promise(r=>server.close(r));}
