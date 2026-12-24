import {canvasBlend} from "./layer-blend.mjs";
import {sourceFamilies,assertSourceFamilyBindings} from "./artwork-intelligence.mjs";
// Motion Assist v0: local, bounded reader of the existing INKLITH ZIP32 STORE format.
// Never execute embedded SVG, fetch remote assets or alter the source artwork.
import {crc32,MOTION_MAX_BYTES} from "./motion-export.mjs";
import {sceneFromManifest,sourceDigest,validateMotionScene,assertSource,compileMotion,LIMITS} from "./motion-scene.mjs";
import {cameraFrameRect,cameraTransform} from "./motion-camera.mjs";
import {multiply} from "./transform-tools.mjs";
import {parseMorphPath} from "./motion-transform.mjs";
const require=(ok,msg)=>{if(!ok)throw Error(msg);};
const decoder=new TextDecoder("utf-8",{fatal:true});
const safeName=s=>s.length<=240&&/^[-a-zA-Z0-9_./]+$/.test(s)&&s.split("/").every(x=>x&&x!=="."&&x!=="..");
export const MAX_DECODE_PIXELS=32000000;
export function readMotionZip(bytes){
 require(bytes instanceof Uint8Array&&bytes.length>=22&&bytes.length<=MOTION_MAX_BYTES,"Invalid archive size");
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),end=bytes.length-22,u16=i=>v.getUint16(i,true),u32=i=>v.getUint32(i,true);
 require(u32(end)===0x06054b50&&u16(end+4)===0&&u16(end+6)===0&&u16(end+20)===0,"Unsupported ZIP trailer");
 const count=u16(end+10),central=u32(end+16),size=u32(end+12);
 require(count===u16(end+8)&&count>0&&count<=530&&central+size===end,"Invalid central directory");
 const entries=new Map(),ranges=[];let at=central;
 for(let i=0;i<count;i++){
  require(at+46<=end&&u32(at)===0x02014b50,"Invalid central entry");
  const flags=u16(at+8),method=u16(at+10),crc=u32(at+16),packed=u32(at+20),length=u32(at+24),n=u16(at+28),extra=u16(at+30),comment=u16(at+32),offset=u32(at+42);
  require(flags===0&&method===0&&packed===length&&u16(at+34)===0&&n>0&&at+46+n+extra+comment<=end,"Only original unencrypted STORE entries are supported");
  const name=decoder.decode(bytes.subarray(at+46,at+46+n));
  require(safeName(name)&&!entries.has(name),"Unsafe or duplicate archive path");
  require(offset+30<=central&&u32(offset)===0x04034b50&&u16(offset+6)===0&&u16(offset+8)===0&&u32(offset+14)===crc&&u32(offset+18)===length&&u32(offset+22)===length,"Local ZIP header mismatch");
  const ln=u16(offset+26),le=u16(offset+28),start=offset+30+ln+le,finish=start+length;
  require(ln===n&&start<=central&&finish<=central&&decoder.decode(bytes.subarray(offset+30,offset+30+ln))===name,"Invalid local entry registration");
  const data=bytes.subarray(start,finish);require(crc32(data)===crc,"Archive CRC mismatch");
  entries.set(name,data);ranges.push([offset,finish]);at+=46+n+extra+comment;
 }
 require(at===end,"Central directory length mismatch");ranges.sort((a,b)=>a[0]-b[0]);
 let cursor=0;for(const [start,finish] of ranges){require(start===cursor,"Overlapping or unregistered archive bytes");cursor=finish;}require(cursor===central,"Invalid local archive boundary");
 return Object.freeze({names:Object.freeze([...entries.keys()]),read(name){const b=entries.get(name);require(b,"Missing archive entry: "+name);return b.slice();}});
}
export function pngDimensions(bytes){
 require(bytes instanceof Uint8Array&&bytes.length>=33&&[137,80,78,71,13,10,26,10].every((n,i)=>bytes[i]===n),"Invalid PNG signature");
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);require(v.getUint32(8)===13&&v.getUint32(12)===0x49484452,"Invalid PNG header");
 return [v.getUint32(16),v.getUint32(20)];
}
function json(bytes,max){require(bytes.length<=max,"JSON exceeds import budget");return JSON.parse(decoder.decode(bytes));}
function imageBytes(zip,name,w,h){const b=zip.read(name),[width,height]=pngDimensions(b);require(width===w&&height===h,"PNG dimensions differ from manifest: "+name);return b;}
export async function openMotionPackage(input,{maxDecodePixels=MAX_DECODE_PIXELS}={}){
 require(Number.isInteger(maxDecodePixels)&&maxDecodePixels>0&&maxDecodePixels<=MAX_DECODE_PIXELS,"Invalid decode budget");
 require(typeof document!=="undefined"&&typeof createImageBitmap==="function","Motion preview requires browser Canvas and ImageBitmap");
 const zip=readMotionZip(input),manifestBytes=zip.read("manifest.json"),artworkBytes=zip.read("artwork.json"),manifest=json(manifestBytes,1000000);
 const source={artworkSHA256:await sourceDigest(artworkBytes),manifestSHA256:await sourceDigest(manifestBytes)};
 const scene=sceneFromManifest(manifest,source),{width:W,height:H}=scene.source;
 const registeredLayers=scene.objects.filter(o=>o.kind==="layer"),families=sourceFamilies(manifest.layers),blends=new Map(registeredLayers.map(o=>[o.id,canvasBlend(manifest.layers[o.asset.index].blend??"normal")])),idsByIndex=new Map(registeredLayers.map(o=>[manifest.layers[o.asset.index].index,o.id])),clipBases=new Map(registeredLayers.filter(o=>manifest.layers[o.asset.index].clipBaseIndex!==undefined).map(o=>[o.id,idsByIndex.get(manifest.layers[o.asset.index].clipBaseIndex)||null]));
 const partial=manifest.range.start!==1||manifest.range.end!==manifest.totalComponents;
 const pixels=registeredLayers.reduce((n,o)=>n+o.asset.width*o.asset.height,0);
 require(pixels+2*W*H<=maxDecodePixels,"Decoded artwork exceeds preview pixel budget; export at lower resolution");
 const images=new Map(),whiteFields=[];let master=null,a=null,b=null,disposed=false,clipScratch=null,maskScratch=null;
 const decode=async (name,w,h)=>{const bitmap=await createImageBitmap(new Blob([imageBytes(zip,name,w,h)],{type:"image/png"}));if(bitmap.width!==w||bitmap.height!==h){bitmap.close();throw Error("Decoded image dimensions differ");}return bitmap;};
 function dispose(){if(disposed)return;disposed=true;for(const im of images.values())im.close();images.clear();for(const c of [clipScratch,maskScratch])if(c)c.width=c.height=1;clipScratch=maskScratch=null;}
 function checkScene(raw){
  require(!disposed,"Preview disposed");const s=validateMotionScene(raw);assertSource(s,source);assertSourceFamilyBindings(s,families);
  require(s.source.width===W&&s.source.height===H,"Scene artboard mismatch");
  const layers=s.objects.filter(o=>o.kind==="layer");
  require(layers.length===registeredLayers.length,"Registered layer set changed");
  for(let i=0;i<layers.length;i++){const o=layers[i],original=registeredLayers[i];require(o.id===original.id&&JSON.stringify(o.asset)===JSON.stringify(original.asset)&&JSON.stringify(o.origin)===JSON.stringify(original.origin),"Layer registration or order changed");}
  return s;
 }
 function scratchPair(w,h){require(w*h<=8000000,"Live clipping exceeds the 8M-pixel Motion render budget; choose a smaller output.");clipScratch??=document.createElement("canvas");maskScratch??=document.createElement("canvas");for(const c of [clipScratch,maskScratch]){if(c.width!==w||c.height!==h){c.width=w;c.height=h;}const ctx=c.getContext("2d");ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";ctx.clearRect(0,0,w,h);}return [clipScratch.getContext("2d"),maskScratch.getContext("2d")];}
 function renderer(raw){
  const s=checkScene(raw),compiled=compileMotion(s),depth=new Map((s.camera?.depth||[]).map(d=>[d.id,d.value]));
  return Object.freeze({durationMs:s.durationMs,fps:s.fps,render(canvas,ms,previewShift=null){
   require(!disposed,"Preview disposed");require(canvas&&canvas.width>0&&canvas.height>0&&canvas.width*canvas.height<=16000000,"Invalid preview canvas");
   const ctx=canvas.getContext("2d");require(ctx,"Canvas 2D unavailable");
   const frame=cameraFrameRect(s,canvas.width,canvas.height),camera=cameraTransform(s,frame,ms),depthTransforms=new Map([[0,camera]]);
   ctx.save();try{ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";ctx.clearRect(0,0,canvas.width,canvas.height);ctx.beginPath();ctx.rect(frame.x,frame.y,frame.width,frame.height);ctx.clip();
   const frames=compiled.evaluate(ms),byId=new Map(frames.map(f=>[f.id,f]));
   function transformFrame(f){const z=depth.get(f.id)||0;if(!depthTransforms.has(z))depthTransforms.set(z,cameraTransform(s,frame,ms,z));const world=previewShift?.id===f.id?[...f.matrix.slice(0,4),f.matrix[4]+previewShift.x,f.matrix[5]+previewShift.y]:f.matrix;return multiply(depthTransforms.get(z),world);}
   for(const f of frames){if(f.kind!=="layer"||!f.visible||!f.opacity)continue;
    if(clipBases.has(f.id)){const base=byId.get(clipBases.get(f.id));if(!base?.visible||!base.opacity)continue;
     const [sc,mc]=scratchPair(canvas.width,canvas.height);sc.setTransform(...transformFrame(f));sc.globalAlpha=f.opacity;sc.drawImage(images.get(f.id),0,0);
     mc.setTransform(...transformFrame(base));mc.globalAlpha=base.opacity;mc.drawImage(images.get(base.id),0,0);
     sc.setTransform(1,0,0,1,0,0);sc.globalAlpha=1;sc.globalCompositeOperation="destination-in";sc.drawImage(maskScratch,0,0);
     ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation=blends.get(f.id);ctx.drawImage(clipScratch,0,0);
    }else{ctx.setTransform(...transformFrame(f));ctx.globalAlpha=f.opacity;ctx.globalCompositeOperation=blends.get(f.id);ctx.drawImage(images.get(f.id),0,0);}
   }}finally{ctx.restore();}
  }});
 }
 try{
  for(const o of registeredLayers)images.set(o.id,await decode(o.asset.png,o.asset.width,o.asset.height));
  // A batch must still carry the full master for source recovery. Verify its header
  // without decoding an extra canvas, and compare the batch to its independent render.
  if(partial)imageBytes(zip,"master.png",W,H);
  master=await decode(partial?"selected-reference.png":"master.png",W,H);
  // Exact full-artboard solid-white assets only. Never infer background from a name,
  // automatically discard a layer or alter the verified source composite.
  const sample=document.createElement("canvas");sample.width=sample.height=32;
  try{const ctx=sample.getContext("2d",{willReadFrequently:true});for(const o of registeredLayers){if(o.origin[0]!==0||o.origin[1]!==0||o.asset.width!==W||o.asset.height!==H)continue;ctx.clearRect(0,0,32,32);ctx.drawImage(images.get(o.id),0,0,32,32);const data=ctx.getImageData(0,0,32,32).data;if(data.every(v=>v===255))whiteFields.push(o.id);}}finally{sample.width=sample.height=1;}
  a=document.createElement("canvas");b=document.createElement("canvas");a.width=b.width=W;a.height=b.height=H;
  renderer(scene).render(a,0);const actual=a.getContext("2d"),expected=b.getContext("2d");expected.drawImage(master,0,0);
  let bad=0,maxError=0;
  for(let y=0;y<H;y+=64){const h=Math.min(64,H-y),p=actual.getImageData(0,y,W,h).data,q=expected.getImageData(0,y,W,h).data;
   for(let i=0;i<p.length;i+=4){let error=Math.abs(p[i+3]-q[i+3]);for(let k=0;k<3;k++)error=Math.max(error,Math.abs(p[i+k]*p[i+3]-q[i+k]*q[i+3])/255);maxError=Math.max(maxError,error);if(error>6)bad++;}}
  const comparison={maxError,badFraction:bad/(W*H)};require(comparison.badFraction<=.005,partial?"Registered layers do not reproduce the selected artwork within tolerance":"Registered layers do not reproduce the original artwork within tolerance");
  // Read-only registered drawing access for the dual-artwork transformation workspace.
  // No decoded bitmap or mutable original scene is returned.
  function drawRegistered(ctx,ids){
   require(!disposed,"Preview disposed");
   require(Array.isArray(ids)&&ids.length>0&&new Set(ids).size===ids.length&&ids.every(id=>images.has(id)),"Unknown registered component");
   const selected=new Set(ids);
   ctx.save();try{for(const o of registeredLayers)if(selected.has(o.id)){ctx.globalCompositeOperation=blends.get(o.id);if(clipBases.has(o.id)){const base=scene.objects.find(v=>v.id===clipBases.get(o.id));if(!base)continue;const [sc,mc]=scratchPair(W,H);sc.drawImage(images.get(o.id),o.origin[0],o.origin[1]);mc.drawImage(images.get(base.id),base.origin[0],base.origin[1]);sc.globalCompositeOperation="destination-in";sc.drawImage(maskScratch,0,0);ctx.drawImage(clipScratch,0,0);}else ctx.drawImage(images.get(o.id),o.origin[0],o.origin[1]);}}finally{ctx.restore();}
  }
  // Read the trusted registered project as data only; never attach or render
  // embedded SVG. A bounded direct native path may be reconstructed from
  // numeric commands and must reproduce its registered PNG before use.
  let vectorDocument=null,readVectorDocument=false;const vectorCache=new Map();
  function vectorPath(id){
   if(vectorCache.has(id))return structuredClone(vectorCache.get(id));let result=null;
   try{
    const o=scene.objects.find(x=>x.id===id),hint=families.flatMap(g=>g.members).find(x=>x.id===id);
    if(!o||o.kind!=="layer"||!hint||W*H>2000000||o.asset.width*o.asset.height>1000000)throw Error("Unsupported native source");
    if(!readVectorDocument){readVectorDocument=true;const art=json(artworkBytes,4000000);if(typeof art.svg!=="string"||/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet/i.test(art.svg))throw Error("Unsupported SVG source");const parsed=new DOMParser().parseFromString(art.svg,"image/svg+xml");if(parsed.querySelector("parsererror"))throw Error("Invalid SVG");vectorDocument={root:parsed.documentElement,effects:art.effects||{}};}
    const root=vectorDocument?.root,els=root?[...root.children].filter(e=>e.id===hint.region):[];
    if(els.length!==1||Object.hasOwn(vectorDocument.effects,hint.region))throw Error("Unsupported native source");
    const e=els[0],rootSafe=["viewBox","width","height","id","version","data-vf-logical-groups","data-vf-layer-folders"],shapeSafe=["id","d","fill","stroke","stroke-width","stroke-linejoin","stroke-linecap","data-vf-label","data-vf-art-role","data-vf-object-kind"];
    if(root.localName!=="svg"||root.namespaceURI!=="http://www.w3.org/2000/svg"||e.localName!=="path"||e.namespaceURI!==root.namespaceURI||[...root.attributes].some(a=>a.namespaceURI!=="http://www.w3.org/2000/xmlns/"&&!rootSafe.includes(a.name))||[...e.attributes].some(a=>a.namespaceURI||!shapeSafe.includes(a.name))||e.getAttribute("stroke")&&e.getAttribute("stroke")!=="none")throw Error("Unsupported native path");
    const vb=root.getAttribute("viewBox")?.trim().split(/[ ,]+/).map(Number);
    if(!vb||vb.length!==4||!vb.every(Number.isFinite)||vb[2]<=0||vb[3]<=0||JSON.stringify(vb)!==JSON.stringify(manifest.artboard.viewBox))throw Error("Unsupported SVG registration");
    const scale=Math.min(W/vb[2],H/vb[3]),matrix=[scale,0,0,scale,(W-vb[2]*scale)/2-vb[0]*scale,(H-vb[3]*scale)/2-vb[1]*scale];
    const descriptor=parseMorphPath(e.getAttribute("d"),e.getAttribute("fill"),matrix);if(!descriptor)throw Error("Unsupported native path");
    const cv=document.createElement("canvas");cv.width=W;cv.height=H;
    try{const ctx=cv.getContext("2d",{willReadFrequently:true});ctx.fillStyle=descriptor.color;ctx.fill(new Path2D(descriptor.d));
     const actual=ctx.getImageData(0,0,cv.width,cv.height).data;ctx.resetTransform();ctx.clearRect(0,0,cv.width,cv.height);ctx.drawImage(images.get(id),o.origin[0],o.origin[1]);const expected=ctx.getImageData(0,0,cv.width,cv.height).data;let bad=0;for(let i=0;i<actual.length;i+=4){let error=Math.abs(actual[i+3]-expected[i+3]);for(let k=0;k<3;k++)error=Math.max(error,Math.abs(actual[i+k]*actual[i+3]-expected[i+k]*expected[i+3])/255);if(error>20)bad++;}
     if(bad/(o.asset.width*o.asset.height)<=.005)result=descriptor;
    }finally{cv.width=cv.height=1;}
   }catch{/* Safe fallback: existing registered raster only. */}
   vectorCache.set(id,result);return structuredClone(result);
  }
  return Object.freeze({vectorPath,initial:()=>structuredClone(scene),sourceFamilies:()=>structuredClone(families),sourceFamily:id=>structuredClone(families.find(g=>g.members.some(m=>m.id===id))),validate:checkScene,renderer,comparison:Object.freeze(comparison),partial,whiteFields:Object.freeze(whiteFields),decodedPixels:pixels,drawRegistered,dispose});
 }catch(e){dispose();throw e;}finally{master?.close();if(a)a.width=a.height=1;if(b)b.width=b.height=1;}
}
export function readMotionSidecar(bytes,packageSession){return packageSession.validate(json(bytes,LIMITS.bytes));}
export function writeMotionSidecar(scene,packageSession){return new Blob([JSON.stringify(packageSession.validate(scene))],{type:"application/json"});}
