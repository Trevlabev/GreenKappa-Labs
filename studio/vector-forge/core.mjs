import {normalizeFormDetail} from "./contour-material.mjs";
import {proceduralSpec} from "./procedural-surface.mjs";
import {roundedOpticalPaint} from "./optical-form.mjs";
import {smoothSamples} from "./advanced.mjs";
export function strokeOutline(points,width=8){
 if(!Array.isArray(points)||points.length<2)return "";
 points=smoothSamples(points);const left=[],right=[];const n=points.length;
 for(let i=0;i<n;i++){
  const p=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(n-1,i+1)];
  const dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy)||1;
  const pr=Math.min(1,Math.max(.15,Number.isFinite(p.p)?p.p:.5));
  const taper=Math.min(1,.25+i/3,.25+(n-1-i)/3);
  const r=width*.5*(.45+.9*pr)*taper;
  left.push([p.x-dy/l*r,p.y+dx/l*r]);right.push([p.x+dy/l*r,p.y-dx/l*r]);
 }
 return "M"+left.concat(right.reverse()).map(p=>p.map(v=>Number(v.toFixed(3))).join(" ")).join("L")+"Z";
}

export function parseViewBox(value){
 const v=String(value??"").trim().split(/[\s,]+/).map(Number);
 if(v.length!==4||!v.every(Number.isFinite)||v[2]<=0||v[3]<=0||Math.max(v[2],v[3])>100000||Math.min(v[2],v[3])<.01)throw Error("Invalid or unsupported SVG viewBox.");
 return v;
}

export function exportSize(v,longEdge=3000){
 const edge=Math.round(Number(longEdge));if(!Number.isFinite(edge)||edge<128||edge>4500)throw Error("Choose a long edge between 128 and 4500 pixels.");
 const scale=edge/Math.max(v[2],v[3]);return [Math.max(1,Math.round(v[2]*scale)),Math.max(1,Math.round(v[3]*scale))];
}

