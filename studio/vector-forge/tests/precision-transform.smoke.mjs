import {chromium} from "playwright";
import assert from "node:assert/strict";
const b=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox"]}),dir=process.env.INKLITH_EVIDENCE_DIR;
try{
 for(const [width,height] of [[1366,900],[1180,820],[390,844]]){
  const p=await b.newPage({viewport:{width,height},hasTouch:width<1300,isMobile:width<600}),$=s=>p.locator(s),errors=[];
  p.on("pageerror",e=>errors.push(e.message));p.on("dialog",d=>d.accept());await p.route("**/api/**",r=>r.fulfill({json:{}}));
  await p.goto("http://127.0.0.1:8765/?experience=1");await $("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
  const png=await p.evaluate(()=>{const c=document.createElement("canvas");c.width=c.height=256;const x=c.getContext("2d");x.fillStyle="#c7315a";x.fillRect(160,128,32,16);return c.toDataURL();});
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g id="vf-drawing-layer-a-b-c" data-vf-label="Contour"><rect id="vf-shape" x="20" y="20" width="10" height="10" fill="#244660"/></g><g id="vf-pigment" data-vf-label="Pigment" x="0" y="0" width="100" height="100" data-vf-raster="tile-layer" data-vf-raster-grid="256 256"><image x="0" y="0" width="100" height="100" preserveAspectRatio="none" href="'+png+'" data-vf-raster="tile" data-vf-tile="0 0"/></g></svg>';
  await $("#import-project").setInputFiles({name:"precision.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,id:"vf-precision",name:"Precision transform",svg,effects:{}}))});
  await $("#stage #vf-pigment").waitFor({state:"attached"});await $('[data-destination="illustrate"]').click();if(!await $("#object-list").isVisible())await $("#experience-layers").click();
  const vectorRow=$('[data-drawing-layer-id="vf-drawing-layer-a-b-c"] .drawing-layer-select'),rasterRow=$('.object-row[data-object-id="vf-pigment"]');
  await vectorRow.click();
  if(width<600){await $("#secondary-layer-mode").click();await rasterRow.click();await $("#secondary-layer-mode").click();}else await rasterRow.click({modifiers:["Shift"]});
  assert.equal(await rasterRow.getAttribute("data-secondary"),"true");
  const contour=$("#stage #vf-drawing-layer-a-b-c"),raster=$("#stage #vf-pigment"),vc=await contour.innerHTML(),rc=await raster.innerHTML();
  const matrix=async()=>{const m=await raster.getAttribute("transform");assert.equal(await contour.getAttribute("transform"),m);return m;};
  await $("#whole-layer-transform").click();const box=$('[data-vf-transform-handle="move"]');await box.waitFor({state:"visible"});assert.ok(!await $("#transform-multi").isVisible(),"inapplicable mark control is hidden");
  const open=async kind=>{await $("#transform-precision").click();await $("#transform-precision-dialog").waitFor({state:"visible"});await $("#transform-precision-operation").selectOption(kind);};
  const apply=async()=>{await $("#transform-precision-apply").click();await $("#transform-precision-dialog").waitFor({state:"hidden"});};
  const bounds=async()=>box.evaluate(e=>["x","y","width","height"].map(k=>Number(e.getAttribute(k))));
  const near=(actual,expected)=>{for(let i=0;i<4;i++)assert.ok(Math.abs(actual[i]-expected[i])<.01,JSON.stringify({actual,expected}));};
  await open("position");assert.match(await $("#transform-precision-bounds").textContent(),/X 20.*Y 20.*W 55.*H 36.25/);await apply();assert.equal(await matrix(),null,"no-op adds no transform");
  await open("position");await $("#transform-precision-x").fill("10");await $("#transform-precision-y").fill("15");if(dir)await p.screenshot({path:dir+"/precision-position-"+width+".png"});await apply();near(await bounds(),[10,15,55,36.25]);assert.equal(await matrix(),"matrix(1 0 0 1 -10 -5)");
  await open("size");await $("#transform-precision-uniform").check();await $("#transform-precision-width").fill("27.5");assert.equal(Number(await $("#transform-precision-height").inputValue()),18.125);await $("#transform-precision-anchor").selectOption("center");await apply();near(await bounds(),[23.75,24.0625,27.5,18.125]);
  const sized=await matrix();await open("size");await $("#transform-precision-width").fill("0");await $("#transform-precision-apply").click();assert.ok(await $("#transform-precision-dialog").isVisible());assert.match(await $("#transform-precision-feedback").textContent(),/outside supported range/);assert.equal(await matrix(),sized);await $("#transform-precision-close").click();
  await open("rotate");await $("#transform-precision-angle").fill("30");await $("#transform-precision-anchor").selectOption("top-left");await apply();const rotated=await matrix();assert.notEqual(rotated,sized);
  await open("shear-x");await $("#transform-precision-angle").fill("15");assert.match(await $("#transform-precision-hint").textContent(),/not perspective/);const angleBox=await $("#transform-precision-angle").boundingBox(),applyBox=await $("#transform-precision-apply").boundingBox();assert.ok(angleBox&&applyBox&&applyBox.y>=angleBox.y+angleBox.height,"Apply follows the relevant fields on small screens");if(dir)await p.screenshot({path:dir+"/precision-shear-"+width+".png"});await apply();const final=await matrix();assert.notEqual(final,rotated);assert.equal(await contour.innerHTML(),vc);assert.equal(await raster.innerHTML(),rc);
  await $("#transform-reset-session").click();assert.equal(await matrix(),null);await $("#transform-done").click();await p.evaluate(()=>document.getElementById("redo").click());assert.equal(await matrix(),final);
  await $("#save-state").filter({hasText:"Unified local draft saved"}).waitFor({state:"attached"});await p.reload();await $("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});assert.equal(await matrix(),final);assert.equal(await contour.innerHTML(),vc);assert.equal(await raster.innerHTML(),rc);assert.deepEqual(errors,[]);console.log("Exact position, uniform size, pivot rotation, affine shear, invalid/cancel/noop, one-step undo-redo-reload",width,height);await p.close();
 }
 // The common control is also available to standalone native paint in the
 // classic layout, where the Experience transform-mode buttons stay hidden.
 const p=await b.newPage({viewport:{width:1366,height:900}}),$=s=>p.locator(s);p.on("dialog",d=>d.accept());
 await p.route("**/api/**",r=>r.fulfill({json:{}}));await p.goto("http://127.0.0.1:8765/?experience=0");await $("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 const png=await p.evaluate(()=>{const c=document.createElement("canvas");c.width=c.height=256;const x=c.getContext("2d");x.fillStyle="#c7315a";x.fillRect(160,128,32,16);return c.toDataURL();});
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g id="vf-drawing-layer-a-b-c" data-vf-label="Contour"><rect id="vf-shape" x="20" y="20" width="10" height="10" fill="#244660"/></g><g id="vf-pigment" data-vf-label="Pigment" x="0" y="0" width="100" height="100" data-vf-raster="tile-layer" data-vf-raster-grid="256 256"><image x="0" y="0" width="100" height="100" preserveAspectRatio="none" href="'+png+'" data-vf-raster="tile" data-vf-tile="0 0"/></g></svg>';
 await $('[data-workspace="library"]').click();await $('[data-tab="project"]').click();await $("#import-project").setInputFiles({name:"native-precision.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,id:"vf-native-precision",name:"Native precision",svg,effects:{}}))});
 await $("#stage #vf-pigment").waitFor({state:"attached"});await $('[data-workspace="studio"]').click();await $('[data-tab="brush"]').click();await $("#raster-layer-list").selectOption("vf-pigment");await $("#raster-transform").click();
 await $('[data-vf-transform-handle="move"]').waitFor({state:"visible"});assert.ok(await $("#transform-precision").isVisible());assert.ok(!await $("#transform-multi").isVisible());
 await $("#transform-precision").click();assert.match(await $("#transform-precision-bounds").textContent(),/X 62.5.*Y 50.*W 12.5.*H 6.25/);
 const raster=$("#stage #vf-pigment"),source=await raster.innerHTML();await $("#transform-precision-x").fill("15");await $("#transform-precision-y").fill("20");await $("#transform-precision-apply").click();await $("#transform-precision-dialog").waitFor({state:"hidden"});assert.equal(await raster.getAttribute("transform"),"matrix(1 0 0 1 -47.5 -30)");assert.equal(await raster.innerHTML(),source);assert.equal(await $("#stage #vf-shape").getAttribute("transform"),null);
 console.log("Classic standalone native pigment precision: exact position, unchanged source and separate vector.");await p.close();
}finally{await b.close();}
