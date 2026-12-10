// Shared INKLITH Asset Core 001 runtime: no DOM, network or product-specific document model.
export const PACKS=Object.freeze({
 lineweight:["lineweight-profiles.json","lineweight-profile",50],
 pressure:["pressure-curves.json","pressure-response",30],
 color:["chromatic-families.json","chromatic-family",50],
 shape:["construction-shapes.json","editable-svg-shape",150],
 brush:["brush-tips.json","brush-tip",100],
 material1:["material-maps-1.json","procedural-material-set",20],
 material2:["material-maps-2.json","procedural-material-set",20],
 material3:["material-maps-3.json","procedural-material-set",20],
 light:["lighting-rigs.json","lighting-rig",12],
 qa:["regression-fixtures.json","deterministic-regression-fixture",100],
 print:["print-calibration.json","physical-print-calibration",20],
 lettering:["lettering-guides.json","lettering-guide",40]
});
const hex=x=>typeof x==="string"&&/^#[0-9a-f]{6}$/i.test(x);
const bound=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b;
export function curvePoints(p,min,max){if(!Array.isArray(p)||p.length<2||p.length>32||p[0][0]!==0||p.at(-1)[0]!==1||p.some((q,i)=>!Array.isArray(q)||q.length!==2||!bound(q[0],0,1)||!bound(q[1],min,max)||(i&&q[0]<=p[i-1][0])))throw Error("Invalid asset curve");return p.map(q=>q.slice());}
export function interpolateCurve(points,t){t=Math.min(1,Math.max(0,t));let i=1;while(i<points.length-1&&points[i][0]<t)i++;const a=points[i-1],b=points[i];return a[1]+(b[1]-a[1])*(t-a[0])/(b[0]-a[0]);}
export function decodeMap(s,n){if(typeof s!=="string"||s.length!==Math.ceil(n/3)*4||! /^[A-Za-z0-9+/]+={0,2}$/.test(s))throw Error("Invalid sampled asset encoding");const abc="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",out=new Uint8Array(n);let k=0;for(let i=0;i<s.length;i+=4){const v=(abc.indexOf(s[i])<<18)|(abc.indexOf(s[i+1])<<12)|((Math.max(0,abc.indexOf(s[i+2])))<<6)|Math.max(0,abc.indexOf(s[i+3]));for(const z of [v>>16,v>>8,v])if(k<n)out[k++]=z&255;}if((n%3===1&&!s.endsWith("=="))||(n%3===2&&(!s.endsWith("=")||s.endsWith("==")))||(n%3===0&&s.endsWith("=")))throw Error("Invalid base64 padding");return out;}
export function validateCorePack(key,raw){const p=PACKS[key];if(!Object.hasOwn(PACKS,key)||!raw||raw.format!=="inklith.asset-pack"||raw.version!==1||raw.kind!==p[1]||!Array.isArray(raw.assets)||raw.assets.length!==p[2])throw Error("Invalid Asset Core pack");
 const ids=new Set();for(const a of raw.assets){if(!a||typeof a.id!=="string"||!/^IK-[A-Z0-9a-z-]{1,100}$/.test(a.id)||ids.has(a.id))throw Error("Invalid asset ID");ids.add(a.id);
 if(key==="lineweight"){curvePoints(a.points,.02,3);if(a.closed!==false)throw Error("Only open profiles supported");}
 if(key==="pressure"){const q=curvePoints(a.points,0,1);if(q.some((p,i)=>i&&p[1]<q[i-1][1]))throw Error("Nonmonotonic pressure");}
 if(key==="color"&&!["highlight","reflected","local","shadow","occlusion"].every(r=>hex(a.roles?.[r])))throw Error("Invalid chromatic family");
 if(key==="shape"&&(typeof a.path!=="string"||a.path.length>10000||!/^M[0-9 .,+\-eEmlhvcsqtazMLHVCSQTAZ]+$/i.test(a.path)))throw Error("Invalid construction path");
 if(key==="brush"){if(a.width!==64||a.height!==64)throw Error("Unexpected tip dimensions");decodeMap(a.alpha,4096);const b=a.behavior;if(!b||!bound(b.spacing,.06,1)||!bound(b.opacity,.01,1)||!bound(b.scatter,0,.5)||!["fixed","stroke-direction"].includes(b.rotation))throw Error("Invalid brush recipe");}
 if(key.startsWith("material")){if(a.width!==64||a.height!==64||!hex(a.baseColor))throw Error("Invalid material dimensions");for(const m of ["height","normal","roughness","metallic"])decodeMap(a.maps?.[m],4096*(m==="normal"?3:1));}
 if(["print","lettering"].includes(key)&&(typeof a.svg!=="string"||a.svg.length>20000||!a.svg.startsWith("<svg")||/<script|<foreignObject|on\w+\s*=|(?:href|src)\s*=/i.test(a.svg)))throw Error("Invalid guide");
 if(key==="light"&&(!bound(a.key?.azimuth,-180,180)||!bound(a.key?.elevation,-90,90)))throw Error("Invalid rig");
 }return raw.assets;}