export function validPaint(value){return /^(?:none|transparent|currentColor|#[0-9a-f]{3,8}|[a-z]{1,24}|rgba?\([\d\s.,%+-]+\)|hsla?\([\d\s.,%+-]+\)|url\(#[A-Za-z_][\w:.-]*\))$/i.test(String(value).trim());}

// SVG paint-order is a bounded presentation attribute, never executable CSS.
export function validPaintOrder(value){
 const v=String(value??"").trim();
 if(v==="normal"||v==="inherit")return true;
 const parts=v.split(/\s+/);
 return parts.length>=1&&parts.length<=3&&new Set(parts).size===parts.length&&parts.every(p=>["fill","stroke","markers"].includes(p));
}

export function materialSettings(input={}){
 if(input?.type==="surface")return surfaceSettings(input);
 if(input?.type==="fabricated")return fabricationSettings(input);
 const limit=(v,min,max,fallback)=>Number.isFinite(Number(v))?Math.min(max,Math.max(min,Number(v))):fallback;
 const type=["satin","tatami","binding","sticker","enamel"].includes(input.type)?input.type:"satin";
 return {type,angle:limit(input.angle,0,180,35),spacing:limit(input.spacing,.5,50,4),length:limit(input.length,1,100,12),strength:limit(input.strength,0,1,.5),width:limit(input.width,.5,100,8),...(["satin","tatami"].includes(type)&&["satin","tatami","chenille","woven"].includes(input.textile)?{textile:input.textile,density:limit(input.density,.5,2,1),curvature:limit(input.curvature,0,1,.65),sheen:limit(input.sheen,0,1,.65),lightAngle:limit(input.lightAngle,0,360,315)}:{})};
}

export function moveTransform(previous,dx,dy){
 if(![dx,dy].every(Number.isFinite))throw Error("Invalid movement.");
 return `translate(${Number(dx.toFixed(4))} ${Number(dy.toFixed(4))}) ${previous||""}`.trim();
}

export function editablePath(d){
 const input=String(d??"").trim();
 if(!input||/[^0-9eE.,+\-\sMLCQZ]/.test(input))return null;
 const tokens=input.match(/[MLCQZ]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g)||[];
 if(tokens.join("").replace(/^\+/,"")!==input.replace(/[\s,]/g,"").replace(/^\+/,""))return null;
 const result=[];let i=0,cmd=null,first=true;
 const arity={M:2,L:2,C:6,Q:4,Z:0};
 while(i<tokens.length){
  if(/^[MLCQZ]$/.test(tokens[i])){cmd=tokens[i++];if(cmd==="Z"){if(first)return null;result.push({cmd,values:[]});cmd=null;continue;}}
  if(!cmd||first&&cmd!=="M")return null;
  const n=arity[cmd],values=tokens.slice(i,i+n).map(Number);
  if(values.length!==n||!values.every(Number.isFinite))return null;
  result.push({cmd,values});first=false;i+=n;if(cmd==="M")cmd="L";
 }
 return result.length?result:null;
}

export function formatEditablePath(segments){return segments.map(s=>s.cmd+(s.values.length?s.values.map(v=>Number(v.toFixed(3))).join(" "):"")).join(" ");}

// Material Forge component surface v1. Stored as an ordinary project effect.
// All angles are in component-local SVG coordinates (not world-space normals).
export const SURFACE_RECIPES=Object.freeze(Object.fromEntries([
 ["matte","Matte bone / pigment","#e7dfcf",.92,0,.34,0],
 ["porcelain","Glazed porcelain","#6552b8",.19,0,.66,0],
 ["metal","Polished metal","#d6a553",.18,.91,.75,0],
 ["glass","Tinted glass / resin","#418ce1",.13,.10,.62,.56],
 ["rubber","Matte rubber","#693795",.82,0,.48,0],
 ["custom","Custom surface","#8060aa",.45,.10,.55,0]
].map(([id,label,color,roughness,metallic,relief,translucency])=>[id,Object.freeze({id,label,color,roughness,metallic,relief,translucency})])));
const surfaceNumber=(v,min,max,d)=>v!==null&&v!==""&&Number.isFinite(Number(v))?Math.max(min,Math.min(max,Number(v))):d;
const unit=v=>Math.min(1,Math.max(0,v));
export function surfaceSettings(raw={}){
 const recipe=typeof raw.recipe==="string"&&Object.hasOwn(SURFACE_RECIPES,raw.recipe)?raw.recipe:"matte",p=SURFACE_RECIPES[recipe];
 const rig=raw.rig&&typeof raw.rig==="object"?surfaceRig(raw.rig):null,texture=normalizeSurfaceTexture(raw.texture),optics=componentOptics(raw.optics),formDetail=normalizeFormDetail(raw.formDetail);
 return {type:"surface",version:1,recipe,color:typeof raw.color==="string"&&/^#[0-9a-f]{6}$/i.test(raw.color)?raw.color.toLowerCase():p.color,
 roughness:surfaceNumber(raw.roughness,0,1,p.roughness),metallic:surfaceNumber(raw.metallic,0,1,p.metallic),relief:surfaceNumber(raw.relief,0,1,p.relief),translucency:surfaceNumber(raw.translucency,0,.85,p.translucency),
 orientation:surfaceNumber(raw.orientation,-180,180,0),lightAngle:surfaceNumber(raw.lightAngle,0,360,315),intensity:surfaceNumber(raw.intensity,0,1,.8),...(rig?{rig}:{}),...(texture?{texture}:{}),...(optics?{optics}:{}),...(formDetail?{formDetail}:{})};
}
function surfaceMix(a,b,t){
 return "#"+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-unit(t))+parseInt(b.slice(i,i+2),16)*unit(t)).toString(16).padStart(2,"0")).join("");
}
export function surfacePaint(raw){
 const s=surfaceSettings(raw);if(s.optics)return componentOpticalPaint(s);const theta=(s.lightAngle-s.orientation)*Math.PI/180,dx=Math.cos(theta)*50,dy=Math.sin(theta)*50;
 const axis=[50+dx,50+dy,50-dx,50-dy].map(x=>Number(x.toFixed(4))+"%");
 const rig=s.rig,el=rig?rig.elevation*Math.PI/180:0,contrast=rig?unit(rig.key*(.45+.55*Math.cos(el))/(1+rig.fill*.8)):1;
 const diffuse=s.relief*s.intensity*contrast,sharp=(1-s.roughness)*s.intensity*(rig?unit(rig.key*(.55+.45*Math.sin(el))):1),metal=s.metallic;
 const warm=rig?temperaturePaint(rig.temperature):"#fff1dc",white=rig?surfaceMix("#ffffff",warm,.7):"#ffffff";
 const shadow=surfaceMix(s.color,"#111426",diffuse*(.40+.35*metal));
 const ambient=surfaceMix(s.color,"#35334a",diffuse*(.10+.22*metal));
 const diffuseLight=surfaceMix(s.color,warm,diffuse*(.26+.12*(1-metal)));
 const spec=surfaceMix(s.color,white,unit(sharp*(.48+.46*metal)+diffuse*.12));
 const deepReflection=surfaceMix(s.color,"#151a2c",sharp*metal*.70);
 const rim=rig?surfaceMix(shadow,white,rig.rim*s.intensity*(.22+.18*metal)):shadow;
 const width=.055+s.roughness*.24,center=.24,alpha=1-s.translucency;
 const stop=(at,color,specular=0)=>({at:Number(at.toFixed(4)),color,alpha:Number(unit(alpha+s.translucency*specular).toFixed(4))});
 if(s.intensity===0||rig&&rig.key===0&&rig.rim===0)return {axis,stops:[stop(0,s.color),stop(1,s.color)]};
 // Broad diffuse bands for rough surfaces; narrow highlights and dark reflected bands for metal.
 const stops=metal>.5?
  [stop(0,ambient),stop(center-width*.65,diffuseLight),stop(center,spec,.9),stop(center+width*.65,ambient),stop(.54,deepReflection),stop(.68,s.color),stop(.83,surfaceMix(s.color,warm,sharp*metal*.32),.2),stop(1,rim)]:
  [stop(0,diffuseLight,.18),stop(Math.max(.015,center-width*.72),diffuseLight,.18),stop(center,spec,.85),stop(center+width*.85,s.color),stop(.72,ambient),stop(1,rim)];
 return {axis,stops};
}
export function relightSurfaceEffects(effects,light){
 const next={...effects};
 for(const [id,value] of Object.entries(effects))if(value?.type==="surface")next[id]=surfaceSettings({...value,lightAngle:light.lightAngle,intensity:light.intensity,...(Object.hasOwn(light,"rig")?{rig:light.rig}: {})});
 return next;
}

