// Local-only animation interchange. ZIP32 STORE, no third-party service or dependencies.
export const MOTION_MAX_BYTES=64*1024*1024,MOTION_MAX_LAYERS=256,MOTION_MAX_RENDER_PIXELS=160000000;
const enc=new TextEncoder();
const table=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
export function crc32(bytes){let c=0xffffffff;for(const b of bytes)c=table[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
export function motionRange(total,start,end,w,h){
 if(![total,start,end,w,h].every(Number.isInteger)||total<1||start<1||end<start||end>total||w<1||h<1)throw Error("Invalid component range or artboard.");
 const count=end-start+1;
 if(count>MOTION_MAX_LAYERS||w*h*(count+3)>MOTION_MAX_RENDER_PIXELS)throw Error("Export exceeds the motion render budget. Use a smaller range or the same lower resolution for all batches.");
 return {first:start-1,last:end,count};
}
export function motionLayerPath(index,name,ext="png"){if(!Number.isInteger(index)||index<0)throw Error("Invalid layer index.");return "layers/"+String(index+1).padStart(5,"0")+"_"+(String(name).normalize("NFKD").replace(/[^a-zA-Z0-9_-]+/g,"-").replace(/^-+|-+$/g,"").slice(0,64)||"layer")+"."+ext;}
export function createMotionZip(limit=MOTION_MAX_BYTES){
 if(!Number.isInteger(limit)||limit<22||limit>MOTION_MAX_BYTES)throw Error("Invalid ZIP budget.");
 const local=[],central=[],seen=new Set();let offset=0,centralSize=0;
 function add(name,bytes){
  if(typeof name!=="string"||!name||name.length>240||!/^[-a-zA-Z0-9_./]+$/.test(name)||name.split("/").some(p=>!p||p==="."||p==="..")||seen.has(name))throw Error("Invalid or duplicate archive path.");
  if(typeof bytes==="string")bytes=enc.encode(bytes);
  if(!(bytes instanceof Uint8Array))throw Error("Archive data must be bytes or text.");
  const n=enc.encode(name),len=bytes.length,crc=crc32(bytes);
  if(seen.size>=65535||offset+30+n.length+len+centralSize+46+n.length+22>limit)throw Error("Motion package exceeds 64 MB budget; use fewer layers or omit per-layer SVGs.");
  const a=new Uint8Array(30+n.length),v=new DataView(a.buffer);
  v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(12,33,true);v.setUint32(14,crc,true);v.setUint32(18,len,true);v.setUint32(22,len,true);v.setUint16(26,n.length,true);a.set(n,30);
  const b=new Uint8Array(46+n.length),q=new DataView(b.buffer);
  q.setUint32(0,0x02014b50,true);q.setUint16(4,20,true);q.setUint16(6,20,true);q.setUint16(14,33,true);q.setUint32(16,crc,true);q.setUint32(20,len,true);q.setUint32(24,len,true);q.setUint16(28,n.length,true);q.setUint32(42,offset,true);b.set(n,46);
  local.push(a,bytes);central.push(b);offset+=a.length+len;centralSize+=b.length;seen.add(name);
 }
 function finish(){const e=new Uint8Array(22),v=new DataView(e.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,seen.size,true);v.setUint16(10,seen.size,true);v.setUint32(12,centralSize,true);v.setUint32(16,offset,true);return new Blob([...local,...central,e],{type:"application/zip"});}
 return {add,finish};
}
