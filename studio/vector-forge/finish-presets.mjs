// Shared allowlisted finish directions used by the UI, server and local renderer.
const entries=[
 ["none","Original New School","none","",{}],
 ["diecut","Die-cut vinyl sticker","material","Design a compact original illustration with a cohesive die-cut silhouette. Narrow pale vinyl perimeter, thin substrate, directional contact/cast shadow. Preserve expressive anatomy and saturated chromatic shading; no peel unless requested.",{border:.025,strength:.65}],
 ["peel","Peeled corner sticker","material","Treat the illustration as thin flexible vinyl. Preserve the source character. One localized lifted lower-right corner with pale underside, coherent fold and local occlusion. No full-image gloss or decorative halo.",{border:.025,strength:.72}],
 ["layered","Thick layered sticker","material","Construct a compact die-cut silhouette with a more substantial layered substrate, readable sidewall, matte edge relief and coherent contact shadow; retain the illustration inside the perimeter.",{border:.028,strength:.70}],
 ["embroidered","Embroidered fabric patch","material","Use shape-specific thread flow, curved satin stitches for narrow ribbons, staggered fill stitches for broad planes, grouped thread colors and dark stitched edge binding. Preserve large color fields, eye expression and black structure. Avoid global texture stripes and microscopic stitch noise.",{border:.027,strength:.82}],
 ["enamel","Soft enamel pin","material","Use raised dark nickel/gunmetal partition geometry around recessed saturated enamel compartments, selective metallic specular edges, visible perimeter thickness and directional shadow. No default gold ornament. Do not claim manufacturing feasibility.",{border:.022,strength:.75}],
 ["rubber","Molded rubber patch","material","Use matte raised solid-color compartments, distinct rubber relief, restrained highlights and a bound perimeter. Preserve the major expressive forms; avoid metallic shine.",{border:.025,strength:.64}],
 ["sprite","Classic retro sprite","pixel","Use deliberate stepped pixel clusters, compact silhouette, limited palette, decisive dark structure and legible pixel shapes; avoid random noise.",{edge:32,colors:12}],
 ["detailed","Detailed pixel illustration","pixel","Design a denser grid-aligned illustration with purposeful color clusters, chromatic shading and clear silhouette, not simply blurred or downsampled shading.",{edge:64,colors:24}],
 ["hybrid","New School to pixel transition","pixel","Preserve organic New School curves on most of the character; transition a selected side to aligned pixels with an intentional stepped boundary.",{edge:48,colors:24,coverage:.35}],
 ["tiles","Dimensional raised pixel tiles","pixel","Use clustered grid-aligned color masses with selective light and shadow facets, retaining the silhouette and coherent dimensional reading.",{edge:32,colors:16,relief:.22}],
 ["disintegration","B — New School digital disintegration","pixel","Preserve the expressive character and major black structure. Localize digital breakup to housing or peripheral planes; coherent multicolor clusters separate directionally rather than random confetti. Protect facial features and avoid excessive debris.",{edge:48,colors:24,coverage:.27,cluster:2,travel:5}],
 ["glitch","C — Signal malfunction","pixel","Localize horizontal signal displacement and chromatic misregistration to selected peripheral bands. Retain facial personality, core silhouette and legibility. Avoid ubiquitous scanlines and random glitch bars.",{edge:64,colors:24,coverage:.45,bands:4,shift:4,chroma:.5}],
 ["voxel","D — Organic-to-voxel transformation","pixel","Reconstruct selected peripheral housing planes as projected cubic/rectangular solids with coherent front, top and side shading. Keep eyes and expressive organic anatomy intact; avoid converting the entire character into a rigid block mascot.",{edge:32,colors:16,coverage:.27,depth:.85,angle:38}],
 ["linework","Transparent tattoo linework","linework","Prioritize strong exterior contour, structural internal separation, selective lighter details and meaningful black masses. No opaque white fill or background; prepare for artist-controlled line extraction. Avoid outlining every highlight or surface texture.",{edge:240}]
];
export const FINISH_PRESETS=Object.freeze(Object.fromEntries(entries.map(([id,label,family,guidance,settings])=>[id,Object.freeze({id,label,family,guidance,settings:Object.freeze(settings)})])));
export const finishPreset=id=>typeof id==="string"&&Object.prototype.hasOwnProperty.call(FINISH_PRESETS,id)?FINISH_PRESETS[id]:null;
export function validateFinish(id="none",renderer="ai",mode="create",selectedOnly=false){
 const p=finishPreset(id);if(!p||!["ai","procedural"].includes(renderer))throw Error("Unknown finish preset or rendering method.");
 if(renderer==="procedural"&&(p.family==="none"||mode==="critique"||selectedOnly))throw Error("Automatic whole-art finishing requires a finish and unrestricted Create or Revise mode.");
 return {finish:p.id,finishRenderer:renderer};
}
export function finishDirection(id,renderer){
 const p=finishPreset(id);if(!p||p.family==="none")return "";
 const common="Finish preset: "+p.label+". "+p.guidance;
 return renderer==="procedural"?common+" The application will generate the actual finish locally AFTER your proposal. Return an uncoated, editable color master optimized for that finish; do not draw a second sticker border, thread overlay, enamel rim, pixel breakup, linework extraction, cast shadow or other physical finish yourself. In edit mode do not issue material or clear_material operations. Preserve unrelated geometry.":" "+common+" Construct or critique the requested treatment yourself using editable native geometry and supported operations. If a requested structural conversion cannot be expressed in edit mode, explain the limitation rather than silently replacing protected geometry.";
}
