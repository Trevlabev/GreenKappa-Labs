import {readUpstreamRegistry,validateUpstreamRegistry,verifyPSDLock} from "../build/upstream-policy.mjs";
import {validateAssetPack} from "../asset-core.mjs";
import {mkdir,copyFile,rm,access,readFile,writeFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import {join,dirname} from "node:path";
import {execFileSync} from "node:child_process";
import {mkdtemp} from "node:fs/promises";
import {tmpdir} from "node:os";
const here=dirname(fileURLToPath(import.meta.url)),out=join(here,"public");
await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});
for(const file of ["index.html","studio.css","menu-navigation.css","menu-navigation.mjs","experience.css","experience.mjs","inklith-icon.svg","core.mjs","procedural-surface.mjs","contour-material.mjs","surface-render.mjs","optical-form.mjs","svg-path.mjs","app.mjs","trace-core.mjs","trace-worker.mjs","hybrid-trace.mjs","semantic-trace.mjs","component-reconstruction.mjs","composite-reconstruction.mjs","reconstruction-finish.mjs","advanced.mjs","linework.mjs","finish-presets.mjs","asset-core.mjs","brush.mjs","psd.mjs","psd-export.mjs","motion-export.mjs","motion-scene.mjs","motion-preview.mjs","motion-transform.mjs","motion-transform-render.mjs","motion-transform-workspace.mjs","motion-presets.mjs","motion-composer.mjs","motion-language.mjs","motion-program.mjs","motion-recipes.mjs","motion-director.mjs","artwork-intelligence.mjs","motion-camera.mjs","motion-links.mjs","motion-performance.mjs","motion-path.mjs","motion-behavior.mjs","motion-workspace.mjs","motion-visibility.mjs","motion-handoff.mjs","motion-project-store.mjs","motion-rig.mjs","semantic-articulation.mjs","project-archive.mjs","motion-video.mjs","motion-frame-export.mjs","motion-mp4.mjs","motion-gif.mjs","motion-assist.html","motion-assist.css","motion-assist.mjs","production.mjs","geometry-study.mjs","precision-geometry.mjs","planar-completion.mjs","image-revision-region.mjs","artistic-scene.mjs","scene-material.mjs","color-lab.mjs","pigment-inventory.mjs","eternal-ink-reference.mjs","pigment-ui.mjs","skin-reference.mjs","skin-reference-ui.mjs","body-studio.mjs","quality.mjs","ornament-design.mjs","creative-composer.mjs","asset-core-runtime.mjs","sculpt.mjs","anatomy-uv.mjs","composition-state.mjs","transform-tools.mjs","semantic-context-review.mjs","semantic-context-evidence.mjs","semantic-edit.mjs","diagnostic-core.mjs","procedural-geometry-ui.mjs","geometry-motion.mjs","geometry-render.mjs","geometry-motion-library.mjs","procedural-geometry-core.mjs","semantic-solids.mjs","semantic-material.mjs","semantic-reimagination.mjs","geometry-texture.mjs","procedural-geometry-worker.mjs","procedural-assembly.mjs","geometry-production-plan.mjs","assembly.mjs","frames.mjs","pivot-pose.mjs","workspace-routes.mjs","surface-warp.mjs","document-model.mjs","document-assets.mjs","editing-history.mjs","raster-paint.mjs","raster-selection-worker.mjs","tiled-presentation.mjs","layer-blend.mjs","raster-smudge.mjs","brush-tip-author.mjs","layer-clip.mjs","layer-folders.mjs","reference-desk.mjs"])await copyFile(join(here,"..",file),join(out,file));
console.log("Prepared twenty-eight public-safe runtime files; no source, credentials or private references copied.");
// Existing browser PSD engine, governed by the upstream registry.
const registry=validateUpstreamRegistry(await readUpstreamRegistry()),psdPin=registry.existingRuntime[0];
const psdTemp=await mkdtemp(join(tmpdir(),"inklith-psd-"));
try{
 const locked=join(here,"..","build","psd-runtime");
 for(const file of ["package.json","package-lock.json"])await copyFile(join(locked,file),join(psdTemp,file));
 const lock=JSON.parse(await readFile(join(psdTemp,"package-lock.json"),"utf8")),actual=verifyPSDLock(lock,psdPin),vendor=join(out,"vendor");
 execFileSync("npm",["ci","--prefix",psdTemp,"--ignore-scripts","--no-audit","--no-fund","--registry=https://registry.npmjs.org"],{stdio:"inherit"});
 await mkdir(vendor,{recursive:true});
 for(const p of actual){
  const pkg=join(psdTemp,"node_modules",p.package),meta=JSON.parse(await readFile(join(pkg,"package.json"),"utf8"));
  if(meta.version!==p.version)throw Error("Unexpected installed dependency: "+p.package);
  let license=null;for(const file of ["LICENSE","LICENSE.md","LICENSE.txt","LICENCE"]){try{license=await readFile(join(pkg,file),"utf8");break;}catch(e){if(e.code!=="ENOENT")throw e;}}
  if(!license)throw Error("Missing runtime license: "+p.package);
  await writeFile(join(vendor,p.package+"-LICENSE.txt"),license);
 }
 await copyFile(join(psdTemp,"node_modules",psdPin.package,psdPin.artifact),join(vendor,"ag-psd.js"));
 await copyFile(join(here,"..","build","licenses","Apache-2.0.txt"),join(vendor,"Apache-2.0.txt"));
 await writeFile(join(vendor,"PSD-DEPENDENCIES.json"),JSON.stringify({dependencies:actual,rootIntegrityPinned:!!psdPin.rootIntegrity},null,2));
 console.log("Packaged existing ag-psd "+psdPin.version+" with verified transitive integrity and license inventory.");
 console.log("PSD runtime installed from a committed lock with all three integrity values pinned.");
}finally{await rm(psdTemp,{recursive:true,force:true});}
// Exact approved Paper.js package, loaded only for precision geometry.
const paperTemp=await mkdtemp(join(tmpdir(),"inklith-paper-"));
try{
 const locked=join(here,"..","build","paper-runtime");
 for(const file of ["package.json","package-lock.json"])await copyFile(join(locked,file),join(paperTemp,file));
 const pin=registry.approvedRuntimePackages?.find(p=>p.package==="paper"),lock=JSON.parse(await readFile(join(paperTemp,"package-lock.json"),"utf8")),n=lock.packages?.["node_modules/paper"];
 if(pin?.version!=="0.17.0"||pin.artifact!=="dist/paper-core.js"||!/^sha512-[A-Za-z0-9+/]{86}==$/.test(pin.integrity)||lock.lockfileVersion!==3||Object.keys(lock.packages).length!==2||lock.packages[""]?.dependencies?.paper!==pin.version||n?.version!==pin.version||n.integrity!==pin.integrity||n.resolved!=="https://registry.npmjs.org/paper/-/paper-0.17.0.tgz"||Object.keys(n.dependencies||{}).length)throw Error("Precision package lock mismatch.");
 execFileSync("npm",["ci","--prefix",paperTemp,"--ignore-scripts","--no-audit","--no-fund","--registry=https://registry.npmjs.org"],{stdio:"inherit"});
 const pkg=join(paperTemp,"node_modules","paper"),meta=JSON.parse(await readFile(join(pkg,"package.json"),"utf8"));
 if(meta.version!==pin.version||meta.license!=="MIT"||Object.keys(meta.dependencies||{}).length)throw Error("Unexpected precision package metadata.");
 await copyFile(join(pkg,pin.artifact),join(out,"vendor","paper-core.js"));
 await copyFile(join(pkg,"LICENSE.txt"),join(out,"vendor","paper-LICENSE.txt"));
 await writeFile(join(out,"vendor","PAPER-NOTICE.txt"),"Paper.js 0.17.0 MIT. Matrix based on goog.graphics.AffineTransform, Copyright 2008 The Closure Library Authors, Apache-2.0; see Apache-2.0.txt.\n");
 await writeFile(join(out,"vendor","PAPER-DEPENDENCY.json"),JSON.stringify(pin,null,2));
 console.log("Packaged pinned Paper.js 0.17.0 core (optional precision geometry).");
}finally{await rm(paperTemp,{recursive:true,force:true});}
// The public release probe reports only the checked-out public Git commit, never credentials.
let releaseCommit=null;try{const candidate=execFileSync("git",["rev-parse","HEAD"],{cwd:here,encoding:"utf8",stdio:["ignore","pipe","ignore"]}).trim();if(/^[a-f0-9]{40}$/.test(candidate))releaseCommit=candidate;}catch{}
if(!releaseCommit&&/^[a-f0-9]{40}$/.test(process.env.WORKERS_CI_COMMIT_SHA||""))releaseCommit=process.env.WORKERS_CI_COMMIT_SHA;
await writeFile(join(out,"release.json"),JSON.stringify({commit:releaseCommit}),"utf8");
// Embed only the public source revision in the packaged version label; source HTML stays unchanged.
if(releaseCommit){const file=join(out,"index.html"),html=await readFile(file,"utf8");await writeFile(file,html.replace(/Lite <em>(\d+\.\d+\.\d+(?:\.\d+)?)<\/em>/,(_,version)=>`Lite <em title="Build ${releaseCommit}">${version} · ${releaseCommit.slice(0,8)}</em>`),"utf8");}

