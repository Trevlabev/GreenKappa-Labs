import {chromium} from "playwright";
import assert from "node:assert/strict";

const browser=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox"]});
const svg='<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 160 100"><rect width="160" height="100" fill="#222233" data-vf-label="Backdrop"/><circle cx="36" cy="50" r="27" fill="#77aa88" data-vf-label="Left base"/><circle cx="124" cy="50" r="27" fill="#eeaa66" data-vf-label="Right base"/><circle cx="36" cy="50" r="9" fill="#7788bb" data-vf-label="Left mark"/><circle cx="124" cy="50" r="9" fill="#eeeeee" data-vf-label="Right mark"/></svg>';
try{
 for(const [label,width,height,touch] of [["desktop",1366,900,false],["phone",390,844,true],["tablet",820,1180,true]]){
  const context=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch});
  const page=await context.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
  await page.route("**/api/**",r=>r.fulfill({json:{}}));
  await page.goto("http://127.0.0.1:8765/index.html?experience=0");
  const at=s=>page.locator(s),click=s=>at(s).click(),panel=at('[data-panel="layers"] details.inspector-module').filter({has:at("summary").filter({hasText:"Artistic objects & roles"})});
  await at("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
  await at("#import-svg").setInputFiles({name:"context-review.svg",mimeType:"image/svg+xml",buffer:Buffer.from(svg)});
  await at('#stage [data-vf-label="Right mark"]').waitFor({state:"attached"});
  const open=async()=>{
   await click('.workspaces button[data-workspace="studio"]');
   if(width<=600)await click('#phone-sheet [data-sheet="split"]');
   else if(touch&&await at("#mobile-controls").getAttribute("aria-expanded")==="false")await click("#mobile-controls");
   await click('.tabs button[data-tab="layers"]');
   if(width<=600)await click('#phone-sheet [data-sheet="split"]');
   if(!await panel.evaluate(e=>e.open))await panel.locator(":scope > summary").click();
  };
  await open();
  const state=()=>at("#stage svg").evaluate(s=>{const n=s.cloneNode(true),groups=JSON.parse(n.getAttribute("data-vf-logical-groups")??'{"groups":[]}').groups;n.removeAttribute("data-vf-logical-groups");n.querySelectorAll(".vf-selected").forEach(e=>{e.classList.remove("vf-selected");if(!e.className.baseVal)e.removeAttribute("class");});return {groups,art:n.outerHTML};});
  const settings=at("details.account-menu > summary");
  if(!touch){
   assert.equal(await page.evaluate(()=>window.isSecureContext),true);
   await settings.click();await click("#studio-diagnostics > summary");
   assert.equal(await at("#diagnostics-export").isDisabled(),true);
   await click("#diagnostics-start");assert.equal(await at("#diagnostics-export").isEnabled(),true);
   await settings.click();
  }
  const before=await state(),method=at("#logical-proposal-method"),choose=at("#logical-context-choice"),cards=at("#logical-proposals fieldset"),apply=at("#logical-proposal-apply");
  const approve=()=>cards.first().getByRole("checkbox",{name:"Accept candidate",exact:true}).check();
  const shellId=await at('#stage [data-vf-label="Backdrop"]').getAttribute("id");
  assert.equal(await method.inputValue(),"complete-link");
  await method.selectOption("context-review");assert.equal(await at("#logical-proposal-threshold").isDisabled(),true);
  await click("#logical-propose");assert.equal(await choose.count(),1,await at("#logical-proposal-status").textContent());
  assert.equal(await cards.count(),0);assert.equal(await apply.isDisabled(),true);assert.deepEqual(await state(),before);
  await choose.selectOption("background");assert.equal(await cards.count(),2);
  assert.equal(await cards.locator('input[data-source-id="'+shellId+'"]').count(),0);
  await approve();assert.equal(await apply.isEnabled(),true);
  await choose.selectOption("container");assert.equal(await cards.count(),1);
  assert.equal(await apply.isDisabled(),true);assert.equal(await cards.locator("input[data-source-id]").count(),5);
  assert.deepEqual(await state(),before);
  if(!touch){
   await approve();
   await page.getByRole("button",{name:"Lock Backdrop",exact:true}).click();
   assert.equal(await cards.count(),0);assert.equal(await apply.isDisabled(),true);
   assert.match(await at("#logical-proposal-status").textContent(),/layer locks changed/);
   await click("#logical-propose");assert.equal(await choose.count(),0);
   assert.equal(await cards.locator('input[data-source-id="'+shellId+'"]').count(),0);
   await page.getByRole("button",{name:"Unlock Backdrop",exact:true}).click();
   await click("#logical-propose");await choose.selectOption("container");
  }
  await cards.getByLabel("Candidate 1 name",{exact:true}).fill("Artist-reviewed assembly");
  await approve();
  const member=cards.locator('input[data-source-id="'+shellId+'"]');
  await member.uncheck();assert.equal(await apply.isEnabled(),true);assert.deepEqual(await state(),before);
  await member.check();await click("#logical-proposal-apply");
  const accepted=await state();assert.equal(accepted.groups.length,1);assert.equal(accepted.groups[0].members.length,5);assert.equal(accepted.groups[0].name,"Artist-reviewed assembly");assert.equal(accepted.art,before.art);
  await click("#undo");assert.deepEqual(await state(),before);
  await click("#redo");assert.deepEqual(await state(),accepted);
  if(!touch){
   await settings.click();
   const pending=page.waitForEvent("download");await click("#diagnostics-export");
   const downloaded=await pending,stream=await downloaded.createReadStream(),parts=[];
   for await(const part of stream)parts.push(part);
   const text=Buffer.concat(parts).toString("utf8"),report=JSON.parse(text);
   assert.equal(downloaded.suggestedFilename(),"INKLITH-local-diagnostics.json");
   assert.equal(await page.evaluate(async raw=>(await import("/diagnostic-core.mjs")).verifyDiagnosticBundle(raw),text),true);
   assert.equal(await page.evaluate(async raw=>(await import("/diagnostic-core.mjs")).verifyDiagnosticBundle(raw),text.replace("sourceCount","privateCount")),false);
   assert.equal(report.payload.manifest.sourceAttachments,false);
   assert.ok(report.payload.events.some(e=>e.function==="semantic.context-review"&&e.metrics.alternativeCount===2));
   assert.ok(report.payload.events.some(e=>e.function==="semantic.context-choice"&&e.metrics.chosenContainer===1));
   assert.doesNotMatch(text,/Artist-reviewed assembly|Backdrop|Right mark|#eee|<svg|http|prompt/i);
   await click("#diagnostics-stop");assert.equal(await at("#diagnostics-export").isDisabled(),true);
   await settings.click();assert.deepEqual(await state(),accepted);
   console.log("secure browser report, independent digest, tamper rejection and privacy PASS");
  }
  await at("#save-state").filter({hasText:"Unified local draft saved"}).waitFor({state:"attached"});
  await page.reload();await at("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
  assert.deepEqual(await state(),accepted);
  await open();await method.selectOption("context-review");await click("#logical-propose");assert.equal(await choose.count(),0);assert.equal(await cards.count(),0);assert.match(await at("#logical-proposal-status").textContent(),/5 existing members protected/);
  assert.deepEqual(await state(),accepted);assert.deepEqual(errors,[]);
  console.log(label+" context choice, explicit approval, exact source, undo/redo and reopen PASS");
  await context.close();
 }
}finally{await browser.close();}
