import {crc32} from "./motion-export.mjs";
// Physical measurements refer to the complete SVG artboard, including padding.
const num=(v,min,max)=>{v=Number(v);if(!Number.isFinite(v)||v<min||v>max)throw Error("Invalid measurement");return v;};
export function physicalSize(vb,mm){mm=num(mm,10,1200);const w=num(vb[2],.000001,1e9),h=num(vb[3],.000001,1e9),scale=mm/Math.max(w,h);return {width:w*scale,height:h*scale,scale};}
export function printTiles(width,height,paper="letter",overlap=10){
 width=num(width,.001,1200);height=num(height,.001,1200);overlap=num(overlap,0,30);
 const [pw,ph]=paper==="a4"?[210,297]:[215.9,279.4],margin=12,cw=pw-24,ch=ph-32;
 const starts=(length,cap)=>{const a=[0];while(a[a.length-1]+cap<length-1e-7)a.push(a[a.length-1]+cap-overlap);return a;};
 const xs=starts(width,cw),ys=starts(height,ch);if(xs.length*ys.length>100)throw Error("Too many pages");
 return {pw,ph,margin,tiles:ys.flatMap((y,row)=>xs.map((x,col)=>({x,y,w:Math.min(cw,width-x),h:Math.min(ch,height-y),row,col})))};
}
const value=(a,i)=>.2126*a[i]+.7152*a[i+1]+.0722*a[i+2];
export function pixelMetrics(a,w,h,black=45){
 if(a.length!==w*h*4||w*h>16000000)throw Error("Invalid sample");
 let visible=0,dark=0,mid=0,light=0,edges=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(a[i+3]<128)continue;visible++;const v=value(a,i);if(v<=black)dark++;else if(v<170)mid++;else light++;
 if(x+1<w&&a[i+7]>=128&&Math.abs(v-value(a,i+4))>35)edges++;if(y+1<h&&a[i+w*4+3]>=128&&Math.abs(v-value(a,i+w*4))>35)edges++;}
 return {visible,dark,mid,light,coverage:visible/(w*h),darkFraction:visible?dark/visible:0,edgeDensity:visible?edges/visible:0};
}
export function referencePixels(a,kind,black=45){const out=new Uint8ClampedArray(a);for(let i=0;i<out.length;i+=4){if(!out[i+3])continue;const y=value(out,i);if(kind==="black"){if(y>black)out[i+3]=0;out[i]=out[i+1]=out[i+2]=0;}else if(kind==="tones"||kind==="gray"){const v=kind==="gray"?y:y<65?0:y<125?80:y<190?160:235;out[i]=out[i+1]=out[i+2]=v;}}return out;}
// One mask authority for the fitted screen proof and final PDF. Coverage is
// the actual source frame (not ink quantity or physical skin coverage).
export function darkStencilPixels(rgba,w,h,threshold=45){
 if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||w*h>16000000||rgba.length!==w*h*4||!Number.isFinite(threshold)||threshold<0||threshold>255)throw Error("Invalid stencil sample or threshold");
 const pixels=referencePixels(rgba,"black",threshold);let ink=0;
 for(let i=3;i<pixels.length;i+=4)if(pixels[i]>=128)ink++;
 return {pixels,ink,coverage:ink/(w*h)};
}
// Tiles are already composited onto white using the physical layout. Preserve
// their gray values exactly; JPEG ringing is undesirable in transfer linework.
export function stencilGrayBytes(rgba,w,h){
 if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||w*h>16000000||rgba.length!==w*h*4)throw Error("Invalid stencil page");
 const out=new Uint8Array(w*h);
 for(let i=0,j=0;i<rgba.length;i+=4,j++){
  if(rgba[i]!==rgba[i+1]||rgba[i]!==rgba[i+2]||rgba[i+3]!==255)throw Error("Stencil page must contain opaque grayscale pixels");
  out[j]=rgba[i];
 }
 return out;
}
export async function losslessStencilPage(rgba,w,h){
 const gray=stencilGrayBytes(rgba,w,h);
 if(typeof CompressionStream!=="function")throw Error("Lossless stencil PDF compression is unavailable in this browser. No lower-quality substitute was exported.");
 const bytes=new Uint8Array(await new Response(new Blob([gray]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer());
 return {w,h,bytes,encoding:"gray-flate"};
}
export function makePrintPDF(layout,images,mirrored=false){
 if(images.length!==layout.tiles.length||!images.length)throw Error("Invalid page images");
 // All PDF syntax is ASCII; JPEG bytes remain binary.
 const encode=s=>Uint8Array.from(s,c=>c.charCodeAt(0)),pt=n=>(n*72/25.4).toFixed(4),parts=[],offsets=[0];let offset=0;
 const push=s=>{const b=typeof s==="string"?encode(s):s;parts.push(b);offset+=b.length;};
 const obj=(id,body,bytes)=>{offsets[id]=offset;push(id+" 0 obj\n"+body);if(bytes){push("\nstream\n");push(bytes);push("\nendstream");}push("\nendobj\n");};
 push("%PDF-1.4\n");obj(1,"<< /Type /Catalog /Pages 2 0 R >>");obj(2,"<< /Type /Pages /Count "+images.length+" /Kids ["+images.map((_,i)=>(4+3*i)+" 0 R").join(" ")+"] >>");obj(3,"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
 images.forEach((im,i)=>{const t=layout.tiles[i],id=4+i*3,m=layout.margin,yy=layout.ph-m-t.h;
 obj(id,"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+pt(layout.pw)+" "+pt(layout.ph)+"] /Resources << /Font << /F1 3 0 R >> /XObject << /Im "+(id+1)+" 0 R >> >> /Contents "+(id+2)+" 0 R >>");
 const gray=im.encoding==="gray-flate";
 obj(id+1,"<< /Type /XObject /Subtype /Image /Width "+im.w+" /Height "+im.h+" /ColorSpace "+(gray?"/DeviceGray":"/DeviceRGB")+" /BitsPerComponent 8 /Filter "+(gray?"/FlateDecode":"/DCTDecode")+" /Length "+im.bytes.length+" >>",im.bytes);
 let s="q "+pt(t.w)+" 0 0 "+pt(t.h)+" "+pt(m)+" "+pt(yy)+" cm /Im Do Q\n0 G 0.5 w\n";
 const line=(x,y,X,Y)=>pt(x)+" "+pt(y)+" m "+pt(X)+" "+pt(Y)+" l S\n";
 // Edge ticks and alignment ticks for overlapping pages; not automatic seam optimization.
 for(const [x,y] of [[m,yy],[m+t.w,yy],[m,yy+t.h],[m+t.w,yy+t.h]])s+=line(x-2,y,x+2,y)+line(x,y-2,x,y+2);
 // Shared alignment marks in the margins at the midpoint of each overlapping strip.
 const cross=(x,y)=>line(x-1.5,y,x+1.5,y)+line(x,y-1.5,x,y+1.5);
 for(const other of layout.tiles){
  if(other.row===t.row&&Math.abs(other.col-t.col)===1){const lo=Math.max(t.x,other.x),hi=Math.min(t.x+t.w,other.x+other.w);if(hi>lo){const x=m+(lo+hi)/2-t.x;s+=cross(x,yy-3)+cross(x,yy+t.h+3);}}
  if(other.col===t.col&&Math.abs(other.row-t.row)===1){const lo=Math.max(t.y,other.y),hi=Math.min(t.y+t.h,other.y+other.h);if(hi>lo){const y=yy+t.h-((lo+hi)/2-t.y);s+=cross(m-3,y)+cross(m+t.w+3,y);}}
 }
 s+=line(m,m-5,m+50,m-5)+line(m,m-6,m,m-4)+line(m+50,m-6,m+50,m-4);
 s+="BT /F1 8 Tf "+pt(m)+" "+pt(m-2)+" Td (50 mm check - actual size) Tj ET\n";
 s+="BT /F1 8 Tf "+pt(m+60)+" "+pt(m-5)+" Td (Page "+(i+1)+"/"+images.length+(mirrored?" - mirrored":"")+" - row "+(t.row+1)+" col "+(t.col+1)+") Tj ET";
 const b=encode(s);obj(id+2,"<< /Length "+b.length+" >>",b);});
 const start=offset;push("xref\n0 "+offsets.length+"\n0000000000 65535 f \n");for(let i=1;i<offsets.length;i++)push(String(offsets[i]).padStart(10,"0")+" 00000 n \n");push("trailer\n<< /Size "+offsets.length+" /Root 1 0 R >>\nstartxref\n"+start+"\n%%EOF\n");const out=new Uint8Array(offset);let pos=0;for(const b of parts){out.set(b,pos);pos+=b.length;}return out;
}

// Horizontal and vertical enclosed transparent runs. This is a sampled warning
// signal, not an exact geometric minimum or physical tattoo specification.
export function gapMetrics(rgba,w,h,mmPerX,mmPerY,threshold){
 if(rgba.length!==w*h*4||w*h>1000000||![mmPerX,mmPerY,threshold].every(v=>Number.isFinite(v)&&v>0))throw Error("Invalid gap sample");
 let total=0,narrow=0,min=Infinity;
 const run=(length,at,mm)=>{let started=false,gap=0;for(let j=0;j<length;j++){if(at(j)){if(started&&gap){total++;const size=gap*mm;min=Math.min(min,size);if(size<threshold)narrow++;}started=true;gap=0;}else if(started)gap++;}};
 for(let y=0;y<h;y++)run(w,x=>rgba[(y*w+x)*4+3]>=128,mmPerX);
 for(let x=0;x<w;x++)run(h,y=>rgba[(y*w+x)*4+3]>=128,mmPerY);
 return {total,narrow,min:Number.isFinite(min)?min:null};
}
// Extract a color-family mask in encoded RGB with a user-selected tolerance.
// Transparent and nonmatching pixels remain transparent.
export function colorMask(rgba,hex,tolerance){
 if(!/^#[0-9a-f]{6}$/i.test(hex))throw Error("Invalid color");tolerance=num(tolerance,0,441.7);
 const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),out=new Uint8ClampedArray(rgba);
 for(let i=0;i<out.length;i+=4){if(Math.hypot(out[i]-rgb[0],out[i+1]-rgb[1],out[i+2]-rgb[2])>tolerance)out[i+3]=0;}
 return out;
}

// Preserve PNG pixels and color chunks; replace only the physical pixel
// density chunk. Input is the locally encoded Canvas PNG, never remote data.
export function pngWithPhysicalResolution(bytes,ppi=300){
 if(!(bytes instanceof Uint8Array)||bytes.length<45||bytes.length>64*1024*1024||!Number.isFinite(ppi)||ppi<72||ppi>1200||[137,80,78,71,13,10,26,10].some((v,i)=>bytes[i]!==v))throw Error("Invalid print PNG");
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),chunks=[bytes.subarray(0,8)];let offset=8,header=false,end=false;
 while(offset+12<=bytes.length){const size=v.getUint32(offset),next=offset+size+12;if(next>bytes.length)throw Error("Invalid PNG chunk length");const kind=String.fromCharCode(...bytes.subarray(offset+4,offset+8));
  if(!header&&kind!=="IHDR")throw Error("Missing PNG header");
  if(kind==="IHDR"){if(header||size!==13)throw Error("Invalid PNG header");header=true;chunks.push(bytes.subarray(offset,next));const p=new Uint8Array(21),d=new DataView(p.buffer);d.setUint32(0,9);p.set([112,72,89,115],4);d.setUint32(8,Math.round(ppi/.0254));d.setUint32(12,Math.round(ppi/.0254));p[16]=1;d.setUint32(17,crc32(p.subarray(4,17)));chunks.push(p);}
  else if(kind!=="pHYs")chunks.push(bytes.subarray(offset,next));
  if(kind==="IEND"){if(size!==0||next!==bytes.length)throw Error("Invalid PNG end");end=true;break;}offset=next;
 }
 if(!end||!header)throw Error("Incomplete print PNG");const out=new Uint8Array(chunks.reduce((n,b)=>n+b.length,0));let pos=0;for(const c of chunks){out.set(c,pos);pos+=c.length;}return out;
}