// Optional self-hosted dependency bundle: copy only known runtime files and notices.
try{const vendorFiles=["graphics.mjs","culori-LICENSE.txt","perfect-freehand-LICENSE.txt","BUILD.json"];for(const file of vendorFiles)await access(join(here,"..","vendor",file));await mkdir(join(out,"vendor"),{recursive:true});for(const file of vendorFiles)await copyFile(join(here,"..","vendor",file),join(out,"vendor",file));console.log("Included pinned local graphics bundle.");}catch(e){if(e.code==="ENOENT")console.log("Optional vendor bundle absent or incomplete; native engines remain available. Run build/build-vendor.mjs on developer machine.");else throw e;}

// Approved public-safe library, versioned in Git. No private project or reference data.
const builtInPath=join(here,"..","studio-assets-v1.json");
let builtInData=null;
try{builtInData=await readFile(builtInPath,"utf8");}catch(e){if(e.code!=="ENOENT")throw e;}
if(builtInData!==null){
 const assets=validateAssetPack(JSON.parse(builtInData.replace(/^\uFEFF/,"")));
 if(Buffer.byteLength(builtInData,"utf8")>16000000||!assets.length)throw Error("Invalid built-in asset collection.");
 await copyFile(builtInPath,join(out,"studio-assets-v1.json"));
 console.log("Included "+assets.length+" approved built-in studio assets.");
}else console.log("Optional built-in studio collection not committed; shared and local asset libraries remain available.");

