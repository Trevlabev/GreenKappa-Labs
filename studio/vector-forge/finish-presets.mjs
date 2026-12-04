// Shared allowlisted finish directions used by the UI, server and local renderer.
const entries=[
 ["none","Original New School","none","",{}],
 ["diecut","Die-cut vinyl sticker","material","Design a compact original illustration with a cohesive die-cut silhouette. Narrow pale vinyl perimeter, thin substrate, directional contact/cast shadow. Preserve expressive anatomy and saturated chromatic shading; no peel unless requested.",{border:.025,strength:.65}],
 ["peel","Peeled corner sticker","material","Treat the illustration as thin flexible vinyl. Preserve the source character. One localized lifted lower-right corner with pale underside, coherent fold and local occlusion. No full-image gloss or decorative halo.",{border:.025,strength:.72}],
 ["layered","Thick layered sticker","material","Construct a compact die-cut silhouette with a more substantial layered substrate, readable sidewall, matte edge relief and coherent contact shadow; retain the illustration inside the perimeter.",{border:.028,strength:.70}],
 ["embroidered","Embroidered fabric patch","material","Use shape-specific thread flow, curved satin stitches for narrow ribbons, staggered fill stitches for broad planes, grouped thread colors and dark stitched edge binding. Preserve large color fields, eye expression and black structure. Avoid global texture stripes and microscopic stitch noise.",{border:.027,strength:.82}],
 ["enamel","Soft enamel pin","material","Use raised dark nickel/gunmetal partition geometry around recessed saturated enamel compartments, selective metallic specular edges, visible perimeter thickness and directional shadow. No default gold ornament. Do not claim manufacturing feasibility.",{border:.022,strength:.75}],
 ["rubber","Molded rubber patch","material","Use matte raised solid-color compartments, distinct rubber relief, restrained highlights and a bound perimeter. Preserve the major expressive forms; avoid metallic shine.",{border:.025,strength:.64}],
 ["chrome","Polished chrome","material","Construct broad reflective metal planes with abrupt horizon bands, bright directional specular accents and dark reflected surroundings. Keep structural black and identity intact.",{border:.012,strength:.75}],
 ["glass","Colored glass / resin","material","Construct a glass-like or resin-like optical illusion using colored interior shading, edge reflections and localized specular highlights. Retain readable contours; do not claim physical refraction.",{border:.012,strength:.70}],
 ["iridescent","Iridescent film","material","Use controlled spectral bands related to orientation, colored reflections and selective contrast. Preserve the original silhouette and black structure rather than applying a uniform rainbow wash.",{border:.012,strength:.65}],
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
 if(renderer==="procedural"&&(p.family==="none"||(mode==="critique"||mode==="plan")||selectedOnly))throw Error("Automatic whole-art finishing requires a finish and unrestricted Create or Revise mode.");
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

// Asset Core 002: original analytic reflection environments. No HDRI or external images.
export const OPTICAL_ENVIRONMENTS=Object.freeze({
 softbox:Object.freeze(["#f6f8ff","#a3b2c8","#30394a","#121722","#d9e5f8","#667489"]),
 horizon:Object.freeze(["#fff3de","#9bbbd6","#324d68","#201b2e","#d7b08b","#564233"]),
 neon:Object.freeze(["#f4e4ff","#d05aff","#37215e","#141021","#32e6dd","#28618c"])
});
const opticalClamp=(v,a,b,d)=>Number.isFinite(Number(v))?Math.min(b,Math.max(a,Number(v))):d;
export const isOptical=type=>["chrome","glass","iridescent"].includes(type);
const rgbHex=c=>typeof c==="string"&&/^#[0-9a-f]{6}$/i.test(c)?[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)):null;
const mixHex=(a,b,t)=>"#"+rgbHex(a).map((v,i)=>Math.round(v+(rgbHex(b)[i]-v)*t).toString(16).padStart(2,"0")).join("");
export function opticalProfile(type,options={}){
 if(!isOptical(type))throw Error("Unsupported optical finish.");
 const color=rgbHex(options.color)?options.color:"#8295bb",env=Object.hasOwn(OPTICAL_ENVIRONMENTS,options.environment)?OPTICAL_ENVIRONMENTS[options.environment]:OPTICAL_ENVIRONMENTS.softbox;
 const angle=(opticalClamp(options.angle,-360,360,315)+opticalClamp(options.orientation,0,180,0)*.25)*Math.PI/180;
 const axis=[50+50*Math.cos(angle),50+50*Math.sin(angle),50-50*Math.cos(angle),50-50*Math.sin(angle)].map(v=>Number(v.toFixed(4))+"%");
 const rough=opticalClamp(options.roughness,0,1,.2),intensity=opticalClamp(options.intensity,0,1,.7),tint=opticalClamp(options.tint,0,1,.55),bend=.025+rough*.12;
 const stop=(at,c,alpha)=>({at,color:c,alpha:Math.min(1,Math.max(0,alpha*intensity))});
 const tintColor=c=>mixHex(c,color,tint*.66);
 let stops,edge;
 if(type==="chrome"){
  stops=[stop(0,tintColor(env[0]),.85),stop(.23,tintColor(env[1]),.72),stop(.46-bend,tintColor(env[2]),.8),stop(.46,tintColor(env[3]),.92),stop(.46+bend,tintColor(env[4]),.96),stop(.72,tintColor(env[5]),.72),stop(1,tintColor(env[0]),.87)];
  edge=[stop(0,env[0],.95),stop(.38,env[2],.75),stop(.65,env[3],.9),stop(1,env[4],.8)];
 }else if(type==="glass"){
  stops=[stop(0,"#ffffff",.8),stop(.18,mixHex(color,"#ffffff",.48),.35),stop(.36,color,.08),stop(.58,mixHex(color,"#111426",.46),.43),stop(.82,color,.12),stop(1,"#ffffff",.72)];
  edge=[stop(0,"#ffffff",.95),stop(.28,color,.4),stop(.58,mixHex(color,"#141724",.52),.82),stop(1,"#e8f8ff",.92)];
 }else{
  const spectral=["#a8e9ff","#637bff","#d650f2","#ff8fb4","#ffd993","#82efcc","#87a7ff"],shift=Math.round(opticalClamp(options.phase,0,360,0)/360*6);
  stops=spectral.map((_,i)=>stop(i/6,mixHex(spectral[(i+shift)%7],color,tint*.65),.42+(.18*(1-rough))));
  edge=[stop(0,"#f6faff",.85),stop(.46,spectral[(shift+3)%7],.65),stop(1,spectral[(shift+5)%7],.8)];
 }
 return {axis,stops,edge,edgeWidth:type==="glass"?1.2:type==="chrome"?.75:.55,glint:type==="chrome"?1-rough*.65:type==="glass"?.8:.5};
}

// Planning and generation are explicitly separate requests; no autonomous paid loop.
export function approvedPlanPrompt(brief,plan){
 const b=String(brief??"").trim(),p=String(plan??"").trim();
 if(!b||!p)throw Error("A creative brief and approved composition plan are required.");
 if(p.length>3000)throw Error("Composition plan must be 3,000 characters or fewer.");
 return b+"\n\nArtist-approved composition plan (subordinate to original brief and safety constraints):\n"+p;
}

/** Explicit artist-directed passes; these helpers never submit requests. */
export const CONSTRUCTION_STAGES=Object.freeze({
 structure:Object.freeze({label:"Structural master",mode:"create",guidance:"Build a complete, coherent editable structural master: approved silhouette, pose, spatial relationships, perspective, named semantic components, primary occlusion and broad local color. Reserve intricate material reflections, secondary ornaments and small contour details for later passes. Do not omit required major subjects. Favor economical valid geometry; return a complete SVG, not fragments. This pass takes priority over finish detail."}),
 materials:Object.freeze({label:"Material and lighting",mode:"edit",guidance:"Preserve composition, viewBox, identity, major silhouettes and primary geometry. Differentiate materials with surface-specific highlights, chromatic shadows, selective local gradients, coherent light direction and broad color planes. Use targeted operations and new editable paths only where needed. Keep large black occlusion masses; do not globally recolor, replace or flatten artwork. If a procedural finish is selected, preserve an uncoated master."}),
 contours:Object.freeze({label:"Contour and depth",mode:"edit",guidance:"Preserve subject identity, approved composition, palette and material relationships. Improve overlaps, negative space, anatomy, variable-weight exterior and structural contours, tapered interior marks and readable details. Prioritize consequential defects within the operation budget. Avoid outlining every color boundary or generic decoration."}),
 polish:Object.freeze({label:"Final artwork polish",mode:"edit",guidance:"Review the supplied rendering against the approved brief. Correct specific high-impact readability, optical consistency, missing details and construction defects. Preserve unrelated geometry and intentional asymmetry. If no safe improvement is necessary, return an empty operation list with a concise rationale."})
});
export function constructionStage(stage,mode,selectedOnly=false){
 if(stage==null||stage==="")return "";
 const p=Object.hasOwn(CONSTRUCTION_STAGES,stage)?CONSTRUCTION_STAGES[stage]:null;
 if(!p||p.mode!==mode||selectedOnly)throw Error("Construction pass requires its matching unrestricted vector operation.");
 return stage;
}
export function compositionAlternatives(raw){
 const text=String(raw??"").trim();
 if(!text)return [];
 const numbered=[...text.matchAll(/(?:^|\n)\s*(?:\*\*)?([1-3])[.)]\s+/g)];
 const labeled=[...text.matchAll(/(?:^|\s)(?:\*\*)?Alternative\s+([ABC])\s*[:.)]\s*/gi)];
 const marks=numbered.length===3?numbered:labeled.length===3?labeled:[];
 if(marks.length!==3||new Set(marks.map(m=>m[1].toUpperCase())).size!==3)return [];
 const common=text.slice(0,marks[0].index).trim();
 const parts=marks.map((m,i)=>{
  let body=text.slice(m.index+m[0].length,marks[i+1]?.index??text.length).trim(),shared="";
  if(i===2){const cut=body.search(/(?:^|\n)\s*(?:For any option|Shared constraints|Common constraints)\b/i);if(cut>=0){shared=body.slice(cut).trim();body=body.slice(0,cut).trim();}}
  return {label:"Alternative "+(i+1),text:body,shared};
 });
 return parts.map(p=>({label:p.label,text:[common,p.text,parts[2].shared].filter(Boolean).join("\n\n")}));
}
export function constructionProgress(stages,stage,changed){
 return changed&&stage?[...new Set([...stages,stage])]:[...stages];
}
