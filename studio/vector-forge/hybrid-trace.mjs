// Local fidelity-guarded curve refinement. Only operates on native trace output.
import {loadPrecisionLibrary} from "./precision-geometry.mjs";
import {normalizePathData} from "./svg-path.mjs";
import {protectedPixelsUnchanged} from "./semantic-trace.mjs";
const count=d=>(d.match(/[MmLlHhVvCcSsQqTtAaZz]/g)||[]).length;
export function measureTrace(reference,actual){
 if(reference.length!==actual.length||!reference.length||reference.length%4)throw Error("Trace comparison dimensions differ.");
 let error=0,alpha=0,intersection=0,union=0,falseOpaque=0,partial=0;
 for(let i=0;i<reference.length;i+=4){const a=reference[i+3],b=actual[i+3];alpha+=Math.abs(a-b);error+=Math.max(Math.abs(a-b),...[0,1,2].map(c=>Math.abs(reference[i+c]*a/255-actual[i+c]*b/255)));if(a>=128||b>=128)union++;if(a>=128&&b>=128)intersection++;if(a===0&&b>=128)falseOpaque++;if(a>0&&a<255)partial++;}
 const n=reference.length/4;return {error:error/n,alphaError:alpha/n,iou:union?intersection/union:1,falseOpaque,partialFraction:partial/n};
}
export function acceptTraceMetrics(before,after,bytesBefore,bytesAfter){
 return Number.isFinite(after.error)&&bytesAfter<bytesBefore&&after.error<=before.error+.15&&after.alphaError<=before.alphaError+.1&&after.iou>=before.iou-.002&&after.falseOpaque<=before.falseOpaque;
}
export function acceptRegionMask(before,after){
 if(before.length!==after.length)return false;
 let area=0,other=0,changed=0,added=0,lost=0;
 for(let i=3;i<before.length;i+=4){const a=before[i]>=128,b=after[i]>=128;area+=+a;other+=+b;changed+=+(a!==b);added+=+(!a&&b);lost+=+(a&&!b);}
 // Tiny marks cannot be discarded; a region may change at most 1% of its occupied samples.
 return area>0&&other>0&&changed<=Math.floor(area*.01)&&added<=Math.floor(area*.0075)&&lost<=Math.floor(area*.0075);
}
const point=p=>[p.x,p.y],plus=(a,b)=>[a.x+b.x,a.y+b.y],pair=p=>p.map(n=>Number(n.toFixed(3))).join(" ");
function absolutePath(item){
 const paths=item.children?.length?item.children:[item];
 return paths.map(p=>{
  const s=p.segments;if(!s?.length||!p.closed)throw Error("Open or empty fitted contour.");
  let d="M"+pair(point(s[0].point));
  for(let i=0;i<s.length;i++){
   const a=s[i],b=s[(i+1)%s.length],curved=a.handleOut.length>1e-8||b.handleIn.length>1e-8;
   if(curved)d+="C"+pair(plus(a.point,a.handleOut))+" "+pair(plus(b.point,b.handleIn))+" "+pair(point(b.point));
   else if(i+1<s.length)d+="L"+pair(point(b.point));
  }return d+"Z";
 }).join(" ");
}
export async function refineNativeTrace(result,reference,{cancelled=()=>false,tolerance=.55,protectedIds=[],protectedMask=null}={}){
 const w=result.width,h=result.height;if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w*h>(result.extended===true?262144:102400)||w>(result.extended===true?512:320)||h>(result.extended===true?512:320)||reference.length!==w*h*4)throw Error("Invalid trace sample.");
 const svg=new DOMParser().parseFromString(result.svg,"image/svg+xml").documentElement;
 if(svg.localName!=="svg"||svg.querySelector("parsererror")||svg.querySelectorAll("*").length>1501)throw Error("Unexpected native trace document.");
 const paths=[...svg.querySelectorAll("path")];if(!paths.length||paths.length!==result.regions||paths.some(p=>p.parentNode!==svg||p.hasAttribute("transform")||!/^#[0-9a-f]{6}$/i.test(p.getAttribute("fill")||"")||p.getAttribute("fill-rule")!=="evenodd"))throw Error("Unexpected native trace geometry.");
 const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;const ctx=canvas.getContext("2d",{willReadFrequently:true});if(!ctx)throw Error("Canvas comparison unavailable.");
 const render=nodes=>{ctx.clearRect(0,0,w,h);for(const p of nodes){ctx.fillStyle=p.getAttribute("fill");ctx.fill(new Path2D(normalizePathData(p.getAttribute("d"))),"evenodd");}return ctx.getImageData(0,0,w,h).data;};
 let scope,attempted=0,accepted=0;
 try{
 const baselinePixels=render(paths),baseline=measureTrace(reference,baselinePixels),protectedSet=new Set(protectedIds),initialBytes=result.svg.length,partial=baseline.partialFraction;
 if(partial>.02)return {...result,hybrid:{attempted:0,accepted:0,baseline,final:baseline,reason:"Partial alpha is significant; kept native trace. Raster source is needed for true translucency."}};
 const paper=await loadPrecisionLibrary();if(cancelled())throw Error("Reconstruction canceled.");
 scope=new paper.PaperScope();scope.setup(new scope.Size(128,128));scope.settings.insertItems=false;
 // Bound full-canvas readbacks and work on the largest potential reductions first.
 const budget=Math.min(48,Math.floor(3200000/(w*h))),ranked=paths.map(p=>({p,d:normalizePathData(p.getAttribute("d"))})).filter(x=>!protectedSet.has(x.p.id)&&count(x.d)>=12&&count(x.d)<=500&&x.d.length<=24000).sort((a,b)=>b.d.length-a.d.length).slice(0,budget);
 const changed=[];
 for(const {p,d} of ranked){
  if(cancelled())throw Error("Reconstruction canceled.");
  attempted++;
  let item;try{
   item=scope.PathItem.create({pathData:d,insert:false});
   const parts=item.children?.length?[...item.children]:[item];if(parts.some(s=>!s.closed||s.segments.length<4))continue;
   for(const part of parts)part.simplify(Math.max(.1,Math.min(1,Number(tolerance)||.55)));
   const next=normalizePathData(absolutePath(item));
   if(count(next)>=count(d)||next.length>=d.length)continue;
   const before=render([p]);p.setAttribute("d",next);
   let pass=false;try{pass=acceptRegionMask(before,render([p]));}finally{if(!pass)p.setAttribute("d",d);}
   if(pass){changed.push([p,d]);accepted++;}
  }catch{p.setAttribute("d",d);}finally{item?.remove();}
  // Keep the UI responsive and permit cancel/selection changes between bounded attempts.
  if(attempted%3===0)await new Promise(resolve=>setTimeout(resolve,0));
 }
 if(cancelled())throw Error("Reconstruction canceled.");
 const output=new XMLSerializer().serializeToString(svg),afterPixels=render(paths),after=measureTrace(reference,afterPixels);
 if(!accepted||output.length>175000||!protectedPixelsUnchanged(baselinePixels,afterPixels,protectedMask)||!acceptTraceMetrics(baseline,after,initialBytes,output.length)){
  return {...result,hybrid:{attempted,accepted:0,baseline,final:baseline,reason:accepted?"Whole-art fidelity gate kept native geometry.":"No safe reduction; retained native geometry."}};
 }
 return {...result,svg:output,commands:paths.reduce((n,p)=>n+count(p.getAttribute("d")),0),hybrid:{attempted,accepted,baseline,final:after,bytesBefore:initialBytes,bytesAfter:output.length,reason:"Guarded curve refinement accepted."}};
 }finally{scope?.project?.remove();canvas.width=canvas.height=1;}
}
