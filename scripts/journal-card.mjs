// Deterministic indexed PNG editorial title cards. Original geometric stroke lettering.
export function renderCard(n){
 const W=1200,H=630,px=new Uint8Array(W*H),palette=[[11,23,19],[237,241,233],[128,200,162],[218,184,125]];
 const font={A:"06 30 66|15 55",B:"06 00 40 51 53 43 03|43 54 55 46 06",C:"60 20 01 05 26 66",D:"06 00 30 61 65 36 06",E:"60 00 06 66|03 53",F:"60 00 06|03 53",G:"60 20 01 05 26 66 63 43",H:"00 06|60 66|03 63",I:"10 50|30 36|16 56",J:"60 65 46 16 05",K:"00 06|60 03 66",L:"00 06 66",M:"06 00 33 60 66",N:"06 00 66 60",O:"20 40 61 65 46 26 05 01 20",P:"06 00 40 61 62 43 03",Q:"20 40 61 65 46 26 05 01 20|44 66",R:"06 00 40 61 62 43 03|33 66",S:"60 20 01 02 23 43 64 65 46 06",T:"00 60|30 36",U:"00 05 26 46 65 60",V:"00 36 60",W:"00 16 33 56 60",X:"00 66|60 06",Y:"00 33 60|33 36",Z:"00 60 06 66","0":"20 40 61 65 46 26 05 01 20|15 51","1":"21 30 36|16 56","2":"01 20 40 61 62 06 66","3":"00 60 33 63 65 46 06","4":"00 04 64|60 66","5":"60 00 03 43 64 65 46 06","6":"60 20 01 05 26 46 65 64 43 03","7":"00 60 26","8":"20 40 61 62 43 23 02 01 20|23 03 05 26 46 65 63 43","9":"63 23 01 00 40 61 65 46 06",".":"06 06",",":"05 06","/":"06 60","-":"13 53",":":"02 02|05 05","&":"66 02 01 20 40 51 52 03 05 26 46 64"};
 const fill=(x,y,w,h,c)=>{for(let yy=y;yy<y+h;yy++)px.fill(c,yy*W+x,yy*W+x+w)};
 const dot=(x,y,r,c)=>{for(let yy=Math.max(0,Math.floor(y-r));yy<=Math.min(H-1,Math.ceil(y+r));yy++)for(let xx=Math.max(0,Math.floor(x-r));xx<=Math.min(W-1,Math.ceil(x+r));xx++)if((xx-x)**2+(yy-y)**2<=r*r)px[yy*W+xx]=c};
 const line=(x1,y1,x2,y2,t,c)=>{const steps=Math.max(1,Math.ceil(Math.hypot(x2-x1,y2-y1)));for(let i=0;i<=steps;i++)dot(x1+(x2-x1)*i/steps,y1+(y2-y1)*i/steps,t/2,c)};
 const measure=(s,u)=>[...s].reduce((v,ch)=>v+(ch===" "?4:ch==="."||ch===","?3:8)*u,0);
 const lettering=(s,x,y,u,c,t=.9)=>{for(const ch of s.toUpperCase()){if(ch===" "){x+=4*u;continue}const strokes=font[ch];if(!strokes)throw Error("Missing display glyph "+ch);for(const str of strokes.split("|")){const pts=str.split(" ").map(p=>[x+Number(p[0])*u,y+Number(p[1])*u]);for(let i=1;i<pts.length;i++)line(...pts[i-1],...pts[i],u*t,c)}x+=(ch==="."||ch===","?3:8)*u}};
 fill(48,50,1104,2,2);fill(48,578,1104,2,2);fill(48,50,2,530,2);fill(1150,50,2,530,2);
 lettering("GREENKAPPA LABS",83,78,4,2,.85);lettering("LAB NOTES / "+n.category.toUpperCase(),83,144,3.5,3,.8);
 const u=Math.min(11,Math.floor(1030/Math.max(...n.lines.map(s=>measure(s,1)))));if(u<5)throw Error("Title too long: "+n.slug);
 for(let i=0;i<n.lines.length;i++)lettering(n.lines[i],83,253+i*(u*9+12),u,1,1);
 fill(83,478,130,4,3);lettering(n.date.replaceAll("-","."),83,517,3.5,2,.9);
 const cx=1080,cy=105,m=n.motif%5;
 if(m===0){for(let i=0;i<3;i++){line(cx-32,cy-20+i*20,cx+32,cy-20+i*20,3,i===0?3:2);dot(cx+10+i*8,cy-20+i*20,5,1)}}
 if(m===1){for(let i=0;i<3;i++){line(cx-28,cy-23+i*22,cx+28,cy-23+i*22,3,2);line(cx-28,cy-23+i*22,cx-28,cy-8+i*22,3,2);line(cx+28,cy-23+i*22,cx+28,cy-8+i*22,3,2)}}
 if(m===2){line(cx-30,cy+28,cx,cy-29,4,3);line(cx,cy-29,cx+30,cy+28,4,3);line(cx+30,cy+28,cx-30,cy+28,4,3);line(cx,cy-9,cx,cy+8,5,1);dot(cx,cy+19,3,1)}
 if(m===3){for(const ends of [[cx+29,cy],[cx,cy+29],[cx-29,cy],[cx,cy-29]]){line(cx,cy,...ends,3,2);dot(...ends,5,3)}dot(cx,cy,9,1)}
 if(m===4){line(cx-28,cy+2,cx-9,cy+23,6,2);line(cx-9,cy+23,cx+30,cy-24,6,2)}
 const be=n=>[(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255],crcTable=Array.from({length:256},(_,i)=>{let c=i;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0});
 const crc=bytes=>{let c=0xffffffff;for(const b of bytes)c=crcTable[(c^b)&255]^(c>>>8);return(c^0xffffffff)>>>0};
 const chunk=(name,bytes)=>{const type=Array.from(name,x=>x.charCodeAt(0)),data=Uint8Array.from([...type,...bytes]);return Uint8Array.from([...be(bytes.length),...data,...be(crc(data))])};
 const raw=new Uint8Array((W/4+1)*H);for(let y=0;y<H;y++)for(let x=0;x<W;x+=4)raw[y*(W/4+1)+1+x/4]=(px[y*W+x]<<6)|(px[y*W+x+1]<<4)|(px[y*W+x+2]<<2)|px[y*W+x+3];
 // Fixed-Huffman DEFLATE with distance-one run compression, deterministic without packages.
 const z=[0x78,0x01];let bitBuf=0,bits=0;
 const write=(v,len)=>{bitBuf|=v<<bits;bits+=len;while(bits>=8){z.push(bitBuf&255);bitBuf>>>=8;bits-=8}};
 const rev=(v,len)=>{let r=0;for(let i=0;i<len;i++)r=(r<<1)|((v>>>i)&1);return r};
 const sym=v=>{let code,len;if(v<144){code=0x30+v;len=8}else if(v<256){code=0x190+v-144;len=9}else if(v<280){code=v-256;len=7}else{code=0xc0+v-280;len=8}write(rev(code,len),len)};
 const lens=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],extras=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
 write(3,3);for(let i=0;i<raw.length;){let run=0;if(i>0&&raw[i]===raw[i-1])while(run<258&&i+run<raw.length&&raw[i+run]===raw[i-1])run++;if(run>=3){let k=lens.length-1;while(lens[k]>run)k--;sym(257+k);if(extras[k])write(run-lens[k],extras[k]);write(0,5);i+=run}else{sym(raw[i]);i++}}sym(256);if(bits)z.push(bitBuf&255);
 let A=1,B=0;for(const b of raw){A=(A+b)%65521;B=(B+A)%65521}z.push(...be((B<<16)|A));
 const chunks=[Uint8Array.from([137,80,78,71,13,10,26,10]),chunk("IHDR",[...be(W),...be(H),2,3,0,0,0]),chunk("PLTE",palette.flat()),chunk("IDAT",z),chunk("IEND",[])];const png=new Uint8Array(chunks.reduce((s,c)=>s+c.length,0));let off=0;for(const c of chunks){png.set(c,off);off+=c.length}return png;
}
