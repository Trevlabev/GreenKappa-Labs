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

// Local graphic composition: bounded, artist-authored text and independent shapes.
// A plan is transient, not another persisted artwork schema.
export function planGraphicCard(input,measure){
 if(!input||typeof measure!=="function"||!Array.isArray(input.sections)||input.sections.length!==3)throw Error("A card requires exactly three sections.");
 const hex=v=>typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v);
 for(const k of ["ink","paper","accent"])if(!hex(input[k]))throw Error("Choose solid six-digit card colors.");
 const text=(value,max)=>{if(typeof value!=="string"||!value.trim()||value.length>max||!/^[\x20-\x7e]+$/.test(value))throw Error("Enter nonempty printable ASCII wording within the field limit.");return value;};
 const brand=text(input.brand,42),title=text(input.title,76),sections=input.sections.map(s=>({heading:text(s?.heading,38),body:text(s?.body,200)}));
 const rects=[],blocks=[],{ink,paper,accent}=input;
 const rect=(label,x,y,w,h,r,fill,stroke="none",sw=0)=>rects.push({label,x,y,w,h,r,fill,stroke,sw});
 function block(label,wording,x,y,w,h,maxSize,minSize,weight,fill){
  for(let size=maxSize;size>=minSize;size--){
   const lines=[];let line="",valid=true;
   for(const word of wording.trim().split(/ +/)){
    const width=t=>{const v=measure(t,size,weight);if(!Number.isFinite(v)||v<=0)throw Error("Text measurement unavailable.");return v;};
    if(width(word)>w){valid=false;break;}
    const joined=line?line+" "+word:word;
    if(width(joined)>w){lines.push(line);line=word;}else line=joined;
   }
   if(line)lines.push(line);
   const step=size*1.25;
   if(valid&&lines.length&&lines.length*step<=h){blocks.push({label,wording,x,y,w,h,size,weight,fill,lines,step});return;}
  }
  throw Error(label+" does not fit at a readable size. Shorten the wording; no text was truncated.");
 }
 rect("Card outer border",4,4,492,692,32,ink);
 rect("Card paper",12,12,476,676,24,paper);
 rect("Card header",24,24,452,54,12,ink);
 rect("Title accent",28,175,444,5,2,accent);
 block("Card header",brand,38,30,424,42,25,16,"bold",paper);
 block("Card title",title,28,88,444,80,34,22,"bold",ink);
 for(let i=0;i<3;i++){
  const y=194+i*158,s=sections[i],n="Section "+(i+1);
  rect(n+" panel",24,y,452,146,12,paper,ink,2);
  rect(n+" heading band",24,y,452,36,10,accent);
  block(n+" heading",s.heading,38,y+4,424,28,20,14,"bold",ink);
  block(n+" body",s.body,38,y+43,424,94,20,14,"normal",ink);
 }
 return {viewBox:[0,0,500,700],rects,blocks};
}

export const CARD_WORDING_SLOTS=Object.freeze(["Card header","Card title","Section 1 heading","Section 1 body","Section 2 heading","Section 2 body","Section 3 heading","Section 3 body"]);
export function planCardWording(slot,wording,fill,measure){
 const i=CARD_WORDING_SLOTS.indexOf(slot);if(i<0)throw Error("Unsupported card wording slot.");
 const input={brand:"HEADER",title:"TITLE",ink:fill,paper:fill,accent:fill,sections:Array.from({length:3},()=>({heading:"HEADING",body:"BODY"}))};
 if(i===0)input.brand=wording;else if(i===1)input.title=wording;else input.sections[Math.floor((i-2)/2)][i%2===0?"heading":"body"]=wording;
 return planGraphicCard(input,measure).blocks[i];
}
