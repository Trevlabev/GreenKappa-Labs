// Shared preflight helpers. Limits describe current contracts, not target architecture.
export const LIMITS=Object.freeze({localSvg:3000000,remoteSvg:180000,sharedSvg:600000,sharedBytes:850000,sharedEffects:1500,sharedEffectChars:70000,prompt:8000});
export function documentBudget(project){
 if(!project||typeof project.svg!=="string")throw Error("Invalid project.");
 const svg=project.svg.length,effects=Object.keys(project.effects||{}).length,effectChars=JSON.stringify(project.effects||{}).length;
 const sharedBytes=new TextEncoder().encode(JSON.stringify(project)).length;
 return {svg,effects,effectChars,sharedBytes,local:svg<=LIMITS.localSvg,ai:svg<=LIMITS.remoteSvg,shared:svg<=LIMITS.sharedSvg&&sharedBytes<=LIMITS.sharedBytes&&effects<=LIMITS.sharedEffects&&effectChars<=LIMITS.sharedEffectChars};
}
export function budgetMessage(b){return b.svg.toLocaleString("en-US")+" SVG characters · AI "+(b.ai?"within limit":"over 180,000")+" · shared "+(b.shared?"within limit":"over SVG/effect/byte budget")+" (600,000 SVG chars max)"+(!b.local?" · exceeds local parser":"");}
export function composeBrief(brief,controls="",limit=LIMITS.prompt){
 if(typeof brief!=="string"||!brief.trim()||typeof controls!=="string")throw Error("Creative brief required.");
 const text=brief+(controls?"\n\nArtistic controls:\n"+controls:"");
 if(text.length>limit)throw Error("Creative brief plus artistic controls uses "+text.length+" of "+limit+" characters. Shorten the brief or disable optional directions; nothing was submitted.");
 return text;
}
export function printResolution(longMm){if(!Number.isFinite(longMm)||longMm<10||longMm>1200)throw Error("Invalid print size.");const edge=Math.min(4500,Math.max(320,Math.round(longMm/25.4*300)));return {edge,ppi:edge/longMm*25.4};}
// Approximate dark-region width at sampled distance-field ridges.
// Distance is a chamfer approximation, not exact Euclidean medial-axis geometry.
// Border-touching artwork is flagged; tips, corners, junctions and black masses
// can generate false positives. Never use this as a pass/fail tattoo standard.
export function darkThickness(rgba,w,h,dx,dy,threshold,black=45){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w*h>1000000||rgba.length!==w*h*4||![dx,dy,threshold].every(v=>Number.isFinite(v)&&v>0)||!Number.isFinite(black)||black<0||black>255)throw Error("Invalid dark-region sample.");
 const stride=w+2,n=stride*(h+2),d=new Float32Array(n),mask=new Uint8Array(n),diag=Math.hypot(dx,dy);let dark=0,border=false;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,j=(y+1)*stride+x+1;if(rgba[i+3]>=128&&.2126*rgba[i]+.7152*rgba[i+1]+.0722*rgba[i+2]<=black){mask[j]=1;d[j]=Infinity;dark++;if(!x||x===w-1||!y||y===h-1)border=true;}}
 for(let y=1;y<=h;y++)for(let x=1;x<=w;x++){const j=y*stride+x;if(mask[j])d[j]=Math.min(d[j],d[j-1]+dx,d[j-stride]+dy,d[j-stride-1]+diag,d[j-stride+1]+diag);}
 for(let y=h;y>=1;y--)for(let x=w;x>=1;x--){const j=y*stride+x;if(mask[j])d[j]=Math.min(d[j],d[j+1]+dx,d[j+stride]+dy,d[j+stride-1]+diag,d[j+stride+1]+diag);}
 const eps=1e-5,step=Math.min(dx,dy);let ridges=0,narrow=0,min=Infinity;
 for(let y=1;y<=h;y++)for(let x=1;x<=w;x++){const j=y*stride+x,v=d[j];if(!mask[j])continue;const ridge=[1,stride,stride-1,stride+1].some(k=>v+eps>=d[j-k]&&v+eps>=d[j+k]&&(v>d[j-k]+eps||v>d[j+k]+eps));if(!ridge)continue;
  const width=Math.max(step,2*v-step);ridges++;if(width<threshold)narrow++;min=Math.min(min,width);}
 return {dark,ridges,narrow,min:Number.isFinite(min)?min:null,border,step,thresholdBelowSample:threshold<Math.max(dx,dy)};
}
