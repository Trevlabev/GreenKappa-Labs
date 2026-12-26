// Optional, local precision engine. Only validated source fill geometry; no importSVG.
import {normalizePathData} from "./svg-path.mjs";
const methods={union:"unite",intersect:"intersect",subtract:"subtract",xor:"exclude"};
const limit=1000000;
function num(v){if(!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(String(v))||!Number.isFinite(Number(v))||Math.abs(Number(v))>limit)throw Error("Precision requires bounded numeric coordinates, not percentages or units.");return Number(v);}
function closed(d){const s=normalizePathData(d);if(s.length>40000||!s.split(/(?=[Mm])/).every(p=>/[zZ]$/.test(p.trim())))throw Error("Precision requires closed subpaths; choose Sampled for open strokes.");return s;}
export function shapePath(el){
 const v=(k,d=0)=>num(el.getAttribute(k)??d),pos=k=>{const n=v(k);if(n<=0)throw Error("Shape has no filled area.");return n;};
 switch(el.localName){
 case "path":return closed(el.getAttribute("d")||"");
 case "rect":{const x=v("x"),y=v("y"),w=pos("width"),h=pos("height");let rx=el.hasAttribute("rx")?v("rx"):v("ry"),ry=el.hasAttribute("ry")?v("ry"):rx;if(rx<0||ry<0)throw Error("Invalid corner radius.");rx=Math.min(rx,w/2);ry=Math.min(ry,h/2);if(!rx||!ry)return "M"+x+" "+y+"H"+(x+w)+"V"+(y+h)+"H"+x+"Z";return "M"+(x+rx)+" "+y+"H"+(x+w-rx)+"A"+rx+" "+ry+" 0 0 1 "+(x+w)+" "+(y+ry)+"V"+(y+h-ry)+"A"+rx+" "+ry+" 0 0 1 "+(x+w-rx)+" "+(y+h)+"H"+(x+rx)+"A"+rx+" "+ry+" 0 0 1 "+x+" "+(y+h-ry)+"V"+(y+ry)+"A"+rx+" "+ry+" 0 0 1 "+(x+rx)+" "+y+"Z";}
 case "circle":case "ellipse":{const x=v("cx"),y=v("cy"),rx=pos(el.localName==="circle"?"r":"rx"),ry=el.localName==="circle"?rx:pos("ry");return "M"+(x-rx)+" "+y+"A"+rx+" "+ry+" 0 1 0 "+(x+rx)+" "+y+"A"+rx+" "+ry+" 0 1 0 "+(x-rx)+" "+y+"Z";}
 case "polygon":{const p=String(el.getAttribute("points")||"").trim().split(/[\s,]+/).map(num);if(p.length<6||p.length%2)throw Error("Invalid polygon.");return "M"+Array.from({length:p.length/2},(_,i)=>p[2*i]+" "+p[2*i+1]).join(" L")+"Z";}
 default:throw Error("Precision supports closed paths, rectangles, circles, ellipses and polygons.");
 }
}
function inherited(el,k,d){for(let p=el;p;p=p.parentElement)if(p.hasAttribute(k))return p.getAttribute(k).trim();return d;}
export function precisionOperand(el,root){
 if(!el||!root?.contains(el)||el===root)throw Error("Select a source component.");
 if(el.closest('[mask],[clip-path],[data-vf-owner],[display="none"],[visibility="hidden"]'))throw Error("Precision cannot resolve clipped, masked or baked geometry. Choose Sampled.");
 if(inherited(el,"fill-rule","nonzero")!=="nonzero")throw Error("Use Sampled for even-odd fill.");
 if(["none","transparent"].includes(inherited(el,"fill","#000000").toLowerCase())||Number(inherited(el,"fill-opacity","1"))<=0)throw Error("Precision requires a visible fill; strokes are ignored.");
 let m=new DOMMatrix(),p=el;
 for(;p&&p!==root;p=p.parentElement){
  if(Number(p.getAttribute("opacity")??1)<=0)throw Error("Invisible component.");
  if(p!==el&&p.localName!=="g")throw Error("Unsupported ancestor.");
  if(p.hasAttribute("transform")){const l=p.transform?.baseVal;if(!l||!l.numberOfItems)throw Error("Invalid affine transform.");let local=new DOMMatrix();for(let i=0;i<l.numberOfItems;i++){const t=l.getItem(i).matrix;local=local.multiply(new DOMMatrix([t.a,t.b,t.c,t.d,t.e,t.f]));}m=local.multiply(m);}
 }
 if(p!==root||root.hasAttribute("transform")||Number(root.getAttribute("opacity")??1)<=0)throw Error("Unsupported root transform or visibility.");
 return {d:shapePath(el),matrix:[m.a,m.b,m.c,m.d,m.e,m.f]};
}
export function validatePrecisionRequest(raw){
 if(!raw||!Array.isArray(raw.operands)||!raw.operands.length||raw.operands.length>12||!Object.hasOwn(methods,raw.operation)&&!["offset","border"].includes(raw.operation))throw Error("Invalid precision operation.");
 const offset=["offset","border"].includes(raw.operation);
 if(offset&&(raw.operands.length!==1||!Number.isFinite(raw.distance)||Math.abs(raw.distance)>24||raw.operation==="border"&&!raw.distance))throw Error("Precision offset/border requires one component and ±24 artboard units.");
 if(!offset&&raw.operation!=="union"&&raw.operands.length<2)throw Error("Select at least two components.");
 let segments=0,chars=0;
 const operands=raw.operands.map(o=>{const d=closed(o.d),matrix=o.matrix;if(!Array.isArray(matrix)||matrix.length!==6||matrix.some(v=>!Number.isFinite(v)||Math.abs(v)>limit)||Math.abs(matrix[0]*matrix[3]-matrix[1]*matrix[2])<1e-12)throw Error("Invalid affine matrix.");segments+=(d.match(/[MmLlHhVvCcSsQqTtAaZz]/g)||[]).length;chars+=d.length;return {d,matrix:[...matrix]};});
 if(segments>600||chars>80000)throw Error("Precision complexity budget exceeded. Select fewer shapes or use Sampled.");
 return {operation:raw.operation,operands,...(offset?{distance:raw.distance}:{})};
}
let libraryPromise;
export function loadPrecisionLibrary(){
 if(!libraryPromise)libraryPromise=new Promise((resolve,reject)=>{
 const s=document.createElement("script");s.src=new URL("./vendor/paper-core.js",import.meta.url).href;
 const timer=setTimeout(()=>{s.remove();reject(Error("Precision library load timed out. Choose Sampled."));},15000);
 s.onload=()=>{clearTimeout(timer);if(globalThis.paper?.version==="0.17.0"&&globalThis.paper.PaperScope)resolve(globalThis.paper);else{s.remove();reject(Error("Precision library version mismatch."));}};
 s.onerror=()=>{clearTimeout(timer);s.remove();reject(Error("Precision library unavailable. Choose Sampled."));};document.head.append(s);
 }).catch(e=>{libraryPromise=null;throw e;});return libraryPromise;
}
export function computePrecision(paper,raw){
 const req=validatePrecisionRequest(raw),scope=new paper.PaperScope();scope.setup(new scope.Size(128,128));scope.settings.insertItems=false;
 try{
 const items=req.operands.map(o=>{const p=scope.PathItem.create({pathData:o.d,insert:false});p.transform(new scope.Matrix(...o.matrix));const b=p.bounds;if(![b.x,b.y,b.width,b.height].every(v=>Number.isFinite(v)&&Math.abs(v)<=limit))throw Error("Transformed geometry exceeds budget.");return p;});
 let result=items[0],op=req.operation;
 if(op==="offset"||op==="border"){const a=req.distance===0?result.clone({insert:false}):result.offset(req.distance,{join:"miter",insert:false});result=op==="offset"?a:req.distance>0?a.subtract(result,{insert:false}):result.subtract(a,{insert:false});}
 else for(let i=1;i<items.length;i++)result=result[methods[op]](items[i],{insert:false});
 if(result.isEmpty()||Math.abs(result.area)<1e-8)return {d:"",area:0,bounds:null};
 const d=normalizePathData(result.pathData),area=Math.abs(result.area),b=result.bounds,bounds=[b.x,b.y,b.width,b.height];
 if(!Number.isFinite(area)||d.length>200000||!bounds.every(v=>Number.isFinite(v)&&Math.abs(v)<=limit))throw Error("Precision result exceeds output budget.");
 return {d,area,bounds};
 }finally{scope.project.remove();}
}
export async function precisionGeometry(raw){const req=validatePrecisionRequest(raw);return computePrecision(await loadPrecisionLibrary(),req);}
