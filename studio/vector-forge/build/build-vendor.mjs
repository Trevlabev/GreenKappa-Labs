// Run on developer computer, not on iPad. Reuses the verified acquisition workspace.
import {readFile,mkdir,copyFile,writeFile,rm,mkdtemp} from "node:fs/promises";
import {join,resolve,dirname} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
const here=dirname(fileURLToPath(import.meta.url));
const acquired=resolve(process.argv[2]||join(process.env.USERPROFILE||process.env.HOME||".","VectorForge-Research","packages"));
const modules=join(acquired,"node_modules");
const expected={"culori":"4.0.2","perfect-freehand":"1.2.3","vite":"8.4.0"};
for(const [pkg,version] of Object.entries(expected)){const p=JSON.parse(await readFile(join(modules,pkg,"package.json"),"utf8"));if(p.version!==version)throw Error(pkg+" expected "+version+", got "+p.version+". Review lockfile and update approved versions before building.");}
const {build}=await import(pathToFileURL(join(modules,"vite","dist","node","index.js")).href);
const tmp=await mkdtemp(join(acquired,"vf-vendor-"));
const out=join(here,"..","vendor");await mkdir(out,{recursive:true});
try{
 const entry=join(tmp,"entry.mjs");await copyFile(join(here,"vendor-entry.mjs"),entry);
 await build({root:tmp,configFile:false,logLevel:"info",build:{target:"safari16.4",lib:{entry,formats:["es"],fileName:()=>"graphics.mjs"},outDir:out,emptyOutDir:false,minify:true,sourcemap:false}});
 for(const pkg of ["culori","perfect-freehand"]){let license;for(const name of ["LICENSE","LICENSE.md","LICENSE.txt","LICENCE"]){try{license=await readFile(join(modules,pkg,name),"utf8");break;}catch(e){if(e.code!=="ENOENT")throw e;}}if(!license)throw Error("Missing license for "+pkg);await writeFile(join(out,pkg+"-LICENSE.txt"),license);}
 await writeFile(join(out,"BUILD.json"),JSON.stringify({versions:expected,source:"local acquired npm packages",builtAt:new Date().toISOString()},null,2));
 console.log("Built optional local browser bundle in "+out);
}finally{await rm(tmp,{recursive:true,force:true});}
