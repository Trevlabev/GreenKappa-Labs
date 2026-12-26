// Research-only adapter. Never packaged in Worker runtime.
// Isolated PaperScope; input is path data, not arbitrary SVG or markup.
import {normalizePathData} from "../svg-path.mjs";
const methods={union:"unite",intersect:"intersect",subtract:"subtract",xor:"exclude"};
export function prepareGeometryRequest(raw){
 if(!raw||!Array.isArray(raw.paths)||raw.paths.length<1||raw.paths.length>12||!Object.hasOwn(methods,raw.operation)&&raw.operation!=="offset")throw Error("Invalid geometry request.");
 if(raw.operation==="offset"&&(raw.paths.length!==1||!Number.isFinite(raw.distance)||Math.abs(raw.distance)>24))throw Error("Offset budget exceeded.");
 const paths=raw.paths.map(d=>{if(typeof d!=="string"||d.length>40000)throw Error("Path size budget exceeded.");const clean=normalizePathData(d);if((clean.match(/[MmLlHhVvCcSsQqTtAaZz]/g)||[]).length>1000)throw Error("Path segment budget exceeded.");return clean;});
 // Limit total input complexity as well as per-path complexity.
 if(paths.reduce((n,d)=>n+d.length,0)>100000)throw Error("Combined geometry budget exceeded.");
 if(raw.operation!=="offset"&&paths.length<2)throw Error("Boolean operation needs at least two operands.");
 return {operation:raw.operation,paths,...(raw.operation==="offset"?{distance:raw.distance}:{})};
}
export function validateGeometryOutput(result){
 if(!result||!Number.isFinite(result.area)||result.area<0||typeof result.d!=="string")throw Error("Invalid geometry result.");
 if(result.d===""){if(result.area>1e-7)throw Error("Nonempty area has no path.");return {d:"",area:0};}
 return {d:normalizePathData(result.d),area:result.area};
}
// This function is serialized into a fresh, network-disabled browser page.
// No closure dependencies, no importSVG, no access to actual artwork.
export function executePaperGeometry(request){
 const scope=new globalThis.paper.PaperScope();scope.setup(new scope.Size(128,128));scope.settings.insertItems=false;
 try{
  const paths=request.paths.map(d=>scope.PathItem.create({pathData:d,insert:false}));
  let result=paths[0];
  if(request.operation==="offset")result=result.offset(request.distance,{join:"miter",insert:false});
  else{const methods={union:"unite",intersect:"intersect",subtract:"subtract",xor:"exclude"};for(let i=1;i<paths.length;i++)result=result[methods[request.operation]](paths[i],{insert:false});}
  if(result.isEmpty())return {d:"",area:0};
  return {d:result.pathData,area:Math.abs(result.area)};
 }finally{scope.project.remove();}
}
