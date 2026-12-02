// PSD v1, RGB/8-bit. Layer planes are straight (unassociated) RGB with signed -1 alpha.
// Composite RGB is white-matted per the PSD transparency convention; alpha remains independent.
// Layers supplied in bottom-to-top paint order; records written top-to-bottom.
export const PSD_MAX_LAYERS=32,PSD_PIXEL_BUDGET=12000000;
export function psdExportSize(vb,requested,count){
 if(!Array.isArray(vb)||vb.length!==4||!vb.every(Number.isFinite)||vb[2]<=0||vb[3]<=0||!Number.isInteger(count)||count<1||count>PSD_MAX_LAYERS)throw Error("Invalid PSD layer count or artboard.");
 const max=Math.min(1500,Math.max(1,Math.floor(Number(requested)||1500))),ratio=vb[2]/vb[3];let edge=max,w,h;
 do{w=Math.max(1,Math.floor(edge*Math.min(1,ratio)));h=Math.max(1,Math.floor(edge*Math.min(1,1/ratio)));if(w*h*(count+1)<=PSD_PIXEL_BUDGET)return [w,h];edge--;}while(edge>0);
 throw Error("PSD exceeds mobile pixel budget.");
}
export function alphaBounds(rgba,w,h){
 let left=w,top=h,right=0,bottom=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(rgba[(y*w+x)*4+3]){left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x+1);bottom=Math.max(bottom,y+1);}
 return right>left&&bottom>top?{left,top,right,bottom}:{left:0,top:0,right:1,bottom:1};
}
export function encodePSD(width,height,layers,merged){
 const n=width*height,valid=a=>a&&a.length===n*4;
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>1500||height>1500||!Array.isArray(layers)||!layers.length||layers.length>PSD_MAX_LAYERS||n*(layers.length+1)>PSD_PIXEL_BUDGET||!valid(merged)||layers.some(l=>!valid(l.rgba)))throw Error("PSD exceeds mobile export limits or invalid layer data.");
 const chunks=[];let size=0;
 const append=a=>{chunks.push(a);size+=a.length;};
 const bytes=(...a)=>Uint8Array.from(a),ascii=s=>Uint8Array.from(s,c=>c.charCodeAt(0)&255);
 const u16=v=>{const a=new Uint8Array(2);new DataView(a.buffer).setUint16(0,v&65535);return a;};
 const u32=v=>{const a=new Uint8Array(4);new DataView(a.buffer).setUint32(0,v);return a;};
 const push32=(...a)=>a.forEach(v=>append(u32(v)));
 const records=layers.slice().reverse().map(layer=>{
  const name=String(layer.name||"Artwork").slice(0,100),legacy=ascii(name.replace(/[^\x20-\x7e]/g,"?").slice(0,63)),pascal=new Uint8Array(Math.ceil((legacy.length+1)/4)*4);pascal[0]=legacy.length;pascal.set(legacy,1);
  // Unicode layer name: counted UTF-16BE, with normal even padding.
  const uni=new Uint8Array(4+name.length*2),dv=new DataView(uni.buffer);dv.setUint32(0,name.length);for(let i=0;i<name.length;i++)dv.setUint16(4+i*2,name.charCodeAt(i));
  const box=alphaBounds(layer.rgba,width,height),pixels=(box.right-box.left)*(box.bottom-box.top);
  return {layer,pascal,uni,box,pixels};
 });
 const recordsSize=records.reduce((s,r)=>s+66+r.pascal.length+12+r.uni.length,0);
 const rawLayerSize=2+recordsSize+records.reduce((s,r)=>s+4*(2+r.pixels),0),layerSize=rawLayerSize+(rawLayerSize%2);
 append(ascii("8BPS"));append(u16(1));append(new Uint8Array(6));append(u16(4));push32(height,width);append(u16(8));append(u16(3));
 push32(0,0,4+layerSize+4,layerSize);append(u16(-records.length));
 for(const {pascal,uni,box,pixels} of records){
  push32(box.top,box.left,box.bottom,box.right);append(u16(4));
  for(const channel of [-1,0,1,2]){append(u16(channel));append(u32(pixels+2));}
  append(ascii("8BIMnorm"));append(bytes(255,0,8,0));push32(8+pascal.length+12+uni.length,0,0);append(pascal);append(ascii("8BIMluni"));append(u32(uni.length));append(uni);
 }
 for(const {layer,box,pixels} of records)for(const c of [3,0,1,2]){
  append(u16(0));const plane=new Uint8Array(pixels);let at=0;for(let y=box.top;y<box.bottom;y++)for(let x=box.left;x<box.right;x++)plane[at++]=layer.rgba[(y*width+x)*4+c];append(plane);
 }
 if(rawLayerSize%2)append(bytes(0));
 push32(0);append(u16(0));
 for(let c=0;c<4;c++){const plane=new Uint8Array(n);for(let i=0;i<n;i++){const a=merged[i*4+3];plane[i]=c===3?a:Math.round((merged[i*4+c]*a+255*(255-a))/255);}append(plane);}
 const output=new Uint8Array(size);let off=0;for(const a of chunks){output.set(a,off);off+=a.length;}return output;
}
