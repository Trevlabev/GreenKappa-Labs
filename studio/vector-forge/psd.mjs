// Minimal native PSD v1 RGB/8-bit raster layers, no external dependencies.
// Layers supplied in SVG paint order (bottom to top). Full registered canvas.
export function encodePSD(width,height,layers,merged){
 const n=width*height,valid=a=>a&&a.length===n*4;
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>1500||height>1500||!Array.isArray(layers)||!layers.length||layers.length>8||n*(layers.length+1)>10000000||!valid(merged)||layers.some(l=>!valid(l.rgba)))throw Error("PSD exceeds mobile export limits or invalid layer data.");
 const chunks=[];let size=0;
 const append=a=>{chunks.push(a);size+=a.length;};
 const bytes=(...a)=>Uint8Array.from(a);
 const ascii=s=>Uint8Array.from(s,c=>c.charCodeAt(0)&255);
 const u16=v=>{const a=new Uint8Array(2);new DataView(a.buffer).setUint16(0,v&65535);return a;};
 const u32=v=>{const a=new Uint8Array(4);new DataView(a.buffer).setUint32(0,v);return a;};
 const push32=(...a)=>a.forEach(v=>append(u32(v)));
 const plane=(rgba,c)=>{const a=new Uint8Array(n);for(let i=0;i<n;i++)a[i]=rgba[i*4+c];return a;};
 const records=layers.slice().reverse().map(layer=>{const name=ascii(String(layer.name||"Region").replace(/[^\x20-\x7e]/g,"?").slice(0,63));const pascal=new Uint8Array(Math.ceil((name.length+1)/4)*4);pascal[0]=name.length;pascal.set(name,1);return {layer,pascal};});
 const recordsSize=records.reduce((s,r)=>s+66+r.pascal.length,0);
 const rawLayerSize=2+recordsSize+records.length*4*(2+n),layerSize=rawLayerSize+(rawLayerSize%2);
 append(ascii("8BPS"));append(u16(1));append(new Uint8Array(6));append(u16(4));push32(height,width);append(u16(8));append(u16(3));push32(0,0,4+layerSize+4,layerSize);append(u16(-records.length));
 for(const {pascal} of records){push32(0,0,height,width);append(u16(4));for(const channel of [0,1,2,-1]){append(u16(channel));append(u32(n+2));}append(ascii("8BIMnorm"));append(bytes(255,0,0,0));push32(8+pascal.length,0,0);append(pascal);}
 for(const {layer} of records)for(let c=0;c<4;c++){append(u16(0));append(plane(layer.rgba,c));}
 if(rawLayerSize%2)append(bytes(0));
 push32(0);append(u16(0));for(let c=0;c<4;c++)append(plane(merged,c));
 const output=new Uint8Array(size);let off=0;for(const a of chunks){output.set(a,off);off+=a.length;}return output;
}