// v0.37.1: opt-in rig and portable, bounded 4x4 normal/roughness samples.
export function surfaceRig(raw={}){
 return {elevation:surfaceNumber(raw.elevation,5,90,40),key:surfaceNumber(raw.key,0,2,1),fill:surfaceNumber(raw.fill,0,1,.35),rim:surfaceNumber(raw.rim,0,1,.15),temperature:surfaceNumber(raw.temperature,2500,10000,5600)};
}
const mapValid=(a,kind,channels)=>a?.kind===kind&&Number.isInteger(a.size)&&a.size>=4&&a.size<=32&&Array.isArray(a.values)&&a.values.length===a.size*a.size*channels&&a.values.every(v=>Number.isInteger(v)&&v>=0&&v<=255);
export function snapshotSurfaceMaps(normal,roughness){
 if(!mapValid(normal,"normal",3))throw Error("Choose a valid normal map from the existing asset library.");
 const sample=(a,channels)=>Array.from({length:16*channels},(_,i)=>{
  const cell=Math.floor(i/channels),x=cell%4,y=Math.floor(cell/4),channel=i%channels;
  let sum=0,n=0;for(let yy=Math.floor(y*a.size/4);yy<Math.floor((y+1)*a.size/4);yy++)for(let xx=Math.floor(x*a.size/4);xx<Math.floor((x+1)*a.size/4);xx++){sum+=a.values[(yy*a.size+xx)*channels+channel];n++;}
  return Math.round(sum/n);
 });
 const result={normal:sample(normal,3)};
 if(mapValid(roughness,"roughness",1))result.roughness=sample(roughness,1);
 return result;
}
export function normalizeSurfaceTexture(raw){
 if(!raw||typeof raw!=="object")return null;
 const size=raw.size===8?8:raw.size==null||raw.size===4?4:0,n=size*size,valid=(v,len)=>Array.isArray(v)&&v.length===len&&v.every(x=>Number.isInteger(x)&&x>=0&&x<=255);
 if(!size||!valid(raw.normal,n*3))return null;
 let procedural=null;if(raw.procedural!=null){try{if(size!==8||raw.procedural.version!==1||!valid(raw.height,n)||!valid(raw.roughness,n))return null;procedural=proceduralSpec(raw.procedural);}catch{return null;}}
 return {...(size===8?{size}:{}),normal:[...raw.normal],...(valid(raw.roughness,n)?{roughness:[...raw.roughness]}:{}),...(valid(raw.height,n)?{height:[...raw.height]}:{}),...(procedural?{procedural}:{}),strength:surfaceNumber(raw.strength,0,.65,.2),repeat:Math.round(surfaceNumber(raw.repeat,1,size===8?2:4,2))};
}
function temperaturePaint(k){
 return k<5600?surfaceMix("#fff6e7","#ffc27d",(5600-k)/3100):surfaceMix("#fff6e7","#aed5ff",(k-5600)/4400);
}

