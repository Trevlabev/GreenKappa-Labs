// Bounded lossless source-color projection contract. Legacy square hex fields
// remain byte-compatible; rectangular RGB24 base64 uses the actual source
// aspect and saves representation bytes without quantizing pigment values.
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);}, exact=(o,keys)=>o&&Object.getPrototypeOf(o)===Object.prototype&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
export const PROJECTED_TEXTURE_LIMIT=24000;
const int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
function encodeBytes(rgb){let binary="";for(let i=0;i<rgb.length;i+=8192)binary+=String.fromCharCode(...rgb.subarray(i,i+8192));return btoa(binary);}
export function encodeProjectedTexture(width,height,rgb){
 check(int(width,2,320)&&int(height,2,320)&&width*height<=PROJECTED_TEXTURE_LIMIT&&rgb instanceof Uint8Array&&rgb.length===width*height*3,"Invalid projected texture dimensions or pixels.");
 return {width,height,encoding:"rgb24-base64",data:encodeBytes(rgb)};
}
export function decodeProjectedTexture(field){
 if(exact(field,["grid","rgb"])){
  const n=field.grid;check(int(n,2,144)&&typeof field.rgb==="string"&&field.rgb.length===n*n*6&&/^[a-f0-9]+$/i.test(field.rgb),"Invalid legacy projected texture.");
  return {width:n,height:n,rgb:Uint8Array.from(field.rgb.match(/../g),v=>parseInt(v,16))};
 }
 check(exact(field,["width","height","encoding","data"])&&field.encoding==="rgb24-base64"&&int(field.width,2,320)&&int(field.height,2,320)&&field.width*field.height<=PROJECTED_TEXTURE_LIMIT&&typeof field.data==="string"&&field.data.length===4*field.width*field.height&&/^[A-Za-z0-9+/]+$/.test(field.data),"Invalid rectangular projected texture.");
 let binary;try{binary=atob(field.data);}catch{throw new RangeError("Invalid projected texture encoding.");}check(binary.length===field.width*field.height*3,"Invalid projected texture byte count.");
 const rgb=Uint8Array.from(binary,v=>v.charCodeAt(0));check(encodeBytes(rgb)===field.data,"Noncanonical projected texture encoding.");
 return {width:field.width,height:field.height,rgb};
}
export function validProjectedTexture(field){try{decodeProjectedTexture(field);return true;}catch{return false;}}
