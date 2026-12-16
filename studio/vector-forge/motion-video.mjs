// Real-time local browser video recording. Never imply codec or alpha support.
export function videoFormat(Recorder=globalThis.MediaRecorder){
 if(!Recorder||typeof Recorder.isTypeSupported!=="function")return null;
 for(const mime of ["video/mp4","video/webm;codecs=vp8","video/webm;codecs=vp9","video/webm"]){if(Recorder.isTypeSupported(mime))return {mime,extension:mime.startsWith("video/mp4")?"mp4":"webm"};}return null;
}
export function videoDimensions(width,height,edge=1080){
 if(![width,height,edge].every(Number.isFinite)||width<=0||height<=0||edge<2)throw Error("Invalid video dimensions");
 const s=Math.min(1,edge/Math.max(width,height));
 return [Math.max(2,Math.floor(width*s/2)*2),Math.max(2,Math.floor(height*s/2)*2)];
}
export async function recordMotionVideo(renderer,{width,height,durationMs,background="#141417",signal,fps=30,onProgress=()=>{}}){
 const format=videoFormat();if(!format)throw Error("This browser has no supported video recorder. Save PNG frames instead.");
 if(!Number.isFinite(durationMs)||durationMs<1000||durationMs>30000)throw Error("Video export supports 1–30 seconds.");
 if(!["#141417","#ffffff"].includes(background))throw Error("Choose a supported video background.");
 if(![15,24,30].includes(fps))throw Error("Unsupported capture frame rate.");
 if(document.hidden||signal?.aborted)throw Error("Keep Motion Assist visible while exporting.");
 const canvas=document.createElement("canvas");[canvas.width,canvas.height]=videoDimensions(width,height);
 canvas.setAttribute("aria-hidden","true");Object.assign(canvas.style,{position:"fixed",left:"0",bottom:"0",width:"1px",height:"1px",pointerEvents:"none"});
 const ctx=canvas.getContext("2d");let stream,recorder,raf=0,timer=0,finished=false,bytes=0;const chunks=[];
 if(!ctx||typeof canvas.captureStream!=="function")throw Error("Canvas video capture is unavailable in this browser.");
 const paint=ms=>{renderer.render(canvas,ms);ctx.save();ctx.globalCompositeOperation="destination-over";ctx.fillStyle=background;ctx.fillRect(0,0,canvas.width,canvas.height);ctx.restore();};
 try{
  document.body.append(canvas);paint(0);stream=canvas.captureStream(fps);const track=stream.getVideoTracks()[0];if(!track)throw Error("Canvas capture returned no video track.");recorder=new MediaRecorder(stream,{mimeType:format.mime,videoBitsPerSecond:Math.min(5000000,Math.max(1000000,canvas.width*canvas.height*fps*.15))});
  const result=await new Promise((resolve,reject)=>{
   let failure=null,started=0,lastIndex=-1,stopTimer=0;
   const fail=message=>{if(finished)return;failure=Error(message);finished=true;cancelAnimationFrame(raf);if(recorder.state!=="inactive")recorder.stop();else reject(failure);};
   const abort=()=>fail("Video export cancelled.");const hidden=()=>{if(document.hidden)fail("Video export interrupted because the page was hidden.");};
   signal?.addEventListener("abort",abort,{once:true});document.addEventListener("visibilitychange",hidden);
   const cleanup=()=>{clearTimeout(timer);clearTimeout(stopTimer);cancelAnimationFrame(raf);signal?.removeEventListener("abort",abort);document.removeEventListener("visibilitychange",hidden);};
   recorder.ondataavailable=e=>{if(e.data?.size){bytes+=e.data.size;if(bytes>64*1024*1024){fail("Video exceeds 64 MB budget.");return;}chunks.push(e.data);}};
   recorder.onerror=()=>{cleanup();finished=true;reject(Error("Browser video encoder failed."));};
   recorder.onstop=()=>{cleanup();finished=true;if(failure){reject(failure);return;}const mime=recorder.mimeType||format.mime,blob=new Blob(chunks,{type:mime});if(!blob.size){reject(Error("Video encoder produced no output."));return;}resolve({blob,extension:mime.startsWith("video/mp4")?"mp4":"webm",width:canvas.width,height:canvas.height});};
   const count=Math.ceil(durationMs*fps/1000),step=1000/fps;
   const frame=now=>{if(finished)return;try{const elapsed=Math.max(0,now-started),index=Math.min(count-1,Math.floor(elapsed/step));if(index>lastIndex){paint(index*step);track.requestFrame?.();lastIndex=index;}onProgress(Math.min(1,elapsed/durationMs));if(elapsed>=durationMs){stopTimer=setTimeout(()=>{if(!finished){finished=true;recorder.stop();}},Math.max(0,Math.ceil(started+durationMs+step-performance.now())));}else raf=requestAnimationFrame(frame);}catch(e){fail(e.message);}};
   // A browser may delay the start event until encoded data is available.
   // Start the frame clock with recording, never after that asynchronous event.
   try{timer=setTimeout(()=>{if(!finished)fail("Video encoding timed out.");else if(recorder.state!=="inactive")recorder.stop();},durationMs+10000);recorder.start(250);
    started=performance.now();paint(0);track.requestFrame?.();lastIndex=0;
    raf=requestAnimationFrame(frame);
   }catch(e){cleanup();reject(e);}
  });
  return result;
 }finally{clearTimeout(timer);cancelAnimationFrame(raf);if(recorder&&recorder.state!=="inactive")recorder.stop();stream?.getTracks().forEach(t=>t.stop());canvas.remove();canvas.width=canvas.height=1;}
}
