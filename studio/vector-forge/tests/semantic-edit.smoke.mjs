import {chromium} from "playwright";
import assert from "node:assert/strict";
const browser=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox"]});
const group=JSON.stringify({version:2,groups:[
 {id:"soi-parent",name:"Parent",kind:"other",members:["vf-a","vf-b"],parentId:null},
 {id:"soi-child",name:"Child",kind:"other",members:["vf-c"],parentId:"soi-parent"}
]});
const fixture=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 100" data-vf-logical-groups='${group}'><g transform="translate(12 4) rotate(90) scale(2 3)"><rect id="vf-a" transform="skewX(15)" data-vf-label="A base" data-vf-art-role="base" x="5" y="12" width="35" height="32" fill="#123456"/></g><rect id="vf-b" data-vf-label="B highlight" data-vf-art-role="highlight" x="47" y="12" width="35" height="32" fill="#abcdef" stroke="#883344" stroke-width="2"/><circle id="vf-c" data-vf-label="C child" data-vf-art-role="base" cx="110" cy="32" r="16" fill="#aabbcc"/><rect id="vf-d" data-vf-label="Unrelated" x="120" y="54" width="35" height="29" fill="#456789"/></svg>`;
try{
 // Direct semantic selection in the canvas-first experience, independent of classic editing.
 for(const [name,width,height,touch] of [["desktop",1366,900,false],["tablet",820,1180,true],["tablet-landscape",1180,820,true],["phone",390,844,true]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch}),at=s=>page.locator(s);
  page.on("dialog",d=>d.accept());await page.route("**/api/**",r=>r.fulfill({json:{}}));
  await page.goto((process.env.INKLITH_TEST_ORIGIN||"http://127.0.0.1:8765")+"/index.html?experience=1");
  await at("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
  await at("#import-svg").setInputFiles({name:"semantic.svg",mimeType:"image/svg+xml",buffer:Buffer.from(fixture)});
  await at('#stage [data-vf-label="B highlight"]').waitFor({state:"attached"});
  await at('#experience-mode [data-destination="illustrate"]').click();
  await at("#experience-direct-select-mode").click();
  await at('[data-selection-method="semantic"]').click();
  await at('#stage [data-vf-label="B highlight"]').click();
  assert.match(await at("#selection-count").textContent(),/3 selected · Parent/);
  assert.deepEqual(await at("#stage .vf-selected").evaluateAll(es=>es.map(e=>e.getAttribute("data-vf-label")).sort()),["A base","B highlight","C child"]);
  if(process.env.INKLITH_EVIDENCE_DIR)await page.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/0.86-semantic-"+name+".png"});
  await at("#selection-edit-object").click();assert.equal(await at("#logical-group").inputValue(),"soi-parent");
  await page.close();
 }
 for(const [name,width,height,touch] of [["desktop",1366,900,false],["phone",390,844,true],["tablet",820,1180,true]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch}),errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
  await page.route("**/api/**",r=>r.fulfill({json:{}}));
  const at=s=>page.locator(s),click=s=>at(s).click();
  await page.goto((process.env.INKLITH_TEST_ORIGIN||"http://127.0.0.1:8765")+"/index.html?experience=0");
  await at("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
  await at("#import-svg").setInputFiles({name:"semantic-fill.svg",mimeType:"image/svg+xml",buffer:Buffer.from(fixture)});
  await at('#stage [data-vf-label="Unrelated"]').waitFor({state:"attached"});
  const panel=at('[data-panel="layers"] details.inspector-module').filter({has:at("summary").filter({hasText:"Artistic objects & roles"})});
  async function open(){
   await click('.workspaces button[data-workspace="studio"]');
   if(width<=600)await click('#phone-sheet [data-sheet="split"]');
   else if(touch&&await at("#mobile-controls").getAttribute("aria-expanded")==="false")await click("#mobile-controls");
   await click('.tabs button[data-tab="layers"]');if(width<=600)await click('#phone-sheet [data-sheet="split"]');
   if(!await panel.evaluate(e=>e.open))await panel.locator(":scope > summary").click();
   if(!await at("#logical-edit").evaluate(e=>e.open))await click("#logical-edit > summary");
  }
  await open();await at("#logical-group").selectOption("soi-parent");
  const childRow=page.getByRole("button",{name:"C child",exact:true});
  assert.equal(await childRow.count(),1);await childRow.click();
  await at("#layer-object-quick-status").filter({hasText:"belongs to Child"}).waitFor({state:"visible"});
  await click("#layer-object-quick-open");
  if(width<=600)assert.equal(await at("body").getAttribute("data-phone-sheet"),"controls");
  assert.equal(await at("#logical-group").inputValue(),"soi-child");
  assert.match(await at("#logical-edit-target").textContent(),/Editing: Child/);
  assert.match(await at("#logical-edit-scope-note").textContent(),/^1 component directly/);
  await at("#logical-group").selectOption("soi-parent");
  const svg=()=>at("#stage svg").evaluate(s=>({registry:s.getAttribute("data-vf-logical-groups"),nodes:[...s.querySelectorAll("[data-vf-art-role], [data-vf-label='Unrelated']")].map(e=>{const n=e.cloneNode();n.classList.remove("vf-selected");if(!n.getAttribute("class"))n.removeAttribute("class");const paint=n.getAttribute("fill");n.removeAttribute("fill");return {paint,other:n.outerHTML};})}));
  const before=await svg();
  await at("#logical-edit-role").selectOption("base");await click("#logical-edit-preview");
  await at("#logical-edit-status").filter({hasText:"1 fill would change"}).waitFor({state:"visible"});
  assert.deepEqual(await svg(),before);
  assert.notEqual(await at("#logical-edit-before").getAttribute("src"),await at("#logical-edit-after").getAttribute("src"));
  await at("#logical-edit-after").evaluate(i=>i.decode());
  assert.equal(await at("#logical-edit-apply").textContent(),"Apply 1 fill");
  if(process.env.INKLITH_UI_EVIDENCE){
   await page.screenshot({path:process.env.INKLITH_UI_EVIDENCE+"/"+name+"-edit-review.png"});
  }
  await click("#logical-edit-discard");assert.deepEqual(await svg(),before);
  await at("#logical-edit-scope").selectOption("tree");
  await click("#logical-edit-preview");await at("#logical-edit-status").filter({hasText:"2 fills would change"}).waitFor({state:"visible"});
  await at("#logical-group").selectOption("soi-child");assert.equal(await at("#logical-edit-apply").isDisabled(),true);
  await at("#logical-group").selectOption("soi-parent");
  if(!touch){
   await click("#logical-edit-preview");
   await page.getByRole("button",{name:"Lock A base",exact:true}).click();
   assert.equal(await at("#logical-edit-apply").isDisabled(),true);
   await click("#logical-edit-preview");assert.match(await at("#logical-edit-status").textContent(),/locked or protected/);
   await page.getByRole("button",{name:"Unlock A base",exact:true}).click();
  }
  await click("#logical-edit-preview");await click("#logical-edit-apply");
  const after=await svg();assert.equal(after.registry,before.registry);
  assert.deepEqual(after.nodes.map(n=>n.other),before.nodes.map(n=>n.other));
  assert.deepEqual(after.nodes.map(n=>n.paint),["#527bd5","#abcdef","#527bd5","#456789"]);
  await click("#undo");assert.deepEqual(await svg(),before);await click("#redo");assert.deepEqual(await svg(),after);
  if(!touch){
   await at("#logical-edit-channel").selectOption("stroke");await at("#logical-edit-role").selectOption("highlight");
   await click("#logical-edit-preview");assert.match(await at("#logical-edit-status").textContent(),/1 stroke would change/);
   await click("#logical-edit-apply");
   const region=at('[data-vf-label="B highlight"]');
   assert.equal(await region.getAttribute("stroke"),"#527bd5");assert.equal(await region.getAttribute("stroke-width"),"2");assert.equal(await region.getAttribute("fill"),"#abcdef");
   await click("#undo");assert.deepEqual(await svg(),after);
  }
  await at("#logical-edit-channel").selectOption("move");
  await at("#logical-edit-role").selectOption("base");
  await at("#logical-edit-scope").selectOption("direct");
  await click("#logical-edit-preview");
  assert.match(await at("#logical-edit-status").textContent(),/nonzero offset/);
  await at("#logical-edit-x").fill("12");await at("#logical-edit-y").fill("-8");
  await click("#logical-edit-preview");
  assert.match(await at("#logical-edit-status").textContent(),/1 component would move/);
  assert.deepEqual(await svg(),after);
  await click("#logical-edit-discard");assert.deepEqual(await svg(),after);
  await at("#logical-edit-scope").selectOption("tree");
  await click("#logical-edit-preview");
  assert.match(await at("#logical-edit-status").textContent(),/2 components would move/);
  await at("#logical-edit-after").evaluate(i=>i.decode());
  if(process.env.INKLITH_UI_EVIDENCE)await page.screenshot({path:process.env.INKLITH_UI_EVIDENCE+"/"+name+"-move-review.png"});
  await at("#logical-edit-x").fill("13");
  assert.equal(await at("#logical-edit-apply").isDisabled(),true,"changing the offset invalidates the old proposal");
  await at("#logical-edit-x").fill("12");
  await click("#logical-edit-preview");
  if(!touch){
   await page.getByRole("button",{name:"Lock A base",exact:true}).click();
   assert.equal(await at("#logical-edit-apply").isDisabled(),true);
   await click("#logical-edit-preview");assert.match(await at("#logical-edit-status").textContent(),/locked or protected/);
   assert.deepEqual(await svg(),after);
   await page.getByRole("button",{name:"Unlock A base",exact:true}).click();
   await click("#logical-edit-preview");
  }
  assert.equal(await at("#logical-edit-apply").textContent(),"Move 2 components");
  await click("#logical-edit-apply");
  const moved=await svg();
  assert.equal(moved.registry,after.registry);
  assert.deepEqual(moved.nodes.map(n=>n.paint),after.nodes.map(n=>n.paint));
  assert.equal(await at('#stage [data-vf-label="A base"]').getAttribute("transform"),"matrix(1 0 0 1 -4 -4) skewX(15)");
  assert.equal(await at('#stage [data-vf-label="C child"]').getAttribute("transform"),"matrix(1 0 0 1 12 -8)");
  for(const idx of [1,3])assert.deepEqual(moved.nodes[idx],after.nodes[idx],"unrelated SVG serialization stays exact");
  assert.deepEqual(
   moved.nodes.map(n=>n.other.replace(/matrix\(1 0 0 1 (?:-4 -4|12 -8)\) | transform="matrix\(1 0 0 1 12 -8\)"/g,"")),
   after.nodes.map(n=>n.other),"only selected transform attributes changed"
  );
  await click("#undo");assert.deepEqual(await svg(),after);
  await click("#redo");assert.deepEqual(await svg(),moved);
  if(!touch){
   await at("#logical-edit-scope").selectOption("tree");await at("#logical-edit-role").selectOption("base");
   const points=()=>at("#stage svg").evaluate(s=>{const inv=s.getScreenCTM().inverse();return ["A base","B highlight","C child","Unrelated"].map(label=>{const e=s.querySelector('[data-vf-label="'+label+'"]'),b=e.getBBox(),m=inv.multiply(e.getScreenCTM()),pt=s.createSVGPoint();pt.x=b.x+b.width/2;pt.y=b.y+b.height/2;const p=pt.matrixTransform(m);return {x:p.x,y:p.y,transform:e.getAttribute("transform")};});});
   const original=await points();await at("#logical-edit-channel").selectOption("rotate");await at("#logical-edit-angle").fill("35");await click("#logical-edit-preview");await at("#logical-edit-status").filter({hasText:"2 components would rotate"}).waitFor();assert.deepEqual(await svg(),moved);await click("#logical-edit-apply");const rotated=await points();assert.deepEqual(rotated[1],original[1]);assert.deepEqual(rotated[3],original[3]);const distance=q=>Math.hypot(q[0].x-q[2].x,q[0].y-q[2].y);assert.ok(Math.abs(distance(rotated)-distance(original))<.001);
   if(process.env.INKLITH_EVIDENCE_DIR)await page.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/semantic-scoped-rotation.png"});
   await click("#undo");assert.deepEqual(await svg(),moved);
   await at("#logical-edit-channel").selectOption("scale");await at("#logical-edit-scale-x").fill("140");await at("#logical-edit-scale-y").fill("70");await click("#logical-edit-preview");await at("#logical-edit-status").filter({hasText:"2 components would scale"}).waitFor();await click("#logical-edit-apply");const scaled=await points();assert.deepEqual(scaled[1],original[1]);assert.deepEqual(scaled[3],original[3]);assert.ok(Math.abs((scaled[0].x-scaled[2].x)/(original[0].x-original[2].x)-1.4)<.001);assert.ok(Math.abs((scaled[0].y-scaled[2].y)/(original[0].y-original[2].y)-.7)<.001);
   await click("#undo");assert.deepEqual(await svg(),moved);
  }
  await at("#save-state").filter({hasText:"Unified local draft saved"}).waitFor({state:"attached"});
  await page.reload();await at("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
  assert.deepEqual(await svg(),moved);
  await click(".account-menu > summary");await click("#experience-toggle");
  assert.equal(await at("body").evaluate(e=>e.classList.contains("experience")),true);
  if(!await at("#object-list").isVisible())await click("#experience-layers");
  await at('#layer-view-switch [data-layer-view="layers"]').click();
  await page.getByRole("button",{name:"C child",exact:true}).click();
  await click("#layer-object-quick-open");
  assert.equal(await at('[data-panel="layers"]').getAttribute("data-layer-view"),"objects");
  assert.match(await at("#logical-edit-target").textContent(),/Editing: Child/);
  assert.deepEqual(errors,[]);await page.close();console.log(name+" semantic color and move, scope/stale protection, undo and reopen PASS");
 }
}finally{await browser.close();}

await import("./semantic-gradient.smoke.mjs");