// Material Forge 0.37.2: optional directional optical paint, not a ray tracer.
export const COMPONENT_OPTICS=Object.freeze({polished:"Polished metal",brushed:"Brushed metal",ceramic:"Glazed ceramic",glass:"Glass / resin",iridescent:"Iridescent film",holographic:"Holographic foil"});
const OPTIC_ROOMS=Object.freeze({softbox:["#e8efff","#a5b3ca","#242c40","#101521","#d9e5f8"],horizon:["#ffe7c4","#8eb4d1","#30445e","#201a28","#d1a579"],neon:["#f4dfff","#d763ef","#352057","#141021","#35ded5"]});
export function componentOptics(raw){
 if(!raw||!Object.hasOwn(COMPONENT_OPTICS,raw.profile))return null;
 return {profile:raw.profile,environment:Object.hasOwn(OPTIC_ROOMS,raw.environment)?raw.environment:"softbox",reflection:surfaceNumber(raw.reflection,0,1,.75),direction:surfaceNumber(raw.direction,-180,180,0),phase:surfaceNumber(raw.phase,0,360,0),edge:surfaceNumber(raw.edge,0,1,.45),...(raw.form==="rounded"&&["polished","brushed","ceramic","glass"].includes(raw.profile)?{form:"rounded",ior:surfaceNumber(raw.ior,1,3,1.5),anisotropy:surfaceNumber(raw.anisotropy,0,.9,0)}:{})};
}
function spectralColor(position){
 const colors=["#9bdcff","#6d73ff","#d856ea","#ff8fb9","#ffe08a","#73e5b5","#9bdcff"];
 const t=((position%1+1)%1)*6,i=Math.min(5,Math.floor(t));return surfaceMix(colors[i],colors[i+1],t-i);
}
function componentOpticalPaint(s){
 if(s.optics.form==="rounded")return roundedOpticalPaint(s);
 const o=s.optics,room=OPTIC_ROOMS[o.environment],rig=s.rig,el=(rig?.elevation??40)*Math.PI/180;
 const power=s.intensity*o.reflection*(rig?unit(rig.key*(.55+.45*Math.sin(el))):1);
 const contrast=power*(rig?1/(1+rig.fill*.75):1),sharp=1-s.roughness;
 const t=(s.lightAngle-s.orientation+o.direction+(o.profile==="brushed"?90:0))*Math.PI/180,x=50*Math.cos(t),y=50*Math.sin(t);
 const axis=[50+x,50+y,50-x,50-y].map(v=>Number(v.toFixed(4))+"%");
 const alpha=1-s.translucency;
 const stop=(at,c,w=1,edge=0)=>({at:Number(at.toFixed(4)),color:surfaceMix(s.color,c,unit(w)),alpha:Number(unit(alpha+s.translucency*edge*power).toFixed(4))});
 const base=at=>stop(at,s.color,0);
 if(power<=0)return {axis,stops:[base(0),base(1)]};
 const warm=rig?temperaturePaint(rig.temperature):"#fff5eb",bright=surfaceMix(room[0],warm,.45),dark=room[3],mid=room[2],high=room[4],bounce=room[1];
 const spec=power*(.35+.65*sharp),depth=contrast*(.45+.55*s.relief),m=.32+.68*s.metallic;
 const edge=unit(power*(o.edge+(rig?.rim??0)*.22)),tint=c=>surfaceMix(c,s.color,.2+.32*(1-s.metallic)),band=.018+s.roughness*.105;
 let stops;
 switch(o.profile){
  case "polished":
   stops=[stop(0,tint(bright),edge,.6),stop(.17,tint(bounce),power*.60*m),stop(.43-band,tint(mid),depth*m),stop(.43,tint(dark),contrast*m),stop(.43+band,tint(bright),spec*m,.8),stop(.60,tint(high),power*.68*m),stop(.81,tint(mid),depth*.70*m),stop(1,tint(bright),edge,.6)];break;
  case "brushed":
   stops=[stop(0,tint(mid),depth*.55*m),stop(.12,tint(bounce),power*.44*m),stop(.23,tint(dark),contrast*.45*m),stop(.32,tint(high),spec*.65*m),stop(.40,tint(mid),depth*.5*m),stop(.48,tint(bright),spec*.82*m),stop(.56,tint(mid),depth*.58*m),stop(.65,tint(high),spec*.44*m),stop(.77,tint(dark),contrast*.65*m),stop(.9,tint(bounce),power*.48*m),stop(1,tint(bright),edge,.4)];break;
  case "ceramic": {
   const center=.27,width=.02+s.roughness*.13;
   stops=[stop(0,bright,edge*.7,.3),stop(.10,warm,depth*.28),stop(center-width,warm,depth*.35),stop(center,bright,spec*.85,.75),stop(center+width,s.color,0),stop(.56,mid,depth*.32),stop(.82,dark,depth*.48),stop(1,bright,edge*.62,.45)];break;
  }
  case "glass":
   stops=[stop(0,bright,edge,.9*o.edge),stop(.07,bright,spec*.82,.8),stop(.16,bounce,power*.24,.25),base(.32),stop(.56,dark,depth*.46,.12),base(.78),stop(.93,high,power*.38,.38),stop(1,bright,edge,.9*o.edge)];break;
  case "iridescent":
   stops=Array.from({length:9},(_,i)=>{const t=i/8,c=spectralColor(t*.76+o.phase/360);return stop(t,c,power*(.36+.44*sharp)*(i===0||i===8?.65+.35*o.edge:1),i===0||i===8?o.edge*.65:.24);});break;
  case "holographic":
   stops=Array.from({length:13},(_,i)=>{const t=i/12,peak=i%3===1,c=spectralColor(t*1.25+o.phase/360),reflected=peak?surfaceMix(c,bright,.55*sharp):surfaceMix(c,dark,.32*sharp);return stop(t,reflected,power*(peak?.38+.57*sharp:.20+.37*sharp),peak?.78:o.edge*.35);});break;
 }
 return {axis,stops};
}

