// One local selection refinement, no project data/network/persistence.
import {refineRasterSelection} from "./raster-paint.mjs";
self.onmessage=({data})=>{try{const r=refineRasterSelection(data.mask,data.w,data.h,data.operation,data.radius);self.postMessage({ok:true,...r},[r.mask.buffer]);}catch(e){self.postMessage({ok:false,message:String(e?.message||"Selection refinement failed").slice(0,160)});}};
