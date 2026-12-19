// Browser-only build entry, not served directly.
import {converter,formatHex,clampChroma} from "culori";
import {getStroke} from "perfect-freehand";
const toLch=converter("oklch");
export const colorAdapter={
 fromHex(hex){const p=toLch(hex);if(!p)throw Error("Invalid color.");return {l:p.l,c:p.c,h:p.h||0};},
 toHex(l,c,h){return formatHex(clampChroma({mode:"oklch",l,c,h},"oklch","rgb"));}
};
export function pressureOutline(points,width){
 if(points.length<2)return "";
 const outline=getStroke(points.map(p=>[p.x,p.y,p.p??.5]),{size:width,thinning:.65,smoothing:.65,streamline:.45,simulatePressure:false,start:{taper:width*.5},end:{taper:width*.8},last:true});
 if(outline.length<3)return "";
 const fmt=p=>p.map(v=>Number(v.toFixed(3))).join(" ");
 return "M"+fmt(outline[0])+outline.slice(1).map((p,i)=>{const q=outline[(i+2)%outline.length];return "Q"+fmt(p)+" "+fmt([(p[0]+q[0])/2,(p[1]+q[1])/2]);}).join("")+"Z";
}
