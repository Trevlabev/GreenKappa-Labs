// Local-only physical storage codec. Public SVG/project/portable formats and
// Motion identity remain byte-exact. No object URL or storage key enters artwork.
const encoder=new TextEncoder(),decoder=new TextDecoder("utf-8",{fatal:true});
export const DOCUMENT_ASSET_STORE="document-assets",ASSET_CHUNK_BYTES=65536;
const MAX_PACKED_BYTES=50_000_000,MAX_ASSET_KEYS=1024;
const png=/data:image\/png;base64,([A-Za-z0-9+/]+={0,2})/g;
const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");
const binary=b=>{let s="";for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return s;};
const validHash=h=>typeof h==="string"&&/^[a-f0-9]{64}$/.test(h);
const validId=id=>typeof id==="string"&&/^vf-[\w-]{1,100}$/.test(id);
export function assetKey(id,digest){if(!validId(id)||!validHash(digest))throw Error("Invalid document asset identity");return id+":"+digest;}
export async function packDocumentAssets(id,value){
 if(!validId(id))throw Error("Invalid document asset owner");
 const raw=JSON.stringify(value);if(encoder.encode(raw).length>MAX_PACKED_BYTES)throw Error("Local project and editing journal exceed storage budget");
 const segments=[],chunks=new Map(),cached=new Map();let offset=0,found=false;
 for(const match of raw.matchAll(png)){
  const uri=match[1];let ref=cached.get(uri);
  if(!ref){let decoded;
   try{decoded=atob(uri);if(btoa(decoded)!==uri)continue;}catch{continue;}
   const keys=[];for(let i=0;i<decoded.length;i+=ASSET_CHUNK_BYTES){
    const bytes=Uint8Array.from(decoded.slice(i,i+ASSET_CHUNK_BYTES),c=>c.charCodeAt(0)),digest=await hash(bytes),key=assetKey(id,digest);
    if(!chunks.has(key))chunks.set(key,{id:key,bytes});keys.push(key);
   }ref={keys,length:decoded.length};cached.set(uri,ref);
  }
  if(!ref.keys.length)continue;
  found=true;const start=match.index+22;segments.push(raw.slice(offset,start),ref);offset=start+uri.length;
 }
 if(!found)return null;
 segments.push(raw.slice(offset));if(chunks.size>MAX_ASSET_KEYS)throw Error("Local raster asset budget exceeded");
 return {manifest:{version:1,segments,bytes:encoder.encode(raw).length,digest:await hash(encoder.encode(raw))},chunks};
}
export function manifestKeys(id,manifest){
 if(!manifest||manifest.version!==1||!Array.isArray(manifest.segments)||manifest.segments.length>1025||!Number.isInteger(manifest.bytes)||manifest.bytes<1||manifest.bytes>MAX_PACKED_BYTES||!validHash(manifest.digest))throw Error("Invalid local raster asset manifest");
 const keys=new Set();let encoded=0;
 for(const s of manifest.segments){
  if(typeof s==="string"){encoded+=encoder.encode(s).length;continue;}
  if(!s||!Array.isArray(s.keys)||!Number.isInteger(s.length)||s.length<1||s.keys.length!==Math.ceil(s.length/ASSET_CHUNK_BYTES))throw Error("Invalid local raster asset segment");
  encoded+=Math.ceil(s.length/3)*4;
  for(const k of s.keys){if(typeof k!=="string"||!k.startsWith(id+":")||!validHash(k.slice(id.length+1)))throw Error("Raster asset does not belong to project");keys.add(k);}
  if(keys.size>MAX_ASSET_KEYS||encoded>MAX_PACKED_BYTES)throw Error("Local raster asset manifest exceeds budget");
 }
 if(encoded!==manifest.bytes)throw Error("Local raster asset length mismatch");
 return keys;
}
export async function unpackDocumentAssets(id,manifest,records){
 const keys=manifestKeys(id,manifest),cache=new Map();
 for(const key of keys){const r=records.get(key),bytes=r?.bytes;if(r?.id!==key||!(bytes instanceof Uint8Array)||!bytes.length||bytes.length>ASSET_CHUNK_BYTES||await hash(bytes)!==key.slice(id.length+1))throw Error("Local raster asset missing or corrupt; recovery protected");cache.set(key,bytes);}
 const pieces=manifest.segments.map(s=>{
  if(typeof s==="string")return s;
  const bytes=new Uint8Array(s.length);let offset=0;
  for(const key of s.keys){const chunk=cache.get(key),expected=Math.min(ASSET_CHUNK_BYTES,s.length-offset);if(chunk.length!==expected)throw Error("Raster asset chunk length mismatch");bytes.set(chunk,offset);offset+=chunk.length;}
  return btoa(binary(bytes));
 });
 const raw=pieces.join(""),bytes=encoder.encode(raw);
 if(bytes.length!==manifest.bytes||await hash(bytes)!==manifest.digest)throw Error("Local raster document checksum mismatch");
 const result=JSON.parse(decoder.decode(bytes));if(result?.document?.id!==id||result.document.artwork?.id!==id)throw Error("Local raster document identity mismatch");
 return result;
}
