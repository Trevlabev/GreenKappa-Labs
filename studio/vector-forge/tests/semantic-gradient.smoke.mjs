import assert from "node:assert/strict";
import {chromium} from "playwright";
import {readFile,writeFile} from "node:fs/promises";
const browser=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox"]});
const registry={version:2,groups:[{id:"soi-left",parentId:null,kind:"other",name:"Left wing",members:["vf-left"]},{id:"soi-right",parentId:null,kind:"other",name:"Right wing",members:["vf-right"]}]};
const fixture='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 120" data-vf-logical-groups=\''+JSON.stringify(registry)+'\'><defs><linearGradient id="vf-wing-gradient" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef0bf"/><stop offset=".5" stop-color="#a0b57a"/><stop offset="1" stop-color="#435533"/></linearGradient></defs><path id="vf-left" data-vf-label="Left wing" data-vf-art-role="base" d="M118 70 Q15 -2 10 45 Q10 105 118 70Z" fill="url(#vf-wing-gradient)"/><path id="vf-right" data-vf-label="Right wing" data-vf-art-role="base" d="M122 70 Q225 -2 230 45 Q230 105 122 70Z" fill="url(#vf-wing-gradient)"/></svg>';
try{
 const page=await browser.newPage({viewport:{width:1366,height:900}}),at=s=>page.locator(s),errors=[];
 page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());await page.route("**/api/**",r=>r.fulfill({json:{}}));
 await page.goto("http://127.0.0.1:8765/index.html?experience=0");await at("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 await at("#import-project").setInputFiles({name:"shared-gradient.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,id:"vf-gradient-fixture",name:"Shared wing study",svg:fixture,effects:{}}))});
 await at("#stage #vf-left").waitFor({state:"attached"});await at('.workspaces button[data-workspace="studio"]').click();await at('.tabs button[data-tab="layers"]').click();await at("#layer-artistic-objects > summary").click();await at("#logical-group").selectOption("soi-left");await at("#logical-edit > summary").click();
 const snapshot=()=>at("#stage svg").evaluate(s=>{const n=s.cloneNode(true);n.querySelectorAll(".vf-selected").forEach(e=>{e.classList.remove("vf-selected");if(!e.getAttribute("class"))e.removeAttribute("class");});return n.outerHTML});
 await page.getByRole("button",{name:"Lock Right wing",exact:true}).click();
 const before=await snapshot();await at("#logical-edit-fill").fill("#4b96d1");await at("#logical-edit-preview").click();await at("#logical-edit-status").filter({hasText:"1 fill would change"}).waitFor();assert.equal(await snapshot(),before);
 if(process.env.INKLITH_EVIDENCE_DIR)await page.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/gradient-recolor-before-after.png"});
 await at("#logical-edit-discard").click();assert.equal(await snapshot(),before);
 await at("#logical-edit-preview").click();await at("#logical-edit-apply").click();
 const after=await snapshot();assert.notEqual(after,before);
 const data=await at("#stage svg").evaluate(async s=>{const {hexToOklch}=await import("/advanced.mjs");const left=s.querySelector("#vf-left"),right=s.querySelector("#vf-right"),id=left.getAttribute("fill").slice(5,-1),fresh=s.querySelector("#"+id),old=s.querySelector("#vf-wing-gradient"),colors=[...fresh.children].map(e=>e.getAttribute("stop-color"));return {colors,lights:colors.map(c=>hexToOklch(c).l),old:[...old.children].map(e=>e.getAttribute("stop-color")),right:right.getAttribute("fill"),left:left.getAttribute("fill"),offsets:[...fresh.children].map(e=>e.getAttribute("offset")),axis:[fresh.getAttribute("x1"),fresh.getAttribute("y1"),fresh.getAttribute("x2"),fresh.getAttribute("y2")],originalGeometry:left.getAttribute("d"),registry:s.getAttribute("data-vf-logical-groups")};});
 assert.equal(data.right,"url(#vf-wing-gradient)");assert.notEqual(data.left,data.right);assert.deepEqual(data.old,["#eef0bf","#a0b57a","#435533"]);assert.equal(data.colors[1],"#4b96d1");assert.ok(data.lights[0]>data.lights[1]&&data.lights[1]>data.lights[2]);assert.deepEqual(data.offsets,["0",".5","1"]);assert.deepEqual(data.axis,["0","0","1","1"]);assert.equal(data.originalGeometry,"M118 70 Q15 -2 10 45 Q10 105 118 70Z");assert.deepEqual(JSON.parse(data.registry),registry);
 await at("#undo").click();assert.equal(await snapshot(),before);await at("#redo").click();assert.equal(await snapshot(),after);
 await at("#save-state").filter({hasText:"Unified local draft saved"}).waitFor({state:"attached"});await page.reload();await at("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});assert.equal(await snapshot(),after);
 // Independent rendered portrait fixture with gradient fills and a rounded corner.
 const raw=await readFile(new URL("fixtures/beta-portrait-structure.svg",import.meta.url),"utf8");
 const review=await page.evaluate(async raw=>{
  const {measureSemanticSources}=await import("/transform-tools.mjs"),{prepareReview}=await import("/semantic-context-review.mjs"),{evidence}=await import("/semantic-context-evidence.mjs");
  const host=document.createElement("div"),root=document.importNode(new DOMParser().parseFromString(raw,"image/svg+xml").documentElement,true);
  host.style.cssText="position:fixed;left:12px;top:12px;width:350px;height:400px;background:white;z-index:100000";root.style.width="350px";root.style.height="400px";host.append(root);document.body.append(host);
  const defs=document.createElementNS(root.namespaceURI,"defs");defs.innerHTML='<linearGradient id="portrait-ramp"><stop offset="0" stop-color="#f1bba0"/><stop offset="1" stop-color="#9c6657"/></linearGradient><linearGradient id="faded-ramp"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#123456"/></linearGradient><linearGradient id="inherited-ramp" href="#portrait-ramp"/>';root.prepend(defs);root.querySelector("#vf-face").setAttribute("fill","url(#portrait-ramp)");
  for(const [id,fill,x] of [["vf-rounded","url(#portrait-ramp)",5],["vf-transparent","url(#faded-ramp)",45],["vf-inherited","url(#inherited-ramp)",85]]){const el=document.createElementNS(root.namespaceURI,"rect");for(const [k,v] of Object.entries({id,fill,x,y:0,width:30,height:30,rx:12}))el.setAttribute(k,v);root.append(el);}
  host.style.visibility="hidden";
  const elements=[...root.querySelectorAll('[id^="vf-"]')],before=root.outerHTML,records=measureSemanticSources(root,elements,new Map()).records,rows=evidence(records,root,elements),round=rows.get("vf-rounded"),probe=prepareReview(records,root,elements,{revision:"gradient-portrait"}).inspect();
  host.style.visibility="visible";
  return {supported:[...rows.keys()],rounded:{corner:round.alpha[0],center:round.alpha[16*32+16],vectorCorner:round.contains(round.b.x+.1,round.b.y+.1)},groups:probe.proposals.map(p=>p.members),anchor:probe.review?.anchor,unchanged:before===root.outerHTML};
 },raw);
 assert.ok(review.supported.includes("vf-face"));assert.ok(review.supported.includes("vf-rounded"));assert.ok(!review.supported.includes("vf-transparent")&&!review.supported.includes("vf-inherited"));assert.deepEqual(review.rounded,{corner:0,center:255,vectorCorner:false});assert.equal(review.anchor,"vf-face");assert.ok(!review.groups.some(g=>g.includes("vf-eye-left")&&g.includes("vf-eye-right")));assert.equal(review.unchanged,true);
 if(process.env.INKLITH_EVIDENCE_DIR){await page.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/gradient-portrait-evidence.png",clip:{x:12,y:12,width:350,height:400}});await writeFile(process.env.INKLITH_EVIDENCE_DIR+"/gradient-review.json",JSON.stringify({data,review},null,2));}
 assert.deepEqual(errors,[]);console.log("Semantic gradient revision: shared paint remains unchanged, native shading/geometry/identity retained, undo/redo/reopen; portrait rounded/opaque mask evidence and transparent/inherited refusal PASS.");
}finally{await browser.close();}
