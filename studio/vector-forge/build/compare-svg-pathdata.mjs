// Developer-only comparison; explicitly provide a reviewed compiled ESM entry.
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {normalizePathData,isValidPathData} from "../svg-path.mjs";
const cases=JSON.parse(await readFile(new URL("./path-policy-fixtures.json",import.meta.url),"utf8"));
if(!process.argv[2])throw Error("Usage: node build/compare-svg-pathdata.mjs /path/to/reviewed/dist/index.js");
const {SVGPathData}=await import(pathToFileURL(resolve(process.argv[2])).href);
const accepts=f=>{try{f();return true;}catch{return false;}};
const rows=cases.map(({name,d,expected})=>({name,expected,native:isValidPathData(d),upstreamRaw:accepts(()=>SVGPathData.parse(d)),guarded:accepts(()=>SVGPathData.parse(normalizePathData(d)))}));
console.log(JSON.stringify({cases:rows,nativeMatches:rows.filter(x=>x.native===x.expected).length,rawMatches:rows.filter(x=>x.upstreamRaw===x.expected).length,guardedMatches:rows.filter(x=>x.guarded===x.expected).length},null,2));
if(rows.some(x=>x.native!==x.expected||x.guarded!==x.expected))process.exitCode=1;
