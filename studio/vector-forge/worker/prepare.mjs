import {mkdir,copyFile,rm} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import {join,dirname} from "node:path";
const here=dirname(fileURLToPath(import.meta.url)),out=join(here,"public");
await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});
for(const file of ["index.html","studio.css","core.mjs","app.mjs","trace-core.mjs","trace-worker.mjs","advanced.mjs","psd.mjs"])await copyFile(join(here,"..",file),join(out,file));
console.log("Prepared eight public-safe runtime files; no source, credentials or private references copied.");
