import {traceRaster} from "./trace-core.mjs";
import {extractComponentRGBA} from "./component-reconstruction.mjs";
self.onmessage=({data})=>{try{if(data.operation==="extract"){const result=extractComponentRGBA(new Uint8Array(data.rgba),data.width,data.height,data.regions,data.index,data.mode);self.postMessage({result},[result.rgba.buffer]);}else self.postMessage({result:traceRaster(new Uint8Array(data.rgba),data.width,data.height,data.options)});}catch(e){self.postMessage({error:String(e.message||e)});}};
