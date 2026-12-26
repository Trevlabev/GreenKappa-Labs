// Ephemeral same-origin transfer, no uploads or durable cross-tab storage.
export function beginMotionHandoff(){
 if(typeof BroadcastChannel!=="function"||!globalThis.crypto?.getRandomValues)throw Error("Direct handoff is unavailable. Export the ZIP instead.");
 const token=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,"0")).join("");
 const channel=new BroadcastChannel("inklith-motion-"+token);let ready=false,blob=null,name="",context=null,closed=false,resolve,reject;
 const completion=new Promise((a,b)=>{resolve=a;reject=b;});completion.catch(()=>{});
 const finish=(error)=>{if(closed)return;closed=true;clearTimeout(timer);channel.close();error?reject(Error(error)):resolve();};
 const send=()=>{if(ready&&blob&&!closed)channel.postMessage({type:"package",blob,name,context});};
 const timer=setTimeout(()=>finish("Motion Assist did not acknowledge the handoff. Open the exported ZIP manually."),120000);
 channel.onmessage=e=>{if(e.data?.type==="ready"){ready=true;send();}else if(e.data?.type==="accepted"&&blob)finish();else if(e.data?.type==="rejected")finish("Motion Assist rejected the package. Open the exported ZIP to inspect the error.");};
 const url=new URL("motion-assist.html",location.href);url.hash="handoff="+token;
 window.open(url.href,"_blank","noopener");
 return {deliver(packageBlob,fileName,projectContext=null){blob=packageBlob;name=fileName;context=projectContext;send();return completion;},close(){finish("Handoff closed.");}};
}
export function receiveMotionHandoff(onPackage,onFailure){
 const token=location.hash.match(/^#handoff=([a-f0-9]{32})$/)?.[1];
 if(!token||typeof BroadcastChannel!=="function")return false;
 const channel=new BroadcastChannel("inklith-motion-"+token);let received=false,closed=false;
 const close=()=>{if(closed)return;closed=true;clearInterval(retry);clearTimeout(timeout);channel.close();};
 const ready=()=>channel.postMessage({type:"ready"});
 const retry=setInterval(ready,500),timeout=setTimeout(()=>{close();onFailure("No artwork received. Open an INKLITH ZIP or return to your illustration.");},125000);
 channel.onmessage=async e=>{const d=e.data;if(received||d?.type!=="package"||!(d.blob instanceof Blob)||typeof d.name!=="string"||d.name.length>240)return;received=true;clearInterval(retry);
  try{const ok=await onPackage(new File([d.blob],d.name,{type:"application/zip"}),d.context??null);channel.postMessage({type:ok?"accepted":"rejected"});}catch{channel.postMessage({type:"rejected"});}finally{close();history.replaceState(null,"",location.pathname+location.search);}
 };
 ready();window.addEventListener("pagehide",close,{once:true});return true;
}