// Component-scale manufacturing studies; source SVG remains uncoated.
export const FABRICATION_FAMILIES=Object.freeze({enamel:"Recessed enamel compartment",rubber:"Rounded rubber relief",vinyl:"Vinyl edge relief"});
export function fabricationSettings(raw={}){
 const family=Object.hasOwn(FABRICATION_FAMILIES,raw.family)?raw.family:"enamel";
 return {type:"fabricated",version:1,family,metalFinish:["nickel","silver","gold","copper"].includes(raw.metalFinish)?raw.metalFinish:"nickel",width:surfaceNumber(raw.width,.5,12,3),depth:surfaceNumber(raw.depth,0,1,.6),strength:surfaceNumber(raw.strength,0,1,.75),lightAngle:surfaceNumber(raw.lightAngle,0,360,315)};
}
export function fabricationGeometry(raw,bounds){
 const e=fabricationSettings(raw),span=Math.min(Number(bounds?.width),Number(bounds?.height));
 if(!(span>0&&Number.isFinite(span)))return null;
 const width=span*e.width/100,depth=e.depth,opacity=e.strength;
 const profiles={
  enamel:{shadow:2.8,edge:1.72,shine:.96,shadowAlpha:.65,edgeAlpha:.92,shineAlpha:.94},
  rubber:{shadow:3.25,edge:2.10,shine:.78,shadowAlpha:.38,edgeAlpha:.48,shineAlpha:.33},
  vinyl:{shadow:2.1,edge:1.25,shine:.55,shadowAlpha:.26,edgeAlpha:.80,shineAlpha:.64}
 };
 const p=profiles[e.family];
 return {width,shadowWidth:width*Math.max(p.edge,p.shadow*(.55+.45*depth)),edgeWidth:width*p.edge,shineWidth:width*p.shine,shadowOpacity:opacity*p.shadowAlpha*depth,edgeOpacity:opacity*p.edgeAlpha,shineOpacity:opacity*p.shineAlpha};
}
export function componentTextileSettings(raw={},analysis=null){
 const desired=["auto","satin","tatami","chenille","woven"].includes(raw.variant)?raw.variant:"auto",variant=desired==="auto"?analysis?.stitch==="satin"?"satin":"tatami":desired;
 const angle=raw.autoDirection&&Number.isFinite(analysis?.angle)?analysis.angle:raw.angle;
 return materialSettings({...raw,type:variant==="satin"?"satin":"tatami",textile:variant,angle,density:raw.density,curvature:raw.curvature,sheen:raw.sheen,lightAngle:raw.lightAngle});
}

