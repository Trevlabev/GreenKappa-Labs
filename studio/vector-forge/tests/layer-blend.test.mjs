import test from "node:test";
import assert from "node:assert/strict";
import {LAYER_BLEND_MODES,readLayerBlendStyle,layerBlend,canvasBlend,psdBlend,writeLayerBlend} from "../layer-blend.mjs";
test("only a closed blend style can be persisted or passed to compositing engines",()=>{
 for(const mode of LAYER_BLEND_MODES){assert.equal(layerBlend(mode),mode);assert.equal(readLayerBlendStyle("mix-blend-mode:"+mode),mode);assert.equal(canvasBlend(mode),mode==="normal"?"source-over":mode);assert.equal(psdBlend(mode),mode.replaceAll("-"," "));}
 for(const raw of ["fill:red","mix-blend-mode:multiply;opacity:0","mix-blend-mode:url(x)","mix-blend-mode:unknown","mix-blend-mode:multiply!important"])assert.throws(()=>readLayerBlendStyle(raw));
 const a={setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]}};writeLayerBlend(a,"multiply");assert.equal(a.style,"mix-blend-mode:multiply");writeLayerBlend(a,"normal");assert.ok(!("style" in a));
});
