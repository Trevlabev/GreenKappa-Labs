import {chromium} from "playwright";
import assert from "node:assert/strict";
const browser=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 for(const [width,height,experience] of [[1366,900,0],[1366,900,1],[820,1180,1],[1180,820,1],[390,844,1]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:width<600,hasTouch:width<600,...(process.env.INKLITH_VIDEO_DIR&&experience&&width===1366?{recordVideo:{dir:process.env.INKLITH_VIDEO_DIR,size:{width:1280,height:720}}}:{})});const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/api/**",r=>r.fulfill({status:503,json:{error:"Offline fixture"}}));
  await page.goto("http://127.0.0.1:8765/index.html?experience="+experience);
  await page.locator("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
  for(const [query,label,panel,selector] of [
   ["owned ink","Match owned ink","color","#pigment-inventory > summary"],
   ["editable 3d","Build editable 3D geometry","geometry","#procedural-geometry > summary"],
   ["client skin","Sample client skin","body3d","#client-skin-reference > summary"],
   ["structured artwork","Create structured artwork","geometry","#structured-layout-json"],
   ["animate artwork from","Animate artwork from layers","export","#open-motion-assist"],
   ["semantic objects","Edit semantic objects","layers","#logical-edit > summary"]
  ]){
   console.log("route",width,experience,label);
   await page.locator("#studio-menu-open").click();await page.locator("#studio-menu-search").fill(query);
   await page.locator("#studio-menu-dialog").getByRole("button",{name:label,exact:true}).click();
   await page.locator('body[data-active-panel="'+panel+'"]').waitFor({state:"attached"});
   const target=page.locator(selector);await target.waitFor({state:"visible"});
   let focused=false;for(let i=0;i<20;i++){focused=await target.evaluate(e=>document.activeElement===e);if(focused)break;await page.waitForTimeout(100);}
   assert.ok(focused,selector+" should receive focus");
  }
  if(experience){
   // Artist-intent guide opens the same canonical control without applying edits.
   await page.locator("#studio-menu-open").click();
   await page.locator("#studio-guide-cards [data-guide=image-3d]").click();
   await page.locator("#studio-guide-steps").getByRole("button",{name:"Choose an isolated image",exact:true}).click();
   await page.locator("#procedural-image-workflow").waitFor({state:"visible"});
   assert.equal(await page.locator("#procedural-geometry-family").inputValue(),"linked-assembly");
   assert.equal(await page.locator("#studio-menu-dialog").isVisible(),false);
   await page.locator("#studio-guide-current").filter({hasText:"1 / 5"}).waitFor({state:"visible"});await page.locator("#studio-guide-next").click();await page.locator("#procedural-image-discover").waitFor({state:"visible"});await page.locator("#studio-guide-current").filter({hasText:"2 / 5"}).waitFor({state:"visible"});await page.locator("#studio-guide-exit").click();

   await page.locator("#studio-menu-open").click();await page.locator("#studio-guide-cards [data-guide=ink]").click();
   await page.locator("#studio-guide-steps").getByRole("button",{name:"Review artwork colors",exact:true}).click();await page.locator("#pigment-match-artwork").waitFor({state:"visible"});
   if(process.env.INKLITH_EVIDENCE_DIR)await page.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/guided-ink-route-"+width+"x"+height+".png"});await page.locator("#studio-guide-exit").click();
   const $=s=>page.locator(s),strip=$("#experience-mode");
   await strip.waitFor();assert.equal(await strip.locator("button").count(),4);
   for(const b of await strip.locator("button").all()){const box=await b.boundingBox();assert.ok(box&&box.height>=44&&box.width>=44,"primary artist destinations have touch targets");}
   await $('[data-destination="tattoo"]').click();await $("#experience-destination-ink").click();await $("#pigment-inventory > summary").waitFor({state:"visible"});if(process.env.INKLITH_EVIDENCE_DIR)await page.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/ink-workflow-hub-"+width+"x"+height+".png"});await $('[data-pigment-shortcut="pigment-chart-file"]').click();await $("#pigment-chart-file").waitFor({state:"visible"});assert.equal(await $("body").getAttribute("data-active-panel"),"color");
   if(process.env.INKLITH_EVIDENCE_DIR)await page.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/accessible-ink-"+width+"x"+height+".png"});
   await $('[data-destination="illustrate"]').click();await $("#experience-destination-geometry").click();if(!await $("#geometry-other-workflows").evaluate(e=>e.open))await $("#geometry-other-workflows > summary").click();await $('[data-geometry-shortcut="procedural-image-workflow"]').waitFor({state:"visible"});if(process.env.INKLITH_EVIDENCE_DIR)await page.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/3d-workflow-hub-"+width+"x"+height+".png"});if(!await $("#geometry-other-workflows").evaluate(e=>e.open))await $("#geometry-other-workflows > summary").click();await $('[data-geometry-shortcut="procedural-image-workflow"]').click();await $("#procedural-image-discover").waitFor({state:"visible"});assert.equal(await $("#procedural-geometry-family").inputValue(),"linked-assembly");assert.equal(await $("body").getAttribute("data-active-panel"),"geometry");
   if(process.env.INKLITH_EVIDENCE_DIR)await page.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/accessible-image-to-3d-"+width+"x"+height+".png"});
   await $ ('[data-destination="tattoo"]').click();await $('body[data-active-panel="body3d"]').waitFor({state:"attached"});await $('[data-destination="illustrate"]').click();await $("#experience-destination-geometry").click();await $("#geometry-feature-guide").waitFor({state:"visible"});
   if(width===1366){const open=page.waitForEvent("popup",{timeout:45000});await $ ('[data-destination="motion"]').click();const m=await open;await m.locator("#motion-project-status").filter({hasText:/Save Motion here|Recovered saved Motion/}).waitFor({state:"attached",timeout:45000});await m.locator("#studio-menu-open").click();await m.locator("#studio-menu-search").fill("3d motion studies");await m.locator("#studio-menu-dialog").getByRole("button",{name:"3D motion studies",exact:true}).click();await m.locator("#motion-geometry-dialog").waitFor();await m.close();}
   await page.locator("#studio-menu-open").click();await page.locator("#studio-menu-search").fill("semantic objects");await page.locator("#studio-menu-dialog").getByRole("button",{name:"Edit semantic objects",exact:true}).click();
  }
  if(experience&&width===1366){
   const $=s=>page.locator(s),before=await $("#stage svg").evaluate(e=>e.outerHTML);
   await $("#experience-edit > summary").click();await $("#experience-create-shortcut").click();
   await $(".ik-subject-choices [data-value=vessel]").click();assert.equal(await $("#creative-subject").inputValue(),"vessel");
   await $(".ik-palette-choices [data-value=nocturne]").click();assert.equal(await $("#creative-palette").inputValue(),"nocturne");
   await $(".ik-treatment-choices [data-value=directional]").click();assert.equal(await $("#creative-finish").inputValue(),"directional");
   await page.getByRole("button",{name:"Light from upper right",exact:true}).click();assert.equal(await $("#creative-light").inputValue(),"135");assert.equal(await page.getByRole("button",{name:"Light from upper right",exact:true}).getAttribute("aria-pressed"),"true");
   assert.equal(await $(".ik-subject-choices [data-value=vessel]").getAttribute("aria-pressed"),"true");
   assert.equal(await $("#stage svg").evaluate(e=>e.outerHTML),before);
   if(process.env.INKLITH_EVIDENCE_DIR){await $(".ik-subject-choices").scrollIntoViewIfNeeded();await page.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/composition-visual-picker.png"});}
   await $("#creative-preview").click();await $("#review-board").waitFor();
   if(process.env.INKLITH_EVIDENCE_DIR)await page.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/composition-review.png"});
   assert.equal(await $("#stage svg").evaluate(e=>e.outerHTML),before);
   await $("#review-apply").click();await $("#review-board").waitFor({state:"hidden"});
   await $('#stage [data-vf-label="Vessel silhouette"]').waitFor({state:"attached"});
   const design=await $("#stage svg").evaluate(e=>e.outerHTML);
   await $("#experience-destination-geometry").click();if(!await $("#geometry-method-options").evaluate(e=>e.open))await $("#geometry-method-options > summary").click();await $("#geometry-quick-convert").click();await $("#geometry-large-preview").waitFor({state:"visible",timeout:60000});
   assert.equal(await $("#stage svg").evaluate(e=>e.outerHTML),design);
   assert.ok(await $("#geometry-edit-part option").count()>0);
   const pending=page.waitForEvent("download");if(!await $(".geometry-export-options").evaluate(e=>e.open))await $(".geometry-export-options > summary").click();await $("#geometry-large-download").click();const download=await pending;assert.match(download.suggestedFilename(),/\.glb$/);
   await $("#geometry-large-save").click();await $("#geometry-large-quick-status").filter({hasText:"Editable study saved"}).waitFor();await $("#geometry-large-edit").click();await $("#geometry-large-preview").waitFor({state:"hidden"});
   if(process.env.INKLITH_EVIDENCE_DIR)await page.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/design-to-3d-editable.png"});
   await $("#experience-edit > summary").click();await page.getByRole("button",{name:"Color & ink library",exact:true}).click();
   await $("#pigment-import").setInputFiles({name:"synthetic-palette.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,inks:[{brand:"Fixture",name:"Forest",hex:"#557a60",owned:true},{brand:"Fixture",name:"Ochre",hex:"#d5ad64",owned:false}]}))});
   await $("#pigment-status").filter({hasText:"1 owned of 298"}).waitFor();await page.getByRole("searchbox",{name:"Search pigment library"}).fill("Fixture");await $(".ik-pigment-card").first().waitFor();
   await $("#pigment-library-owned").check();assert.equal(await $(".ik-pigment-card").count(),1);await $("#pigment-library-owned").uncheck();assert.equal(await $(".ik-pigment-card").count(),2);
   await page.getByRole("searchbox",{name:"Search pigment library"}).fill("forest");await $('.ik-pigment-card').filter({hasText:"Fixture"}).waitFor();
   const fixtureCard=$(".ik-pigment-card").filter({hasText:"Fixture"});await fixtureCard.click();assert.equal(await fixtureCard.getAttribute("aria-pressed"),"true");
   assert.match(await $("#pigment-select option:checked").textContent(),/Forest/);
   if(process.env.INKLITH_EVIDENCE_DIR)await page.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/pigment-visual-picker.png"});
   console.log("Visual composition choices, apply-only mutation and searchable owned pigment card PASS");
   page.on("dialog",d=>d.accept());
   const opaque='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><path id="vf-paper" fill="#ffffff" d="M0 0H200V200H0Z"/><path id="vf-leaf" fill="#447755" d="M100 15 Q170 50 145 130 Q100 185 55 130 Q30 50 100 15Z"/></svg>';
   await $("#import-project").setInputFiles({name:"opaque-design.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,id:"vf-opaque-3d",name:"Opaque design",svg:opaque,effects:{}}))});await $("#stage #vf-leaf").waitFor({state:"attached"});
   const flatSource=await $("#stage svg").evaluate(e=>e.outerHTML);await $('[data-destination="illustrate"]').click();await $("#experience-destination-geometry").click();if(!await $("#geometry-method-options").evaluate(e=>e.open))await $("#geometry-method-options > summary").click();await $("#geometry-quick-convert").click();await $("#geometry-large-preview").waitFor({state:"visible",timeout:60000});assert.match(await $("#geometry-large-quick-status").textContent(),/flat edge background was isolated in the preview only/);assert.equal(await $("#stage svg").evaluate(e=>e.outerHTML),flatSource);
   await $("#geometry-large-close").click();await $("#geometry-large-preview").waitFor({state:"hidden"});
   console.log("Direct 3D: flat background preview isolation, original artwork unchanged PASS");
  }
  assert.deepEqual(errors,[]);await page.close();console.log(width,experience,"global tools route to actual controls with focus PASS");
 }
}finally{await browser.close();}
