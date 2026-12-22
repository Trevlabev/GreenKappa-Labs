import {chromium} from "playwright";
import assert from "node:assert/strict";
import {readFile,writeFile} from "node:fs/promises";
const evidence=process.env.INKLITH_EVIDENCE_DIR;
const browser=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 const context=await browser.newContext({viewport:{width:1366,height:900},acceptDownloads:true});
 await context.route("**/api/**",r=>r.fulfill({status:503,json:{error:"Offline fixture"}}));
 const page=await context.newPage(),errors=[];
 const wire=p=>{p.on("pageerror",e=>errors.push(e.message));p.on("dialog",d=>d.accept());};wire(page);
 const at=s=>page.locator(s),click=s=>at(s).click(),cap=async(name,p=page)=>{if(evidence)await p.screenshot({path:evidence+"/"+name+".png"});};
 const grab=async(p,id,name)=>{const pending=p.waitForEvent("download",{timeout:60000});await p.locator(id).evaluate(e=>e.click());const bytes=await readFile(await(await pending).path());if(evidence&&name)await writeFile(evidence+"/"+name,bytes);return bytes;};
 await page.goto("http://127.0.0.1:8765/index.html?experience=0");await at("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 // Complex independent foreground shells; exact contour evidence should retain
 // four interior branch pairings without fusing either shell or the two subjects.
 const grouping=await page.evaluate(async()=>{
  const {measureSemanticSources}=await import("./transform-tools.mjs"),{prepareReview}=await import("./semantic-context-review.mjs");
  const shapes=[0,110].map((x,i)=>'<rect id="vf-shell-'+i+'" x="'+(x+2)+'" y="8" width="94" height="84" fill="#cab"/>'
   +[28,68].map((q,j)=>'<circle id="vf-base-'+i+'-'+j+'" cx="'+(x+q)+'" cy="50" r="16" fill="#579" stroke="#25212c" stroke-width="3"/><circle id="vf-inset-'+i+'-'+j+'" cx="'+(x+q)+'" cy="50" r="6" fill="#fff" stroke="#25212c" stroke-width="1"/>').join("")).join("");
  const raw='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 100">'+shapes+'</svg>';
  const host=document.createElement("div");host.style.cssText="position:fixed;left:12px;top:12px;width:420px;height:200px;background:white;z-index:99999";
  const root=document.importNode(new DOMParser().parseFromString(raw,"image/svg+xml").documentElement,true);host.append(root);document.body.append(host);
  const elements=[...root.querySelectorAll("[id]")],before=root.outerHTML,records=measureSemanticSources(root,elements,new Map()).records,base=prepareReview(records,root,elements,{revision:"independent-shells"}).inspect();
  return {...base,sourceUnchanged:before===root.outerHTML};
 });
 assert.equal(grouping.separateShells,2,JSON.stringify(grouping));assert.ok(grouping.sourceUnchanged);
 assert.equal(grouping.proposals.length,4);
 for(let i=0;i<2;i++)for(let j=0;j<2;j++)assert.ok(grouping.proposals.some(p=>p.members.length===2&&p.members.includes("vf-base-"+i+"-"+j)&&p.members.includes("vf-inset-"+i+"-"+j)));
 if(evidence)await writeFile(evidence+"/multi-shell-result.json",JSON.stringify(grouping,null,2));await cap("multi-shell-contour-review");
 await page.evaluate(()=>[...document.querySelectorAll("body>div")].find(e=>e.querySelector("#vf-shell-0"))?.remove());
 await click('.workspaces button[data-workspace="studio"]');await click('.tabs button[data-tab="geometry"]');
 const compose=async(subject,palette,finish="flat")=>{const panel=at("details.inspector-module").filter({has:at("summary").filter({hasText:"Compose editable artwork"})});if(!await panel.evaluate(e=>e.open))await panel.locator(":scope > summary").click();
  await at("#creative-subject").selectOption(subject);await at("#creative-palette").selectOption(palette);await at("#creative-finish").selectOption(finish);
  const before=await at("#stage svg").evaluate(e=>e.outerHTML);
  await click("#creative-preview");await at("#review-board").waitFor({state:"visible"});assert.equal(await at("#stage svg").evaluate(e=>e.outerHTML),before);
  await click("#review-apply");await at("#review-board").waitFor({state:"hidden"});await at("#stage svg [data-vf-label]").first().waitFor({state:"attached"});await cap("composed-"+subject);
 };
 await compose("orchid","botanical","directional");
 const orchid=await at("#stage svg").evaluate(s=>{const g=JSON.parse(s.getAttribute("data-vf-logical-groups"));return {groups:g.groups.length,paths:s.querySelectorAll("path[data-vf-art-role]").length,gradients:s.querySelectorAll("linearGradient").length,parents:g.groups.filter(a=>a.parentId).length};});
 assert.ok(orchid.groups>=26&&orchid.paths>=24&&orchid.gradients>=14&&orchid.parents>=25,JSON.stringify(orchid));
 if(evidence){await at("#stage svg").screenshot({path:evidence+"/orchid-editable-dimensional.png"});await writeFile(evidence+"/orchid-source.svg",await at("#stage svg").evaluate(s=>s.outerHTML));}
 await compose("vessel","botanical");
 const id=await at('#stage [data-vf-label="Vessel silhouette"]').getAttribute("id");
 await at("#regions").evaluate((e,id)=>{e.value=id;e.dispatchEvent(new Event("change",{bubbles:true}));},id);
 const module=at('[data-panel="geometry"] details.inspector-module').filter({has:at("summary").filter({hasText:"Shape construction studies"})});
 if(!await module.evaluate(e=>e.open))await module.locator(":scope > summary").click();
 if(!await at("#procedural-geometry").evaluate(e=>e.open))await click("#procedural-geometry > summary");
 await at("#procedural-geometry-family").selectOption("artwork-revolution");const art=await at("#stage svg").evaluate(e=>e.outerHTML);
 await click("#procedural-geometry-build");await at("#procedural-geometry-status").filter({hasText:"closed solid"}).waitFor({timeout:15000});
 let source=JSON.parse(await grab(page,"#procedural-geometry-source","amphora-revolve.json"));assert.ok(source.report.valid&&source.report.vertexCount>1000);
 assert.equal(source.recipe.family,"artwork-revolution");assert.equal(await at("#stage svg").evaluate(e=>e.outerHTML),art);
 assert.equal((await grab(page,"#procedural-geometry-glb","amphora.glb")).subarray(0,4).toString(),"glTF");
 await at("#procedural-geometry-preview").scrollIntoViewIfNeeded();await cap("amphora-volume");
 await at("#procedural-geometry-reopen").setInputFiles({name:"amphora.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(source))});
 await at("#procedural-geometry-status").filter({hasText:"closed solid"}).waitFor({timeout:15000});await at('#procedural-geometry-parameters [data-parameter="height"]').fill(".4");await click("#procedural-geometry-build");await at("#procedural-geometry-status").filter({hasText:"closed solid"}).waitFor({timeout:15000});
 source=JSON.parse(await grab(page,"#procedural-geometry-source"));assert.ok(Math.abs(source.report.bounds[1][1]-source.report.bounds[1][0]-.4)<1e-8);
 await compose("mask","monochrome");await click('.workspaces button[data-workspace="body"]');await at("#native-uv-region-info").filter({hasText:"0/12 tattoos"}).waitFor({state:"attached"});
 await at("#native-uv-region").selectOption("neck");await click("#native-uv-capture");await at("#native-uv-list option").nth(1).waitFor({state:"attached"});await at("#native-uv-region-info").filter({hasText:"1/12 tattoos"}).waitFor({state:"attached"});
 const atlas=await at("#native-uv-atlas").evaluate(e=>e.toDataURL()),rest=await at("#native-uv-preview").evaluate(e=>e.toDataURL());
 await at("#native-bend").selectOption("-30");assert.ok(await at("#native-uv-preview").evaluate(e=>e.toDataURL())!==rest);assert.ok(await at("#native-uv-atlas").evaluate(e=>e.toDataURL())===atlas);await cap("head-turn-placement");
 await click('.workspaces button[data-workspace="studio"]');await click('.tabs button[data-tab="geometry"]');await compose("moth","nocturne");
 const direct=async()=>{await click('.workspaces button[data-workspace="production"]');await click('.tabs button[data-tab="export"]');const pending=context.waitForEvent("page",{timeout:45000});await click("#open-motion-assist");const m=await pending;wire(m);await m.locator("#motion-project-status").filter({hasText:/Save Motion here|Recovered saved Motion/}).waitFor({state:"attached",timeout:45000});return m;};
 let motion=await direct(),m=s=>motion.locator(s);await m('#motion-workspaces [data-workspace="advanced"]').click();await m("#advanced-motion > summary").click();const layer=await m("#object option").nth(1).getAttribute("value");
 await m("#object").selectOption(layer);await m("#channel").selectOption("rotation");
 for(const [ms,v] of [[0,0],[1000,15],[2000,0]]){await m("#key-time").fill(String(ms));await m("#key-value").fill(String(v));await m("#set-key").click();}
 await m("#motion-file-menu > summary").click();await m("#motion-rig-menu > summary").click();const rig=await grab(motion,"#motion-rig-export","moth.rig.json");assert.equal(JSON.parse(rig).parts.length,1);await motion.close();
 await click('.workspaces button[data-workspace="studio"]');await click('.tabs button[data-tab="geometry"]');
 const wingId=await at('#stage [data-vf-label="Left Forewing"]').getAttribute("id");await at("#regions").evaluate((e,id)=>{e.value=id;e.dispatchEvent(new Event("change",{bubbles:true}));},wingId);
 await click('.workspaces button[data-workspace="color"]');await at("#fill-value").fill("#3d6d79");await click("#apply-color");assert.equal(await at("#stage #"+wingId).getAttribute("fill"),"#3d6d79");
 motion=await direct();m=s=>motion.locator(s);await m("#studio-menu-open").click();await m("#studio-menu-search").fill("reusable motion rig");await motion.getByRole("button",{name:"Reusable Motion rig",exact:true}).click();await m("#motion-rig-import").setInputFiles({name:"moth.rig.json",mimeType:"application/json",buffer:rig});await m("#motion-rig-status").filter({hasText:"exact semantic parts matched"}).waitFor();await m("#motion-rig-apply").click();await m("#motion-rig-status").filter({hasText:"Rig applied"}).waitFor();
 const scene=JSON.parse(await grab(motion,"#save-scene","recolored-moth.motion.json"));assert.equal(scene.tracks[0].channel,"rotation");assert.equal(scene.tracks[0].keys[1].value,15);await cap("moth-rig-rebound",motion);await motion.close();
 await click('.workspaces button[data-workspace="studio"]');await click('.tabs button[data-tab="geometry"]');
 await at("#regions").evaluate((e,id)=>{e.value=id;e.dispatchEvent(new Event("change",{bubbles:true}));},wingId);
 await at("#save-state").filter({hasText:"Unified local draft saved"}).waitFor({state:"attached"});
 await page.reload();await at("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 assert.equal(await at("#stage #"+wingId).getAttribute("fill"),"#3d6d79");
 await at("#stage #"+wingId+".vf-selected").waitFor({state:"attached"});await at("#undo:not([disabled])").waitFor({state:"attached"});
 await click("#undo");assert.notEqual(await at("#stage #"+wingId).getAttribute("fill"),"#3d6d79");
 await click("#redo");assert.equal(await at("#stage #"+wingId).getAttribute("fill"),"#3d6d79");
 await cap("working-selection-and-history-restored");
 assert.deepEqual(errors,[]);console.log("Four editable subjects, multi-shell contour review, watertight symmetric amphora volume and source edit, cervical placement UV, exact-ID reusable rig across changed artwork PASS.");
}finally{await browser.close();}

await import("./contour-engraving.smoke.mjs");
