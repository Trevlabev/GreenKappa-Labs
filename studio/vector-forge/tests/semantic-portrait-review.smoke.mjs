import assert from "node:assert/strict";
import {chromium} from "playwright";
import {readFile,writeFile} from "node:fs/promises";
const browser=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox"]});
try{
 const page=await browser.newPage({viewport:{width:1366,height:900}});
 await page.route("**/api/**",r=>r.fulfill({status:503,json:{error:"Offline fixture"}}));
 await page.goto("http://127.0.0.1:8765/index.html?experience=0");
 const at=s=>page.locator(s);
 await at("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 const raw=await readFile(new URL("fixtures/beta-portrait-structure.svg",import.meta.url),"utf8");
 // Isolated actual SVG/DOM/rendering; no annotations passed to the predictor.
 const result=await page.evaluate(async raw=>{
  const {measureSemanticSources,proposeSemanticGroups}=await import("./transform-tools.mjs");
  const {prepareReview}=await import("./semantic-context-review.mjs");
  const host=document.createElement("div");const root=document.importNode(new DOMParser().parseFromString(raw,"image/svg+xml").documentElement,true);host.style.cssText="position:fixed;left:15px;top:15px;width:350px;height:400px;z-index:100000;background:#fff";root.style.width="350px";root.style.height="400px";host.append(root);document.body.append(host);
  const elements=[...root.querySelectorAll('[id^="vf-"]')],before=root.outerHTML,r=measureSemanticSources(root,elements,new Map()).records;
  const incumbent=proposeSemanticGroups(r,{method:"complete-link"}),review=prepareReview(r,root,elements,{revision:"portrait-structure"}),base=review.inspect();
  const selected=base.review?review.choose({anchor:base.review.anchor,interpretation:"background"},{root,records:r,elements,revision:"portrait-structure"}):null;
  const visual=await new Promise(ok=>{requestAnimationFrame(()=>ok(host.getBoundingClientRect().width))});
  return {incumbent,base,selected,visual,sourceUnchanged:before===root.outerHTML};
 },raw);
 assert.equal(result.visual,350);assert.equal(result.sourceUnchanged,true);
 const critical=[["vf-eye-left","vf-eye-right"],["vf-iris-left","vf-iris-right"],["vf-eye-left","vf-iris-right"]];
 const criticalMerges=r=>critical.filter(([a,b])=>r.proposals.some(p=>p.members.includes(a)&&p.members.includes(b)));
 console.log("Portrait contextual review:",JSON.stringify({default:criticalMerges(result.incumbent),context:criticalMerges(result.base),anchor:result.base.review?.anchor,groups:result.base.proposals.map(p=>p.members)}));
 assert.equal(result.base.review?.anchor,"vf-face","A foreground face shell must trigger the same explicit interpretation as a scene-wide shell.");
 assert.deepEqual(criticalMerges(result.base),[]);
 assert.deepEqual(criticalMerges(result.selected),[]);
 assert.ok(result.selected.proposals.some(p=>p.members.includes("vf-eye-left")&&p.members.includes("vf-iris-left")));
 assert.ok(result.selected.proposals.some(p=>p.members.includes("vf-eye-right")&&p.members.includes("vf-iris-right")));
 const dir=process.env.INKLITH_EVIDENCE_DIR;if(dir){await page.screenshot({path:dir+"/portrait-structure.png",clip:{x:15,y:15,width:350,height:400}});await writeFile(dir+"/portrait-semantic-review.json",JSON.stringify(result,null,2));}
 console.log("Synthetic portrait: independent eye structures preserved, foreground ambiguity explicitly reviewed, original pixels unchanged.");
}finally{await browser.close();}
