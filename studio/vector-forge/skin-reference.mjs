// Local image-screen sampling only: no skin classifier, identity inference,
// illuminant calibration or prediction of healed tattoo appearance.
export function sampleSkinReference(rgba,width,height){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<3||height<3||width*height>262144||rgba.length!==width*height*4)throw Error("Invalid bounded reference sample.");
 const swatches=[];
 for(let row=0;row<3;row++)for(let col=0;col<3;col++){
  const bins=[[],[],[]];for(let y=Math.floor(row*height/3);y<Math.floor((row+1)*height/3);y++)for(let x=Math.floor(col*width/3);x<Math.floor((col+1)*width/3);x++){
   const i=(y*width+x)*4;if(rgba[i+3]<128)continue;for(let c=0;c<3;c++)bins[c].push(rgba[i+c]);
  }
  swatches.push(bins[0].length<3?null:"#"+bins.map(values=>{values.sort((a,b)=>a-b);return values[Math.floor(values.length/2)].toString(16).padStart(2,"0");}).join(""));
 }
 if(!swatches.some(Boolean))throw Error("No visible reference colors.");
 return swatches;
}
