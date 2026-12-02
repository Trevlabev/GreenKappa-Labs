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

// Artistic constraints are explicit, bounded instructions rather than a separate paid model call.
export const CREATIVE_PROFILES=Object.freeze({
 balanced:"Build a distinctive silhouette and coherent volumes; preserve clear negative spaces and varied contour weights.",
 dynamic:"Use forced perspective, opposing directional gestures, compressed and expanded volumes, a deliberately off-center focal point and physically motivated squash/stretch.",
 graphic:"Prioritize sculptural black masses, angular wedges against elastic curves, saturated local color planes and a strong compact silhouette. Avoid uniform sticker-logo highlights.",
 sculptural:"Use interlocking three-dimensional masses, materially distinct reflective shapes and broad chromatic shadow planes. Do not use gradients as a substitute for geometry.",
 restrained:"Favor a deliberate, readable silhouette, sparse detail, controlled exaggeration and protected negative space."
});
export function creativeDirection(profile="balanced",exaggeration=65,black=60,detail=50){
 const p=Object.prototype.hasOwnProperty.call(CREATIVE_PROFILES,profile)?profile:"balanced";
 const bound=(v,f)=>Number.isFinite(Number(v))?Math.round(Math.max(0,Math.min(100,Number(v)))):f;
 return "Construction profile: "+p+". "+CREATIVE_PROFILES[p]+" Relative artistic targets (not numeric coverage quotas): exaggeration "+bound(exaggeration,65)+"/100; structural black emphasis "+bound(black,60)+"/100; internal detail density "+bound(detail,50)+"/100. Preserve requested identity, anatomy and protected geometry. Apply these only where compatible with the brief.";
}
// Family-specific geometry and optical response. Angle is the direction toward the light in screen coordinates.
const MATERIAL_PROFILES=Object.freeze({
 diecut:{depth:.22,spread:1.05,shadow:.75,edge:.52,fill:"#fffaf2",side:"#c5bdb4",rim:"#e1d9ce"},
 peel:{depth:.24,spread:1.05,shadow:.84,edge:.58,fill:"#fffaf2",side:"#bfb6ac",rim:"#e1d9ce"},
 layered:{depth:.75,spread:1.24,shadow:1,edge:.7,fill:"#fffaf2",side:"#ada7a1",rim:"#e4ded7"},
 embroidered:{depth:.40,spread:.72,shadow:.68,edge:.58,fill:"#19161f",side:"#332e38",rim:"#5e5565"},
 enamel:{depth:.58,spread:.80,shadow:.94,edge:.95,fill:"#1a1a22",side:"#0f1016",rim:"#767984"},
 rubber:{depth:.52,spread:.92,shadow:.72,edge:.32,fill:"#29272e",side:"#16151a",rim:"#55515d"}
});
export function materialGeometry(type,angle=315,depth=1){
 const p=MATERIAL_PROFILES[type];if(!p)throw Error("Unknown material family.");
 const a=(Number.isFinite(Number(angle))?Number(angle):315)*Math.PI/180,d=Math.max(.2,Math.min(2,Number.isFinite(Number(depth))?Number(depth):1)),x=-Math.cos(a),y=-Math.sin(a);
 return {...p,depth:p.depth*d,dx:x,dy:y,shadows:[{distance:p.spread*d,opacity:.08*p.shadow,extra:2.4},{distance:p.spread*d*.66,opacity:.13*p.shadow,extra:2.12},{distance:p.spread*d*.36,opacity:.22*p.shadow,extra:1.9}]};
}
export function materialRegion(points,bounds,fill){
 const w=Number(bounds?.width),h=Number(bounds?.height);if(!(w>0&&h>0))return null;
 const samples=(points||[]).filter(p=>Array.isArray(p)&&p.length>=2&&p.slice(0,2).every(Number.isFinite));
 let angle=w>=h?0:90,ratio=Math.max(w,h)/Math.min(w,h);
 if(samples.length>=3){const mx=samples.reduce((s,p)=>s+p[0],0)/samples.length,my=samples.reduce((s,p)=>s+p[1],0)/samples.length;let xx=0,yy=0,xy=0;for(const [x,y] of samples){xx+=(x-mx)**2;yy+=(y-my)**2;xy+=(x-mx)*(y-my);}const spread=Math.hypot(xx-yy,2*xy);if(spread>1e-8){angle=((Math.atan2(2*xy,xx-yy)*90/Math.PI)%180+180)%180;ratio=Math.sqrt(Math.max(1,(xx+yy+spread)/Math.max(1e-8,xx+yy-spread)));}}
 const rgb=typeof fill==="string"&&/^#[0-9a-f]{6}$/i.test(fill)?[1,3,5].map(i=>parseInt(fill.slice(i,i+2),16)):null;
 const structuralBlack=!!rgb&&Math.max(...rgb)<=48;
 return {angle,ratio,structuralBlack,stitch:ratio>=2.1?"satin":"tatami"};
}

const METAL_FINISHES=Object.freeze({nickel:["#15151c","#727580","#f0f0f4","#343641"],silver:["#444950","#a7b4c1","#f8fbff","#69717d"],gold:["#543718","#b88b3a","#fff0b5","#8c622b"],copper:["#4a2621","#b66b4d","#ffd1ae","#794332"]});
export function materialBevel(type,angle=315,amount=1,metal="nickel"){
 if(!["enamel","rubber"].includes(type))throw Error("Unsupported compartment bevel.");
 const q=Math.max(.3,Math.min(2,Number.isFinite(Number(amount))?Number(amount):1)),a=(Number.isFinite(Number(angle))?Number(angle):315)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),axis=[50+50*c,50+50*s,50-50*c,50-50*s].map(v=>Number(v.toFixed(4))+"%");
 const m=Object.hasOwn(METAL_FINISHES,metal)?METAL_FINISHES[metal]:METAL_FINISHES.nickel;
 return {axis,width:q,edge:type==="enamel"?m[0]:"#222027",edgeWidth:type==="enamel"?1.25:1.1,stops:type==="enamel"?[[0,m[2]],[.18,m[1]],[.32,m[3]],[.54,m[0]],[.78,m[3]],[1,m[0]]]:[[0,"#d3c8d2"],[.24,"#92868f"],[.55,"#534b55"],[1,"#211d25"]],shine:type==="enamel"?.9:.38,inner:type==="enamel"?.6:.22};
}
export function vinylCorner(mask,w,h,corner="br"){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w*h>102400||mask?.length!==w*h*4)throw Error("Invalid vinyl silhouette.");
 const signs={br:[1,1],bl:[-1,1],tr:[1,-1],tl:[-1,-1]},[sx,sy]=Object.hasOwn(signs,corner)?signs[corner]:signs.br;
 let best=-Infinity,point=null;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(mask[(y*w+x)*4+3]<112)continue;const score=sx*x/w+sy*y/h;if(score>best){best=score;point=[x+.5,y+.5];}}
 if(!point)throw Error("Artwork has no visible silhouette.");
 return {point,sx,sy};
}
