import {dabPlanner,stampAlpha} from "./brush.mjs";
// Bounded embedded PNG layers, with no external image references.
export const RASTER_EDGE=1024,MAX_RASTER_LAYERS=32,MAX_PNG_CHARS=2200000;
export const PRINT_RASTER_EDGE=4500,PRINT_RASTER_PIXELS=12_000_000,DOCUMENT_RASTER_PIXELS=24_000_000;
export function pngDimensions(uri,print=false){
 if(typeof uri!=="string"||uri.length>MAX_PNG_CHARS||!/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(uri)||((uri.length-22)%4)!==0)throw Error("Only bounded embedded PNG artwork is supported");
 const h=atob(uri.slice(22,66));if(h.length<24||[137,80,78,71,13,10,26,10].some((v,i)=>h.charCodeAt(i)!==v)||h.slice(12,16)!=="IHDR"||h.charCodeAt(8)!==0||h.charCodeAt(9)!==0||h.charCodeAt(10)!==0||h.charCodeAt(11)!==13)throw Error("Invalid PNG header");
 const uint=i=>h.charCodeAt(i)*16777216+h.charCodeAt(i+1)*65536+h.charCodeAt(i+2)*256+h.charCodeAt(i+3),width=uint(16),height=uint(20);
 const max=print?PRINT_RASTER_EDGE:RASTER_EDGE;if(!width||!height||width>max||height>max||width*height>PRINT_RASTER_PIXELS)throw Error(print?"Print raster exceeds the bounded pixel budget":"Raster layer dimensions exceed 1024 px");return {width,height};
}
export function rasterSize(vb,edge=RASTER_EDGE){if(!Array.isArray(vb)||vb.length!==4||!vb.every(Number.isFinite)||vb[2]<=0||vb[3]<=0||!Number.isInteger(edge)||edge<1||edge>RASTER_EDGE)throw Error("Invalid raster dimensions");const k=edge/Math.max(vb[2],vb[3]);return [Math.max(1,Math.round(vb[2]*k)),Math.max(1,Math.round(vb[3]*k))];}
// Physical size remains the existing production contract. Refuse rather
// than silently downsample when the requested print raster exceeds the budget.
export function printRasterSize(vb,longMM,ppi=300){
 if(!Array.isArray(vb)||vb.length!==4||!vb.every(Number.isFinite)||vb[2]<=0||vb[3]<=0||!Number.isFinite(longMM)||longMM<10||longMM>1200||ppi!==300)throw Error("Invalid print raster request");
 const edge=Math.round(longMM/25.4*ppi),scale=edge/Math.max(vb[2],vb[3]),w=Math.max(1,Math.round(vb[2]*scale)),h=Math.max(1,Math.round(vb[3]*scale));
 if(edge>PRINT_RASTER_EDGE||w*h>PRINT_RASTER_PIXELS)throw Error("Requested 300 PPI canvas exceeds this candidate's decoded pixel budget. Choose a smaller physical canvas; no downsampling was applied.");
 return [w,h];
}
export function checkRasterCapacity(records){
 if(!Array.isArray(records)||records.length>MAX_RASTER_LAYERS*2)throw Error("Invalid raster inventory");
 let pixels=0,layers=0,masks=0;
 for(const r of records){if(![r.width,r.height].every(Number.isInteger)||r.width<1||r.height<1||r.width>PRINT_RASTER_EDGE||r.height>PRINT_RASTER_EDGE||r.width*r.height>PRINT_RASTER_PIXELS||!["paint","mask"].includes(r.type))throw Error("Invalid raster inventory dimensions");pixels+=r.width*r.height;if(r.type==="paint")layers++;else masks++;}
 if(layers>MAX_RASTER_LAYERS||masks>MAX_RASTER_LAYERS||pixels>DOCUMENT_RASTER_PIXELS)throw Error("Raster document decoded pixel budget exceeded. Remove a layer or mask, or choose a smaller canvas.");
 return {layers,masks,pixels,decodedBytes:pixels*4};
}
export function rasterPoint(p,vb,w,h){return {x:(p.x-vb[0])*w/vb[2],y:(p.y-vb[1])*h/vb[3],p:Math.max(0,Math.min(1,Number.isFinite(p.p)?p.p:1))};}
export function paintDabs(from,to,size,spacing=.12){if(![to.x,to.y,to.p,size,spacing].every(Number.isFinite)||size<=0||spacing<=0)throw Error("Invalid paint stroke");if(!from)return [to];const d=Math.hypot(to.x-from.x,to.y-from.y);if(d<.01)return [];const count=Math.min(2048,Math.max(1,Math.ceil(d/Math.max(.5,size*spacing))));return Array.from({length:count},(_,i)=>{const t=(i+1)/count;return {x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t,p:from.p+(to.p-from.p)*t};});}
export function brushDab(p,size,flow,pressureSize,pressureFlow){return {radius:Math.max(.25,size*(pressureSize?.15+.85*p:1)/2),alpha:Math.max(0,Math.min(1,flow*(pressureFlow?p:1)))};}
export function paintRasterDab(ctx,p,opts){const {radius,alpha}=brushDab(p.p,opts.size,opts.flow,opts.pressureSize,opts.pressureFlow);ctx.globalCompositeOperation=opts.erase?"destination-out":"source-over";ctx.globalAlpha=alpha;const gradient=ctx.createRadialGradient(p.x,p.y,radius*Math.max(0,Math.min(.99,opts.hardness)),p.x,p.y,radius);gradient.addColorStop(0,opts.color);gradient.addColorStop(1,opts.hardness>=.99?opts.color:"transparent");ctx.fillStyle=gradient;ctx.beginPath();ctx.arc(p.x,p.y,radius,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";}
export function hasEmbeddedRaster(svg){return typeof svg==="string"&&/<(?:[\w-]+:)?image\b/i.test(svg);}
export function centerlineFrame(points,t){
 const lengths=[0];for(let i=1;i<points.length;i++)lengths.push(lengths.at(-1)+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));const d=lengths.at(-1)*Math.max(0,Math.min(1,t));let j=1;while(j<points.length-1&&lengths[j]<=d)j++;while(j<points.length-1&&lengths[j]===lengths[j-1])j++;const a=points[j-1],b=points[j],l=lengths[j]-lengths[j-1];if(l<=0)throw Error("Invalid centerline segment");const f=(d-lengths[j-1])/l;return {x:a[0]+(b[0]-a[0])*f,y:a[1]+(b[1]-a[1])*f,nx:-(b[1]-a[1])/l,ny:(b[0]-a[0])/l};
}

// Plan in artboard coordinates so brush size, stabilization and spacing are independent of bitmap resolution.
export function createRasterStrokePlanner(settings,vb,w,h,emit){
 if(!Array.isArray(vb)||vb.length!==4||!vb.every(Number.isFinite)||vb[2]<=0||vb[3]<=0||!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>PRINT_RASTER_EDGE||h>PRINT_RASTER_EDGE||w*h>PRINT_RASTER_PIXELS||typeof emit!=="function")throw Error("Invalid raster stroke registration");
 let count=0;const scale=w/vb[2];
 return dabPlanner(settings,d=>{if(++count>16000)throw Error("Stroke dab budget reached. Lift the pen and continue in a new stroke.");emit({...rasterPoint(d,vb,w,h),diameter:d.diameter*scale,alpha:d.alpha,angle:d.angle,tiltX:d.tiltX,tiltY:d.tiltY});});
}

// A single reusable pigment/alpha stamp per stroke, with optional original brush assets.
export function rasterStampMask(tip,grain,hardness=.85,grainStrength=.55){
 if(tip?.kind==="brush")return stampAlpha(tip,grain,grainStrength);
 const size=128,values=new Uint8ClampedArray(size*size),hard=Math.max(0,Math.min(.99,Number(hardness)||0));
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const r=Math.hypot((x+.5)/size-.5,(y+.5)/size-.5)*2;values[y*size+x]=Math.round(255*Math.max(0,Math.min(1,(1-r)/(1-hard))));}
 return stampAlpha({kind:"brush",size,values},grain,grainStrength);
}
export function rasterStampGeometry(d,tiltShape=false){
 const tilt=Math.min(1,Math.hypot(Number(d.tiltX)||0,Number(d.tiltY)||0)/90);
 const width=Math.max(.5,d.diameter);
 return {width,height:width*(tiltShape?1-.65*tilt:1),angle:Number.isFinite(d.angle)?d.angle:0};
}
export function drawRasterStamp(ctx,stamp,d,tiltShape=false){
 const {width,height,angle}=rasterStampGeometry(d,tiltShape);
 ctx.save();try{ctx.translate(d.x,d.y);ctx.rotate(angle);ctx.globalAlpha=Math.max(0,Math.min(1,d.alpha));ctx.imageSmoothingEnabled=true;ctx.drawImage(stamp,-width/2,-height/2,width,height);}finally{ctx.restore();}
}

