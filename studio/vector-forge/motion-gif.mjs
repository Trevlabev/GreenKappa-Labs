// GIF89a, optional binary alpha, 256-color 3:3:2 palette, full-size frames, fixed 9-bit LZW
// dictionary reset before growth. No external dependency, no timing/capture API.
const a=s=>Uint8Array.from(s,c=>c.charCodeAt(0)),u16=n=>Uint8Array.of(n&255,n>>8&255);
const palette=new Uint8Array(768);
for(let i=0;i<256;i++){palette[i*3]=Math.round((i>>5)*255/7);palette[i*3+1]=Math.round((i>>2&7)*255/7);palette[i*3+2]=(i&3)*85;}
export function gifFrame(rgba,width,height,delay,transparent=false){
 if(rgba.length!==width*height*4||!Number.isInteger(delay)||delay<1||delay>65535)throw Error("Invalid GIF frame.");
 const out=[];let acc=0,bits=0;
 function write(v){acc|=v<<bits;bits+=9;while(bits>=8){out.push(acc&255);acc>>>=8;bits-=8;}}
 const quantize=i=>(rgba[i]&224)|((rgba[i+1]&224)>>3)|(rgba[i+2]>>6);
 // Reserve dark blue slot 1 only for binary alpha. Preserve black and white.
 const index=transparent?i=>{if(rgba[i+3]<128)return 1;const v=quantize(i);return v===1?0:v;}:quantize;
 let dict=new Map(),next=258,prefix=index(0);write(256);
 for(let i=4;i<rgba.length;i+=4){const k=index(i),key=prefix*256+k,found=dict.get(key);
  if(found!==undefined){prefix=found;continue;}
  write(prefix);
  if(next<511)dict.set(key,next++);
  else{write(256);dict=new Map();next=258;}
  prefix=k;
 }
 write(prefix);write(257);if(bits)out.push(acc&255);
 const data=Uint8Array.from(out),parts=[Uint8Array.of(0x21,0xf9,4,transparent?9:4),u16(delay),Uint8Array.of(transparent?1:0,0,0x2c,0,0,0,0),u16(width),u16(height),Uint8Array.of(0,8)];
 for(let i=0;i<data.length;i+=255){const block=data.subarray(i,i+255);parts.push(Uint8Array.of(block.length),block);}parts.push(Uint8Array.of(0));return new Blob(parts);
}
export function createGif(width,height,transparent=false){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<2||height<2||width>480||height>480)throw Error("Invalid GIF dimensions.");
 const parts=[a("GIF89a"),u16(width),u16(height),Uint8Array.of(0xf7,transparent?1:0,0),palette,Uint8Array.of(0x21,0xff,11),a("NETSCAPE2.0"),Uint8Array.of(3,1,0,0,0)];let total=parts.reduce((n,p)=>n+p.length,0),frames=0;
 return {add(rgba,delay){const p=gifFrame(rgba,width,height,delay,transparent);total+=p.size;if(total>64*1024*1024-1)throw Error("GIF exceeds 64 MB; choose a shorter clip or smaller size.");parts.push(p);frames++;},finish(){if(!frames)throw Error("No GIF frames.");return new Blob([...parts,Uint8Array.of(0x3b)],{type:"image/gif"});}};
}
