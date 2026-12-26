// Canonical, closed set shared by SVG, Canvas composition, PSD and Motion.
// No arbitrary CSS or externally fetched resources are accepted.
export const LAYER_BLEND_MODES=Object.freeze(["normal","multiply","screen","overlay","darken","lighten","soft-light","hard-light","difference","exclusion","color-dodge","color-burn"]);
export function layerBlend(value="normal"){
 if(!LAYER_BLEND_MODES.includes(value))throw Error("Unsupported layer blend mode.");
 return value;
}
export function readLayerBlendStyle(style){
 if(style===null||style===undefined||style==="")return "normal";
 const match=/^mix-blend-mode:([a-z-]+);?$/.exec(style);
 if(!match)throw Error("Only a supported layer blend style is allowed.");
 return layerBlend(match[1]);
}
export function writeLayerBlend(el,value){const mode=layerBlend(value);if(mode==="normal")el.removeAttribute("style");else el.setAttribute("style","mix-blend-mode:"+mode);}
export function canvasBlend(value){return layerBlend(value)==="normal"?"source-over":value;}
export function psdBlend(value){return layerBlend(value).replaceAll("-"," ");}
