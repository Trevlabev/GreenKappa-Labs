import {hexToOklch,oklchToHex} from "./advanced.mjs";
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const numeric=(v,a,b,d)=>Number.isFinite(Number(v))?clamp(Number(v),a,b):d;
export function chromaCurve(base,settings={}){
 const p=hexToOklch(base),n=Math.round(numeric(settings.stops,3,11,7)),shadow=numeric(settings.shadow,.02,.8,.24),light=numeric(settings.light,.2,.99,.91),shift=numeric(settings.shift,-180,180,25),highlightShift=numeric(settings.highlightShift,-180,180,-15),sat=numeric(settings.chroma,0,2,1),shape=numeric(settings.shape,.2,3,1),shadowC=numeric(settings.shadowChroma,0,2,.85),lightC=numeric(settings.lightChroma,0,2,.6);
 const dark=Math.min(shadow,p.l),bright=Math.max(light,p.l);
 return Array.from({length:n},(_,i)=>{const t=i/(n-1),q=t<=.5?Math.pow(1-2*t,shape):Math.pow(2*t-1,shape),L=t<=.5?p.l+(bright-p.l)*q:p.l+(dark-p.l)*q,H=p.h+(t<=.5?highlightShift:shift)*q,C=p.c*sat*(1+((t<=.5?lightC:shadowC)-1)*q);return {offset:t,hex:oklchToHex(L,C,H),l:L,c:C,h:(H%360+360)%360};});
}
export function harmony(base,kind="analogous"){
 const p=hexToOklch(base),angles={analogous:[-45,-22,0,22,45],complementary:[0,180],split:[0,150,210],triadic:[0,120,240],tetradic:[0,90,180,270],mono:[0,0,0,0,0]}[kind];if(!angles)throw Error("Unknown harmony");
 return angles.map((a,i)=>oklchToHex(kind==="mono"?clamp(p.l+(i-2)*.13,.03,.97):p.l,p.c,p.h+a));
}
const rgbHex=(r,g,b)=>"#"+[r,g,b].map(v=>Math.round(v).toString(16).padStart(2,"0")).join("");
export function extractPalette(rgba,count=8){
 count=Math.round(numeric(count,2,16,8));if(rgba.length%4||rgba.length>4000000)throw Error("Invalid palette sample.");
 const bins=new Map();for(let i=0;i<rgba.length;i+=4){if(rgba[i+3]<128)continue;const r=rgba[i],g=rgba[i+1],b=rgba[i+2],key=(r>>4)*256+(g>>4)*16+(b>>4),v=bins.get(key)||[0,0,0,0];v[0]+=r;v[1]+=g;v[2]+=b;v[3]++;bins.set(key,v);}
 const points=[...bins.values()].map(v=>({rgb:v.slice(0,3).map(x=>x/v[3]),n:v[3]})).sort((a,b)=>b.n-a.n);if(!points.length)throw Error("No visible colors.");
 const lab=hex=>{const p=hexToOklch(hex),a=p.h*Math.PI/180;return [p.l,p.c*Math.cos(a),p.c*Math.sin(a)];};
 const samples=points.map(p=>({...p,hex:rgbHex(...p.rgb),lab:lab(rgbHex(...p.rgb))})),picked=[samples[0]];
 while(picked.length<Math.min(count,samples.length)){let best=null,score=-1;for(const p of samples){if(picked.includes(p))continue;const d=Math.min(...picked.map(q=>Math.hypot(...p.lab.map((x,i)=>x-q.lab[i])))),s=d*Math.sqrt(p.n);if(s>score){score=s;best=p;}}picked.push(best);}
 return picked.map(p=>p.hex);
}
export function paletteMap(hex,palette,preserveValue=true){
 if(!Array.isArray(palette)||!palette.length||palette.length>32)throw Error("Palette required.");
 const p=hexToOklch(hex),dist=q=>{const dh=(p.h-q.h)*Math.PI/180;return Math.hypot((p.l-q.l)*(preserveValue?.35:1),p.c-q.c,Math.sqrt(p.c*q.c)*2*Math.sin(dh/2));};
 const colors=palette.map(hex=>({hex,...hexToOklch(hex)})).sort((a,b)=>dist(a)-dist(b)),q=colors[0];return preserveValue?oklchToHex(p.l,q.c,q.h):q.hex;
}
export function paletteText(value){const arr=String(value).trim().split(/[\s,;]+/).filter(Boolean);if(!arr.length||arr.length>32||arr.some(v=>!/^#[0-9a-f]{6}$/i.test(v)))throw Error("Enter 1–32 six-digit hex colors.");return [...new Set(arr.map(x=>x.toLowerCase()))];}
