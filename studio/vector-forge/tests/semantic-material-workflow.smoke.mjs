import {chromium} from "playwright";import assert from "node:assert/strict";import {readFile,writeFile} from "node:fs/promises";
import {editSemanticMaterial} from "../semantic-material.mjs";import {evaluateFramedJSON} from "../frames.mjs";
const b=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox"]});
const evidence=process.env.INKLITH_EVIDENCE_DIR,errors=[],provider=[],ready=page=>page.locator("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
async function setup(page){page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());await page.route("**/api/**",r=>{if(r.request().url().includes("/api/ai/"))provider.push(r.request().url());return r.fulfill({json:{}})});await page.goto("http://127.0.0.1:8765/?experience=1");await ready(page);}
async function grab(page,s){const d=page.waitForEvent("download",{timeout:90000});if(["#geometry-large-download","#geometry-large-editable"].includes(s)&&!await page.locator(".geometry-export-options").evaluate(e=>e.open))await page.locator(".geometry-export-options > summary").click();await page.locator(s).evaluate(e=>e.click());return readFile(await(await d).path());}
const json=async(page,s)=>JSON.parse(await grab(page,s)),gltf=b=>JSON.parse(b.subarray(20,20+b.readUInt32LE(12))),body=r=>r.parts.find(p=>p.id==="axial-body"),fin=r=>r.parts.find(p=>p.id==="axial-fin-0");
async function rebuilt(page){await page.locator("#procedural-geometry-status").filter({hasText:"linked parts"}).waitFor({timeout:30000});await page.locator("#procedural-geometry-source").waitFor({state:"attached"});}
const shot=async(page,name,selector)=>{if(!evidence)return;if(selector)await page.locator(selector).scrollIntoViewIfNeeded();await page.screenshot({path:evidence+"/"+name+".png"});};
async function route(page){await page.locator("#studio-menu-open").click();await page.locator("#studio-menu-search").fill("editable 3d");await page.getByRole("button",{name:"Build editable 3D geometry",exact:true}).click();await page.locator("#procedural-geometry > summary").waitFor({state:"visible"});}
try{
 const p=await b.newPage({viewport:{width:1366,height:900},acceptDownloads:true}),$=s=>p.locator(s);await setup(p);
 await $('[data-destination="illustrate"]').click();await $("#experience-edit > summary").click();await p.getByRole("button",{name:"Create editable artwork",exact:true}).click();await $("#creative-subject").selectOption("koi");await $("#creative-palette").selectOption("nocturne");await $("#creative-variation").fill("0.8");await $("#creative-finish").selectOption("directional");await $("#creative-preview").click();await $("#review-board").waitFor({state:"visible"});await $("#review-apply").click();await $("#review-board").waitFor({state:"hidden"});
 const source=await $("#stage svg").evaluate(e=>e.outerHTML);
 await $('[data-destination="illustrate"]').click();await $("#experience-destination-geometry").click();await $("#geometry-reimagine-convert").click();await $("#geometry-large-preview").waitFor({state:"visible",timeout:30000});
 const original=await json(p,"#geometry-large-editable"),originalGlb=await grab(p,"#geometry-large-download");assert.ok(body(original).sweep.vertexColors.length>100);assert.ok(fin(original).recipe.parameters.edgeColor);
 await shot(p,"01-original-native");
 await $("#geometry-large-save").click();await $("#geometry-large-quick-status").filter({hasText:"Editable study saved"}).waitFor();await $("#geometry-large-edit").click();
 await rebuilt(p);await $("#geometry-project-status").filter({hasText:"1 saved local study"}).waitFor();const originalId=await $("#geometry-project-studies").inputValue();assert.ok(originalId);
 if(!await $("#geometry-motion-part").isVisible())await p.getByText("Animate 3D parts",{exact:true}).click();
 await $("#geometry-motion-part").selectOption("axial-fin-0");await $("#geometry-motion-axis").selectOption("z");await $("#geometry-motion-track").click();const motionBefore=await json(p,"#geometry-motion-source");assert.equal(motionBefore.animation.tracks.length,1);
 await $("#geometry-edit-part").selectOption("axial-body");assert.equal(await $("#geometry-material-mode").inputValue(),"preserve");assert.ok(await $("#geometry-edit-color").isDisabled());
 await $("#geometry-material-preview-status").filter({hasText:/Selected part.*last validated/}).waitFor();const previewBefore=await $("#geometry-material-preview").evaluate(c=>c.toDataURL());
 await $("#geometry-material-preview-scope").selectOption("whole");await $("#geometry-material-preview-status").filter({hasText:"Whole native subject"}).waitFor();assert.notEqual(await $("#geometry-material-preview").evaluate(c=>c.toDataURL()),previewBefore);
 await $("#geometry-material-preview-scope").selectOption("part");await $("#geometry-material-preview-status").filter({hasText:/Selected part.*last validated/}).waitFor();
 await shot(p,"02-preserve-native-field","#geometry-semantic-material");
 await $('[data-semantic-parameter="crossSectionPercent"]').fill("95");await $("#geometry-edit-apply").click();await rebuilt(p);
 const preserved=await json(p,"#procedural-geometry-source");assert.deepEqual(body(preserved).sweep.vertexColors,body(original).sweep.vertexColors);assert.deepEqual(body(preserved).material,body(original).material);assert.notDeepEqual(body(preserved).sweep.profile,body(original).sweep.profile);
 await $("#geometry-material-mode").selectOption("tint");assert.ok(await $("#geometry-edit-color").isEnabled());await $("#geometry-edit-color").fill("#d1458a");await $("#geometry-material-tint").fill("45");
 await shot(p,"03-tint-native-field","#geometry-semantic-material");
 await $("#geometry-material-apply").click();await rebuilt(p);await $("#geometry-material-preview-status").filter({hasText:/Selected part.*last validated/}).waitFor();assert.notEqual(await $("#geometry-material-preview").evaluate(c=>c.toDataURL()),previewBefore);const tinted=await json(p,"#procedural-geometry-source");
 assert.deepEqual(body(tinted),editSemanticMaterial(body(preserved),{mode:"tint",color:[209/255,69/255,138/255],amount:45}));
 assert.ok(new Set(body(tinted).sweep.vertexColors.map(x=>x.join(","))).size>10);
 await $("#geometry-edit-part").selectOption("axial-fin-0");assert.ok(await $("#geometry-material-accent").isVisible());await $("#geometry-material-accent").fill("#ebc43a");await shot(p,"04-edit-ray-accent","#geometry-semantic-material");await $("#geometry-material-apply").click();await rebuilt(p);await $("#geometry-material-preview-status").filter({hasText:/Selected part.*last validated/}).waitFor();await shot(p,"04b-validated-fin-preview","#geometry-material-preview-box");
 const edited=await json(p,"#procedural-geometry-source");
 assert.deepEqual(fin(edited).recipe.parameters.edgeColor,[235/255,196/255,58/255]);assert.deepEqual(fin(edited).recipe.material,fin(tinted).recipe.material);assert.deepEqual(body(edited),body(tinted));
 const editedGlb=await grab(p,"#procedural-geometry-glb"),editMotion=await json(p,"#geometry-motion-source"),animated=await grab(p,"#geometry-motion-glb");
 assert.deepEqual(editMotion.animation,motionBefore.animation);assert.deepEqual(editMotion.recipe,edited);
 const info=gltf(editedGlb);assert.ok(info.nodes.find(n=>n.name==="axial-body").extras.colorProvenance.includes("native vertex material"));assert.ok(info.nodes.find(n=>n.name==="axial-fin-0").extras.colorProvenance.includes("procedural material palette"));
 await $("#geometry-large-preview-open").click();await $("#geometry-large-preview").waitFor({state:"visible"});await $("[data-view='0,0']").click();await shot(p,"05-tinted-native-and-ray-colors");await $("#geometry-large-close").click();
 await $("#geometry-motion-save").click();await $("#geometry-motion-status").filter({hasText:"Editable 3D motion study saved"}).waitFor();const editedId=await $("#geometry-project-studies").inputValue();assert.ok(editedId&&editedId!==originalId);
 await $("#geometry-edit-part").selectOption("axial-body");await $("#geometry-material-mode").selectOption("solid");await $("#geometry-edit-color").fill("#426c99");await $("#geometry-edit-apply").click();await rebuilt(p);const solid=await json(p,"#procedural-geometry-source");assert.equal(body(solid).sweep.vertexColors,undefined);assert.deepEqual(body(solid).material,[66/255,108/255,153/255,1]);
 const solidGlb=await grab(p,"#procedural-geometry-glb");const sg=gltf(solidGlb),solidBodyNode=sg.nodes.find(n=>n.name==="axial-body");assert.equal(sg.meshes[solidBodyNode.mesh].primitives[0].attributes.COLOR_0,undefined);
 await $("#geometry-large-preview-open").click();await $("#geometry-large-preview").waitFor({state:"visible"});await $("[data-view='0,0']").click();await shot(p,"06-deliberate-solid-variation");await $("#geometry-large-close").click();
 await $("#geometry-save-project").click();await $("#geometry-project-status").filter({hasText:"3 saved local studies"}).waitFor();const solidId=await $("#geometry-project-studies").inputValue();assert.ok(solidId!==editedId&&solidId!==originalId);
 assert.equal(await $("#stage svg").evaluate(e=>e.outerHTML),source);
 const portable=await grab(p,"#export-studio-archive");
 const verifyStudies=async(page)=>{
   const q=s=>page.locator(s);
   await route(page);await q("#geometry-project-status").filter({hasText:"3 saved local studies"}).waitFor({timeout:20000});
   for(const [index,expected,glb,motion] of [[1,original,originalGlb,false],[2,edited,editedGlb,true],[3,solid,solidGlb,false]]){
    await q("#geometry-project-studies").selectOption({index});await q("#geometry-load-project").click();await rebuilt(page);
    assert.deepEqual(await json(page,"#procedural-geometry-source"),expected);assert.deepEqual(await grab(page,"#procedural-geometry-glb"),glb);
    if(motion){if(!await q("#geometry-motion-source").isVisible())await page.getByText("Animate 3D parts",{exact:true}).click();assert.deepEqual(await json(page,"#geometry-motion-source"),editMotion);assert.deepEqual(await grab(page,"#geometry-motion-glb"),animated);}
   }
   assert.equal(await q("#stage svg").evaluate(e=>e.outerHTML),source);
 };
 await p.reload();await ready(p);await verifyStudies(p);
 const fresh=await b.newContext({viewport:{width:820,height:1180},acceptDownloads:true}),q=await fresh.newPage();await setup(q);await q.locator("#import-complete").setInputFiles({name:"material-studies.inklith.zip",mimeType:"application/zip",buffer:portable});await q.locator("#stage svg").waitFor({state:"attached"});await q.locator("#status").filter({hasText:"Portable project restored"}).waitFor({timeout:60000});await verifyStudies(q);await shot(q,"07-portable-restored-tablet","#geometry-project-studies");
 if(evidence){for(const [name,data] of Object.entries({"original.glb":originalGlb,"original.json":Buffer.from(JSON.stringify(original,null,2)),"tinted-accent.glb":editedGlb,"tinted-accent-motion.glb":animated,"tinted-accent.json":Buffer.from(JSON.stringify(edited,null,2)),"solid.glb":solidGlb,"portable.inklith.zip":portable}))await writeFile(evidence+"/"+name,data);}
 // Restore the edited native Motion variation before changing artwork,
 // then verify revision authority for both static and animated save paths.
 await q.locator("#geometry-project-studies").selectOption({index:2});await q.locator("#geometry-load-project").click();await rebuilt(q);assert.deepEqual(await json(q,"#procedural-geometry-source"),edited);
 // A material variation no longer carries its original production report;
 // changing the artwork must not let that old recipe attach to a new revision.
 await q.locator('[data-destination="illustrate"]').click();await q.locator("#experience-edit > summary").click();await q.getByRole("button",{name:"Create editable artwork",exact:true}).click();await q.locator("#creative-subject").selectOption("moth");await q.locator("#creative-preview").click();await q.locator("#review-board").waitFor({state:"visible"});await q.locator("#review-apply").click();await q.locator("#review-board").waitFor({state:"hidden"});assert.notEqual(await q.locator("#stage svg").evaluate(e=>e.outerHTML),source);
 await route(q);await q.locator("#geometry-project-status").filter({hasText:"0 saved local studies"}).waitFor({timeout:20000});
 await q.locator("#geometry-save-project").click();await q.locator("#geometry-project-status").filter({hasText:/Artwork revision changed|Editable study saved/}).waitFor({timeout:10000});const staleStatus=await q.locator("#geometry-project-status").textContent();console.log("Cross-revision save status:",staleStatus);assert.match(staleStatus,/Artwork revision changed/);assert.equal(await q.locator("#geometry-project-studies option").count(),1);
 if(!await q.locator("#geometry-motion-save").isVisible())await q.getByText("Animate 3D parts",{exact:true}).click();
 await q.locator("#geometry-motion-save").click();await q.locator("#geometry-motion-status").filter({hasText:"Artwork revision changed"}).waitFor({timeout:5000});
 await q.locator("#geometry-edit-part").selectOption("axial-body");await q.locator('[data-semantic-parameter="crossSectionPercent"]').fill("90");await q.locator("#geometry-edit-apply").click();await q.locator("#procedural-geometry-status").filter({hasText:"Artwork revision changed"}).waitFor({timeout:5000});
 assert.deepEqual(await json(q,"#procedural-geometry-source"),edited);assert.equal(await q.locator("#geometry-project-studies option").count(),1);
 assert.deepEqual(errors,[]);assert.deepEqual(provider,[]);console.log("Actual native material workflow: exact preserved field, intentional tint, editable fin accent, solid variation, unchanged Motion tracks, three independently saved and reopened studies with byte-identical GLBs in fresh portable context, original artwork unchanged, zero provider requests.");
}finally{await b.close();}
