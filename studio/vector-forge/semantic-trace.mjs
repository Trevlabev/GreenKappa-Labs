// Artist-directed spatial partitioning. No inference, network or model weights.
export function normalizeSemanticRegions(raw=[]){
 if(!Array.isArray(raw)||raw.length>12)throw Error("Use at most twelve named regions.");
 const names=new Set();
 return raw.map(r=>{
  if(!r||typeof r.name!=="string")throw Error("Enter a region name.");
  const name=r.name.trim(),key=name.toLowerCase();
  if(!name||name.length>64||/[\u0000-\u001f\u007f]/.test(name)||names.has(key)||key==="unassigned")throw Error("Use distinct region names of 1–64 characters (not Unassigned).");
  names.add(key);
  const {x,y,w,h}=r;
  if(![x,y,w,h].every(Number.isFinite)||x<0||y<0||w<=0||h<=0||x+w>1+1e-8||y+h>1+1e-8)throw Error("Region bounds must be within the source image.");
  return {name,x,y,w:Math.min(w,1-x),h:Math.min(h,1-y),protect:r.protect===true};
 });
}
export function partitionSemanticRegions(width,height,raw){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width*height>102400)throw Error("Invalid semantic sampling grid.");
 const regions=normalizeSemanticRegions(raw),labels=new Uint8Array(width*height),protectedMask=new Uint8Array(width*height);
 // First listed rectangle wins. All unclaimed pixels belong to group zero.
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const u=(x+.5)/width,v=(y+.5)/height,i=y*width+x;
  const j=regions.findIndex(r=>u>=r.x&&u<r.x+r.w&&v>=r.y&&v<r.y+r.h);
  if(j>=0){labels[i]=j+1;protectedMask[i]=+regions[j].protect;}
 }
 return {labels,protectedMask,groups:[{name:"Unassigned",protect:false},...regions.map(({name,protect})=>({name,protect}))]};
}
export function protectedPixelsUnchanged(before,after,mask){
 if(!mask)return true;
 if(before.length!==after.length||before.length!==mask.length*4)return false;
 for(let i=0;i<mask.length;i++)if(mask[i])for(let c=0;c<4;c++)if(before[i*4+c]!==after[i*4+c])return false;
 return true;
}
// Native trace orders paths by partition, then by area. Group contiguous runs without
// changing paint order, path geometry, fill, fill-rule or existing component IDs.
export function groupSemanticTrace(svg,metadata){
 if(!metadata||!Array.isArray(metadata.groups)||!Array.isArray(metadata.regionGroups))throw Error("Missing semantic trace metadata.");
 const paths=[...svg.querySelectorAll("path")];
 if(paths.length!==metadata.regionGroups.length||paths.some(p=>p.parentNode!==svg))throw Error("Semantic component registration differs.");
 const doc=svg.ownerDocument,ns=svg.namespaceURI,used=new Set();let previous=-1,group=null,groupCount=0;
 for(let i=0;i<paths.length;i++){
  const n=metadata.regionGroups[i],info=metadata.groups[n];
  if(!Number.isInteger(n)||!info||typeof info.name!=="string"||info.name.length>64)throw Error("Invalid semantic group.");
  if(n!==previous){
   if(used.has(n))throw Error("Noncontiguous semantic group; refusing to reorder paint.");
   used.add(n);previous=n;groupCount++;
   group=doc.createElementNS(ns,"g");group.setAttribute("id","vf-semantic-group-"+n);group.setAttribute("data-vf-label",info.name+(info.protect?" · protected trace":""));svg.insertBefore(group,paths[i]);
  }
  group.append(paths[i]);
 }
 return groupCount;
}
