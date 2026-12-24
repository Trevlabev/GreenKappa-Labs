import {dabPlanner,stampAlpha} from "./brush.mjs";
// Bounded embedded PNG layers, with no external image references.
export const RASTER_EDGE=1024,MAX_RASTER_LAYERS=32,MAX_PNG_CHARS=11_500_000;
export const VECTOR_SOURCE_LIMIT=3_000_000,HYBRID_SOURCE_LIMIT=12_000_000;
// Only validated embedded PNG payloads have an expanded local budget. Vector
// markup, element counts, remote and shared contracts retain existing limits.
export function localSourceWithinBudget(source){
 if(typeof source!=="string"||source.length>HYBRID_SOURCE_LIMIT)return false;
 if(source.length<=VECTOR_SOURCE_LIMIT)return true;
 const stripped=source.replace(/\bhref\s*=\s*(["'])data:image\/png;base64,[A-Za-z0-9+/]+={0,2}\1/g,'href=""');
 return stripped.length<=VECTOR_SOURCE_LIMIT;
}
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
 for(const r of records){if(![r.width,r.height].every(Number.isInteger)||r.width<1||r.height<1||r.width>PRINT_RASTER_EDGE||r.height>PRINT_RASTER_EDGE||r.width*r.height>PRINT_RASTER_PIXELS||!["paint","mask"].includes(r.type))throw Error("Invalid raster inventory dimensions");const backing=r.tiled===true?r.allocatedPixels:r.width*r.height;if(!Number.isInteger(backing)||backing<0||backing>r.width*r.height)throw Error("Invalid sparse backing pixel budget");pixels+=backing;if(r.type==="paint")layers++;else masks++;}
 if(layers>MAX_RASTER_LAYERS||masks>MAX_RASTER_LAYERS||pixels>DOCUMENT_RASTER_PIXELS)throw Error("Raster document decoded pixel budget exceeded. Remove a layer or mask, or choose a smaller canvas.");
 return {layers,masks,pixels,decodedBytes:pixels*4};
}
export function rasterPoint(p,vb,w,h){return {x:(p.x-vb[0])*w/vb[2],y:(p.y-vb[1])*h/vb[3],p:Math.max(0,Math.min(1,Number.isFinite(p.p)?p.p:1))};}
export function paintDabs(from,to,size,spacing=.12){if(![to.x,to.y,to.p,size,spacing].every(Number.isFinite)||size<=0||spacing<=0)throw Error("Invalid paint stroke");if(!from)return [to];const d=Math.hypot(to.x-from.x,to.y-from.y);if(d<.01)return [];const count=Math.min(2048,Math.max(1,Math.ceil(d/Math.max(.5,size*spacing))));return Array.from({length:count},(_,i)=>{const t=(i+1)/count;return {x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t,p:from.p+(to.p-from.p)*t};});}
export function brushDab(p,size,flow,pressureSize,pressureFlow){return {radius:Math.max(.25,size*(pressureSize?.15+.85*p:1)/2),alpha:Math.max(0,Math.min(1,flow*(pressureFlow?p:1)))};}
export function paintRasterDab(ctx,p,opts){const {radius,alpha}=brushDab(p.p,opts.size,opts.flow,opts.pressureSize,opts.pressureFlow);ctx.globalCompositeOperation=opts.erase?"destination-out":"source-over";ctx.globalAlpha=alpha;const gradient=ctx.createRadialGradient(p.x,p.y,radius*Math.max(0,Math.min(.99,opts.hardness)),p.x,p.y,radius);gradient.addColorStop(0,opts.color);gradient.addColorStop(1,opts.hardness>=.99?opts.color:"transparent");ctx.fillStyle=gradient;ctx.beginPath();ctx.arc(p.x,p.y,radius,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";}
export function hasEmbeddedRaster(svg){return typeof svg==="string"&&(/<(?:[\w-]+:)?image\b/i.test(svg)||/data-vf-raster=["']tile-layer["']/.test(svg));}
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
 ctx.save();try{ctx.translate(d.x,d.y);ctx.rotate(angle);if(d.flipX||d.flipY)ctx.scale(d.flipX?-1:1,d.flipY?-1:1);ctx.globalAlpha=Math.max(0,Math.min(1,d.alpha));ctx.imageSmoothingEnabled=true;ctx.drawImage(stamp,-width/2,-height/2,width,height);}finally{ctx.restore();}
}

// Sparse stroke accumulator. It changes only transient raster rendering, not
// document persistence: legacy SVG/PNG layers still own the committed image.
// Allocate backing canvases only where the current stroke actually deposits ink.
// Each dirty tile is composited against the original layer exactly once per
// preview, so opacity and erasing never accumulate across animation frames.
export function createSparseRasterStroke(width,height,makeCanvas,{tileSize=256}={}){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>6000||height>6000||width*height>36_000_000||typeof makeCanvas!=="function"||![128,256,512].includes(tileSize))throw Error("Invalid sparse raster stroke dimensions");
 const tiles=new Map(),dirty=new Set(),nx=Math.ceil(width/tileSize),ny=Math.ceil(height/tileSize);let allocated=0,disposed=false,composited=0,clipCanvas=null,maskCanvas=null;
 function tile(tx,ty){const key=ty*nx+tx;let t=tiles.get(key);if(!t){const x=tx*tileSize,y=ty*tileSize,w=Math.min(tileSize,width-x),h=Math.min(tileSize,height-y),canvas=makeCanvas(w,h),ctx=canvas.getContext("2d");if(!ctx)throw Error("Tile canvas unavailable");t={key,x,y,w,h,canvas,ctx};tiles.set(key,t);allocated+=w*h;}return t;}
 function stamp(image,d,tiltShape=false){
  if(disposed)throw Error("Stroke disposed");if(![d.x,d.y,d.diameter,d.alpha].every(Number.isFinite)||d.diameter<0||d.diameter>12000)throw Error("Invalid sparse raster dab");
  const g=rasterStampGeometry(d,tiltShape),ca=Math.abs(Math.cos(g.angle)),sa=Math.abs(Math.sin(g.angle)),rx=(g.width*ca+g.height*sa)/2+2,ry=(g.width*sa+g.height*ca)/2+2;
  if(d.x+rx<0||d.y+ry<0||d.x-rx>=width||d.y-ry>=height||d.alpha<=0)return;
  const x0=Math.max(0,Math.floor((d.x-rx)/tileSize)),x1=Math.min(nx-1,Math.floor((d.x+rx)/tileSize)),y0=Math.max(0,Math.floor((d.y-ry)/tileSize)),y1=Math.min(ny-1,Math.floor((d.y+ry)/tileSize));
  for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){const t=tile(tx,ty);drawRasterStamp(t.ctx,image,{...d,x:d.x-t.x,y:d.y-t.y},tiltShape);dirty.add(t.key);}
 }
 function checkCompose(opacity,selection){if(disposed)throw Error("Stroke disposed");if(selection!==null&&(!(selection instanceof Uint8Array)||selection.length!==width*height))throw Error("Invalid active pixel selection");if(!Number.isFinite(opacity)||opacity<0||opacity>1)throw Error("Invalid stroke opacity");}
 function applyStamp(ctx,t,dx,dy,opacity,erase,alphaLock,selection){
  ctx.globalCompositeOperation=alphaLock?"source-atop":erase?"destination-out":"source-over";ctx.globalAlpha=opacity;
  if(selection){clipCanvas??=makeCanvas(t.w,t.h);maskCanvas??=makeCanvas(t.w,t.h);if(clipCanvas.width!==t.w||clipCanvas.height!==t.h){clipCanvas.width=maskCanvas.width=t.w;clipCanvas.height=maskCanvas.height=t.h;}
   const cc=clipCanvas.getContext("2d"),mc=maskCanvas.getContext("2d"),mask=mc.createImageData(t.w,t.h);let any=false;for(let y=0;y<t.h;y++)for(let x=0;x<t.w;x++){const a=selection[(y+t.y)*width+t.x+x];mask.data[(y*t.w+x)*4+3]=a;any||=a!==0;}
   if(any){mc.putImageData(mask,0,0);cc.globalCompositeOperation="source-over";cc.clearRect(0,0,t.w,t.h);cc.drawImage(t.canvas,0,0);cc.globalCompositeOperation="destination-in";cc.drawImage(maskCanvas,0,0);cc.globalCompositeOperation="source-over";ctx.drawImage(clipCanvas,dx,dy);}
  }else ctx.drawImage(t.canvas,dx,dy);composited+=t.w*t.h;
 }
 function compose(ctx,original,opacity=1,erase=false,alphaLock=false,selection=null){
  checkCompose(opacity,selection);ctx.save();try{for(const key of dirty){const t=tiles.get(key);ctx.globalCompositeOperation="source-over";ctx.globalAlpha=1;ctx.clearRect(t.x,t.y,t.w,t.h);ctx.drawImage(original,t.x,t.y,t.w,t.h,t.x,t.y,t.w,t.h);applyStamp(ctx,t,t.x,t.y,opacity,erase,alphaLock,selection);}}finally{ctx.restore();}dirty.clear();
 }
 // Native tiled path: only touched result tiles are allocated. Original
 // transparent areas have no source image, no whole-layer Canvas backing.
 function composeTiled(originals,opacity=1,erase=false,alphaLock=false,selection=null,whiteDefault=false){
  checkCompose(opacity,selection);if(!(originals instanceof Map))throw Error("Invalid original tile collection");const updates=[];
  for(const key of dirty){const t=tiles.get(key);t.result??=makeCanvas(t.w,t.h);const ctx=t.result.getContext("2d"),original=originals.get((t.x/tileSize)+" "+(t.y/tileSize));ctx.save();try{ctx.globalCompositeOperation="source-over";ctx.globalAlpha=1;ctx.clearRect(0,0,t.w,t.h);if(original)ctx.drawImage(original,0,0,t.w,t.h);else if(whiteDefault){ctx.fillStyle="#fff";ctx.fillRect(0,0,t.w,t.h);}applyStamp(ctx,t,0,0,opacity,erase,alphaLock,selection);}finally{ctx.restore();}updates.push({x:t.x,y:t.y,w:t.w,h:t.h,canvas:t.result});}
  dirty.clear();return updates;
 }
 function dispose(){if(disposed)return;disposed=true;for(const t of tiles.values()){t.canvas.width=t.canvas.height=1;if(t.result)t.result.width=t.result.height=1;}tiles.clear();dirty.clear();if(clipCanvas)clipCanvas.width=clipCanvas.height=1;if(maskCanvas)maskCanvas.width=maskCanvas.height=1;allocated=0;}
 return {stamp,compose,composeTiled,dispose,touchedTiles:()=>[...tiles.values()].map(t=>({x:t.x,y:t.y,w:t.w,h:t.h})),tileResults:()=>[...tiles.values()].filter(t=>t.result).map(t=>({x:t.x,y:t.y,w:t.w,h:t.h,canvas:t.result})),stats:()=>({tiles:tiles.size,dirtyTiles:dirty.size,allocatedPixels:allocated,compositedPixels:composited,fullPixels:width*height})};
}

// Contiguous, layer-local bucket fill. Alpha-aware comparisons avoid invisible
// RGB in transparent pixels. A bounded queue visits each admitted pixel once.
// Input is a private ImageData buffer; the caller commits only after validation.
export function fillRasterPixels(data,width,height,x,y,rgba,tolerance=0,alphaLock=false,selection=null){
 if(!(data instanceof Uint8ClampedArray)||![width,height,x,y].every(Number.isInteger)||width<1||height<1||width*height>PRINT_RASTER_PIXELS||data.length!==width*height*4||x<0||x>=width||y<0||y>=height||!Array.isArray(rgba)||rgba.length!==4||rgba.some(v=>!Number.isInteger(v)||v<0||v>255)||!Number.isFinite(tolerance)||tolerance<0||tolerance>100)throw Error("Invalid raster fill");
 if(selection!==null&&(!(selection instanceof Uint8Array)||selection.length!==width*height))throw Error("Invalid fill selection");
 const count=width*height,seed=y*width+x,i=seed*4,a=data[i+3],target=[data[i]*a/255,data[i+1]*a/255,data[i+2]*a/255,a],limit=tolerance*2.55;
 if(alphaLock&&a===0)return 0;
 const seen=new Uint8Array(count),queue=new Uint32Array(count);let head=0,tail=0,changed=0;
 function admit(p){if(seen[p])return;seen[p]=1;if(selection&&selection[p]<128)return;const k=p*4,q=data[k+3];if((alphaLock&&!q)||Math.abs(q-target[3])>limit||[0,1,2].some(c=>Math.abs(data[k+c]*q/255-target[c])>limit))return;queue[tail++]=p;}
 admit(seed);
 while(head<tail){const p=queue[head++],k=p*4,oldAlpha=data[k+3],nextAlpha=alphaLock?oldAlpha:rgba[3];if(data[k]!==rgba[0]||data[k+1]!==rgba[1]||data[k+2]!==rgba[2]||oldAlpha!==nextAlpha){data[k]=rgba[0];data[k+1]=rgba[1];data[k+2]=rgba[2];data[k+3]=nextAlpha;changed++;}
  if(p%width>0)admit(p-1);if(p%width<width-1)admit(p+1);if(p>=width)admit(p-width);if(p<count-width)admit(p+width);
 }
 return changed;
}

// Mirroring operates in native layer coordinates and uses the same actual
// pressure, grain, tilt, scatter and eraser stamp as the original dab.
export function mirroredRasterDabs(d,width,height,mode="off"){
 if(!["off","vertical","horizontal","quad"].includes(mode)||!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)throw Error("Invalid raster symmetry axes");
 const out=[d],vx=mode==="vertical"||mode==="quad",hy=mode==="horizontal"||mode==="quad";
 for(const [fx,fy] of [[true,false],[false,true],[true,true]]){
  if(fx&&!vx||fy&&!hy)continue;
  const x=fx?width-d.x:d.x,y=fy?height-d.y:d.y;
  if(out.some(p=>Math.abs(p.x-x)<.5&&Math.abs(p.y-y)<.5))continue;
  out.push({...d,x,y,angle:fx!==fy?-(d.angle||0):(d.angle||0),tiltX:fx?-(d.tiltX||0):d.tiltX,tiltY:fy?-(d.tiltY||0):d.tiltY,flipX:fx,flipY:fy});
 }
 return out;
}

// Color selection uses the same alpha-aware visible-pigment comparison as
// fill, but can select disconnected matching pigment on the active layer.
// The destination is the existing transient selection mask, not image data.
export function selectMatchingRasterColor(data,width,height,seed,tolerance,dest,{stride=width,x=0,y=0,operation="replace"}={}){
 if(!(data instanceof Uint8ClampedArray)||![width,height,stride,x,y].every(Number.isInteger)||width<1||height<1||stride<width+x||x<0||y<0||!(dest instanceof Uint8Array)||dest.length%stride!==0||y+height>dest.length/stride||dest.length>PRINT_RASTER_PIXELS||data.length!==width*height*4||!Array.isArray(seed)||seed.length!==4||seed.some(v=>!Number.isInteger(v)||v<0||v>255)||seed[3]===0||!Number.isFinite(tolerance)||tolerance<0||tolerance>100||!["replace","add","subtract"].includes(operation))throw Error("Invalid visible pigment selection");
 const a=seed[3],target=seed.slice(0,3).map(v=>v*a/255),limit=tolerance*2.55;let matched=0;
 for(let row=0;row<height;row++)for(let col=0;col<width;col++){const i=(row*width+col)*4,q=data[i+3];if(!q||Math.abs(q-a)>limit||!target.every((v,j)=>Math.abs(data[i+j]*q/255-v)<=limit))continue;dest[(row+y)*stride+col+x]=operation==="subtract"?0:255;matched++;}
 return matched;
}

// Editable selection coverage is a bounded, transient layer-local mask. The
// image and its alpha stay untouched until a normal brush/fill commit.
export function buildRasterSelection(w,h,kind,points,makeCanvas,prior=null,operation="replace"){
 if(![w,h].every(Number.isInteger)||w<1||h<1||w*h>PRINT_RASTER_PIXELS||!["rectangle","ellipse","freehand"].includes(kind)||!Array.isArray(points)||points.length<2||points.length>2048||points.some(p=>!Array.isArray(p)||p.length!==2||p.some(x=>!Number.isFinite(x)))||!["replace","add","subtract"].includes(operation)||prior!==null&&(!(prior instanceof Uint8Array)||prior.length!==w*h))throw Error("Invalid raster selection");
 const c=makeCanvas(w,h);try{const ctx=c.getContext("2d",{willReadFrequently:true});ctx.fillStyle="#fff";ctx.beginPath();const [x,y]=points[0],[xx,yy]=points.at(-1),l=Math.min(x,xx),t=Math.min(y,yy),ww=Math.abs(xx-x),hh=Math.abs(yy-y);
  if(kind==="rectangle"||kind==="ellipse"){if(ww<1||hh<1)throw Error("Drag a larger selection");if(kind==="rectangle")ctx.rect(l,t,ww,hh);else ctx.ellipse(l+ww/2,t+hh/2,ww/2,hh/2,0,0,Math.PI*2);}
  else{if(points.length<3)throw Error("Draw a closed freehand region");ctx.moveTo(x,y);for(const [a,b] of points.slice(1))ctx.lineTo(a,b);ctx.closePath();}
  ctx.fill("evenodd");const bytes=ctx.getImageData(0,0,w,h).data,out=new Uint8Array(w*h);let count=0;
  for(let i=0;i<out.length;i++){const v=bytes[i*4+3];out[i]=operation==="add"?Math.max(prior?.[i]??0,v):operation==="subtract"?Math.round((prior?.[i]??255)*(255-v)/255):v;if(out[i])count++;}
  return {mask:out,count};
 }finally{c.width=c.height=1;}
}

// Tiled paint layers use a registered native pixel grid. Transparent tiles
// are absent, each nonempty tile has its own immutable PNG payload and position.
export const RASTER_TILE_EDGE=256;
export function rasterTileGrid(width,height,print=false){
 const edge=print?PRINT_RASTER_EDGE:RASTER_EDGE;
 if(![width,height].every(Number.isInteger)||width<1||height<1||width>edge||height>edge||width*height>PRINT_RASTER_PIXELS)throw Error("Invalid tiled layer dimensions");
 return {width,height,cols:Math.ceil(width/RASTER_TILE_EDGE),rows:Math.ceil(height/RASTER_TILE_EDGE)};
}
export function rasterTileRegistration(grid,box,col,row){
 if(!Number.isInteger(col)||!Number.isInteger(row)||col<0||row<0||col>=grid.cols||row>=grid.rows||!Array.isArray(box)||box.length!==4||!box.every(Number.isFinite)||box[2]<=0||box[3]<=0)throw Error("Invalid raster tile coordinate");
 const x=col*RASTER_TILE_EDGE,y=row*RASTER_TILE_EDGE,w=Math.min(RASTER_TILE_EDGE,grid.width-x),h=Math.min(RASTER_TILE_EDGE,grid.height-y);
 return {col,row,x,y,w,h,box:[box[0]+x*box[2]/grid.width,box[1]+y*box[3]/grid.height,w*box[2]/grid.width,h*box[3]/grid.height]};
}

// Split selected pixel coverage without flattening or resampling. For a lift,
// solve the residual alpha so compositing the two layers at their original
// position preserves visible alpha (including fractional independent masks).
export function splitRasterSelectionPixels(rgba,selection,{lift=false,maskAlpha=null}={}){
 if(!(rgba instanceof Uint8ClampedArray)||rgba.length%4||!(selection instanceof Uint8Array||selection instanceof Uint8ClampedArray)||selection.length*4!==rgba.length||maskAlpha!==null&&(!(maskAlpha instanceof Uint8Array||maskAlpha instanceof Uint8ClampedArray)||maskAlpha.length!==selection.length))throw Error("Invalid selected pixel transaction.");
 const copied=new Uint8ClampedArray(rgba.length),remaining=lift?rgba.slice():null;let changed=false;
 for(let i=0;i<selection.length;i++){const k=i*4,alpha=rgba[k+3],fraction=selection[i]/255;if(!alpha||!fraction)continue;const top=Math.round(alpha*fraction);if(!top)continue;copied[k]=rgba[k];copied[k+1]=rgba[k+1];copied[k+2]=rgba[k+2];copied[k+3]=top;
  if(lift){const m=maskAlpha?maskAlpha[i]/255:1,den=1-top/255*m;remaining[k+3]=den>1e-10?Math.round((alpha-top)/den):0;if(!remaining[k+3])remaining.fill(0,k,k+4);}
  changed=true;
 }
 return {copied,remaining,changed};
}
