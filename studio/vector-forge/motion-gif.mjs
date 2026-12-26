// GIF89a, optional binary alpha, deterministic frame-local adaptive palettes, full-size frames, fixed 9-bit LZW
// dictionary reset before growth. No external dependency, no timing/capture API.
const a=s=>Uint8Array.from(s,c=>c.charCodeAt(0)),u16=n=>Uint8Array.of(n&255,n>>8&255);
const palette=new Uint8Array(768); // Global fallback/background table; each image uses its own local table.
for(let i=0;i<256;i++){palette[i*3]=Math.round((i>>5)*255/7);palette[i*3+1]=Math.round((i>>2&7)*255/7);palette[i*3+2]=(i&3)*85;}
// Preserve exact RGB for low-color artwork. For more than 255/256 colors,
// use a bounded 5-bit histogram and population-weighted median cuts. Each
// occupied bin gets one palette cluster; no costly full pixel/256 scan and
// no fixed RGB cube which turns muted pigments into unrelated hues.
function adaptivePalette(rgba,transparent){
 const max=transparent?255:256,indices=new Uint8Array(rgba.length/4),table=new Uint8Array(768),slot=i=>transparent&&i>=1?i+1:i;
 let exact=new Map();for(let i=0;i<rgba.length;i+=4){if(transparent&&rgba[i+3]<128)continue;const key=(rgba[i]<<16)|(rgba[i+1]<<8)|rgba[i+2];if(!exact.has(key)){exact.set(key,slot(exact.size));if(exact.size>max){exact=null;break;}}}
 if(exact){for(const [key,j] of exact)table.set([key>>16,key>>8&255,key&255],j*3);for(let i=0;i<rgba.length;i+=4)indices[i/4]=transparent&&rgba[i+3]<128?1:exact.get((rgba[i]<<16)|(rgba[i+1]<<8)|rgba[i+2]);return {table,indices};}
 const count=new Uint32Array(32768),sum=[new Uint32Array(32768),new Uint32Array(32768),new Uint32Array(32768)],keyAt=i=>((rgba[i]>>3)<<10)|((rgba[i+1]>>3)<<5)|(rgba[i+2]>>3);
 for(let i=0;i<rgba.length;i+=4){if(transparent&&rgba[i+3]<128)continue;const k=keyAt(i);count[k]++;for(let c=0;c<3;c++)sum[c][k]+=rgba[i+c];}
 const bins=[];for(let i=0;i<count.length;i++)if(count[i])bins.push({id:i,n:count[i],rgb:sum.map(a=>a[i]/count[i])});
 function box(items){
  let n=0;const total=[0,0,0],sq=[0,0,0];for(const b of items){n+=b.n;for(let c=0;c<3;c++){total[c]+=b.rgb[c]*b.n;sq[c]+=b.rgb[c]*b.rgb[c]*b.n;}}
  const error=sq.map((v,c)=>Math.max(0,v-total[c]*total[c]/n)),axis=error.indexOf(Math.max(...error));
  return {items,n,total,axis,score:items.length>1?error.reduce((a,b)=>a+b,0):-1};
 }
 const boxes=[box(bins)];while(boxes.length<max){
  let j=0;for(let i=1;i<boxes.length;i++)if(boxes[i].score>boxes[j].score)j=i;const a=boxes[j];if(a.score<0)break;
  const ordered=a.items.sort((u,v)=>u.rgb[a.axis]-v.rgb[a.axis]||u.id-v.id);let cut=1,weight=ordered[0].n;while(cut<ordered.length-1&&weight<a.n/2){weight+=ordered[cut].n;cut++;}
  boxes.splice(j,1,box(ordered.slice(0,cut)),box(ordered.slice(cut)));
 }
 const map=new Uint8Array(32768);boxes.forEach((b,i)=>{const j=slot(i);table.set(b.total.map(v=>Math.round(v/b.n)),j*3);for(const k of b.items)map[k.id]=j;});
 for(let i=0;i<rgba.length;i+=4)indices[i/4]=transparent&&rgba[i+3]<128?1:map[keyAt(i)];return {table,indices};
}
export function gifFrame(rgba,width,height,delay,transparent=false){
 if(rgba.length!==width*height*4||!Number.isInteger(delay)||delay<1||delay>65535)throw Error("Invalid GIF frame.");
 const out=[];let acc=0,bits=0;
 function write(v){acc|=v<<bits;bits+=9;while(bits>=8){out.push(acc&255);acc>>>=8;bits-=8;}}
 const {table,indices}=adaptivePalette(rgba,transparent);
 let dict=new Map(),next=258,prefix=indices[0];write(256);
 for(let i=1;i<indices.length;i++){const k=indices[i],key=prefix*256+k,found=dict.get(key);
  if(found!==undefined){prefix=found;continue;}
  write(prefix);
  if(next<511)dict.set(key,next++);
  else{write(256);dict=new Map();next=258;}
  prefix=k;
 }
 write(prefix);write(257);if(bits)out.push(acc&255);
 const data=Uint8Array.from(out),parts=[Uint8Array.of(0x21,0xf9,4,transparent?9:4),u16(delay),Uint8Array.of(transparent?1:0,0,0x2c,0,0,0,0),u16(width),u16(height),Uint8Array.of(0x87),table,Uint8Array.of(8)];
 for(let i=0;i<data.length;i+=255){const block=data.subarray(i,i+255);parts.push(Uint8Array.of(block.length),block);}parts.push(Uint8Array.of(0));return new Blob(parts);
}
export function createGif(width,height,transparent=false){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<2||height<2||width>480||height>480)throw Error("Invalid GIF dimensions.");
 const parts=[a("GIF89a"),u16(width),u16(height),Uint8Array.of(0xf7,transparent?1:0,0),palette,Uint8Array.of(0x21,0xff,11),a("NETSCAPE2.0"),Uint8Array.of(3,1,0,0,0)];let total=parts.reduce((n,p)=>n+p.length,0),frames=0;
 return {add(rgba,delay){const p=gifFrame(rgba,width,height,delay,transparent);total+=p.size;if(total>64*1024*1024-1)throw Error("GIF exceeds 64 MB; choose a shorter clip or smaller size.");parts.push(p);frames++;},finish(){if(!frames)throw Error("No GIF frames.");return new Blob([...parts,Uint8Array.of(0x3b)],{type:"image/gif"});}};
}
