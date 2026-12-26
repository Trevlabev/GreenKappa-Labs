import test from "node:test";
import assert from "node:assert/strict";
import {createGif} from "../motion-gif.mjs";
import {gifColorError} from "../motion-frame-export.mjs";
// Independent decoder for the encoder's explicitly fixed-width nine-bit
// LZW contract; it understands global and per-image color tables.
function decodeFrames(b){
 let cursor=13,table=b.slice(cursor,cursor+3*(2**((b[10]&7)+1)));cursor+=table.length;const frames=[];let trans=null,delay=0;
 const blocks=()=>{const parts=[];while(b[cursor]){const n=b[cursor++];parts.push(...b.slice(cursor,cursor+n));cursor+=n;}cursor++;return parts;};
 while(cursor<b.length){
  const code=b[cursor++];if(code===0x3b)break;
  if(code===0x21){const kind=b[cursor++];if(kind===0xf9){assert.equal(b[cursor++],4);const packed=b[cursor++];delay=b[cursor]+b[cursor+1]*256;cursor+=2;trans=packed&1?b[cursor]:null;cursor+=2;}else blocks();continue;}
  assert.equal(code,0x2c);const w=b[cursor+4]+b[cursor+5]*256,h=b[cursor+6]+b[cursor+7]*256,packed=b[cursor+8];cursor+=9;
  let pal=table;if(packed&128){const size=3*2**((packed&7)+1);pal=b.slice(cursor,cursor+size);cursor+=size;}assert.equal(b[cursor++],8);const data=blocks(),indices=[];let accum=0,bits=0,p=0,dict=[],next=258,prev=null;
  function reset(){dict=Array.from({length:256},(_,i)=>[i]);next=258;prev=null;}
  reset();while(p<data.length||bits>=9){while(bits<9&&p<data.length){accum|=data[p++]<<bits;bits+=8;}if(bits<9)break;const k=accum&511;accum>>>=9;bits-=9;if(k===256){reset();continue;}if(k===257)break;const entry=dict[k]??(k===next&&prev?[...prev,prev[0]]:null);assert.ok(entry,"invalid code");indices.push(...entry);if(prev&&next<512)dict[next++]=[...prev,entry[0]];prev=entry;}
  assert.equal(indices.length,w*h);frames.push({delay,pixels:indices.map(i=>[pal[i*3],pal[i*3+1],pal[i*3+2],i===trans?0:255])});
 }return frames;
}
test("actual low-color studio exports preserve exact non-grid hues and transparency independently in each frame",async()=>{
 const colors=[[70,100,75,255],[152,111,64,255],[215,204,176,255],[0,0,85,255],[210,10,150,0],[220,245,250,255]],other=colors.map((c,i)=>i===0?[25,39,51,255]:c),g=createGif(3,2,true);
 g.add(Uint8Array.from(colors.flat()),8);g.add(Uint8Array.from(other.flat()),9);
 const frames=decodeFrames(new Uint8Array(await g.finish().arrayBuffer()));assert.equal(frames.length,2);assert.equal(frames[0].delay,8);assert.equal(frames[1].delay,9);
 for(const [i,src] of [colors,other].entries())for(let k=0;k<src.length;k++){assert.equal(frames[i].pixels[k][3],src[k][3]);if(src[k][3])assert.deepEqual(frames[i].pixels[k],src[k]);}
});
test("dense varied color fixture has bounded adaptive mean error and deterministic bytes",async()=>{
 const w=64,h=64,colors=Array.from({length:w*h},(_,i)=>[(i*73)%256,(i*37+Math.floor(i/64)*17)%256,(i*11+Math.floor(i/17)*31)%256,255]),rgba=Uint8Array.from(colors.flat());
 async function build(){const g=createGif(w,h);g.add(rgba,8);return new Uint8Array(await g.finish().arrayBuffer())}
 const a=await build(),b=await build();assert.deepEqual(a,b);const [f]=decodeFrames(a);
 const mae=colors.reduce((sum,c,i)=>sum+c.slice(0,3).reduce((v,x,j)=>v+Math.abs(x-f.pixels[i][j]),0),0)/(colors.length*3);assert.ok(mae<12,"RGB MAE="+mae);
});

test("decoded color audit compares jointly opaque pixels, excluding binary-alpha edges",()=>{const a=Uint8Array.from([10,20,30,255,0,0,0,0,10,20,30,200,50,60,70,255]),b=Uint8Array.from([15,25,35,255,255,255,255,255,250,250,250,255,120,60,70,255]);assert.deepEqual(gifColorError(a,b),{samples:2,mean:85/6,severeFraction:.5});});
