// Semantic identity is embedded in native SVG; no parallel project format.
export const OBJECT_KINDS=Object.freeze(["character","anatomy","mask","armor","fabric","accessory","ornament","effect","background","other"]);
export const ART_ROLES=Object.freeze(["base","plane","shadow","occlusion","highlight","contour","detail","texture","other"]);
export const COMPONENT_ACTIONS=Object.freeze(["fill","stroke","gradient","ramp","material","clear_material"]);
export function validateComponentScope(ids){
 if(!Array.isArray(ids)||ids.length<1||ids.length>48||ids.some(id=>typeof id!=="string"||!/^vf-[\w-]{1,150}$/.test(id))||new Set(ids).size!==ids.length)throw Error("Invalid semantic component scope (1–48 unique regions).");
 return [...ids];
}
export function assertComponentOperations(operations,scope){
 const allowed=new Set(validateComponentScope(scope));
 if(!Array.isArray(operations)||operations.some(o=>!o||!allowed.has(o.target)||!COMPONENT_ACTIONS.includes(o.action)))throw Error("Proposal exceeds component scope or changes structural geometry.");
}
