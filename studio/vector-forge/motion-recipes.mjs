// Source-independent, single-target recipe contract. No embedded artwork, target IDs or code.
import {validateProgram,PROGRAM_LIMIT} from "./motion-language.mjs";
import {programEdit,programTarget} from "./motion-program.mjs";
import {validateMotionScene} from "./motion-scene.mjs";
export const RECIPE_FORMAT="inklith.motion-recipe",RECIPE_MAX_BYTES=100000;
const BASE=10000,check=(ok,msg)=>{if(!ok)throw Error(msg);};
const exact=(o,keys)=>o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const make=(effect,start,length,strength=50,personality="original",repeats=1)=>({effect,start,length,strength,direction:"right",repeats,personality});
export const RECIPES=Object.freeze([
 {id:"studio-ident",name:"Studio ident",blocks:[make("pop",0,2200,45,"snappy"),make("pulse",2200,5600,35,"organic",2),make("fade-out",7800,2200,50,"organic")]},
 {id:"living-illustration",name:"Living illustration · loop",blocks:[make("float",0,10000,35,"organic",2),make("pulse",0,10000,28,"organic",2)]},
 {id:"cinematic",name:"Cinematic reveal",blocks:[make("rise-in",0,2600,45,"organic"),make("sway",2600,4900,25,"organic"),make("zoom-out",7500,2500,35,"heavy")]},
 {id:"mechanical",name:"Mechanical signal",blocks:[make("slide-in",0,1800,55,"precise"),make("jitter",1800,5200,28,"precise",3),make("fade-out",8000,2000,50,"snappy")]},
 {id:"elastic-logo",name:"Elastic logo",blocks:[make("zoom-in",0,2200,55,"snappy"),make("elastic",2200,3000,50,"organic"),make("shimmer",5500,2500,35,"organic",2),make("fade-out",8000,2000,50,"organic")]},
 {id:"orbital",name:"Orbital ambience · loop",blocks:[make("orbit",0,10000,35,"organic",2),make("sway",0,10000,22,"organic",2)]}
].map(r=>Object.freeze({...r,blocks:Object.freeze(r.blocks.map(Object.freeze))})));
export function validateRecipe(raw){
 check(exact(raw,["format","version","name","blocks"])&&raw.format===RECIPE_FORMAT&&raw.version===1&&typeof raw.name==="string"&&raw.name.trim().length>0&&raw.name.length<=100&&Array.isArray(raw.blocks)&&raw.blocks.length>0&&raw.blocks.length<=PROGRAM_LIMIT,"Invalid motion recipe.");
 const blocks=raw.blocks.map((b,i)=>{
  const fields=["effect","start","length","strength","direction","repeats"];if(b&&Object.hasOwn(b,"personality"))fields.push("personality");
  check(exact(b,fields)&&Number.isInteger(b.start)&&Number.isInteger(b.length)&&b.start>=0&&b.length>=1&&b.start+b.length<=BASE,"Invalid recipe block timing or fields.");
  // Validate the same choices against the actual block contract. Scale the synthetic
  // duration to avoid imposing a minimum normalized fraction; actual clip validation follows.
  const normalized=validateProgram({version:1,blocks:[{id:"b"+i,target:"recipe",effect:b.effect,startMs:b.start*100,durationMs:b.length*100,strength:b.strength,direction:b.direction,repeats:b.repeats,...(b.personality?{personality:b.personality}:{})}]},{durationMs:BASE*100,objects:[{id:"recipe"}]}).blocks[0];
  return {effect:normalized.effect,start:b.start,length:b.length,strength:normalized.strength,direction:normalized.direction,repeats:normalized.repeats,...(normalized.personality?{personality:normalized.personality}:{})};
 });
 return {format:RECIPE_FORMAT,version:1,name:raw.name.trim(),blocks};
}
export function builtinRecipe(id){
 const r=RECIPES.find(r=>r.id===id);check(r,"Unknown recipe.");return validateRecipe({format:RECIPE_FORMAT,version:1,name:r.name,blocks:r.blocks});
}
export function captureRecipe(raw,target,name="Custom motion"){
 const s=validateMotionScene(raw),blocks=(s.program?.blocks||[]).filter(b=>b.target===target).map(b=>{const start=Math.round(b.startMs/s.durationMs*BASE);return {effect:b.effect,start,length:Math.round((b.startMs+b.durationMs)/s.durationMs*BASE)-start,strength:b.strength,direction:b.direction,repeats:b.repeats,...(b.personality?{personality:b.personality}:{})};});
 return validateRecipe({format:RECIPE_FORMAT,version:1,name,blocks});
}
export function applyRecipe(raw,recipe,target,{replaceBlocks=false,replaceManual=false}={}){
 const r=validateRecipe(recipe),resolved=programTarget(raw,target),s=resolved.scene,id=resolved.target,old=s.program?.blocks||[];
 check(replaceBlocks||!old.some(b=>b.target===id),"Replace existing motion blocks on this target first.");
 const keep=old.filter(b=>b.target!==id),used=new Set(keep.map(b=>b.id));let seq=0;
 const blocks=r.blocks.map(b=>{let blockId;do{blockId="recipe-"+(++seq);}while(used.has(blockId));used.add(blockId);
  const startMs=Math.round(b.start*s.durationMs/BASE),durationMs=Math.round((b.start+b.length)*s.durationMs/BASE)-startMs;
  return {id:blockId,target:id,effect:b.effect,startMs,durationMs,strength:b.strength,direction:b.direction,repeats:b.repeats,...(b.personality?{personality:b.personality}:{})};
 });
 return {scene:programEdit(s,keep.concat(blocks),{replace:replaceManual}),target:id};
}
