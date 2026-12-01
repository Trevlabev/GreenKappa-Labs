import {traceRaster} from "./trace-core.mjs";
self.onmessage=({data})=>{try{self.postMessage({result:traceRaster(new Uint8Array(data.rgba),data.width,data.height,data.options)});}catch(e){self.postMessage({error:String(e.message||e)});}};
