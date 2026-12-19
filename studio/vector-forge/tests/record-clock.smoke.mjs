import {chromium} from "playwright";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {mkdtemp,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
const browser=await chromium.launch({headless:true});
const dir=await mkdtemp(join(tmpdir(),"ink-clock-"));
try{
 const page=await browser.newPage();
 await page.goto("http://127.0.0.1:8765/motion-assist.html");
 for(const delay of [0,450,800]){
  const data=await page.evaluate(async delay=>{
   const {recordMotionVideo}=await import("/motion-video.mjs");
   const Base=window.MediaRecorder;
   // Retain the real encoder and delay only event callback delivery.
   window.MediaRecorder=class extends Base{
    set onstart(handler){super.onstart=e=>setTimeout(()=>handler(e),delay)}
   };
   try{
    const out=await recordMotionVideo({render(c,t){
     const ctx=c.getContext("2d");ctx.clearRect(0,0,c.width,c.height);
     ctx.fillStyle="#ff6600";ctx.fillRect(t*c.width/1600,12,24,40);
    }},{width:320,height:240,durationMs:1500,fps:24});
    return [...new Uint8Array(await out.blob.arrayBuffer())];
   }finally{window.MediaRecorder=Base}
  },delay);
  const path=join(dir,"sample.video");await writeFile(path,Buffer.from(data));
  const frames=JSON.parse(execFileSync("ffprobe",["-v","error","-select_streams","v:0","-show_frames","-show_entries","frame=pts_time","-of","json",path])).frames;
  const ms=Math.round((Number(frames.at(-1).pts_time)-Number(frames[0].pts_time))*1000);
  console.log({delay,frames:frames.length,ms});assert.ok(frames.length>12&&Math.abs(ms-1500)<=250);
 }
}finally{await browser.close();await rm(dir,{recursive:true,force:true})}
