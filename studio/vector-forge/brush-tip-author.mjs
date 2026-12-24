// Private artist-authored tips. Not a license clearance or shared asset format.
// The portable preset pack contains only bounded alpha fields, never source images.
export const PRIVATE_TIP_SIZE=64,PRIVATE_TIP_LIMIT=48;
export function brushTipMask(rgba,w,h,mode="dark",invert=false){
 if(!(rgba instanceof Uint8ClampedArray)||!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w*h>1024*1024||rgba.length!==w*h*4||!["alpha","dark","light"].includes(mode))throw Error("Invalid local stamp sample.");
 const field=new Uint8Array(w*h);let l=w,t=h,r=-1,b=-1;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,k=i*4,a=rgba[k+3],lum=(rgba[k]*.2126+rgba[k+1]*.7152+rgba[k+2]*.0722)/255;let v=mode==="alpha"?a:Math.round(a*(mode==="dark"?1-lum:lum));if(invert&&mode!=="alpha")v=a-v;if(invert&&mode==="alpha")v=255-a;field[i]=v;if(v>2){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);}}
 if(r<l)throw Error("No visible stamp pigment. Choose transparency or the opposite luminance mode.");
 const cw=r-l+1,ch=b-t+1,N=PRIVATE_TIP_SIZE,scale=(N-6)/Math.max(cw,ch),dw=cw*scale,dh=ch*scale,dx=(N-dw)/2,dy=(N-dh)/2,values=new Array(N*N).fill(0);
 // Area-averaged coverage preserves narrow marks and aspect; fixed transparent padding.
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const x0=Math.max(0,(x-dx)/scale),x1=Math.min(cw,(x+1-dx)/scale),y0=Math.max(0,(y-dy)/scale),y1=Math.min(ch,(y+1-dy)/scale);if(x1<=x0||y1<=y0)continue;let sum=0;for(let sy=Math.floor(y0);sy<Math.ceil(y1);sy++)for(let sx=Math.floor(x0);sx<Math.ceil(x1);sx++){const a=Math.max(0,Math.min(x1,sx+1)-Math.max(x0,sx))*Math.max(0,Math.min(y1,sy+1)-Math.max(y0,sy));sum+=field[(t+sy)*w+l+sx]*a;}values[y*N+x]=Math.min(255,Math.round(sum*scale*scale));}
 if(!values.some(v=>v>=16))throw Error("Stamp is too faint at the supported 64-pixel resolution.");
 return {values,size:N,sourceBounds:[l,t,cw,ch]};
}
export function privateBrushAsset(name,values,hash){
 if(typeof name!=="string")throw Error("Invalid private brush name.");name=name.trim();if(!name||name.length>64||!Array.isArray(values)||values.length!==PRIVATE_TIP_SIZE**2||!values.every(x=>Number.isInteger(x)&&x>=0&&x<=255)||!values.some(x=>x>=16)||!/^([a-f0-9]{64})$/.test(hash))throw Error("Invalid private brush tip.");
 return {id:"local-tip-"+hash,kind:"brush",name:"My tip · "+name,license:"Private artist-created tip; redistribution not verified",source:"Local brush authoring; source image not retained",sha256:hash,size:PRIVATE_TIP_SIZE,values:[...values]};
}
export function readPrivateTipPack(raw){if(!raw||raw.format!=="inklith.private-brush-tips"||raw.version!==1||!Array.isArray(raw.tips)||raw.tips.length>PRIVATE_TIP_LIMIT)throw Error("Invalid private brush tip pack.");const seen=new Set();return raw.tips.map(x=>{const a=privateBrushAsset(x.name,x.values,x.sha256);if(seen.has(a.id))throw Error("Duplicate private brush tip.");seen.add(a.id);return a;});}
export function makePrivateTipPack(tips){return {format:"inklith.private-brush-tips",version:1,tips:tips.map(a=>({name:a.name.replace(/^My tip · /,""),values:a.values,sha256:a.sha256}))};}
