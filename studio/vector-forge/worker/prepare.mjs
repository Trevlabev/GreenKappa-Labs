import {validateAssetPack} from "../asset-core.mjs";
import {mkdir,copyFile,rm,access,readFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import {join,dirname} from "node:path";
const here=dirname(fileURLToPath(import.meta.url)),out=join(here,"public");
await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});
for(const file of ["index.html","studio.css","inklith-icon.svg","core.mjs","app.mjs","trace-core.mjs","trace-worker.mjs","advanced.mjs","linework.mjs","finish-presets.mjs","asset-core.mjs","brush.mjs","psd.mjs"])await copyFile(join(here,"..",file),join(out,file));
console.log("Prepared twelve public-safe runtime files; no source, credentials or private references copied.");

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
