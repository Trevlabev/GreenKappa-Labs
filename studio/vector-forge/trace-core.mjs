import {roundPolygon,fitRasterContour} from "./advanced.mjs";
import {partitionSemanticRegions} from "./semantic-trace.mjs";
export function traceRaster(rgba,w,h,opts={}){
 const extended=opts.extended===true, pixelBudget=extended?262144:102400, edge=extended?512:320;
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>edge||h>edge||w*h>pixelBudget||rgba.length!==w*h*4)throw Error(`Trace input exceeds the ${edge}×${edge} pixel budget.`);
 if(extended&&Array.isArray(opts.semanticRegions)&&opts.semanticRegions.length&&w*h>102400)throw Error("Full-frame guided partition remains bounded to 320 px. Use independent component or composite reconstruction for higher detail.");
 const clamp=(v,a,b,f)=>Number.isFinite(Number(v))?Math.min(b,Math.max(a,Math.round(Number(v)))):f;
 const colors=clamp(opts.colors,2,extended?64:32,16),minArea=clamp(opts.minArea,1,40,3),removeWhite=opts.removeWhite===true;
 const hist=new Map(),n=w*h,labels=new Int16Array(n).fill(-1);
 for(let i=0;i<n;i++){const k=i*4,r=rgba[k],g=rgba[k+1],b=rgba[k+2];if(rgba[k+3]<96||removeWhite&&Math.min(r,g,b)>244)continue;const key=(r>>3)*1024+(g>>3)*32+(b>>3);const p=hist.get(key)||[0,0,0,0];p[0]+=r;p[1]+=g;p[2]+=b;p[3]++;hist.set(key,p);}
 if(!hist.size)throw Error("No visible pixels to trace.");
 const points=[...hist.values()].map(p=>({rgb:p.slice(0,3).map(v=>v/p[3]),n:p[3]}));
 function measure(a){const lo=[255,255,255],hi=[0,0,0];let weight=0;for(const p of a){weight+=p.n;for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],p.rgb[j]);hi[j]=Math.max(hi[j],p.rgb[j]);}}const ranges=hi.map((v,j)=>v-lo[j]),axis=ranges.indexOf(Math.max(...ranges));return {a,axis,weight,score:ranges[axis]*Math.sqrt(weight)};}
 let boxes=[measure(points)];while(boxes.length<colors){boxes.sort((a,b)=>b.score-a.score);const i=boxes.findIndex(b=>b.a.length>1&&b.score>0);if(i<0)break;const box=boxes.splice(i,1)[0],a=box.a.sort((p,q)=>p.rgb[box.axis]-q.rgb[box.axis]);let cut=1,total=a[0].n;while(cut<a.length-1&&total<box.weight/2){total+=a[cut].n;cut++;}boxes.push(measure(a.slice(0,cut)),measure(a.slice(cut)));}
 const palette=boxes.map(({a,weight})=>[0,1,2].map(j=>Math.round(a.reduce((s,p)=>s+p.rgb[j]*p.n,0)/weight)));
 const semantic=Array.isArray(opts.semanticRegions)&&opts.semanticRegions.length?partitionSemanticRegions(w,h,opts.semanticRegions):null,paletteSize=palette.length;
 const partitionOf=label=>Math.floor(label/paletteSize);
 const nearest=new Map();for(let i=0;i<n;i++){const k=i*4,r=rgba[k],g=rgba[k+1],b=rgba[k+2];if(rgba[k+3]<96||removeWhite&&Math.min(r,g,b)>244)continue;const key=(r>>3)*1024+(g>>3)*32+(b>>3);if(!nearest.has(key)){const p=hist.get(key),c=p.slice(0,3).map(v=>v/p[3]);let best=0,dist=Infinity;palette.forEach((q,j)=>{const d=.25*(c[0]-q[0])**2+.5*(c[1]-q[1])**2+.25*(c[2]-q[2])**2;if(d<dist){dist=d;best=j;}});nearest.set(key,best);}labels[i]=nearest.get(key)+(semantic?semantic.labels[i]*paletteSize:0);}
 const adjacent=i=>{const x=i%w,y=Math.floor(i/w);return [y?i-w:-1,x<w-1?i+1:-1,y<h-1?i+w:-1,x?i-1:-1];};
 function components(){const seen=new Uint8Array(n),out=[];for(let i=0;i<n;i++){if(seen[i]||labels[i]<0)continue;const color=labels[i],pixels=[i];seen[i]=1;for(let j=0;j<pixels.length;j++)for(const q of adjacent(pixels[j]))if(q>=0&&!seen[q]&&labels[q]===color){seen[q]=1;pixels.push(q);}out.push({color,pixels});}return out;}
 // Merge tiny islands into the most frequent adjacent visible color; never invent opaque pixels.
 for(let pass=0;pass<2;pass++){for(const {color,pixels} of components()){if(pixels.length>=minArea||semantic?.groups[partitionOf(color)]?.protect)continue;const neighbors=new Map();for(const p of pixels)for(const q of adjacent(p))if(q>=0&&labels[q]>=0&&labels[q]!==color&&partitionOf(labels[q])===partitionOf(color))neighbors.set(labels[q],(neighbors.get(labels[q])||0)+1);if(neighbors.size){const target=[...neighbors].sort((a,b)=>b[1]-a[1]||a[0]-b[0])[0][0];for(const p of pixels)labels[p]=target;}}}
 const groups=components().sort((a,b)=>semantic?partitionOf(a.color)-partitionOf(b.color)||b.pixels.length-a.pixels.length:b.pixels.length-a.pixels.length);if(groups.length>1500)throw Error("Too many disconnected regions. Reduce detail or increase minimum region size.");
 const stride=w+1,paths=[],contours=[];let commands=0;
 for(const {color,pixels} of groups){
  const edges=[],byStart=new Map();
  function edge(a,b,dir){const e={a,b,dir,used:false};edges.push(e);const list=byStart.get(a)||[];list.push(e);byStart.set(a,list);}
  for(const p of pixels){const x=p%w,y=Math.floor(p/w),v=y*stride+x,q=adjacent(p);if(q[0]<0||labels[q[0]]!==color)edge(v,v+1,0);if(q[1]<0||labels[q[1]]!==color)edge(v+1,v+1+stride,1);if(q[2]<0||labels[q[2]]!==color)edge(v+1+stride,v+stride,2);if(q[3]<0||labels[q[3]]!==color)edge(v+stride,v,3);}
  const loops=[];
  for(const start of edges){if(start.used)continue;let e=start,ring=[e.a],guard=0;for(;;){e.used=true;ring.push(e.b);if(e.b===start.a)break;const next=(byStart.get(e.b)||[]).filter(k=>!k.used);if(!next.length||++guard>edges.length)throw Error("Boundary reconstruction failed.");const rank=d=>[1,0,3,2].indexOf((d-e.dir+4)%4);next.sort((a,b)=>rank(a.dir)-rank(b.dir));e=next[0];}
   ring.pop();const pts=ring.map(v=>[v%stride,Math.floor(v/stride)]);const simplified=pts.filter((p,i)=>{const a=pts[(i+pts.length-1)%pts.length],b=pts[(i+1)%pts.length];return (p[0]-a[0])*(b[1]-p[1])!==(p[1]-a[1])*(b[0]-p[0]);});
   if(simplified.length>=3){if(opts.returnContours===true)contours.push(simplified);commands+=simplified.length;loops.push(opts.smoothing===true&&!semantic?fitRasterContour(simplified):roundPolygon(simplified,0));}
  }
  if(loops.length){const hex="#"+palette[color%paletteSize].map(v=>v.toString(16).padStart(2,"0")).join("");paths.push({d:loops.join(" "),fill:hex,pixels:pixels.length,color:color%paletteSize,group:partitionOf(color)});}
 }
 if(commands>20000)throw Error("Trace exceeds editable geometry budget. Lower resolution or color count.");
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'"><title>Local raster reconstruction</title>'+paths.map((p,i)=>'<path id="vf-trace-'+i+'" data-vf-label="Color '+(p.color+1)+' / region '+(i+1)+'" fill="'+p.fill+'" fill-rule="evenodd" d="'+p.d+'"/>').join("")+'</svg>';
 if(svg.length>175000)throw Error("Trace exceeds AI-compatible size. Reduce resolution or color count.");
 return {svg,regions:paths.length,colors:palette.length,commands,width:w,height:h,...(extended?{extended:true}:{}),...(semantic?{semantic:{groups:semantic.groups,regionGroups:paths.map(p=>p.group)}}:{}),...(opts.returnContours===true?{contours}:{})};
}
