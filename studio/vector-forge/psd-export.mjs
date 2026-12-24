import {folderForLayer,readLayerFolders,writeLayerFolders} from "./layer-folders.mjs";
import {CLIP_BASE,stripLayerClipRendering} from "./layer-clip.mjs";
import {layerBlend,psdBlend} from "./layer-blend.mjs";
// PSD interoperability. Only the local, self-hosted library sees artwork.
import {alphaBounds} from "./psd.mjs";
export const PSD_COMPONENT_LIMIT=256,PSD_STACK_PIXEL_BUDGET=12000000;
// Group-level effects operate on a composited subtree. Splitting that subtree
// into normal PSD layers changes its alpha or interaction with the backdrop.
const NON_PAINT=new Set(["defs","title","desc","metadata","style","linearGradient","radialGradient","clipPath","mask","pattern","filter","marker","symbol"]);
const GROUP_EFFECTS=["opacity","mask","clip-path","filter","mix-blend-mode","isolation","enable-background","style"];
export function canSplitPSDGroup(el){
 const own=el.getAttribute("data-vf-label");
 return el.localName==="g"&&el.getAttribute("data-vf-raster")!=="tile-layer"&&!GROUP_EFFECTS.some(k=>el.hasAttribute(k))&&!el.hasAttribute("data-vf-owner")&&!el.hasAttribute("class")&&!String(own||"").startsWith("Linework / ");
}
// Raw trusted interchange fixtures may have group opacity or other compositing
// styles. Those stay in the isolated artwork pixels rather than being treated
// as a native layer blend. Application SVG admission remains strictly separate.
export function psdLayerBlend(el){
 const declarations=(el.getAttribute("style")||"").split(";").map(s=>s.trim()).filter(s=>/^mix-blend-mode\s*:/i.test(s));
 if(declarations.length>1)throw Error("Conflicting layer blend declarations.");
 const mode=declarations.length?declarations[0].replace(/^mix-blend-mode\s*:\s*/i,"").trim():el.getAttribute("mix-blend-mode")||"normal";
 return layerBlend(mode);
}
export function layerAtoms(svg,mode="groups"){
 const atoms=[],clipBases=new Set([...svg.children].filter(e=>e.hasAttribute(CLIP_BASE)).map(e=>e.getAttribute(CLIP_BASE)));function walk(el,path=[]){
  for(const ch of [...el.children]){
   if(NON_PAINT.has(ch.localName)||ch.getAttribute("display")==="none"||ch.getAttribute("visibility")==="hidden"||/(?:^|;)\s*(?:display\s*:\s*none|visibility\s*:\s*hidden)\s*(?:!important\s*)?(?:;|$)/i.test(ch.getAttribute("style")||""))continue;
   const own=ch.getAttribute("data-vf-label"),name=own||ch.id||ch.localName,trail=[...path,name];
   const safe=canSplitPSDGroup(ch)&&!clipBases.has(ch.id)&&!ch.hasAttribute(CLIP_BASE);
   if(mode==="components"&&safe)walk(ch,trail);else{let root=ch;while(root.parentElement&&root.parentElement!==svg)root=root.parentElement;const folder=folderForLayer(svg,root.id);atoms.push({el:ch,name:trail.join(" / "),blend:psdLayerBlend(ch),clipBase:ch.getAttribute(CLIP_BASE),layerId:ch.id,folder:folder?{id:folder.id,name:folder.name}:null});}
  }
 }walk(svg);return atoms;
}
export function isolatePSDLayer(svg,mode,first,last,{rawClipping=false}={}){
 const count=layerAtoms(svg,mode).length;
 if(!Number.isInteger(first)||!Number.isInteger(last)||first<0||last<=first||last>count)throw Error("Invalid PSD layer selection.");
 return isolateArtworkAtoms(svg,mode,Array.from({length:last-first},(_,i)=>first+i),{rawClipping});
}
// Exact original stacking and dependencies for a non-contiguous production
// partition. No layer/clip mutation on source, no flattening across groups.
export function isolateArtworkAtoms(svg,mode,indices,{rawClipping=false}={}){
 const clone=svg.cloneNode(true),parts=layerAtoms(clone,mode);
 if(!Array.isArray(indices)||!indices.length||new Set(indices).size!==indices.length||indices.some(i=>!Number.isInteger(i)||i<0||i>=parts.length))throw Error("Invalid source layer selection.");
 const wanted=new Set(indices),picked=parts.filter((_,i)=>wanted.has(i)),keep=new Set(picked.map(a=>a.el)),dependencies=new Set();
 for(const {el,clipBase} of picked){if(!clipBase)continue;if(rawClipping){stripLayerClipRendering(el);continue;}const base=[...clone.querySelectorAll("[id]")].find(n=>n.id===clipBase);if(base&&!keep.has(base)&&parts.some(a=>a.el===base))dependencies.add(base);}
 if(dependencies.size){let defs=[...clone.children].find(n=>n.localName==="defs");if(!defs){defs=clone.ownerDocument.createElementNS("http://www.w3.org/2000/svg","defs");clone.prepend(defs);}for(const base of dependencies)defs.append(base.cloneNode(true));}
 parts.forEach(({el},i)=>{if(!wanted.has(i))el.remove();});const rootIds=new Set([...clone.children].map(e=>e.id));writeLayerFolders(clone,readLayerFolders(clone).map(f=>({...f,members:f.members.filter(id=>rootIds.has(id))})).filter(f=>f.members.length));return clone;
}
export function cropPSDLayer(name,rgba,w,h){
 const box=alphaBounds(rgba,w,h),width=box.right-box.left,height=box.bottom-box.top;
 if(width===w&&height===h)return {name,rgba,width,height,left:0,top:0};
 const pixels=new Uint8ClampedArray(width*height*4);
 for(let y=0;y<height;y++){const start=((y+box.top)*w+box.left)*4;pixels.set(rgba.subarray(start,start+width*4),y*width*4);}
 return {name,rgba:pixels,width,height,left:box.left,top:box.top};
}
export function componentRange(total,start=1,end=total){
 if(!Number.isInteger(total)||total<1||!Number.isInteger(start)||!Number.isInteger(end)||start<1||end<start||end>total)throw Error("Invalid component range. Found "+total+" visible components; choose a start and end within that range.");
 const count=end-start+1;
 if(count>PSD_COMPONENT_LIMIT)throw Error("Found "+total+" visible components. A single PSD supports up to "+PSD_COMPONENT_LIMIT+" here. Choose a component range of at most "+PSD_COMPONENT_LIMIT+" without merging individual components.");
 return {first:start-1,last:end,count};
}
export function componentExportSize(vb,requested,maxEdge=1500){
 const edge=Math.max(1,Math.min(1500,Math.floor(Number(requested)||1500),Math.floor(maxEdge)));
 const ratio=vb[2]/vb[3];
 return [Math.max(1,Math.floor(edge*Math.min(1,ratio))),Math.max(1,Math.floor(edge*Math.min(1,1/ratio)))];
}
export function repeatedCompositeCount(layers,master,w,h){
 const target=cropPSDLayer("master",master,w,h);
 // Require actual pixel equivalence; a tiny shape in a large blank canvas is not a duplicate.
 let count=0;
 for(const layer of layers){
  const l=layer.width===undefined?cropPSDLayer(layer.name,layer.rgba,w,h):layer;
  if(l.left!==target.left||l.top!==target.top||l.width!==target.width||l.height!==target.height)continue;
  let same=true;for(let i=0;i<l.rgba.length;i+=4){const a=l.rgba[i+3];if(a!==target.rgba[i+3]||a&&(Math.abs(l.rgba[i]-target.rgba[i])*a/255>1||Math.abs(l.rgba[i+1]-target.rgba[i+1])*a/255>1||Math.abs(l.rgba[i+2]-target.rgba[i+2])*a/255>1)){same=false;break;}}
  if(same)count++;
 }
 return count;
}
let libraryPromise;
export function loadPSDLibrary(){
 if(globalThis.agPsd?.writePsd&&globalThis.agPsd?.readPsd)return Promise.resolve(globalThis.agPsd);
 if(!libraryPromise)libraryPromise=new Promise((resolve,reject)=>{
  const s=document.createElement("script");s.src=new URL("./vendor/ag-psd.js",import.meta.url).href;
  s.onload=()=>globalThis.agPsd?.writePsd&&globalThis.agPsd?.readPsd?resolve(globalThis.agPsd):reject(Error("PSD compatibility library did not initialize."));
  s.onerror=()=>reject(Error("PSD compatibility library could not load. Refresh the app or save individual transparent PNG layers."));
  document.head.append(s);
 }).catch(e=>{libraryPromise=null;throw e;});
 return libraryPromise;
}
// PSD merged preview is independently validated in addition to editable layer records.
// PSD composite RGB is white-matted by the encoder and un-matted on decode;
// tolerate up to two premultiplied byte levels for rounding, but require exact alpha.
export function verifyMergedPSD(w,h,expected,decoded){
 if(!decoded||decoded.width!==w||decoded.height!==h||decoded.data?.length!==expected.length||expected.length!==w*h*4)throw Error("PSD merged preview registration failed.");
 for(let i=0;i<expected.length;i+=4){const a=expected[i+3];if(a!==decoded.data[i+3]||a&&[0,1,2].some(c=>Math.abs(expected[i+c]-decoded.data[i+c])*a/255>2))throw Error("PSD merged preview pixel or alpha mismatch at pixel "+i/4+".");}
}
export async function writeVerifiedPSD(w,h,layers,merged){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||!Array.isArray(layers)||!layers.length||merged?.length!==w*h*4)throw Error("Invalid PSD document dimensions, layers or merged pixels.");
 const lib=await loadPSDLibrary();
 const data=(rgba,width=w,height=h)=>({width,height,data:rgba instanceof Uint8ClampedArray?rgba:new Uint8ClampedArray(rgba)});
 const children=layers.map((l,i)=>{
  const width=l.width??w,height=l.height??h,left=l.left??0,top=l.top??0;
  if(![width,height,left,top].every(Number.isInteger)||width<1||height<1||left<0||top<0||left+width>w||top+height>h||l.rgba.length!==width*height*4)throw Error("Invalid registered layer: "+l.name);
  return {name:l.name.slice(0,100),id:i+1,top,left,bottom:top+height,right:left+width,opacity:1,blendMode:psdBlend(l.blend??"normal"),...(l.clipping?{clipping:true}:{}),imageData:data(l.rgba,width,height)};
 });
 const hierarchy=[];let activeFolder=null,activeGroup=null;
 for(let i=0;i<children.length;i++){const f=layers[i].folder;if(f){if(activeFolder!==f.id){activeFolder=f.id;activeGroup={name:f.name.slice(0,100),opened:true,children:[]};hierarchy.push(activeGroup);}activeGroup.children.push(children[i]);}else{activeFolder=null;activeGroup=null;hierarchy.push(children[i]);}}
 const bytes=lib.writePsd({width:w,height:h,bitsPerChannel:8,children:hierarchy,imageData:data(merged)},{noBackground:true,trimImageData:false,compress:false});
 const decoded=lib.readPsd(bytes,{useImageData:true,skipCompositeImageData:false,skipThumbnail:true});
 const decodedFlat=[];function verifyHierarchy(actual,expected){if(!actual||actual.length!==expected.length)throw Error("PSD folder hierarchy differs.");for(let i=0;i<actual.length;i++){const a=actual[i],e=expected[i];if(e.children){if(a.name!==e.name||!a.children)throw Error("PSD folder name or structure differs.");verifyHierarchy(a.children,e.children);}else{if(a.children)throw Error("Unexpected PSD folder.");decodedFlat.push(a);}}}
 verifyHierarchy(decoded.children,hierarchy);if(decoded.width!==w||decoded.height!==h||decodedFlat.length!==layers.length)throw Error("PSD round-trip layer count or dimensions differ.");
 verifyMergedPSD(w,h,merged,decoded.imageData);
 for(let i=0;i<layers.length;i++){
  const l=decodedFlat[i],p=l.imageData,source=layers[i].rgba;
  if(l.name!==children[i].name||l.blendMode!==children[i].blendMode||!!l.clipping!==!!children[i].clipping||!p||p.width!==children[i].imageData.width||p.height!==children[i].imageData.height||(l.left??0)!==children[i].left||(l.top??0)!==children[i].top||p.data.length!==source.length)throw Error("PSD round-trip layer registration failed: "+children[i].name);
  for(let j=0;j<source.length;j+=4){
   const a=source[j+3],b=p.data[j+3];
   if(a!==b||a&&(Math.abs(source[j]-p.data[j])*a/255>1||Math.abs(source[j+1]-p.data[j+1])*a/255>1||Math.abs(source[j+2]-p.data[j+2])*a/255>1))throw Error("PSD round-trip pixel or alpha mismatch: "+children[i].name);
  }
 }
 return bytes;
}