// Sparse stroke accumulator. It changes only transient raster rendering, not
// document persistence: legacy SVG/PNG layers still own the committed image.
// Allocate backing canvases only where the current stroke actually deposits ink.
// Each dirty tile is composited against the original layer exactly once per
// preview, so opacity and erasing never accumulate across animation frames.
export function createSparseRasterStroke(width,height,makeCanvas,{tileSize=256}={}){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>6000||height>6000||width*height>36_000_000||typeof makeCanvas!=="function"||![128,256,512].includes(tileSize))throw Error("Invalid sparse raster stroke dimensions");
 const tiles=new Map(),dirty=new Set(),nx=Math.ceil(width/tileSize),ny=Math.ceil(height/tileSize);let allocated=0,disposed=false,composited=0;
 function tile(tx,ty){const key=ty*nx+tx;let t=tiles.get(key);if(!t){const x=tx*tileSize,y=ty*tileSize,w=Math.min(tileSize,width-x),h=Math.min(tileSize,height-y),canvas=makeCanvas(w,h),ctx=canvas.getContext("2d");if(!ctx)throw Error("Tile canvas unavailable");t={key,x,y,w,h,canvas,ctx};tiles.set(key,t);allocated+=w*h;}return t;}
 function stamp(image,d,tiltShape=false){
  if(disposed)throw Error("Stroke disposed");if(![d.x,d.y,d.diameter,d.alpha].every(Number.isFinite)||d.diameter<0||d.diameter>12000)throw Error("Invalid sparse raster dab");
  const g=rasterStampGeometry(d,tiltShape),ca=Math.abs(Math.cos(g.angle)),sa=Math.abs(Math.sin(g.angle)),rx=(g.width*ca+g.height*sa)/2+2,ry=(g.width*sa+g.height*ca)/2+2;
  if(d.x+rx<0||d.y+ry<0||d.x-rx>=width||d.y-ry>=height||d.alpha<=0)return;
  const x0=Math.max(0,Math.floor((d.x-rx)/tileSize)),x1=Math.min(nx-1,Math.floor((d.x+rx)/tileSize)),y0=Math.max(0,Math.floor((d.y-ry)/tileSize)),y1=Math.min(ny-1,Math.floor((d.y+ry)/tileSize));
  for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){const t=tile(tx,ty);drawRasterStamp(t.ctx,image,{...d,x:d.x-t.x,y:d.y-t.y},tiltShape);dirty.add(t.key);}
 }
 function compose(ctx,original,opacity=1,erase=false){
  if(disposed)throw Error("Stroke disposed");if(!Number.isFinite(opacity)||opacity<0||opacity>1)throw Error("Invalid stroke opacity");
  ctx.save();try{for(const key of dirty){const t=tiles.get(key);ctx.globalCompositeOperation="source-over";ctx.globalAlpha=1;ctx.clearRect(t.x,t.y,t.w,t.h);ctx.drawImage(original,t.x,t.y,t.w,t.h,t.x,t.y,t.w,t.h);ctx.globalCompositeOperation=erase?"destination-out":"source-over";ctx.globalAlpha=opacity;ctx.drawImage(t.canvas,t.x,t.y);composited+=t.w*t.h;}}finally{ctx.restore();}
  dirty.clear();
 }
 function dispose(){if(disposed)return;disposed=true;for(const t of tiles.values()){t.canvas.width=t.canvas.height=1;}tiles.clear();dirty.clear();allocated=0;}
 return {stamp,compose,dispose,stats:()=>({tiles:tiles.size,dirtyTiles:dirty.size,allocatedPixels:allocated,compositedPixels:composited,fullPixels:width*height})};
}
