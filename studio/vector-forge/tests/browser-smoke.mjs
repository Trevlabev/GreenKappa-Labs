// Optional acceptance suite. Run from this folder after npm install and npx playwright install chromium webkit.
import {chromium,webkit,devices} from "playwright";
import {createServer} from "node:http";
import {readFile,mkdir} from "node:fs/promises";
import {dirname,join,resolve,extname} from "node:path";
import {fileURLToPath} from "node:url";
import assert from "node:assert/strict";
const here=dirname(fileURLToPath(import.meta.url)),root=resolve(here,"..");
const mime={".html":"text/html",".css":"text/css",".mjs":"text/javascript"};
const server=createServer(async(req,res)=>{try{let path=decodeURIComponent(new URL(req.url,"http://localhost").pathname);if(path==="/")path="/index.html";const dest=resolve(root,"."+path);if(!dest.startsWith(root+"/")&&!dest.startsWith(root+"\\"))throw Error("Invalid path");const bytes=await readFile(dest);res.writeHead(200,{"Content-Type":mime[extname(dest)]||"application/octet-stream","Cache-Control":"no-store"});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const url="http://127.0.0.1:"+server.address().port;
await mkdir(join(here,"artifacts"),{recursive:true});
async function run(engine,device,name){
 const browser=await engine.launch({headless:true}),context=await browser.newContext({...devices[device],acceptDownloads:true}),page=await context.newPage();
 const errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
 const tab=async id=>page.locator('[data-tab="'+id+'"]').click();
 const select=async id=>{await tab("geometry");await page.locator("#regions").selectOption(id);};
 const assertStatus=async text=>assert.match(await page.locator("#status").innerText(),text);
 try{
  await page.goto(url+"/?experience=0");await page.locator("#stage svg").waitFor();
  assert.equal(await page.locator("#stage #vf-body").count(),1);
  await select("vf-red-iris");await tab("color");await page.locator("#fill-value").fill("#ff3355");await page.locator("#apply-color").click();
  assert.equal(await page.locator("#stage #vf-red-iris").getAttribute("fill"),"#ff3355");
  await tab("material");await page.locator("#material-type").selectOption("satin");await page.locator("#apply-material").click();
  assert.ok(await page.locator('#stage [data-vf-owner="vf-red-iris"]').count());await page.locator("#undo").click();
  assert.equal(await page.locator('#stage [data-vf-owner="vf-red-iris"]').count(),0);await page.locator("#redo").click();
  assert.ok(await page.locator('#stage [data-vf-owner="vf-red-iris"]').count());
  await select("vf-body");await page.locator("#nodes-mode").click();assert.ok(await page.locator("#stage [data-vf-node]").count()>4);await page.locator("#select-mode").click();
  await tab("geometry");await page.locator("#dx").fill("10");await page.locator("#move").click();assert.match(await page.locator("#stage #vf-body").getAttribute("transform"),/translate\(10 0\)/);
  await tab("project");await page.locator("#name").fill("Mobile acceptance");await page.locator("#name").press("Tab");await page.locator("#save").click();await page.getByRole("button",{name:"Mobile acceptance",exact:true}).waitFor();
  await page.reload();await page.locator("#stage #vf-body").waitFor();assert.equal(await page.locator("#name").inputValue(),"Mobile acceptance");
  await tab("export");await page.locator("#resolution").selectOption("1500");await page.locator("#export-png").click();await page.waitForFunction(()=>document.getElementById("status").textContent.includes("PNG prepared"));assert.equal(await page.locator("#share-last").isEnabled(),true);
  await tab("project");await page.locator("#import-svg").setInputFiles({name:"unsafe.svg",mimeType:"image/svg+xml",buffer:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><script>alert(1)</script></svg>')});await page.waitForFunction(()=>document.getElementById("status").textContent.includes("Unsupported SVG element"));assert.ok(await page.locator("#stage #vf-body").count());

  // Test scoped AI proposals without a live key, including a second paid-mode request.
  let mockCalls=0;
  await page.route("**/api/ai/propose",async route=>{
   const b=route.request().postDataJSON();assert.equal(b.mode,"edit");assert.equal(b.selectedOnly,true);assert.equal(b.selected,"vf-red-iris");assert.ok(b.images[0].startsWith("data:image/jpeg;base64,"));
   mockCalls++;
   await route.fulfill({json:{proposal:{summary:"Mock revision "+mockCalls,svg:"",operations:[{action:"fill",target:"vf-red-iris",label:"",text:"",colors:[mockCalls===1?"#dc1133":"#b51145"],numbers:[]}]},model:"mock",usage:{input_tokens:1,output_tokens:1},remaining:20-mockCalls}});
  });
  await select("vf-red-iris");await tab("ai");await page.locator("#ai-mode").selectOption("edit");await page.locator("#ai-selected").check();await page.locator("#ai-prompt").fill("Recolor selected iris");await page.locator("#ai-submit").click();
  await page.locator("#ai-apply").waitFor({state:"visible"});assert.equal(await page.locator("#stage #vf-red-iris").getAttribute("fill"),"#ff3355");
  await page.locator("#ai-refine-prompt").fill("Deepen the red");await page.locator("#ai-refine").click();
  await page.waitForFunction(()=>document.getElementById("ai-message").textContent.includes("Refined candidate ready"));
  assert.equal(mockCalls,2);assert.equal(await page.locator("#stage #vf-red-iris").getAttribute("fill"),"#ff3355");
  await page.locator("#ai-apply").click();assert.equal(await page.locator("#stage #vf-red-iris").getAttribute("fill"),"#b51145");await page.locator("#undo").click();assert.equal(await page.locator("#stage #vf-red-iris").getAttribute("fill"),"#ff3355");

  // Synthetic lettering fixture: no workplace artwork or paid calls. Check exact target context,
  // rejected invented targets, deterministic outline preview, preservation and undo/redo.
  await page.unroute("**/api/ai/propose");
  await tab("project");await page.locator("#import-svg").setInputFiles({name:"director-lettering.svg",mimeType:"image/svg+xml",buffer:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100"><rect data-vf-label="Background" x="0" y="0" width="200" height="100" fill="#ffffff"/><path data-vf-label="Synthetic red logo" d="M10 10H190V55H10Z" fill="#ff0000"/><path data-vf-label="Subtitle glyph A" d="M20 70H90V90H20Z" fill="#333333"/><path data-vf-label="Subtitle glyph B" d="M100 70H180V90H100Z" fill="#333333"/></svg>')});
  const logo=page.locator('#stage [data-vf-label="Synthetic red logo"]'),glyph=page.locator('#stage [data-vf-label="Subtitle glyph A"]'),background=page.locator('#stage [data-vf-label="Background"]');
  await logo.waitFor();const logoD=await logo.getAttribute("d"),logoFill=await logo.getAttribute("fill"),oldD=await glyph.getAttribute("d"),backgroundId=await background.getAttribute("id");
  let textCalls=0;await page.route("**/api/ai/propose",async route=>{
   const b=route.request().postDataJSON(),registry=JSON.parse(b.context);assert.equal(registry.registryVersion,1);
   const a=registry.regions.find(r=>r.label==="Subtitle glyph A"),g=registry.regions.find(r=>r.label==="Subtitle glyph B");
   assert.ok(a?.bounds&&g?.bounds&&a.bounds[1]>=70&&g.bounds[1]>=70);
   textCalls++;await route.fulfill({json:{proposal:{summary:"Replace subtitle",svg:"",operations:[{action:"replace_text",target:textCalls===1?"vf-invented":a.id,label:"",text:"is slow AF today.",colors:["#000000"],numbers:[]},{action:"delete",target:g.id,label:"",text:"",colors:[],numbers:[]}]},model:"mock"}});
  });
  await tab("ai");await page.locator("#ai-mode").selectOption("edit");await page.locator("#ai-selected").uncheck();await page.locator("#ai-prompt").fill('Replace subtitle with "is slow AF today."');await page.locator("#ai-submit").click();
  await page.locator("#ai-message").filter({hasText:"unknown or noneditable region"}).waitFor();assert.equal(textCalls,1);assert.equal(await glyph.getAttribute("d"),oldD);
  await page.locator("#ai-submit").click();await page.locator("#ai-apply").waitFor({state:"visible"});assert.equal(await glyph.getAttribute("d"),oldD);assert.equal(textCalls,2);
  await page.locator("#ai-apply").click();const replacement=page.locator('#stage [data-vf-label="Replacement lettering (outlined sans-serif)"]');await replacement.waitFor();assert.ok((await replacement.getAttribute("d")).length>100);assert.equal(await replacement.getAttribute("fill"),"#000000");assert.equal(await logo.getAttribute("d"),logoD);assert.equal(await logo.getAttribute("fill"),logoFill);assert.equal(await background.getAttribute("id"),backgroundId);
  await page.locator("#undo").click();assert.equal(await glyph.getAttribute("d"),oldD);await page.locator("#redo").click();await replacement.waitFor();await page.locator("#undo").click();await page.locator("#undo").click();await page.unroute("**/api/ai/propose");

  // A tiny raster fixture stays on device and becomes independent editable shapes.
  const fixture=await page.evaluate(()=>{const c=document.createElement("canvas");c.width=24;c.height=24;const ctx=c.getContext("2d");ctx.fillStyle="#f00000";ctx.fillRect(0,0,12,24);ctx.fillStyle="#0044ee";ctx.fillRect(12,0,12,24);return c.toDataURL("image/png").split(",")[1];});
  await tab("project");await page.locator("#import-reference").setInputFiles({name:"local-fixture.png",mimeType:"image/png",buffer:Buffer.from(fixture,"base64")});await page.waitForFunction(()=>document.getElementById("reference").complete&&document.getElementById("reference").naturalWidth>0);
  await tab("trace");await page.locator("#trace-start").click();await page.locator("#trace-result").waitFor({state:"visible"});assert.equal(await page.locator("#trace-preview path").count(),2);assert.ok(await page.locator("#stage #vf-body").count());
  await page.locator("#trace-apply").click();assert.equal(await page.locator("#stage path").count(),2);assert.equal(await page.locator("#stage image").count(),0);await page.locator("#undo").click();assert.ok(await page.locator("#stage #vf-body").count());
  await page.locator("#pan-mode").click();assert.equal(await page.locator("#pan-mode").getAttribute("aria-pressed"),"true");await page.locator("#select-mode").click();


  await select("vf-body");const pathBefore=await page.locator("#stage #vf-body").getAttribute("d");
  await page.locator("#deform-kind").selectOption("bulge");await page.locator("#deform-apply").click();
  assert.notEqual(await page.locator("#stage #vf-body").getAttribute("d"),pathBefore);
  await page.locator("#undo").click();assert.equal(await page.locator("#stage #vf-body").getAttribute("d"),pathBefore);
  await select("vf-body");await tab("color");await page.locator("#ramp-base").fill("#18aacc");await page.locator("#ramp-apply").click();assert.match(await page.locator("#stage #vf-body").getAttribute("fill"),/^url\(#vf-/);
  await page.locator("#undo").click();await tab("export");await page.locator("#resolution").selectOption("1500");
  await page.locator("#export-psd").click();await page.waitForFunction(()=>document.getElementById("status").textContent.includes("Layered PSD prepared"),{},{timeout:30000});
  await page.route("**/api/library",async route=>{const b=route.request().postDataJSON();if(b.action==="list")await route.fulfill({json:{projects:[],references:[]}});else await route.fulfill({status:400,json:{error:"Unexpected mock action"}});});
  await tab("shared");await page.locator("#shared-refresh").click();await page.waitForFunction(()=>document.getElementById("shared-status").textContent.includes("0 shared projects"));

  await page.screenshot({path:join(here,"artifacts",name+".png"),fullPage:true});assert.deepEqual(errors,[]);
  console.log("PASS "+name);
 }finally{await context.close();await browser.close();}
}
try{await run(chromium,"iPad Mini","ipad-chromium");await run(webkit,"iPhone 13","iphone-webkit");}finally{server.close();}
