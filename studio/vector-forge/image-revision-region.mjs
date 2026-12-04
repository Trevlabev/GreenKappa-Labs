// Bounded, local, opt-in rectangular image revision. No provider mask dependency.
// Coordinates are percentages of the full provider image; right/bottom are exclusive.
export function revisionRect(rect,width,height){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>1536||height>1536)throw Error("Unsupported revision dimensions.");
 if(!Array.isArray(rect)||rect.length!==4||!rect.every(Number.isFinite))throw Error("Enter four finite region coordinates.");
 const [x,y,w,h]=rect;
 if(x<0||y<0||w<=0||h<=0||x+w>100+1e-8||y+h>100+1e-8)throw Error("Editable region must fit inside the artwork.");
 const left=Math.floor(x*width/100),top=Math.floor(y*height/100),right=Math.min(width,Math.ceil((x+w)*width/100)),bottom=Math.min(height,Math.ceil((y+h)*height/100));
 if(right-left<2||bottom-top<2)throw Error("Editable region is too small.");
 return {left,top,right,bottom};
}
export function compositeRevision(parent,proposal,width,height,rect,feather=0){
 const box=revisionRect(rect,width,height),{left,top,right,bottom}=box;
 if(!(parent instanceof Uint8ClampedArray)||!(proposal instanceof Uint8ClampedArray)||parent.length!==width*height*4||proposal.length!==parent.length)throw Error("Revision pixel buffer mismatch.");
 if(!Number.isInteger(feather)||feather<0||feather>64||feather>Math.floor(Math.min(right-left,bottom-top)/2))throw Error("Feather must be 0–64 px and no more than half the shorter region edge.");
 const out=new Uint8ClampedArray(parent);let changed=0;
 for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
  const i=(y*width+x)*4,dist=Math.min(x-left+0.5,right-x-0.5,y-top+0.5,bottom-y-0.5),t=feather?Math.min(1,dist/feather):1;
  if(t===1){out.set(proposal.subarray(i,i+4),i);}
  else{const a=parent[i+3]*(1-t),b=proposal[i+3]*t,alpha=a+b;for(let k=0;k<3;k++)out[i+k]=alpha?(parent[i+k]*a+proposal[i+k]*b)/alpha:0;out[i+3]=alpha;}
  if(out.subarray(i,i+4).some((v,k)=>v!==parent[i+k]))changed++;
 }
 return {rgba:out,box,changedPixels:changed};
}
export function verifyProtectedPixels(parent,result,width,height,rect){
 const {left,top,right,bottom}=revisionRect(rect,width,height);
 if(parent.length!==width*height*4||result.length!==parent.length)throw Error("Revision pixel buffer mismatch.");
 let changed=0,protectedPixels=0;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  if(x>=left&&x<right&&y>=top&&y<bottom)continue;
  const i=(y*width+x)*4;protectedPixels++;if(parent[i]!==result[i]||parent[i+1]!==result[i+1]||parent[i+2]!==result[i+2]||parent[i+3]!==result[i+3])changed++;
 }
 return {protectedPixels,changedPixels:changed};
}
