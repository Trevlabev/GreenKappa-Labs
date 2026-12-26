// Low-resolution, bounded rendered-frame diagnostic. This measures sampled pixels,
// not artistic quality, full-resolution motion or whether the artist's intent was satisfied.
export const AUDIT_SIZE=128;
export function changedPixels(a,b,threshold=8){
 if(a.length!==b.length||a.length%4)throw Error("Incompatible frame buffers.");
 let changed=0;
 for(let i=0;i<a.length;i+=4){
  const x=a[i+3],y=b[i+3];
  if(Math.abs(x-y)>=threshold||[0,1,2].some(ch=>Math.abs(a[i+ch]*x-b[i+ch]*y)>=threshold*255))changed++;
 }
 return changed;
}
export function auditTimes(scene){
 const d=scene.durationMs,even=Array.from({length:13},(_,i)=>Math.round(d*i/12)),keys=[...new Set(scene.tracks.flatMap(t=>t.keys.map(k=>k.ms)))].sort((a,b)=>a-b);
 const extras=keys.length<=12?keys:Array.from({length:12},(_,i)=>keys[Math.round(i*(keys.length-1)/11)]);
 return [...new Set(even.concat(extras))].sort((a,b)=>a-b);
}
export function auditRenderedMotion(scene,candidate,original,canvas){
 canvas.width=canvas.height=AUDIT_SIZE;
 const ctx=canvas.getContext("2d",{willReadFrequently:true}),times=auditTimes(scene);
 if(!ctx)throw Error("Canvas analysis unavailable.");
 let first=null,motionPixels=0,changedFromOriginal=0,visible=false;
 for(const ms of times){
  candidate.render(canvas,ms);
  const next=ctx.getImageData(0,0,AUDIT_SIZE,AUDIT_SIZE).data;
  if(!first)first=next;
  motionPixels=Math.max(motionPixels,changedPixels(first,next));
  for(let i=3;i<next.length&&!visible;i+=4)if(next[i]>8)visible=true;
  original.render(canvas,ms);
  changedFromOriginal=Math.max(changedFromOriginal,changedPixels(next,ctx.getImageData(0,0,AUDIT_SIZE,AUDIT_SIZE).data));
 }
 return {samples:times.length,visible,motionPixels,changedFromOriginal,motion:motionPixels>=2,different:changedFromOriginal>=2};
}
