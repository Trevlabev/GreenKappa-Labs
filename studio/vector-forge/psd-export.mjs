// PSD interoperability. Only the local, self-hosted library sees artwork.
import {comparePSDComposite} from "./psd.mjs";
export function layerAtoms(svg,mode="groups"){
 const atoms=[];function walk(el,path=[]){
  for(const ch of [...el.children]){
   if(["defs","title","desc","linearGradient","radialGradient","clipPath","mask","pattern"].includes(ch.localName)||ch.getAttribute("display")==="none"||ch.getAttribute("visibility")==="hidden")continue;
   const own=ch.getAttribute("data-vf-label"),name=own||ch.id||ch.localName,trail=[...path,name];
   const safe=ch.localName==="g"&&!["opacity","mask","clip-path"].some(k=>ch.hasAttribute(k))&&!ch.hasAttribute("data-vf-owner")&&!String(own||"").startsWith("Linework / ");
   if(mode==="components"&&safe)walk(ch,trail);else atoms.push({el:ch,name:trail.join(" / ")});
  }
 }walk(svg);return atoms;
}
export function isolatePSDLayer(svg,mode,first,last){
 const clone=svg.cloneNode(true),parts=layerAtoms(clone,mode);
 if(!Number.isInteger(first)||!Number.isInteger(last)||first<0||last<=first||last>parts.length)throw Error("Invalid PSD layer selection.");
 parts.forEach(({el},i)=>{if(i<first||i>=last)el.remove();});
 return clone;
}
export function repeatedCompositeCount(layers,master){
 return layers.filter(l=>comparePSDComposite(master,l.rgba).acceptable).length;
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
export async function writeVerifiedPSD(w,h,layers,merged){
 const lib=await loadPSDLibrary();
 const data=rgba=>({width:w,height:h,data:new Uint8ClampedArray(rgba)});
 const children=layers.map((l,i)=>({name:l.name.slice(0,100),id:i+1,top:0,left:0,opacity:1,blendMode:"normal",imageData:data(l.rgba)}));
 const bytes=lib.writePsd({width:w,height:h,bitsPerChannel:8,children,imageData:data(merged)},{noBackground:true,trimImageData:false,compress:false});
 const decoded=lib.readPsd(bytes,{useImageData:true,skipCompositeImageData:true,skipThumbnail:true});
 if(decoded.width!==w||decoded.height!==h||decoded.children?.length!==layers.length)throw Error("PSD round-trip layer count or dimensions differ.");
 for(let i=0;i<layers.length;i++){
  const l=decoded.children[i],p=l.imageData,source=layers[i].rgba;
  if(l.name!==children[i].name||!p||p.width!==w||p.height!==h||(l.left??0)!==0||(l.top??0)!==0||p.data.length!==source.length)throw Error("PSD round-trip layer registration failed: "+children[i].name);
  for(let j=0;j<source.length;j+=4){
   const a=source[j+3],b=p.data[j+3];
   if(a!==b||a&&(Math.abs(source[j]-p.data[j])*a/255>1||Math.abs(source[j+1]-p.data[j+1])*a/255>1||Math.abs(source[j+2]-p.data[j+2])*a/255>1))throw Error("PSD round-trip pixel or alpha mismatch: "+children[i].name);
  }
 }
 return bytes;
}
