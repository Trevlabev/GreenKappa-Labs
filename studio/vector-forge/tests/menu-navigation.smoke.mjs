import {chromium} from "playwright";
import assert from "node:assert/strict";
const browser=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox"]});
const origin=process.env.INKLITH_TEST_ORIGIN||"http://127.0.0.1:8765";
try{
 for(const [name,width,height,touch] of [["desktop",1366,900,false],["phone",390,844,true],["tablet",820,1180,true]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch}),errors=[];
  page.on("pageerror",e=>errors.push(e.message));await page.route("**/api/**",r=>r.fulfill({json:{}}));
  const at=s=>page.locator(s),launcher=at("#studio-menu-open"),dialog=page.getByRole("dialog",{name:"Find a workspace or tool"});
  const field=page.getByRole("searchbox",{name:"Search destinations"});
  const checkDialog=async()=>{
   await launcher.focus();await page.keyboard.press("Enter");await dialog.waitFor({state:"visible"});
   assert.equal(await field.evaluate(e=>document.activeElement===e),true);
   const b=await dialog.boundingBox();assert.ok(b.x>=0&&b.y>=0&&b.x+b.width<=width+1&&b.y+b.height<=height+1,"chooser fits screen");
   await field.fill("not-a-tool");assert.match(await at("#studio-menu-message").textContent(),/No matches/);
   await page.keyboard.press("Escape");await dialog.waitFor({state:"hidden"});
   assert.equal(await launcher.evaluate(e=>document.activeElement===e),true);
  };
  await page.goto(origin+"/index.html?experience=0");
  await at("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
  await page.keyboard.press("Tab");assert.equal(await at("#studio-skip-preview").evaluate(e=>document.activeElement===e),true);
  await page.keyboard.press("Enter");assert.equal(await at("#studio-preview-anchor").evaluate(e=>document.activeElement===e),true);
  await checkDialog();
  await launcher.click();await field.fill("palettes");
  const color=page.getByRole("button",{name:"Color",exact:true}).and(dialog.locator("button"));
  assert.equal(await color.count(),1);await color.press("Enter");
  await at('body[data-active-workspace="color"]').waitFor({state:"attached"});assert.equal(await dialog.isVisible(),false);
  const nav=at('.workspaces button[data-workspace="color"]');
  await nav.focus();await page.keyboard.press("ArrowRight");
  assert.equal(await at('.workspaces button[data-workspace="materials"]').evaluate(e=>document.activeElement===e),true);
  assert.equal(await at("body").getAttribute("data-active-workspace"),"color");
  await page.keyboard.press("Home");assert.equal(await at('.workspaces button[data-workspace="library"]').evaluate(e=>document.activeElement===e),true);
  const settings=at(".account-menu > summary");await settings.click();
  await settings.locator("..").getByRole("heading",{name:"Appearance",exact:true}).waitFor();
  await settings.locator("..").getByRole("heading",{name:"Privacy & account",exact:true}).waitFor();
  const theme=at("#theme");await theme.focus();await page.keyboard.press("Tab");await page.keyboard.press("Escape");
  assert.equal(await settings.evaluate(e=>e.parentElement.open),false);
  assert.equal(await settings.evaluate(e=>document.activeElement===e),true);
  await settings.click();await at("#experience-toggle").click();
  assert.equal(await at("body").evaluate(e=>e.classList.contains("experience")),true);
  await checkDialog();
  await page.locator('#experience-mode [data-destination="illustrate"]').click();
  const originalViewport={width,height};
  const menuWidths=name==="desktop"?[1422,1024,820,700,600,390]:[width];
  for(const viewportWidth of menuWidths){
   if(viewportWidth!==page.viewportSize().width)await page.setViewportSize({width:viewportWidth,height});
   for(const id of ["experience-tools","experience-edit","experience-view"]){
    const summary=page.locator("#"+id+" > summary"),popover=page.locator("#"+id+" > .experience-pop");
    await summary.click();
    await popover.waitFor({state:"visible"});
    await page.waitForFunction(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=document.documentElement.clientWidth+1;},await popover.elementHandle());
    const item=popover.getByRole("button").first();
    assert.ok((await item.boundingBox()).x>=0,id+" first action must stay readable");
    await summary.focus();await page.keyboard.press("Escape");
    assert.equal(await popover.isVisible(),false);
   }
  }
  await page.setViewportSize(originalViewport);
  const drawing=page.locator("#experience-tools > summary");
  await drawing.click();
  await page.locator("#experience-tools").getByRole("group",{name:"Draw & paint",exact:true}).waitFor();
  await page.locator("#experience-tools").getByRole("button",{name:"Draw outline",exact:true}).click();
  await page.waitForFunction(()=>document.getElementById("draw-mode").getAttribute("aria-pressed")==="true");
  const panels=page.locator("#experience-edit > summary");await panels.click();
  await page.locator("#experience-edit").getByRole("group",{name:"Prepare & export",exact:true}).waitFor();
  await page.keyboard.press("Escape");
  await launcher.click();await field.fill("anatomy");
  await dialog.getByRole("button",{name:"Body Studio",exact:true}).click();
  await at('body[data-active-workspace="body"]').waitFor({state:"attached"});assert.equal(await dialog.isVisible(),false);
  await page.goto(origin+"/motion-assist.html");
  const files=page.locator("#motion-file-menu > summary");
  await files.focus();await page.keyboard.press("Enter");
  assert.equal(await files.evaluate(e=>e.parentElement.open),true);
  const filePanel=page.locator("#motion-file-menu .motion-file-panel");
  const fileBox=await filePanel.boundingBox();
  assert.ok(fileBox.x>=0&&fileBox.x+fileBox.width<=width+1&&fileBox.y+fileBox.height<=height+1);
  assert.equal(await page.locator("#scene-file").isDisabled(),true);
  assert.equal(await page.locator("#save-scene").isDisabled(),true);
  assert.equal(await page.locator("#save-frame").isDisabled(),true);
  assert.equal(await page.locator("#save-package").isDisabled(),true);
  await page.keyboard.press("Escape");
  assert.equal(await files.evaluate(e=>e===document.activeElement&&!e.parentElement.open),true);
  await launcher.click();await field.fill("resume");
  await dialog.getByRole("button",{name:"Project files",exact:true}).click();
  assert.equal(await files.evaluate(e=>e===document.activeElement&&e.parentElement.open),true);
  await page.keyboard.press("Escape");
  const motionNav=page.getByRole("navigation",{name:"Motion workspaces"});
  for(const title of ["Animate","Set the scene","Finish"]){
   const group=motionNav.getByRole("group",{name:title,exact:true});
   await group.waitFor();
   for(const b of await group.getByRole("button").all()){
    const bounds=await b.boundingBox();assert.ok(bounds&&bounds.x>=0&&bounds.x+bounds.width<=width+1&&bounds.height>=44);
   }
  }
  assert.equal(await motionNav.evaluate(el=>el.scrollWidth<=el.clientWidth),true);
  await checkDialog();
  await launcher.click();await field.fill("choreograph");
  await dialog.getByRole("button",{name:"Timeline",exact:true}).click();
  const motionTab=at('#motion-workspaces button[data-workspace="choreo"]');
  assert.equal(await motionTab.getAttribute("aria-pressed"),"true");assert.equal(await dialog.isVisible(),false);
  await motionTab.focus();await page.keyboard.press("ArrowRight");
  assert.equal(await at('#motion-workspaces button[data-workspace="perform"]').evaluate(e=>document.activeElement===e),true);
  assert.equal(await motionTab.getAttribute("aria-pressed"),"true");assert.deepEqual(errors,[]);
  await page.close();console.log(name+" Studio and Motion search, keyboard, skip and Escape/focus PASS");
 }
}finally{await browser.close();}