// Brand assets are UI-only. Publish the reviewed SVG masters, not the creative
// asset pack, private portfolio, or source bundle.
const identity=JSON.parse(await readFile(join(here,"..","inklith-identity-v1.json"),"utf8"));
if(identity.version!==1||!Array.isArray(identity.files)||identity.files.length!==70)throw Error("Invalid identity kit.");
const identityPaths=new Set();
for(const asset of identity.files){
 const p=asset.path;
 if(typeof p!=="string"||identityPaths.has(p)||typeof asset.content!=="string")throw Error("Invalid brand asset");
 identityPaths.add(p);
 if(p==="README.md"||p==="asset-manifest.json")continue;
 if(p!=="design-tokens.css"&&!/^(01-brand|02-surfaces|03-toolbar|04-workspaces|05-empty-states)\/[a-z0-9-]+\.svg$/.test(p))throw Error("Unexpected brand path: "+p);
 if(p.endsWith(".svg")&&(!asset.content.startsWith("<svg")||!asset.content.endsWith("</svg>")||/<script|<foreignObject|\son\w+=/i.test(asset.content)))throw Error("Invalid brand SVG");
 const target=join(out,"brand",p);
 await mkdir(dirname(target),{recursive:true});await writeFile(target,asset.content,"utf8");
}
if([...identityPaths].filter(p=>p.endsWith(".svg")).length!==67)throw Error("Incomplete identity kit");
console.log("Published 67 Inklith identity SVGs and design tokens.");

 // Exact reviewed Asset Core paths; no private project, portfolio, or arbitrary directory copy.
 const coreRoot=join(here,"..","..","asset-core");
 const coreFiles=["original/lineweight-profiles.json","original/pressure-curves.json","original/chromatic-families.json","original/construction-shapes.json","original/brush-tips.json","original/material-maps-1.json","original/material-maps-2.json","original/material-maps-3.json","original/lighting-rigs.json","original/regression-fixtures.json","original/print-calibration.json","original/lettering-guides.json","vendor/makehuman/base.obj","vendor/makehuman/LICENSE.ASSETS.md","vendor/mypaint/ink-and-texture.json","vendor/mypaint/paint-and-dab.json","vendor/upstream-license-records.json","manifest-part-01.json","manifest-part-02.json","README.md"];
 const sharedRuntime=await readFile(join(coreRoot,"runtime.mjs"),"utf8");
 if(sharedRuntime!==await readFile(join(here,"..","asset-core-runtime.mjs"),"utf8"))throw Error("Asset Core runtime mirror differs from shared source.");
 for(const file of coreFiles){const target=join(out,"asset-core",file);await mkdir(dirname(target),{recursive:true});await copyFile(join(coreRoot,file),target);}
 console.log("Published allowlisted Asset Core packs for on-demand authenticated loading.");
