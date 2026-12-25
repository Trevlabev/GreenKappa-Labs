import {chromium} from "playwright";
import assert from "node:assert/strict";
import {verifyDocumentAtomicity} from "./document-atomicity-browser.mjs";
import {verifyIndependentCopy} from "./independent-copy-browser.mjs";
import {verifySemanticSyntheticBenchmark} from "./semantic-synthetic-browser.mjs";
import {verifySemanticFill} from "./semantic-fill-browser.mjs";
const browser=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox"]});
try{
 for(const [width,height] of [[1366,900],[820,1180],[390,844],[320,568],[844,390]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<=900});
  const page=await context.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/api/**",r=>r.fulfill({status:200,contentType:"application/json",body:'{}'}));
  // Capture only the local SVG preview Blob in the test harness; no CSP changes or network fetch.
  if(width===1366)await page.addInitScript(()=>{const create=URL.createObjectURL.bind(URL),revoke=URL.revokeObjectURL.bind(URL),blobs=new Map();window.__testPreviewBlobs=blobs;URL.createObjectURL=blob=>{const url=create(blob);if(blob.type==="image/svg+xml")blobs.set(url,blob);return url;};URL.revokeObjectURL=url=>{blobs.delete(url);return revoke(url);};});
  await page.goto("http://127.0.0.1:8765/index.html");
  await page.locator("body.experience").waitFor();await page.locator("#stage svg").waitFor();
  if(width===1366){await verifyDocumentAtomicity(page);await verifySemanticSyntheticBenchmark(page);await verifySemanticFill(page);}
  assert.equal(await page.locator(".workspaces").isVisible(),false);
  assert.equal(await page.locator("#studio-inspector").isVisible(),false);
  const canvas=await page.locator("#viewport").boundingBox();
  assert.ok(canvas&&canvas.height>height*.5,width+" canvas height "+canvas?.height);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  const open=async id=>page.locator("#"+id+" > summary").click();
  await open("experience-view");assert.ok(await page.locator("#experience-actions-project").isVisible());await page.locator('[data-actions-category="canvas"]').click();assert.ok(await page.locator("#experience-actions-canvas").isVisible());assert.equal(await page.locator("#experience-actions-project").isVisible(),false);await page.locator('[data-actions-category="preferences"]').click();assert.ok(await page.getByRole("combobox",{name:"Illustrate interface theme"}).isVisible());await page.locator('[data-actions-category="help"]').click();assert.ok(await page.locator("#experience-actions-help").isVisible());await page.locator('[data-actions-category="project"]').click();await page.getByRole("button",{name:"Name / rename project"}).click();
  await page.locator("#project-rename-input").fill("ICE named project");
  await page.locator("#project-rename-form button[type=submit]").click();
  await page.locator("#save-state").filter({hasText:"Unified project saved to this device"}).waitFor({state:"attached"});
  assert.equal(await page.locator("#project-heading").textContent(),"ICE named project");
  await open("experience-tools");await page.locator('[data-command="draw-mode"]').click();
  assert.equal(await page.locator("#draw-mode").getAttribute("aria-pressed"),"true");
  const size=page.locator('#experience-paint-rail input[aria-label="Quick size"]');await size.fill("20");assert.equal(await page.locator("#pen-width").inputValue(),"20");
  await page.keyboard.press("Escape");
  const direct=page.locator("#experience-art-tools");assert.ok(await direct.isVisible(),"direct Illustrate tools");assert.equal(await page.locator("#experience-direct-draw-mode").getAttribute("aria-pressed"),"true");
  const rail=page.locator("#experience-paint-rail");assert.ok(await rail.isVisible());
  await rail.locator('input[aria-label="Quick size"]').fill("28");assert.equal(await page.locator("#pen-width").inputValue(),"28");
  await open("experience-ink");const colorBox=await page.locator("#experience-ink .experience-pop").boundingBox();assert.ok(colorBox&&colorBox.x>=0&&colorBox.x+colorBox.width<=width+1&&colorBox.y>=0&&colorBox.y+colorBox.height<=height+1,"ink popup must stay within viewport");await page.locator('[aria-label="Ink #32b9af"]').click();assert.equal(await page.locator("#pen-color").inputValue(),"#32b9af");await page.getByRole("textbox",{name:"Ink HEX value"}).fill("#123456");await page.getByRole("textbox",{name:"Ink HEX value"}).press("Tab");assert.equal(await page.locator("#pen-color").inputValue(),"#123456");assert.equal(await page.getByRole("spinbutton",{name:"Ink Red"}).inputValue(),"18");await page.getByRole("button",{name:"Previous color",exact:true}).click();assert.equal(await page.locator("#pen-color").inputValue(),"#32b9af");await page.getByRole("textbox",{name:"Ink HEX value"}).fill("#ff0000");await page.getByRole("textbox",{name:"Ink HEX value"}).press("Tab");const wheel=page.locator(".experience-hue-wheel");await wheel.scrollIntoViewIfNeeded();const wheelBounds=await wheel.boundingBox();assert.ok(wheelBounds&&wheelBounds.width>100,"circular hue selector");await wheel.click({position:{x:wheelBounds.width*.92,y:wheelBounds.height*.5}});assert.equal(await page.locator("#pen-color").inputValue(),"#80ff00");assert.equal(await page.getByRole("textbox",{name:"Ink HEX value"}).inputValue(),"#80ff00");assert.equal(await page.getByRole("spinbutton",{name:"Ink Green"}).inputValue(),"255");await page.getByRole("button",{name:"Previous color",exact:true}).click();assert.equal(await page.locator("#pen-color").inputValue(),"#ff0000");if(width>600){const handle=page.getByRole("button",{name:"Move color panel with arrow keys"});await handle.press("ArrowLeft");const moved=await page.locator("#experience-ink .experience-pop").boundingBox();assert.ok(moved.x>=0&&moved.x+moved.width<=width+1);await page.getByRole("button",{name:"Reset panel position"}).click();}
  await page.keyboard.press("Escape");
  await open("experience-tools");await page.locator('[data-command="brush-mode"]').click();
  assert.ok(await rail.locator('input[aria-label="Quick opacity"]').isVisible());
  await rail.locator('input[aria-label="Quick opacity"]').fill("62");assert.equal(await page.locator("#brush-opacity").inputValue(),"62");
  await open("experience-brush-library");assert.equal(await page.locator(".experience-instrument-choice[data-instrument]").count(),8);assert.ok(await page.locator("#experience-smooth-ink").isVisible(),"continuous vector ink is a distinct available instrument");await page.locator("#experience-raw-brush-tips > summary").click();assert.ok(await page.locator("#experience-brush-library #asset-pen-tip").isVisible());assert.ok(await page.locator("#experience-brush-library #brush-sample").isVisible());
  const search=page.getByRole("searchbox",{name:"Search brushes"}),category=page.getByRole("combobox",{name:"Brush category"});
  await page.locator("#asset-pen-tip option").nth(148).waitFor({state:"attached"});
  assert.match(await page.locator("#experience-brush-total").textContent(),/149 available brushes/);
  await category.selectOption("Core tips (experimental)");await search.fill("expressive inking 15");const core=page.getByRole("button",{name:/Select Core · expressive inking 15/});assert.equal(await core.count(),1);await core.locator('canvas[data-preview="ready"]').waitFor({state:"attached"});await core.click();assert.match(await page.locator("#asset-pen-tip").inputValue(),/^core-/);await category.selectOption("All tips");
  await search.fill("Round ink");const round=page.getByRole("button",{name:"Select Round ink",exact:true});assert.equal(await round.count(),1);
  await round.locator('canvas[data-preview="ready"]').waitFor({state:"attached"});await round.click();assert.equal(await page.locator("#asset-pen-tip").inputValue(),"");
  await page.getByRole("button",{name:"Favorite Round ink",exact:true}).click();await category.selectOption("Favorites");assert.equal(await round.count(),1);
  await page.getByRole("button",{name:"Remove favorite Round ink",exact:true}).click();assert.equal(await round.count(),0);await category.selectOption("All tips");await search.fill("no matching brush ICE");assert.equal(await page.locator(".experience-brush-pick").count(),0);await search.fill("");assert.equal(await page.locator(".experience-brush-pick").count(),149);
  await page.keyboard.press("Escape");await page.locator('[data-panel="brush"] #asset-pen-tip').waitFor({state:"attached"});
  await page.locator("#experience-direct-select-mode").click();
  assert.equal(await rail.isVisible(),false);assert.equal(await rail.locator('input[aria-label="Quick size"]').isVisible(),false);assert.ok(await page.locator("#undo").isVisible());assert.equal(await page.locator("#experience-direct-select-mode").getAttribute("aria-pressed"),"true");
  await open("experience-ink");assert.equal(await page.locator("#select-mode").getAttribute("aria-pressed"),"true","colors do not activate paint");await page.getByRole("textbox",{name:"Ink HEX value"}).fill("#654321");await page.getByRole("textbox",{name:"Ink HEX value"}).press("Tab");assert.equal(await page.locator("#select-mode").getAttribute("aria-pressed"),"true");assert.equal(await page.locator("#brush-color").inputValue(),"#654321");await page.keyboard.press("Escape");
  await open("experience-brush-library");assert.equal(await page.locator("#brush-mode").getAttribute("aria-pressed"),"true");assert.notEqual(await page.locator("#experience-brush-library").getAttribute("open"),null,"first tap opens library and activates brush");assert.ok(await page.locator(".experience-instrument-choice").first().isVisible());await page.keyboard.press("Escape");await page.locator("#experience-direct-select-mode").click();
  await page.keyboard.press("q");await page.locator("#experience-shortcuts[open]").waitFor({state:"visible"});
  await page.locator("#experience-shortcuts .experience-shortcut-config summary").click();
  await page.locator('[aria-label="Shortcut slot 1"]').selectOption("shape");
  // IKX-04: opening or cancelling the chooser is view-only; each choice is one command.
  const shapeDialog=page.getByRole("dialog",{name:"Add shape",exact:true});
  const sourceWithoutUI=()=>page.locator("#stage svg").evaluate(el=>{const copy=el.cloneNode(true);copy.querySelectorAll("[data-vf-transform-overlay],[data-vf-node-overlay]").forEach(n=>n.remove());copy.querySelectorAll(".vf-selected").forEach(n=>{n.classList.remove("vf-selected");if(!n.getAttribute("class"))n.removeAttribute("class");});return copy.outerHTML;});
  const shapeSource=await sourceWithoutUI(),shapeCount=await page.locator("#object-list .object-row").count();
  await page.locator('#experience-shortcuts [data-slot="1"]').click();await shapeDialog.waitFor({state:"visible"});assert.equal(await sourceWithoutUI(),shapeSource,"opening chooser is view-only");
  const shapeBounds=await shapeDialog.boundingBox();assert.ok(shapeBounds&&shapeBounds.x>=0&&shapeBounds.y>=0&&shapeBounds.x+shapeBounds.width<=width+1&&shapeBounds.y+shapeBounds.height<=height+1,"shape chooser fits viewport");
  await page.keyboard.press("d");assert.equal(await page.locator("#select-mode").getAttribute("aria-pressed"),"true","modal owns keyboard input");
  await page.keyboard.press("Escape");await shapeDialog.waitFor({state:"hidden"});assert.equal(await sourceWithoutUI(),shapeSource,"Escape leaves artwork unchanged");
  await page.evaluate(()=>document.getElementById("add-shape").click());await shapeDialog.getByRole("button",{name:"Cancel",exact:true}).click();assert.equal(await sourceWithoutUI(),shapeSource,"Cancel leaves artwork unchanged");
  if(width===1366){for(const [name,tag] of [["Circle","circle"],["Rectangle","rect"],["Triangle","polygon"]]){
   await page.evaluate(()=>document.getElementById("add-shape").click());await shapeDialog.getByRole("button",{name,exact:true}).click();assert.equal(await page.locator("#object-list .object-row").count(),shapeCount+1);
   const added=await page.locator("#regions").inputValue();assert.match(added,/^vf-/);assert.equal(await page.locator('#stage [id="'+added+'"]').evaluate(el=>el.localName),tag);
   await page.evaluate(()=>document.getElementById("undo").click());assert.equal(await sourceWithoutUI(),shapeSource,"one undo restores pre-insertion source");
   await page.evaluate(()=>document.getElementById("redo").click());assert.equal(await page.locator('#stage [id="'+added+'"]').count(),1,"redo retains identity");await page.evaluate(()=>document.getElementById("undo").click());
  }}
  await page.evaluate(()=>document.getElementById("add-shape").click());await shapeDialog.getByRole("button",{name:"Ellipse",exact:true}).click();assert.equal(await page.locator("#object-list .object-row").count(),shapeCount+1);
  assert.ok(await page.locator("#selection-bar").isVisible());
  // IKX-11: Selection uses the same reserved layout as Transform; verify real viewport bounds.
  // Poll in Node, not Playwright's in-page string predicate loop: retain the production CSP.
  const waitDock=async(palette,withInspector=false)=>{
   const until=Date.now()+5000;let measured;
   do{
    measured=await page.evaluate(({palette,withInspector})=>{
     const bounds=id=>document.getElementById(id).getBoundingClientRect().toJSON();
     const vp=bounds("viewport"),bar=bounds(palette),rail=bounds("experience-paint-rail"),inspector=bounds("studio-inspector"),workspace=document.querySelector(".workspace").getBoundingClientRect().toJSON();
     const overlap=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
     const docked=!withInspector||(workspace.width>40&&inspector.width>0&&workspace.right<=inspector.left+1);
     return {ok:vp.width>40&&vp.height>40&&!overlap(vp,bar)&&!overlap(vp,rail)&&docked,vp,bar,rail,inspector,workspace,bodyClass:document.body.className,panel:document.body.dataset.activePanel,mainColumns:getComputedStyle(document.querySelector("main")).gridTemplateColumns,inspectorPosition:getComputedStyle(document.getElementById("studio-inspector")).position};
    },{palette,withInspector});
    if(measured.ok)return;
    await page.waitForTimeout(50);
   }while(Date.now()<until);
   assert.fail("Canvas docking "+width+"x"+height+" "+palette+" "+JSON.stringify(measured));
  };
  const verifySelectionDock=()=>waitDock("selection-bar");
  await verifySelectionDock();
  const selectionSource=await sourceWithoutUI();
  await page.locator("#fit").evaluate(el=>el.click());
  assert.equal(await sourceWithoutUI(),selectionSource,"selection fitting leaves artwork unchanged");
  await page.locator("#selection-all").click();assert.ok(parseInt(await page.locator("#selection-count").textContent())>0);await page.locator("#selection-transform").click();assert.ok(await page.locator("#transform-bar").isVisible());assert.equal(await page.locator("#selection-bar").isVisible(),false);
  // IKX-11: Transform and rail have separate layout tracks; Fit remains a view-only operation.
  const beforeFit=await page.locator("#stage svg").evaluate(el=>{const copy=el.cloneNode(true);copy.querySelectorAll("[data-vf-transform-overlay],[data-vf-node-overlay]").forEach(n=>n.remove());return copy.outerHTML;});
  await page.locator("#fit").evaluate(el=>el.click());
  await waitDock("transform-bar");
  const viewFit=await page.locator("#viewport").evaluate(vp=>{const s=getComputedStyle(vp),f=document.getElementById("paper-frame"),w=vp.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight),h=vp.clientHeight-parseFloat(s.paddingTop)-parseFloat(s.paddingBottom);return {fit:f.offsetWidth<=w+1&&f.offsetHeight<=h+1,positive:f.offsetWidth>1&&f.offsetHeight>1};});
  assert.ok(viewFit.fit&&viewFit.positive,"unrotated 100% artwork fits the reserved viewport at "+width+"x"+height);
  assert.equal(await page.locator("#stage svg").evaluate(el=>{const copy=el.cloneNode(true);copy.querySelectorAll("[data-vf-transform-overlay],[data-vf-node-overlay]").forEach(n=>n.remove());return copy.outerHTML;}),beforeFit,"Fit leaves source geometry untouched");
  await page.locator("#transform-uniform").click();assert.equal(await page.locator("#transform-lock").isChecked(),true);await page.locator("#transform-freeform").click();assert.equal(await page.locator("#transform-lock").isChecked(),false);await page.locator('[data-transform-command="flip-x"]').click();await page.locator('[data-transform-command="rotate45"]').click();assert.equal(await page.locator("#transform-reset-session").isDisabled(),false);await page.locator("#transform-reset-session").click();assert.equal(await page.locator("#transform-reset-session").isDisabled(),true);await page.locator("#transform-done").click();await page.locator("#selection-all").click();
  const beforeLayersDock=await sourceWithoutUI();
  await page.locator("#experience-layers").click();assert.ok(await page.locator("#studio-inspector").isVisible());
  if(width>600){
   await waitDock("selection-bar",true);
   await page.locator("#fit").evaluate(el=>el.click());
   const bounds=await page.locator("#viewport").evaluate(vp=>{const s=getComputedStyle(vp),f=document.getElementById("paper-frame");return f.offsetWidth>1&&f.offsetHeight>1&&f.offsetWidth<=vp.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight)+1&&f.offsetHeight<=vp.clientHeight-parseFloat(s.paddingTop)-parseFloat(s.paddingBottom)+1;});assert.ok(bounds,"artwork fits with Layers docked "+width+"x"+height);
   assert.equal(await sourceWithoutUI(),beforeLayersDock,"docking Layers does not change artwork");
   // Desktop may retain the compact-only class even when Layers is visible.
   await page.locator("#experience-layers").click();
   assert.equal(await page.locator("#studio-inspector").isVisible(),false,"closed Layers must be hidden");
   const closedDock=await page.evaluate(()=>{const w=document.querySelector(".workspace").getBoundingClientRect(),m=document.querySelector("main").getBoundingClientRect();return Math.abs(w.width-m.width)<=1;});assert.ok(closedDock,"closed Layers must release its entire track");
   assert.equal(await sourceWithoutUI(),beforeLayersDock,"closing Layers is view-only");
   await page.locator("#experience-layers").click();await waitDock("selection-bar",true);
   assert.equal(await sourceWithoutUI(),beforeLayersDock,"reopening Layers is view-only");
  }
  assert.equal(await page.locator("#experience-layer-actions").isVisible(),false,"compact stack hides advanced actions");
  assert.equal(await page.locator("#select-mode").getAttribute("aria-pressed"),"true","opening Layers preserves selection mode");
  await page.locator("#experience-layer-pin").click();
  await page.locator("#experience-direct-draw-mode").click();assert.equal(await page.locator("#draw-mode").getAttribute("aria-pressed"),"true");assert.ok(await page.locator("#studio-inspector").isVisible(),"pinned layers stay open while drawing");
  const layerRows=page.locator('#object-list .object-row[data-layer-type=vector][aria-pressed="false"]');await layerRows.first().click();assert.equal(await page.locator("#draw-mode").getAttribute("aria-pressed"),"true","selecting a vector row preserves drawing");
  await page.locator("#experience-direct-select-mode").click();assert.ok(await page.locator("#studio-inspector").isVisible());await page.locator("#experience-layer-pin").click();
  const selectedMore=page.locator('#object-list .object-entry').filter({has:page.locator('.object-row[aria-pressed="true"]')}).locator(".object-more");if(await selectedMore.getAttribute("aria-expanded")!=="true")await selectedMore.click();
  await page.locator('#experience-layer-actions').waitFor({state:"visible"});assert.equal(await selectedMore.getAttribute("aria-expanded"),"true");
  assert.ok(await page.locator("#object-list .object-thumbnail svg").count(),"geometry thumbnails");
  await page.locator('[aria-label="Selected layer name"]').fill("Experience test shape");
  await page.locator("#experience-layer-actions button").filter({hasText:"Rename"}).click();
  assert.ok(await page.locator('#object-list .object-row[aria-pressed="true"]').textContent().then(s=>s.includes("Experience test shape")));
  await page.locator('[data-layer-command="layer-visibility"]').click();
  assert.ok((await page.locator('#object-list .object-row[aria-pressed="true"]').textContent()).includes("Hidden"));
  await page.locator('[data-layer-command="layer-visibility"]').click();
  await page.locator("#layer-opacity-value").fill("64");await page.locator("#layer-opacity-apply").click();assert.equal(await page.locator("#layer-opacity-value").inputValue(),"64");
  const lockedRow=page.locator('#object-list .object-entry').filter({has:page.locator('.object-row[aria-pressed="true"]')});
  await lockedRow.locator(".object-lock").click();assert.equal(await lockedRow.locator(".object-lock").getAttribute("aria-pressed"),"true");
  for(const id of ["layer-opacity-slider","layer-opacity-value","layer-opacity-apply"])assert.equal(await page.locator("#"+id).isDisabled(),true,"locked vector opacity control "+id);
  // Direct event dispatch deliberately bypasses disabled UI to retain commit-guard coverage.
  await page.evaluate(()=>{document.getElementById("layer-opacity-value").value="20";document.getElementById("layer-opacity-apply").dispatchEvent(new MouseEvent("click",{bubbles:true}));});
  assert.equal(await page.locator("#layer-opacity-value").inputValue(),"64","locked opacity cannot change even through a dispatched action");
  await page.evaluate(()=>document.getElementById("remove").click());assert.equal(await lockedRow.count(),1,"locked layer cannot be deleted");
  await page.evaluate(()=>document.getElementById("undo").click());assert.equal(await page.locator("#layer-opacity-value").inputValue(),"64","history cannot mutate locked content");
  await lockedRow.locator(".object-lock").click();assert.equal(await lockedRow.locator(".object-lock").getAttribute("aria-pressed"),"false");
  const selectedLayerId=await page.locator('#object-list .object-row[aria-pressed="true"]').getAttribute("data-object-id"),live=page.locator('#stage [id="'+selectedLayerId+'"]'),opacitySlider=page.locator("#layer-opacity-slider");
  for(const id of ["layer-opacity-slider","layer-opacity-value","layer-opacity-apply"])assert.equal(await page.locator("#"+id).isDisabled(),false,"unlocked vector opacity control "+id);
  await opacitySlider.evaluate(el=>{el.value="51";el.dispatchEvent(new Event("input",{bubbles:true}));el.value="38";el.dispatchEvent(new Event("input",{bubbles:true}));});assert.equal(await live.getAttribute("opacity"),"0.38");
  await opacitySlider.dispatchEvent("pointercancel");assert.equal(await live.getAttribute("opacity"),"0.64");
  await opacitySlider.evaluate(el=>{el.value="49";el.dispatchEvent(new Event("input",{bubbles:true}));el.value="36";el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}));});assert.equal(await live.getAttribute("opacity"),"0.36");
  await page.evaluate(()=>document.getElementById("undo").click());assert.equal(await live.getAttribute("opacity"),"0.64","entire drag is one history transaction");
  await page.locator('#object-list .object-row[data-object-id="'+selectedLayerId+'"]').click();if(await page.locator("#experience-layer-actions").isVisible()===false)await page.locator('#object-list .object-entry').filter({has:page.locator('.object-row[aria-pressed="true"]')}).locator(".object-more").click();
  await page.locator("#experience-layer-multi").click();assert.equal(await page.locator("#experience-layer-multi").getAttribute("aria-pressed"),"true");assert.ok(await page.locator("#object-list .object-entry input[type=checkbox]").first().isVisible());await page.locator("#experience-layer-multi").click();
  await page.locator("#layer-search").fill("no matching component ICE");assert.equal(await page.locator("#object-list .object-row:visible").count(),0);await page.locator("#layer-search").fill("");
  await page.locator("#layer-collapse-all").click();assert.equal(await page.locator("#object-list .object-row:visible").count(),0);await page.locator("#layer-expand-all").click();assert.ok(await page.locator("#object-list .object-row:visible").count());
  await page.locator('[data-layer-command="duplicate"]').click();
  assert.ok((await page.locator('#object-list .object-row[aria-pressed="true"]').textContent()).includes("copy"));
  // The copy is an adjacent sibling. Keyboard handle is the accessible counterpart to drag.
  const before=await page.locator("#object-list .object-row").evaluateAll(rows=>rows.map(r=>r.dataset.objectId));
  const activeRow=page.locator('#object-list .object-entry').filter({has:page.locator('.object-row[aria-pressed="true"]')});
  await activeRow.locator(".object-reorder").press("ArrowDown");
  const after=await page.locator("#object-list .object-row").evaluateAll(rows=>rows.map(r=>r.dataset.objectId));
  assert.notDeepEqual(after,before,"reorder changes stacking");assert.deepEqual([...after].sort(),[...before].sort(),"reorder preserves IDs");
  await page.evaluate(()=>document.getElementById("undo").click());
  assert.deepEqual(await page.locator("#object-list .object-row").evaluateAll(rows=>rows.map(r=>r.dataset.objectId)),before,"reorder is undoable");
  await page.locator("#object-list .object-row").first().click();
  await page.locator('#layer-view-switch [data-layer-view="properties"]').click();assert.equal(await page.locator("#object-list").isVisible(),false);assert.ok(await page.locator("#experience-layer-actions").isVisible());assert.ok(await page.locator("#layer-property-links").isVisible());
  await page.locator('#layer-view-switch [data-layer-view="objects"]').click();assert.ok(await page.locator("#logical-tree").isVisible());assert.equal(await page.locator("#experience-layer-actions").isVisible(),false);
  await page.locator("#logical-name").fill("ICE logical child");await page.locator("#logical-create").click();
  const child=page.locator('.logical-tree-select').filter({hasText:"ICE logical child"});assert.equal(await child.count(),1);
  await child.click();await page.locator("#logical-parent-name").fill("ICE logical parent");await page.locator("#logical-wrap").click();
  const parent=page.locator('.logical-tree-entry').filter({has:page.locator('.logical-tree-select').filter({hasText:"ICE logical parent"})}).first();
  assert.equal(await child.count(),1);assert.ok(await parent.locator(".logical-tree-children").count());await parent.locator(".logical-tree-expand").first().click();assert.equal(await child.isVisible(),false);await parent.locator(".logical-tree-expand").first().click();assert.ok(await child.isVisible());
  await page.locator('#layer-view-switch [data-layer-view="layers"]').click();assert.ok(await page.locator("#object-list").isVisible());
  assert.deepEqual(await page.locator("#object-list .object-row").evaluateAll(rows=>rows.map(r=>r.dataset.objectId)),before,"semantic tree does not change paint order");
  const primary=page.locator("#experience-mode"),home=primary.getByRole("button",{name:"Gallery",exact:true}),illustrate=primary.getByRole("button",{name:"Illustrate",exact:true});
  assert.equal(await primary.locator("[data-destination]").count(),4);assert.equal(await primary.locator("summary").count(),0);
  assert.ok(await home.isVisible());assert.ok(await illustrate.isVisible());assert.equal(await illustrate.getAttribute("aria-current"),"page");
  for(const button of [home,illustrate]){const bounds=await button.boundingBox();assert.ok(bounds&&bounds.width>=44&&bounds.height>=44,"primary navigation touch target "+width);}
  const sourceBeforeHome=await page.locator("#stage svg").evaluate(el=>el.outerHTML);
  await home.click();
  assert.equal(await home.getAttribute("aria-current"),"page");assert.equal(await illustrate.getAttribute("aria-current"),"false");assert.equal(await page.locator("#experience-home-tabs").isVisible(),false);
  assert.equal(await page.locator('[data-home-tab="projects"]').getAttribute("aria-pressed"),"true");
  assert.equal(await page.locator("#experience-layers").isVisible(),false);
  assert.equal(await page.locator("#experience-bar").isVisible(),false);
  assert.ok(await page.locator("#experience-shortcuts").isVisible()===false);assert.equal(await direct.isVisible(),false);
  assert.ok(await page.locator(".experience-current-project").isVisible());assert.ok(await page.locator("#library .project-card strong").filter({hasText:"ICE named project"}).count());
  assert.equal(await page.locator("#experience-home-workspaces").isVisible(),false);
  assert.ok(await page.locator(".experience-gallery-options").isVisible());
  await page.locator(".experience-gallery-options summary").click();await page.locator('[data-home-tab="assets"]').click();
  assert.equal(await page.locator("body").getAttribute("data-active-panel"),"assets");
  assert.equal(await home.getAttribute("aria-current"),"page");assert.equal(await page.locator('[data-home-tab="assets"]').getAttribute("aria-pressed"),"true");
  assert.ok(await page.locator("#assets-stage").isVisible());assert.equal(await page.locator("#experience-layers").isVisible(),false);
  for(const id of ["asset-search","asset-kind","asset-library","core-pack","core-load","core-search","core-item","core-use","core-download"]){assert.equal(await page.locator("#"+id).count(),1,"single source control "+id);assert.ok(await page.locator("#assets-stage #"+id).isVisible(),"visible asset control "+id);}
  for(const title of ["Find a studio asset","Open selected resource","Load a pack","Find an asset in the pack","Use or export"])await page.locator("#assets-stage").getByRole("group",{name:title,exact:true}).waitFor();
  await page.locator("#asset-search").fill("unlikely-test-asset-name");assert.equal(await page.locator("#asset-library option").count(),1,"search filters existing asset selector");
  await page.locator("#asset-search").fill("");
  await home.click();
  assert.equal(await page.locator('[data-panel="assets"] #asset-search').count(),1,"asset controls restore to original panel");
  assert.equal(await page.locator("#experience-home-workspaces").isVisible(),false);
  assert.equal(await page.locator("#stage svg").evaluate(el=>el.outerHTML),sourceBeforeHome,"asset browsing leaves source unchanged");
  await page.locator(".experience-gallery-imports summary").click();
  assert.ok(await page.locator(".experience-import-grid #import-svg").isVisible());
  assert.equal(await page.locator("#import-svg").getAttribute("aria-describedby"),"gallery-import-svg-hint");
  assert.match(await page.locator("#gallery-import-complete-hint").textContent(),/anatomy/i);
  // Audit IKX-01/02: project gallery owns the viewport after breakpoint changes.
  if(width===1366){
   const search=page.locator("#project-search"),imports=page.locator(".experience-gallery-imports"),settings=page.getByRole("button",{name:"Project settings",exact:true}),toggle=page.locator("#inspector-toggle");
   await search.fill("ICE named");
   for(const [w,h] of [[390,844],[844,390],[1366,900]]){
    await page.setViewportSize({width:w,height:h});await page.locator("#studio-inspector").waitFor({state:"hidden"});
    assert.equal(await search.inputValue(),"ICE named");assert.equal(await imports.evaluate(el=>el.open),true);assert.ok(await page.locator("#project-stage").isVisible());
    await search.scrollIntoViewIfNeeded();await search.click({trial:true});
    await settings.click();await toggle.waitFor({state:"visible"});assert.equal(await toggle.textContent(),"Hide");assert.equal(await toggle.getAttribute("aria-expanded"),"true");assert.equal(await toggle.getAttribute("aria-label"),"Hide inspector");
    await toggle.press("Enter");await page.locator("#studio-inspector").waitFor({state:"hidden"});assert.equal(await toggle.textContent(),"Show");assert.equal(await toggle.getAttribute("aria-expanded"),"false");
   }
   await search.fill("");
  }
  await page.locator(".experience-current-project button").filter({hasText:"Continue editing"}).click();
  await page.locator('[data-panel="project"] #import-svg').waitFor({state:"attached"});
  assert.equal(await page.locator("#import-svg").getAttribute("aria-describedby"),null);
  assert.equal(await page.locator("body").getAttribute("data-active-panel"),"layers");
  assert.ok(await page.locator("#stage svg").isVisible());assert.equal(await page.locator("#experience-home-tabs").isVisible(),false);assert.equal(await illustrate.getAttribute("aria-current"),"page");assert.equal(await page.locator("#stage svg").evaluate(el=>el.outerHTML),sourceBeforeHome,"navigation preserves mounted artwork");
  await open("experience-view");await page.getByRole("button",{name:"Save a copy",exact:true}).click();
  await page.locator("#project-rename-input").fill("ICE independent copy");await page.locator("#project-rename-form button[type=submit]").click();await page.locator("#project-rename-dialog").waitFor({state:"hidden"});
  assert.equal(await page.locator("#project-heading").textContent(),"ICE named project");
  assert.equal(await page.locator("#library .project-card strong").filter({hasText:"ICE independent copy"}).count(),1);
  await open("experience-view");await page.getByRole("button",{name:"New named project",exact:true}).click();
  await page.locator("#project-rename-input").fill("ICE new artwork");await page.locator("#project-rename-form button[type=submit]").click();await page.locator("#project-rename-dialog").waitFor({state:"hidden"});
  assert.equal(await page.locator("#project-heading").textContent(),"ICE new artwork");
  assert.equal(await page.locator("#object-list .object-row").count(),0);
  assert.equal(await page.locator("#library .project-card strong").filter({hasText:"ICE named project"}).count(),1);
  {
   const ensureDrawingLayers=async()=>{
    const control=page.locator("#experience-layers"),panel=page.locator("#experience-layer-create");
    if(!await panel.isVisible()){if(await control.getAttribute("aria-expanded")!=="true")await control.click();else await page.locator('#layer-view-switch [data-layer-view="layers"]').click();}
    await panel.waitFor({state:"visible"});assert.equal(await control.getAttribute("aria-expanded"),"true");
   };
   const createVector=async()=>{await ensureDrawingLayers();await page.locator("#experience-layer-create").click();await page.locator(".experience-layer-create-actions").getByRole("button",{name:"Vector layer",exact:true}).click();const id=await page.locator("#drawing-layer-target").inputValue();assert.match(id,/^vf-drawing-layer-/,await page.locator("#status").textContent());return id;};
   const group=await createVector(),section=page.locator('[data-drawing-layer-id="'+group+'"]'),row=section.locator(".drawing-layer-select");
   assert.ok(await row.isVisible(),"empty drawing layer has a selectable row");assert.equal(await row.getAttribute("aria-pressed"),"true");
   assert.equal(await page.locator("#drawing-layer-target").isVisible(),false,"legacy target dropdown not in primary UI");
   if(width===1366){
    await row.click();const rename=section.getByRole("textbox",{name:"Rename drawing layer Vector layer 1"});await rename.fill("Linework");await rename.press("Tab");assert.match(await row.textContent(),/Linework/);
    await page.locator("#experience-direct-draw-mode").click();
    const stroke=async()=>{const b=await page.locator("#stage svg").boundingBox();assert.ok(b);await page.mouse.move(b.x+b.width*.25,b.y+b.height*.35);await page.mouse.down();await page.mouse.move(b.x+b.width*.45,b.y+b.height*.45,{steps:8});await page.mouse.up();};
    await stroke();await stroke();const g=page.locator('#stage svg > g[id="'+group+'"]');assert.equal(await g.locator(":scope > path").count(),2);
    await ensureDrawingLayers();assert.equal(await row.getAttribute("aria-pressed"),"true");assert.equal(await section.locator(".object-row:visible").count(),0,"components collapsed by default");
    await section.locator(".drawing-layer-expand").click();assert.equal(await section.locator(".object-row:visible").count(),2);await section.locator(".drawing-layer-expand").click();assert.equal(await section.locator(".object-row:visible").count(),0);
    const second=await createVector();assert.notEqual(second,group);assert.deepEqual(await page.locator("[data-drawing-layer-id]").evaluateAll(rows=>rows.map(r=>r.dataset.drawingLayerId)),[second,group],"new layer inserted above active target");
    await page.locator("#experience-direct-draw-mode").click();await stroke();assert.equal(await page.locator('#stage svg > g[id="'+second+'"] > path').count(),1);assert.equal(await g.locator(":scope > path").count(),2);
    await ensureDrawingLayers();await row.click();assert.equal(await page.locator("#drawing-layer-target").inputValue(),group);assert.equal(await page.locator("#draw-mode").getAttribute("aria-pressed"),"true");
    await row.click();await section.getByRole("button",{name:"Lock Linework",exact:true}).click();await page.locator("#experience-direct-draw-mode").click();await stroke();assert.equal(await g.locator(":scope > path").count(),2);assert.match(await page.locator("#status").textContent(),/Drawing layer locked/);
    await ensureDrawingLayers();if(!await section.getByRole("button",{name:"Unlock Linework",exact:true}).isVisible())await row.click();await section.getByRole("button",{name:"Unlock Linework",exact:true}).click();
    await section.getByRole("button",{name:"Hide Linework",exact:true}).click();assert.equal(await g.getAttribute("display"),"none");await section.getByRole("button",{name:"Show Linework",exact:true}).click();assert.equal(await g.getAttribute("display"),null);
    await section.locator(".drawing-layer-alpha").click();const opacity=section.getByRole("slider",{name:"Drawing layer opacity Linework"});await opacity.evaluate(el=>{el.value="40";el.dispatchEvent(new Event("input",{bubbles:true}));});assert.equal(await g.getAttribute("opacity"),"0.4","stage opacity previews before commit");
    await opacity.evaluate(el=>el.dispatchEvent(new Event("pointercancel",{bubbles:true})));assert.equal(await g.getAttribute("opacity"),null,"canceled preview restores source opacity");
    await opacity.evaluate(el=>{el.value="64";el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}));});assert.equal(await g.getAttribute("opacity"),"0.64");await page.evaluate(()=>document.getElementById("undo").click());assert.equal(await g.getAttribute("opacity"),null,"one undo restores source opacity, not canceled preview");
    const order=()=>page.locator("[data-drawing-layer-id]").evaluateAll(rows=>rows.map(r=>r.dataset.drawingLayerId));
    const actions=section.locator(".drawing-layer-actions");if(!await actions.isVisible())await row.click();
    await section.getByRole("button",{name:"Move Linework up",exact:true}).click();assert.deepEqual(await order(),[group,second]);assert.equal(await g.locator(":scope > path").count(),2);
    await page.evaluate(()=>document.getElementById("undo").click());assert.deepEqual(await order(),[second,group],"one undo restores whole-layer paint order");
    if(!await actions.isVisible())await row.click();
    const grip=section.getByRole("button",{name:"Drag to reorder Linework",exact:true});await grip.focus();await grip.press("ArrowUp");assert.deepEqual(await order(),[group,second],"keyboard reordering uses the same transaction");
    await page.evaluate(()=>document.getElementById("undo").click());assert.deepEqual(await order(),[second,group]);
    if(await actions.isVisible())await section.getByRole("button",{name:"Close drawing layer actions"}).click();
    await row.click({button:"right"});assert.ok(await actions.isVisible(),"desktop contextual action");
    await section.getByRole("button",{name:"Close drawing layer actions"}).click();
    await row.evaluate(el=>{for(const [type,x,y] of [["pointerdown",100,30],["pointermove",70,31],["pointerup",42,32]])el.dispatchEvent(new PointerEvent(type,{pointerType:"touch",pointerId:8,isPrimary:true,button:0,clientX:x,clientY:y,bubbles:true,cancelable:true}));});assert.ok(await actions.isVisible(),"horizontal touch gesture reveals actions");
    const originalPaths=await g.locator(":scope > path").evaluateAll(els=>els.map(el=>({id:el.id,d:el.getAttribute("d"),fill:el.getAttribute("fill")})));
    await section.getByRole("button",{name:"Duplicate Linework",exact:true}).click();
    const copyId=await page.locator("#drawing-layer-target").inputValue();assert.notEqual(copyId,group);assert.notEqual(copyId,second);assert.deepEqual(await order(),[second,copyId,group]);
    const copied=page.locator('#stage svg > g[id="'+copyId+'"]'),copySection=page.locator('[data-drawing-layer-id="'+copyId+'"]'),copyRow=copySection.locator(".drawing-layer-select");
    const copiedPaths=await copied.locator(":scope > path").evaluateAll(els=>els.map(el=>({id:el.id,d:el.getAttribute("d"),fill:el.getAttribute("fill")})));
    assert.equal(copiedPaths.length,originalPaths.length);assert.deepEqual(copiedPaths.map(({d,fill})=>({d,fill})),originalPaths.map(({d,fill})=>({d,fill})));assert.ok(copiedPaths.every((p,i)=>p.id!==originalPaths[i].id),"duplicate geometry uses independent identities");
    assert.match(await copyRow.textContent(),/Linework copy/);assert.equal(await copyRow.getAttribute("aria-pressed"),"true");
    await copyRow.click();const removeCopy=copySection.getByRole("button",{name:"Delete Linework copy",exact:true});
    page.once("dialog",dialog=>dialog.dismiss());await removeCopy.click();assert.equal(await copied.count(),1,"cancel deletion preserves layer");
    page.once("dialog",dialog=>dialog.accept());await removeCopy.click();assert.equal(await copied.count(),0);assert.equal(await g.locator(":scope > path").count(),2,"original survives deleting copy");
    await page.evaluate(()=>document.getElementById("undo").click());assert.equal(await copied.count(),1,"undo restores duplicate layer");
    assert.deepEqual(await copied.locator(":scope > path").evaluateAll(els=>els.map(el=>el.id)),copiedPaths.map(p=>p.id),"undo preserves restored source IDs");
    await page.evaluate(()=>document.getElementById("redo").click());assert.equal(await copied.count(),0,"redo deletes restored copy");
    await page.evaluate(()=>document.getElementById("undo").click());await page.evaluate(()=>document.getElementById("undo").click());assert.deepEqual(await order(),[second,group],"second undo restores pre-duplication stack");
    // Isolation changes only mounted display; visibility and history survive exit.
    if(await row.getAttribute("aria-pressed")!=="true")await row.click();
    if(!await actions.isVisible())await row.click();
    const other=page.locator('#stage svg > g[id="'+second+'"]');
    const savedVisibility=await other.getAttribute("display"),undoBefore=await page.locator("#undo").isEnabled();
    await section.getByRole("button",{name:"Isolate Linework",exact:true}).click();
    assert.ok(await page.locator("#drawing-isolation-banner").isVisible());assert.equal(await other.getAttribute("display"),savedVisibility);
    assert.equal(await other.evaluate(el=>getComputedStyle(el).display),"none");assert.notEqual(await g.evaluate(el=>getComputedStyle(el).display),"none");
    assert.equal(await page.locator("#undo").isEnabled(),undoBefore);
    const countBefore=await g.locator(":scope > path").count();
    await page.locator("#experience-layers").click();
    const otherBefore=await other.innerHTML();await stroke();assert.equal(await g.locator(":scope > path").count(),countBefore+1,"isolated drawing layer remains editable");assert.equal(await other.innerHTML(),otherBefore);assert.ok(await page.locator("#drawing-isolation-banner").isVisible());await page.evaluate(()=>document.getElementById("undo").click());assert.equal(await g.locator(":scope > path").count(),countBefore);
    await page.locator("#drawing-isolation-exit").click();assert.equal(await page.locator("#drawing-isolation-banner").isVisible(),false);assert.equal(await other.getAttribute("display"),savedVisibility);assert.notEqual(await other.evaluate(el=>getComputedStyle(el).display),"none");
    await ensureDrawingLayers();if(!await actions.isVisible())await row.click();await section.getByRole("button",{name:"Isolate Linework",exact:true}).click();
    await page.locator('[data-drawing-layer-id="'+second+'"] .drawing-layer-select').click();assert.equal(await page.locator("#drawing-isolation-banner").isVisible(),false,"switching drawing target exits isolation");
    await row.click();if(!await actions.isVisible())await row.click();await section.getByRole("button",{name:"Isolate Linework",exact:true}).click();await page.keyboard.press("Escape");assert.equal(await page.locator("#drawing-isolation-banner").isVisible(),false,"Escape restores full canvas");
    // Whole-layer marks must not change drawing focus, geometry or component selection.
    const secondRow=page.locator('[data-drawing-layer-id="'+second+'"] .drawing-layer-select');
    const targetBeforeMark=await page.locator("#drawing-layer-target").inputValue(),beforeMark=await page.locator("#stage svg").evaluate(el=>el.outerHTML);
    assert.equal(targetBeforeMark,group);
    await secondRow.evaluate(el=>{for(const [type,x,y] of [["pointerdown",40,30],["pointermove",70,31],["pointerup",100,32]])el.dispatchEvent(new PointerEvent(type,{pointerType:"touch",pointerId:9,isPrimary:true,button:0,clientX:x,clientY:y,bubbles:true,cancelable:true}));});
    assert.equal(await secondRow.locator("..").getAttribute("data-secondary"),"true");
    assert.equal(await page.locator("#drawing-layer-target").inputValue(),targetBeforeMark);
    assert.equal(await page.locator("#stage svg").evaluate(el=>el.outerHTML),beforeMark);
    await page.locator("#secondary-layer-hide").click();assert.equal(await other.getAttribute("display"),"none");assert.equal(await g.getAttribute("display"),null);
    await page.evaluate(()=>document.getElementById("undo").click());assert.equal(await other.getAttribute("display"),savedVisibility);
    await page.locator("#secondary-layer-clear").click();assert.equal(await secondRow.locator("..").getAttribute("data-secondary"),"false");
    await secondRow.click({modifiers:["Shift"]});assert.equal(await secondRow.locator("..").getAttribute("data-secondary"),"true");
    await page.locator("#secondary-layer-clear").click();
    await page.locator("#secondary-layer-mode").click();await secondRow.click();assert.equal(await secondRow.locator("..").getAttribute("data-secondary"),"true");assert.equal(await page.locator("#drawing-layer-target").inputValue(),group);
    await page.locator("#secondary-layer-mode").click();await secondRow.click();assert.equal(await page.locator("#drawing-layer-target").inputValue(),second);assert.equal(await secondRow.locator("..").getAttribute("data-secondary"),"false","promoting marked layer removes secondary mark");
    await row.click();
    // Composite preview uses the full source group rather than a representative path.
    const thumbnail=section.locator("img.whole-layer-preview");await thumbnail.evaluate(img=>img.decode());const thumbText=await thumbnail.evaluate(img=>window.__testPreviewBlobs.get(img.src).text());
    assert.equal((thumbText.match(/<path\b/g)||[]).length,2,"whole layer preview contains both paths");
    await secondRow.click({modifiers:["Shift"]});
    const transformsBefore=await Promise.all([g.getAttribute("transform"),other.getAttribute("transform")]);
    await page.locator("#whole-layer-transform").click();assert.match(await page.locator("#transform-status").textContent(),/2 whole layers/);
    await page.locator('[data-transform-command="rotate45"]').click();
    assert.notEqual(await g.getAttribute("transform"),transformsBefore[0]);assert.notEqual(await other.getAttribute("transform"),transformsBefore[1]);
    assert.deepEqual(await g.locator(":scope > path").evaluateAll(els=>els.map(el=>({id:el.id,d:el.getAttribute("d"),fill:el.getAttribute("fill")}))),originalPaths,"whole-layer transform preserves child identities and paths");
    await page.locator("#transform-reset-session").click();assert.deepEqual(await Promise.all([g.getAttribute("transform"),other.getAttribute("transform")]),transformsBefore);
    await page.locator('[data-transform-command="rotate45"]').click();await page.locator("#transform-done").click();
    await page.locator("#experience-direct-draw-mode").click();await stroke();assert.equal(await g.locator(":scope > path").count(),3,"new contour remains drawable after transforming its layer");assert.match(await g.locator(":scope > path").last().getAttribute("transform"),/^matrix\(/);
    await page.evaluate(()=>document.getElementById("undo").click());await page.evaluate(()=>document.getElementById("undo").click());
    await ensureDrawingLayers();await page.locator("#secondary-layer-clear").click();
    // Add native raster layer, then mark and batch hide/show using the same whole-layer controls.
    await page.locator("#experience-layer-create").click();await page.locator(".experience-layer-create-actions").getByRole("button",{name:"Raster layer",exact:true}).click();
    const raster=page.locator('#stage svg > [data-vf-raster="paint"], #stage svg > [data-vf-raster="tile-layer"]').last(),rasterId=await raster.getAttribute("id"),rasterRow=page.locator('.object-row[data-object-id="'+rasterId+'"]');assert.equal(await raster.getAttribute("data-vf-raster"),"tile-layer","named print project defaults to native spatial paint");
    await ensureDrawingLayers();await row.click();await rasterRow.click({modifiers:["Shift"]});assert.equal(await rasterRow.getAttribute("data-secondary"),"true");
    await page.locator("#secondary-layer-hide").click();assert.equal(await raster.getAttribute("display"),"none");await page.locator("#secondary-layer-show").click();assert.equal(await raster.getAttribute("display"),null);
    await page.locator("#secondary-layer-clear").click();await page.locator('#experience-layers[aria-expanded="true"]').click();
    // Pick painted source layers through the visible canvas, not an object ID guessed by the UI.
    await page.evaluate(()=>document.getElementById("select-mode").click());
    await page.locator("#selection-layer-pick").click();
    const hit=await g.locator(":scope > path").first().evaluate(el=>{const b=el.getBoundingClientRect();for(let y=b.top+1;y<b.bottom;y+=3)for(let x=b.left+1;x<b.right;x+=3){if(document.elementsFromPoint(x,y).includes(el))return {x,y};}return null;});
    assert.ok(hit,"painted layer has a browser hit");await page.mouse.click(hit.x,hit.y);
    if(await page.locator("#layer-pick-options").isVisible()){await page.locator("#layer-pick-choice").selectOption(group);await page.locator("#layer-pick-apply").click();}
    assert.equal(await page.locator("#drawing-layer-target").inputValue(),group,"canvas picking sets the whole drawing target");
    await ensureDrawingLayers();

   }
   await page.locator('#experience-layers[aria-expanded="true"]').click();assert.equal(await page.locator("#experience-layer-create").isVisible(),false);
  }
  await open("experience-edit");await page.locator('[data-panel-target="color"]').click();assert.equal(await page.locator("body").getAttribute("data-active-panel"),"color");
  await illustrate.click();assert.equal(await page.locator("body").getAttribute("data-active-panel"),"layers");
  await open("experience-edit");await page.locator('[data-panel-target="export"]').click();assert.ok(await page.locator('section[data-panel="export"]').isVisible());
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.locator(".account-menu > summary").click();await page.locator("#experience-toggle").click();assert.equal(await page.locator("body").evaluate(b=>b.classList.contains("experience")),false);assert.ok(await page.locator(".workspaces").isVisible());
  if(width===1366){
   await verifyIndependentCopy(page);
   await page.evaluate(()=>document.querySelector('[data-tab="layers"]').click());
   await page.evaluate(()=>document.getElementById("drawing-layer-new").click());
   const id=await page.locator("#drawing-layer-target").inputValue();
   const paintStroke=async()=>{const b=await page.locator("#stage svg").boundingBox();await page.mouse.move(b.x+b.width*.25,b.y+b.height*.35);await page.mouse.down();await page.mouse.move(b.x+b.width*.55,b.y+b.height*.55,{steps:12});await page.mouse.up();};
   await page.evaluate(()=>document.getElementById("active-layer-isolate").click());await paintStroke();
   assert.equal(await page.locator('#stage g[id="'+id+'"] > path').count(),1);assert.ok(await page.locator("#drawing-isolation-banner").isVisible());await page.locator("#drawing-isolation-exit").click();
   await page.evaluate(()=>document.getElementById("layer-add-raster").click());
   const rid=await page.locator("#raster-layer-list").inputValue(),raster=page.locator('#stage svg > [id="'+rid+'"]'),before=await raster.evaluate(el=>JSON.stringify([el.getAttribute("href"),...Array.from(el.querySelectorAll(":scope > image"),n=>[n.getAttribute("data-vf-tile"),n.getAttribute("href")])]));
   await page.evaluate(()=>document.getElementById("active-layer-isolate").click());await paintStroke();await page.waitForFunction(({rid,before})=>{const el=document.querySelector('#stage svg > [id="'+rid+'"]');return el&&JSON.stringify([el.getAttribute("href"),...Array.from(el.querySelectorAll(":scope > image"),n=>[n.getAttribute("data-vf-tile"),n.getAttribute("href")])])!==before;},{rid,before});
   assert.ok(await page.locator("#drawing-isolation-banner").isVisible());await page.locator("#drawing-isolation-exit").click();
  }
  assert.deepEqual(errors,[]);console.log("experience shell "+width+"x"+height+" passed");await context.close();
 }
}finally{await browser.close();}
