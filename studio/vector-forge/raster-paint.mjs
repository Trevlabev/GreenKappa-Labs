import {dabPlanner,stampAlpha} from "./brush.mjs";
// Bounded embedded PNG layers, with no external image references.
export const RASTER_EDGE=1024,MAX_RASTER_LAYERS=8,MAX_PNG_CHARS=2200000;
export function pngDimensions(uri){
 if(typeof uri!=="string"||uri.length>MAX_PNG_CHARS||!/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(uri)||((uri.length-22)%4)!==0)throw Error("Only bounded embedded PNG artwork is supported");
 const h=atob(uri.slice(22,66));if(h.length<24||[137,80,78,71,13,10,26,10].some((v,i)=>h.charCodeAt(i)!==v)||h.slice(12,16)!=="IHDR"||h.charCodeAt(8)!==0||h.charCodeAt(9)!==0||h.charCodeAt(10)!==0||h.charCodeAt(11)!==13)throw Error("Invalid PNG header");
 const uint=i=>h.charCodeAt(i)*16777216+h.charCodeAt(i+1)*65536+h.charCodeAt(i+2)*256+h.charCodeAt(i+3),width=uint(16),height=uint(20);
 if(!width||!height||width>RASTER_EDGE||height>RASTER_EDGE)throw Error("Raster layer dimensions exceed 1024 px");return {width,height};
}
export function rasterSize(vb,edge=RASTER_EDGE){if(!Array.isArray(vb)||vb.length!==4||!vb.every(Number.isFinite)||vb[2]<=0||vb[3]<=0||!Number.isInteger(edge)||edge<1||edge>RASTER_EDGE)throw Error("Invalid raster dimensions");const k=edge/Math.max(vb[2],vb[3]);return [Math.max(1,Math.round(vb[2]*k)),Math.max(1,Math.round(vb[3]*k))];}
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
 if(!Array.isArray(vb)||vb.length!==4||!vb.every(Number.isFinite)||vb[2]<=0||vb[3]<=0||!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>RASTER_EDGE||h>RASTER_EDGE||typeof emit!=="function")throw Error("Invalid raster stroke registration");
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
