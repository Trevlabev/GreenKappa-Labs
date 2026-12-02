import {smoothSamples} from "./advanced.mjs";
export function strokeOutline(points,width=8){
 if(!Array.isArray(points)||points.length<2)return "";
 points=smoothSamples(points);const left=[],right=[];const n=points.length;
 for(let i=0;i<n;i++){
  const p=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(n-1,i+1)];
  const dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy)||1;
  const pr=Math.min(1,Math.max(.15,Number.isFinite(p.p)?p.p:.5));
  const taper=Math.min(1,.25+i/3,.25+(n-1-i)/3);
  const r=width*.5*(.45+.9*pr)*taper;
  left.push([p.x-dy/l*r,p.y+dx/l*r]);right.push([p.x+dy/l*r,p.y-dx/l*r]);
 }
 return "M"+left.concat(right.reverse()).map(p=>p.map(v=>Number(v.toFixed(3))).join(" ")).join("L")+"Z";
}

export function parseViewBox(value){
 const v=String(value??"").trim().split(/[\s,]+/).map(Number);
 if(v.length!==4||!v.every(Number.isFinite)||v[2]<=0||v[3]<=0||Math.max(v[2],v[3])>100000||Math.min(v[2],v[3])<.01)throw Error("Invalid or unsupported SVG viewBox.");
 return v;
}

export function exportSize(v,longEdge=3000){
 const edge=Math.round(Number(longEdge));if(!Number.isFinite(edge)||edge<128||edge>4500)throw Error("Choose a long edge between 128 and 4500 pixels.");
 const scale=edge/Math.max(v[2],v[3]);return [Math.max(1,Math.round(v[2]*scale)),Math.max(1,Math.round(v[3]*scale))];
}

export function validPaint(value){return /^(?:none|transparent|currentColor|#[0-9a-f]{3,8}|[a-z]{1,24}|rgba?\([\d\s.,%+-]+\)|hsla?\([\d\s.,%+-]+\)|url\(#[A-Za-z_][\w:.-]*\))$/i.test(String(value).trim());}

export function materialSettings(input={}){
 const limit=(v,min,max,fallback)=>Number.isFinite(Number(v))?Math.min(max,Math.max(min,Number(v))):fallback;
 const type=["satin","tatami","binding","sticker","enamel"].includes(input.type)?input.type:"satin";
 return {type,angle:limit(input.angle,0,180,35),spacing:limit(input.spacing,.5,50,4),length:limit(input.length,1,100,12),strength:limit(input.strength,0,1,.5),width:limit(input.width,.5,100,8),...(["satin","tatami"].includes(type)&&["satin","tatami","chenille","woven"].includes(input.textile)?{textile:input.textile,density:limit(input.density,.5,2,1),curvature:limit(input.curvature,0,1,.65),sheen:limit(input.sheen,0,1,.65),lightAngle:limit(input.lightAngle,0,360,315)}:{})};
}

export function moveTransform(previous,dx,dy){
 if(![dx,dy].every(Number.isFinite))throw Error("Invalid movement.");
 return `translate(${Number(dx.toFixed(4))} ${Number(dy.toFixed(4))}) ${previous||""}`.trim();
}

export function editablePath(d){
 const input=String(d??"").trim();
 if(!input||/[^0-9eE.,+\-\sMLCQZ]/.test(input))return null;
 const tokens=input.match(/[MLCQZ]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g)||[];
 if(tokens.join("").replace(/^\+/,"")!==input.replace(/[\s,]/g,"").replace(/^\+/,""))return null;
 const result=[];let i=0,cmd=null,first=true;
 const arity={M:2,L:2,C:6,Q:4,Z:0};
 while(i<tokens.length){
  if(/^[MLCQZ]$/.test(tokens[i])){cmd=tokens[i++];if(cmd==="Z"){if(first)return null;result.push({cmd,values:[]});cmd=null;continue;}}
  if(!cmd||first&&cmd!=="M")return null;
  const n=arity[cmd],values=tokens.slice(i,i+n).map(Number);
  if(values.length!==n||!values.every(Number.isFinite))return null;
  result.push({cmd,values});first=false;i+=n;if(cmd==="M")cmd="L";
 }
 return result.length?result:null;
}

export function formatEditablePath(segments){return segments.map(s=>s.cmd+(s.values.length?s.values.map(v=>Number(v.toFixed(3))).join(" "):"")).join(" ");}