export function downsample64(values,channels){if(values.length!==64*64*channels||![1,3].includes(channels))throw Error("Invalid map");const out=[];for(let y=0;y<32;y++)for(let x=0;x<32;x++)for(let c=0;c<channels;c++){let s=0;for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++)s+=values[((y*2+dy)*64+x*2+dx)*channels+c];out.push(Math.round(s/4));}return out;}
export function adaptCoreSample(a,kind,hash){const channels=kind==="normal"?3:1,raw=kind==="brush"?a.alpha:a.maps?.[kind];if(!["brush","normal","roughness"].includes(kind)||!/^[0-9a-f]{64}$/.test(hash))throw Error("Invalid adapter kind/hash");return {id:("core-"+a.id+"-"+kind).toLowerCase(),kind,name:"Core · "+a.name+" / "+kind,license:"Original generated research asset; candidate",source:"INKLITH Asset Core 001 / "+a.id,sha256:hash,size:32,values:downsample64(decodeMap(raw,4096*channels),channels),...(kind==="brush"?{coreBehavior:a.behavior}:{})};}
// Only the explicit MakeHuman body group. Ignore helper geometry. No automatic UV mapping.
export function parseBodyOBJ(source){if(typeof source!=="string"||source.length>3000000)throw Error("OBJ size limit");const vertices=[],indices=[],used=new Map(),positions=[];let group="",faces=0;
 function index(s){const i=Number(s.split("/")[0]);if(!Number.isInteger(i)||i<1||i>vertices.length)throw Error("Invalid OBJ index");if(!used.has(i)){used.set(i,used.size);positions.push(...vertices[i-1]);}return used.get(i);}
 for(const line of source.split(/\r?\n/)){if(line.startsWith("v ")){const p=line.trim().split(/\s+/).slice(1,4).map(Number);if(p.length!==3||!p.every(v=>bound(v,-10000,10000))||vertices.length>=65535)throw Error("Invalid OBJ vertex");vertices.push(p);}else if(line.startsWith("g "))group=line.trim().slice(2);else if(line.startsWith("f ")&&group==="body"){const f=line.trim().split(/\s+/).slice(1);if(f.length<3||f.length>8||++faces>40000)throw Error("Invalid body face");const a=f.map(index);for(let j=1;j<a.length-1;j++)indices.push(a[0],a[j],a[j+1]);}}
 if(!positions.length||!indices.length)throw Error("Missing body geometry");const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let i=0;i<positions.length;i++){let a=i%3;lo[a]=Math.min(lo[a],positions[i]);hi[a]=Math.max(hi[a],positions[i]);}const extent=Math.max(...hi.map((v,i)=>v-lo[i]));if(!extent)throw Error("Degenerate body mesh");for(let i=0;i<positions.length;i++)positions[i]-=(lo[i%3]+hi[i%3])/2;
 return {positions:new Float32Array(positions),indices:new Uint16Array(indices),uv:new Float32Array(used.size*2),extent,faces,vertices:used.size};}
