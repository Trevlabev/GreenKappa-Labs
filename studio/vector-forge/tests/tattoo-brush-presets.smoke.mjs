import {chromium} from "playwright";import assert from "node:assert/strict";
const b=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox"]});
try{
 const p=await b.newPage({viewport:{width:1180,height:820}});await p.route("**/api/**",r=>r.fulfill({json:{}}));await p.goto("http://127.0.0.1:8765/index.html?experience=1");const $=s=>p.locator(s);await $("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 await $("#experience-brush-library > summary").click();await $("#asset-pen-tip option").nth(148).waitFor({state:"attached"});await $(".experience-instrument-choice").first().waitFor({state:"visible"});
 const results=[];for(const id of ["fine-line","bold-line","tapered-ink","whip-shade","soft-shade","pepper","gray-wash","dry-shade"]){
  const prior=await $("#brush-sample").evaluate(c=>c.toDataURL());await $('[data-instrument="'+id+'"]').click();assert.equal(await $("#brush-instrument").inputValue(),id);
  await p.waitForFunction(before=>document.getElementById("brush-sample").toDataURL()!==before,prior,{timeout:5000});const sample=await $("#brush-sample").evaluate(c=>c.toDataURL());const settings=await p.evaluate(()=>Object.fromEntries(["brush-size","brush-opacity","brush-spacing","brush-flow","brush-rotation","brush-scatter"].map(x=>[x,document.getElementById(x).value])));
  assert.equal(await p.getByRole("slider",{name:"Quick size"}).inputValue(),settings["brush-size"]);assert.equal(await p.getByRole("slider",{name:"Quick opacity"}).inputValue(),settings["brush-opacity"]);results.push({id,sample,settings});
 }
 assert.equal(new Set(results.map(x=>x.sample)).size,8);assert.equal(new Set(results.map(x=>JSON.stringify(x.settings))).size,8);
 if(process.env.INKLITH_EVIDENCE_DIR)await p.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/tattoo-brush-instruments-tablet.png"});
 console.log("All 149 raw tips retained; eight distinct starter instruments apply real brush settings and produce distinct rendered samples.");
}finally{await b.close();}
