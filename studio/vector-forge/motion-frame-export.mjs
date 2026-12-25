// Offline frame schedules and native-codec export. All artwork stays in this browser.
import {muxAvc} from "./motion-mp4.mjs";
import {createGif} from "./motion-gif.mjs";
import {changedPixels,auditTimes} from "./motion-visibility.mjs";
import {cameraFrameDimensions} from "./motion-camera.mjs";
import {videoDimensions,videoFormat,recordMotionVideo} from "./motion-video.mjs";
export function frameSchedule(durationMs,fps){
 if(!Number.isInteger(durationMs)||durationMs<1000||durationMs>30000||![12,15,24,30].includes(fps))throw Error("Invalid export duration or frame rate.");
 const count=Math.ceil(durationMs*fps/1000),total=durationMs*1000;
 return Array.from({length:count},(_,i)=>{const timestamp=Math.round(i*1000000/fps),end=Math.min(total,Math.round((i+1)*1000000/fps));return {timestamp,duration:end-timestamp,ms:timestamp/1000};});
}
const checkAbort=signal=>{if(signal?.aborted)throw Error("Animation export cancelled.");};
const yieldUI=()=>new Promise(resolve=>setTimeout(resolve,0));
function bounded(p,ms,message,signal){
 return new Promise((resolve,reject)=>{let done=false,timer;const finish=(ok,value)=>{if(done)return;done=true;clearTimeout(timer);signal?.removeEventListener("abort",abort);ok?resolve(value):reject(value);},abort=()=>finish(false,Error("Animation export cancelled."));
  if(signal?.aborted){abort();return;}signal?.addEventListener("abort",abort,{once:true});timer=setTimeout(()=>finish(false,Error(message)),ms);Promise.resolve(p).then(x=>finish(true,x),e=>finish(false,e));
 });
}
function paint(renderer,canvas,ms,bg){renderer.render(canvas,ms);const c=canvas.getContext("2d");c.save();c.globalCompositeOperation="destination-over";c.fillStyle=bg;c.fillRect(0,0,canvas.width,canvas.height);c.restore();}
export async function avcConfig(width,height,fps){
 if(typeof VideoEncoder==="undefined"||typeof VideoFrame==="undefined"||typeof VideoEncoder.isConfigSupported!=="function")return null;
 for(const codec of ["avc1.420028","avc1.42E028","avc1.4d0028"]){
  const config={codec,width,height,framerate:fps,bitrate:Math.min(8000000,Math.max(1000000,width*height*fps*.15)),latencyMode:"realtime",avc:{format:"avc"}};
  try{if((await bounded(VideoEncoder.isConfigSupported(config),2500,"Codec detection timed out")).supported)return config;}catch{}
 }return null;
}
async function encodeMP4(renderer,canvas,config,schedule,{background,signal,onProgress}){
 let encoder,description=null,error=null,total=0;const samples=[];
 try{
  encoder=new VideoEncoder({output(chunk,meta){
   if(error)return;
   try{
    if(meta.decoderConfig?.description){const next=new Uint8Array(meta.decoderConfig.description);if(description&&(description.length!==next.length||description.some((v,i)=>v!==next[i])))throw Error("Encoder configuration changed during export.");description=next.slice();}
    total+=chunk.byteLength;if(total>64*1024*1024-65536)throw Error("MP4 exceeds 64 MB.");
    const data=new Uint8Array(chunk.byteLength);chunk.copyTo(data);samples.push({data,timestamp:chunk.timestamp,key:chunk.type==="key"});
   }catch(e){error=e;}
  },error:e=>{error=e;}});
  encoder.configure(config);
  const start=performance.now();
  for(let i=0;i<schedule.length;i++){
   checkAbort(signal);if(error)throw error;
   if(performance.now()-start>120000)throw Error("MP4 encoder timed out; try a smaller size.");
   const f=schedule[i];paint(renderer,canvas,f.ms,background);
   const frame=new VideoFrame(canvas,{timestamp:f.timestamp,duration:f.duration});
   try{encoder.encode(frame,{keyFrame:i===0||i%Math.round(config.framerate*2)===0});}finally{frame.close();}
   if(encoder.encodeQueueSize>=4)await bounded(encoder.flush(),15000,"MP4 encoder stalled.",signal);
   if(i%4===0){onProgress(.9*(i+1)/schedule.length);await yieldUI();}
  }
  await bounded(encoder.flush(),15000,"MP4 encoder did not finish.",signal);checkAbort(signal);if(error)throw error;
  if(samples.length!==schedule.length||samples.some((s,i)=>s.timestamp!==schedule[i].timestamp))throw Error("MP4 encoder dropped or reordered frames. Try compatibility video or GIF.");
  return muxAvc({width:canvas.width,height:canvas.height,description,samples,durationUs:schedule.at(-1).timestamp+schedule.at(-1).duration});
 }finally{if(encoder&&encoder.state!=="closed")encoder.close();}
}
export async function exportMotionAnimation(renderer,{width,height,durationMs,format="auto",edge=1080,fps=30,background="#141417",signal,onProgress=()=>{}}){
 if(!["auto","mp4","native","gif"].includes(format)||![480,720,1080].includes(edge)||(!["#141417","#ffffff"].includes(background)&&!(format==="gif"&&background==="transparent")))throw Error("Invalid export settings.");
 const gif=format==="gif",rate=gif?12:fps,schedule=frameSchedule(durationMs,rate);
 const [w,h]=videoDimensions(width,height,gif?Math.min(480,edge):edge);
 checkAbort(signal);
 const config=!gif&&format!=="native"?await avcConfig(w,h,rate):null;checkAbort(signal);
 if(format==="mp4"&&!config)throw Error("Frame-by-frame MP4 is not supported by this browser. Choose Automatic, compatibility video or GIF.");
 if(!gif&&!config){if(!videoFormat())throw Error("No supported video encoder. Choose GIF.");
  const result=await recordMotionVideo(renderer,{width:w,height:h,durationMs,background,signal,fps:rate,onProgress:v=>onProgress(v*.9)});
  return {...result,method:"Browser capture",fps:rate,frameCount:null};
 }
 const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
 try{
  let blob;
  if(gif){
   const g=createGif(w,h,background==="transparent"),ctx=canvas.getContext("2d",{willReadFrequently:true}),start=performance.now();
   for(let i=0;i<schedule.length;i++){checkAbort(signal);if(performance.now()-start>120000)throw Error("GIF export timed out; try a shorter clip.");
    const f=schedule[i];paint(renderer,canvas,f.ms,background);
    const delay=Math.round((f.timestamp+f.duration)/10000)-Math.round(f.timestamp/10000);g.add(ctx.getImageData(0,0,w,h).data,Math.max(1,delay));
    onProgress(.9*(i+1)/schedule.length);if(i%3===0)await yieldUI();
   }blob=g.finish();
  }else blob=await encodeMP4(renderer,canvas,config,schedule,{background,signal,onProgress});
  checkAbort(signal);
  return {blob,extension:gif?"gif":"mp4",width:w,height:h,method:gif?"Frame-by-frame GIF":"Frame-by-frame MP4",fps:rate,frameCount:schedule.length};
 }finally{canvas.width=canvas.height=1;}
}
export function inspectExportMotion(scene,renderer,background){
 const [width,height]=cameraFrameDimensions(scene),scale=128/Math.max(width,height),canvas=document.createElement("canvas");
 canvas.width=Math.max(2,Math.round(width*scale));canvas.height=Math.max(2,Math.round(height*scale));
 try{
  const ctx=canvas.getContext("2d",{willReadFrequently:true}),times=auditTimes(scene);
  let first=null,changed=0,peak=0;
  for(const ms of times){paint(renderer,canvas,ms,background);const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;if(first){const n=changedPixels(first,data,8);if(n>changed){changed=n;peak=ms;}}else first=data;}
  return {motion:changed>=2,changed,samples:times.length,peak};
 }finally{canvas.width=canvas.height=1;}
}
// Compare the actual jointly opaque rendered/decoded pixels. GIF alpha is
// binary, so subpixel silhouette edges are deliberately excluded. A successful
// decode alone does not establish color fidelity.
export function gifColorError(reference,decoded){
 if(!reference||!decoded||reference.length!==decoded.length||reference.length%4)throw Error("Invalid GIF color audit.");
 let count=0,error=0,severe=0;for(let i=0;i<reference.length;i+=4){if(reference[i+3]<250||decoded[i+3]<250)continue;const d=[0,1,2].map(c=>Math.abs(reference[i+c]-decoded[i+c]));count++;error+=d[0]+d[1]+d[2];if(Math.max(...d)>55)severe++;}
 return {samples:count,mean:count?error/(3*count):0,severeFraction:count?severe/count:0};
}
export async function verifyExport(result,renderer,durationMs,background,signal,sourceMotion=null){
 const canvas=document.createElement("canvas");canvas.width=canvas.height=128;
 const ctx=canvas.getContext("2d",{willReadFrequently:true}),times=[...new Set([0,.25,.5,.75,.97].map(t=>t*durationMs).concat(sourceMotion?.peak===undefined?[]:[Math.min(durationMs*.999,sourceMotion.peak)]))].sort((a,b)=>a-b);
 const snapshot=()=>ctx.getImageData(0,0,128,128).data;let first=null,expected=0;
 try{
  for(const t of times){paint(renderer,canvas,t,background);const p=snapshot();if(first)expected=Math.max(expected,changedPixels(first,p,16));else first=p;}
  const url=URL.createObjectURL(result.blob);let video=null,img=null,decoder=null;
  try{
   if(result.extension==="gif"){
    if(typeof ImageDecoder!=="undefined"&&await ImageDecoder.isTypeSupported("image/gif")){
     decoder=new ImageDecoder({data:await result.blob.arrayBuffer(),type:"image/gif"});await bounded(decoder.tracks.ready,8000,"GIF decode timed out",signal);
     const track=decoder.tracks.selectedTrack;if(!track||track.frameCount!==result.frameCount)throw Error("GIF frame count differs from rendered schedule.");
     let decoded=0,firstGif=null,colorMean=0,colorSevere=0,colorSamples=0;const auditCanvas=document.createElement("canvas");auditCanvas.width=result.width;auditCanvas.height=result.height;
     try{for(const i of [...new Set([0,Math.floor(track.frameCount/4),Math.floor(track.frameCount/2),Math.floor(track.frameCount*3/4),track.frameCount-1,...(sourceMotion?.peak===undefined?[]:[Math.min(track.frameCount-1,Math.round(sourceMotion.peak*result.fps/1000))])])]){
      const f=await bounded(decoder.decode({frameIndex:i}),8000,"GIF frame decode timed out",signal);try{if(f.image.displayWidth!==result.width||f.image.displayHeight!==result.height)throw Error("GIF dimensions differ.");
       paint(renderer,auditCanvas,Math.round(i*1000000/result.fps)/1000,background);ctx.clearRect(0,0,128,128);ctx.drawImage(auditCanvas,0,0,128,128);const sourcePixels=snapshot();
       ctx.clearRect(0,0,128,128);ctx.drawImage(f.image,0,0,128,128);const pixels=snapshot(),color=gifColorError(sourcePixels,pixels);colorMean=Math.max(colorMean,color.mean);colorSevere=Math.max(colorSevere,color.severeFraction);colorSamples+=color.samples;if(firstGif)decoded=Math.max(decoded,changedPixels(firstGif,pixels,16));else firstGif=pixels;}finally{f.image.close();}
     }}finally{auditCanvas.width=auditCanvas.height=1;}
     if(expected>=8&&decoded<2)throw Error("Export decoded as static despite visible source motion.");
     if(colorSamples&&colorMean>24&&colorSevere>.22)throw Error("GIF decoded colors differ excessively from rendered artwork. Choose video or PNG.");
     const colorMessage=colorSamples?" Sampled opaque RGB mean error "+colorMean.toFixed(1)+"/255.": " No jointly opaque color samples; inspect transparency.";
     const motionMessage=expected>=8&&decoded>=2?"GIF frame count and visible motion verified.":sourceMotion?.motion?"GIF decoded; source motion detected, but sampled output motion is inconclusive. Inspect the file.":"GIF decoded; sampled source appears static.";
     return {status:colorMean>12||!colorSamples?"warning":expected>=8&&decoded>=2?"verified":sourceMotion?.motion?"warning":"static",message:motionMessage+colorMessage};
    }
    img=new Image();img.src=url;await bounded(img.decode(),8000,"GIF could not be decoded",signal);
    if(img.naturalWidth!==result.width||img.naturalHeight!==result.height)throw Error("GIF dimensions differ.");
    return {status:"warning",message:"GIF opens successfully; this browser cannot independently verify every animation frame. Inspect the preview."};
   }
   video=document.createElement("video");video.muted=true;video.playsInline=true;video.preload="auto";
   await bounded(new Promise((resolve,reject)=>{video.onloadeddata=resolve;video.onerror=()=>reject(Error("Exported video could not be decoded (media error "+(video.error?.code||"unknown")+": "+(video.error?.message||"no detail")+")."));video.src=url;video.load();}),8000,"Video decode timed out.",signal);
   if(video.videoWidth!==result.width||video.videoHeight!==result.height)throw Error("Decoded video dimensions differ.");
   const duration=video.duration;
   if(Number.isFinite(duration)&&Math.abs(duration-durationMs/1000)>Math.max(.25,durationMs/1000*.08))throw Error("Decoded duration differs from requested clip. Expected "+durationMs+" ms, got "+Math.round(duration*1000)+" ms.");
   if(!Number.isFinite(duration))return {status:"warning",message:"Video opens, but browser did not expose its duration. Inspect playback before downloading."};
   let decoded=0,firstVideo=null;
   for(const t of times){const seconds=Math.min(duration-.04,Math.max(0,t/1000));if(Math.abs(video.currentTime-seconds)>.001){await bounded(new Promise((resolve,reject)=>{video.onseeked=resolve;video.onerror=()=>reject(Error("Video seek failed."));video.currentTime=seconds;}),5000,"Video frame seek timed out.",signal);}
    ctx.clearRect(0,0,128,128);ctx.drawImage(video,0,0,128,128);const pixels=snapshot();if(firstVideo)decoded=Math.max(decoded,changedPixels(firstVideo,pixels,16));else firstVideo=pixels;
   }
   if(expected>=8&&decoded<2)throw Error("Export decoded as static despite visible source motion.");
   return {status:expected>=8&&decoded>=2?"verified":sourceMotion?.motion?"warning":"static",message:expected>=8&&decoded>=2?"Video decoded with expected dimensions, duration and visible frame differences.":sourceMotion?.motion?"Video decoded; source motion detected, but sampled output motion is inconclusive. Inspect the file.":"Video decoded; sampled source appears static."};
  }finally{if(video){video.pause();video.removeAttribute("src");video.load();}if(img)img.src="";decoder?.close();URL.revokeObjectURL(url);}
 }finally{canvas.width=canvas.height=1;}
}