// Portable component material recipes. No project IDs, SVG or external dependencies.
export const MATERIAL_RECIPE_LIMIT=32;
export const MATERIAL_RECIPE_BYTES=16000;
export function materialRecipe(name,effect){
 if(typeof name!=="string"||!name.trim()||name.trim().length>80||/[\u0000-\u001f\u007f]/.test(name))throw Error("Recipe name must contain 1–80 printable characters.");
 if(!effect||typeof effect!=="object"||Array.isArray(effect)||!["surface","fabricated","satin","tatami","binding","sticker","enamel"].includes(effect.type))throw Error("Unsupported component material recipe.");
 if(["surface","fabricated"].includes(effect.type)&&effect.version!=null&&effect.version!==1)throw Error("Unsupported material effect version.");
 if(effect.type==="surface"&&effect.texture!=null&&!normalizeSurfaceTexture(effect.texture))throw Error("Invalid captured surface map.");
 if(effect.type==="surface"&&effect.optics!=null&&!componentOptics(effect.optics))throw Error("Unsupported optical profile.");
 if(effect.type==="surface"&&effect.formDetail!=null&&(!normalizeFormDetail(effect.formDetail)||effect.formDetail.version!==1))throw Error("Unsupported contour material detail.");
 return {format:"inklith-material-recipe",version:1,name:name.trim(),effect:materialSettings(effect)};
}
export function parseMaterialRecipe(raw){
 if(!raw||raw.format!=="inklith-material-recipe"||raw.version!==1)throw Error("Unsupported material recipe file.");
 return materialRecipe(raw.name,raw.effect);
}
export function materialRecipeLibrary(raw){
 if(!Array.isArray(raw)||raw.length>MATERIAL_RECIPE_LIMIT)throw Error("Invalid local recipe library.");
 const recipes=raw.map(parseMaterialRecipe),names=new Set();
 for(const p of recipes){const key=p.name.toLowerCase();if(names.has(key))throw Error("Duplicate recipe name.");names.add(key);}
 return recipes;
}
export function upsertMaterialRecipe(library,raw,replace=false){
 const list=materialRecipeLibrary(library),p=parseMaterialRecipe(raw),i=list.findIndex(x=>x.name.toLowerCase()===p.name.toLowerCase());
 if(i>=0&&!replace)throw Error("A recipe with that name already exists.");
 if(i<0&&list.length>=MATERIAL_RECIPE_LIMIT)throw Error("Maximum 32 saved component recipes.");
 if(i>=0)list[i]=p;else list.push(p);return list;
}
export function builtinMaterialRecipes(){
 const rig={elevation:40,key:1,fill:.35,rim:.15,temperature:5600};
 const opt=(profile,environment="softbox",reflection=.8)=>({profile,environment,reflection,direction:0,phase:0,edge:.55});
 return [
 materialRecipe("Ivory / matte bone",{type:"surface",recipe:"matte",rig}),
 materialRecipe("Violet glazed porcelain",{type:"surface",recipe:"porcelain",rig,optics:opt("ceramic")}),
 materialRecipe("Warm polished gold",{type:"surface",recipe:"metal",rig,optics:opt("polished","horizon")}),
 materialRecipe("Brushed silver",{type:"surface",recipe:"metal",color:"#acb5c7",roughness:.35,rig,optics:opt("brushed")}),
 materialRecipe("Tinted blue glass",{type:"surface",recipe:"glass",rig,optics:opt("glass")}),
 materialRecipe("Cyan–violet holographic foil",{type:"surface",recipe:"custom",color:"#476bbd",roughness:.12,metallic:.65,translucency:.3,rig,optics:opt("holographic","neon")}),
 materialRecipe("Iridescent film",{type:"surface",recipe:"custom",color:"#9d8ac6",roughness:.24,metallic:.38,rig,optics:opt("iridescent")}),
 materialRecipe("Satin embroidery",{type:"satin",textile:"satin",angle:35,density:1.2,curvature:.75,sheen:.75,strength:.85}),
 materialRecipe("Woven embroidery",{type:"tatami",textile:"woven",angle:45,density:1.1,curvature:.55,sheen:.5,strength:.8}),
 materialRecipe("Enamel / gold partition",{type:"fabricated",family:"enamel",metalFinish:"gold",width:3,depth:.65,strength:.8}),
 materialRecipe("Matte molded rubber",{type:"fabricated",family:"rubber",width:4,depth:.65,strength:.8}),
 materialRecipe("Vinyl inner edge",{type:"fabricated",family:"vinyl",width:2,depth:.4,strength:.75})
 ];
}
