import {curvePoints,interpolateCurve} from "./asset-core-runtime.mjs";
// Persistent SVG metadata contains only bounded numeric geometry and stable asset IDs.
export function sculptSpec(s){
 if(!s||s.version!==1||!Array.isArray(s.centerline)||s.centerline.length<2||s.centerline.length>241||s.centerline.some(p=>!Array.isArray(p)||p.length!==2||p.some(x=>!Number.isFinite(x)||Math.abs(x)>1e6))||!Number.isFinite(s.width)||s.width<.01||s.width>5000||s.asset!==undefined&&(typeof s.asset!=="string"||!/^IK-LW-[a-z0-9-]{1,90}$/.test(s.asset)))throw Error("Invalid sculpt profile.");
 if(!s.centerline.some(p=>Math.hypot(p[0]-s.centerline[0][0],p[1]-s.centerline[0][1])>.001))throw Error("Empty centerline");
 return {version:1,centerline:s.centerline.map(p=>p.slice()),width:s.width,points:curvePoints(s.points,.02,3),...(s.asset?{asset:s.asset}:{})};
}
const round=x=>Math.round(x*10000)/10000;
export function sculptOutline(raw){const s=sculptSpec(raw),p=s.centerline.filter((q,i)=>!i||Math.hypot(q[0]-s.centerline[i-1][0],q[1]-s.centerline[i-1][1])>.001),arc=[0];for(let i=1;i<p.length;i++)arc.push(arc.at(-1)+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));const length=arc.at(-1),count=Math.min(240,Math.max(32,p.length-1,Math.ceil(length/Math.max(.5,s.width*.25)))),left=[],right=[];let j=1;
 for(let i=0;i<=count;i++){const t=i/count,d=t*length;while(j<arc.length-1&&arc[j]<d)j++;const a=p[j-1],b=p[j],u=(d-arc[j-1])/(arc[j]-arc[j-1]),x=a[0]+(b[0]-a[0])*u,y=a[1]+(b[1]-a[1])*u;
 const dx=b[0]-a[0],dy=b[1]-a[1],n=Math.hypot(dx,dy),r=s.width*interpolateCurve(s.points,t)/2;left.push([round(x-dy/n*r),round(y+dx/n*r)]);right.push([round(x+dy/n*r),round(y-dx/n*r)]);}
 return "M"+left.concat(right.reverse()).map(p=>p.join(" ")).join("L")+"Z";
}
export function readSculpt(raw,currentD){if(typeof raw!=="string"||raw.length>20000)throw Error("Missing or oversized sculpt metadata");const s=sculptSpec(JSON.parse(raw));if(sculptOutline(s)!==currentD)throw Error("Outline was edited after sculpting; stored centerline is stale. Undo the geometry edit or start from a new open stroke.");return s;}
export const COLOR_ROLES=Object.freeze(["highlight","reflected","local","shadow","occlusion"]);
export function familyLink(id,role){if(typeof id!=="string"||!/^IK-CF-[a-z0-9-]{1,90}$/.test(id)||!COLOR_ROLES.includes(role))throw Error("Invalid chromatic family link");return {id,role};}
export function familyColors(colors){if(!Array.isArray(colors)||colors.length!==5||colors.some(c=>typeof c!=="string"||!/^#[0-9a-f]{6}$/i.test(c)))throw Error("Exactly five hexadecimal role colors required");return Object.fromEntries(COLOR_ROLES.map((r,i)=>[r,colors[i].toLowerCase()]));}
