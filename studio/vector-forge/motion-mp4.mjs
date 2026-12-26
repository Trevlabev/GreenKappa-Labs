// Small ISO BMFF writer for one silent, progressive AVC track. No B-frame/reordering support.
const bytes=(...n)=>Uint8Array.from(n);
const zero=n=>new Uint8Array(n);
const ascii=s=>Uint8Array.from(s,c=>c.charCodeAt(0));
function u16(n){const a=zero(2);new DataView(a.buffer).setUint16(0,n);return a;}
function u32(n){const a=zero(4);new DataView(a.buffer).setUint32(0,n);return a;}
function cat(...parts){const out=zero(parts.reduce((n,p)=>n+p.length,0));let at=0;for(const p of parts){out.set(p,at);at+=p.length;}return out;}
const box=(name,...p)=>cat(u32(8+p.reduce((n,a)=>n+a.length,0)),ascii(name),...p);
const full=(name,flags,...p)=>box(name,u32(flags),...p);
const matrix=cat(u32(0x10000),zero(12),u32(0x10000),zero(12),u32(0x40000000));
const check=(x,m)=>{if(!x)throw Error(m);};
export function muxAvc({width,height,samples,description,durationUs}){
 check(Number.isInteger(width)&&Number.isInteger(height)&&width>=2&&height>=2&&width<=1080&&height<=1080,"Invalid AVC dimensions.");
 check(description instanceof Uint8Array&&description.length>=7&&description[0]===1,"Encoder did not provide AVC configuration.");
 check(Number.isInteger(durationUs)&&durationUs>=1000000&&durationUs<=30000000&&Array.isArray(samples)&&samples.length>0&&samples.length<=900,"Invalid video timeline.");
 let total=0;const times=[],sync=[];
 for(let i=0;i<samples.length;i++){const s=samples[i],end=i+1<samples.length?samples[i+1].timestamp:durationUs;
  check(s.data instanceof Uint8Array&&s.data.length>0&&Number.isInteger(s.timestamp)&&s.timestamp>=0&&end>s.timestamp&&(i>0||s.timestamp===0&&s.key),"Encoder returned missing or reordered video samples.");
  times.push(end-s.timestamp);total+=s.data.length;if(s.key)sync.push(i+1);
 }
 check(total<=64*1024*1024-65536,"Video exceeds 64 MB budget.");
 const ftyp=box("ftyp",ascii("isom"),u32(512),ascii("isomiso2avc1mp41"));
 const mdatHeader=cat(u32(total+8),ascii("mdat"));
 const mvhd=full("mvhd",0,zero(8),u32(1000000),u32(durationUs),u32(0x10000),u16(0x100),zero(10),matrix,zero(24),u32(2));
 const tkhd=full("tkhd",7,zero(8),u32(1),zero(4),u32(durationUs),zero(8),zero(8),matrix,u32(width*65536),u32(height*65536));
 const mdhd=full("mdhd",0,zero(8),u32(1000000),u32(durationUs),u16(0x55c4),zero(2));
 const hdlr=full("hdlr",0,zero(4),ascii("vide"),zero(12),ascii("INKLITH Video\0"));
 const vmhd=full("vmhd",1,zero(8));
 const dinf=box("dinf",full("dref",0,u32(1),full("url ",1)));
 const avc1=box("avc1",zero(6),u16(1),zero(16),u16(width),u16(height),u32(0x480000),u32(0x480000),zero(4),u16(1),zero(32),u16(24),u16(0xffff),box("avcC",description));
 const stsd=full("stsd",0,u32(1),avc1);
 const runs=[];for(const d of times){const last=runs.at(-1);if(last&&last[1]===d)last[0]++;else runs.push([1,d]);}
 const stts=full("stts",0,u32(runs.length),...runs.flatMap(([n,d])=>[u32(n),u32(d)]));
 const stsc=full("stsc",0,u32(1),u32(1),u32(samples.length),u32(1));
 const stsz=full("stsz",0,u32(0),u32(samples.length),...samples.map(s=>u32(s.data.length)));
 const stco=full("stco",0,u32(1),u32(ftyp.length+mdatHeader.length));
 const stss=full("stss",0,u32(sync.length),...sync.map(u32));
 const moov=box("moov",mvhd,box("trak",tkhd,box("mdia",mdhd,hdlr,box("minf",vmhd,dinf,box("stbl",stsd,stts,stsc,stsz,stco,stss)))));
 return new Blob([ftyp,mdatHeader,...samples.map(s=>s.data),moov],{type:"video/mp4"});
}
