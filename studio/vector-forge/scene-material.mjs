// Local role-aware surface assignment. Existing artwork and protected effects are never mutated.
import {surfaceSettings} from "./core.mjs";
export const SCENE_MATERIALS=Object.freeze({
 matte:{recipe:"matte",roughness:.92,metallic:0,relief:.38},
 ceramic:{recipe:"porcelain",roughness:.20,metallic:0,relief:.62,optics:"ceramic"},
 metal:{recipe:"metal",roughness:.18,metallic:.91,relief:.72,optics:"polished"},
 glass:{recipe:"glass",roughness:.16,metallic:.08,relief:.50,optics:"glass"},
 rubber:{recipe:"rubber",roughness:.82,metallic:0,relief:.42}
});
const solid=v=>typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v);
export function planSceneMaterial(members,effects,options){
 if(!Array.isArray(members)||members.length<1||members.length>48||!effects||typeof effects!=="object"||Array.isArray(effects))throw Error("Choose 1–48 owned source regions.");
 const {material,strength,angle,replaceExisting=false,form='rounded',protectInk=false}=options||{};
 if(!Object.hasOwn(SCENE_MATERIALS,material)||!Number.isFinite(strength)||strength<=0||strength>1||!Number.isFinite(angle)||angle<0||angle>360||typeof replaceExisting!=="boolean"||!["rounded","directional","diffuse"].includes(form)||typeof protectInk!=="boolean")throw Error("Invalid artistic material settings.");
 const preset=SCENE_MATERIALS[material],next={...effects},seen=new Set(),rows=[];
 for(const m of members){
  if(!m||typeof m.id!=="string"||!/^vf-[\w-]{1,150}$/.test(m.id)||seen.has(m.id))throw Error("Invalid or duplicate scene region.");
  seen.add(m.id);
  let reason;
  if(!["base","plane"].includes(m.role))reason="protected role";
  else if(!m.eligible||!solid(m.color))reason="unsupported source";
  else if(protectInk&&[1,3,5].every(i=>parseInt(m.color.slice(i,i+2),16)<=42))reason="protected dark ink";
  else if(Object.hasOwn(effects,m.id)&&!replaceExisting)reason="existing effect";
  if(reason){rows.push({id:m.id,role:m.role||"unassigned",status:reason});continue;}
  const plane=m.role==="plane";
  // Plane contrast is intentionally lower and no repeated optical reflection ribbons are added.
  const raw={recipe:preset.recipe,color:m.color,roughness:plane?Math.max(.66,preset.roughness):preset.roughness,metallic:plane?preset.metallic*.35:preset.metallic,relief:plane?preset.relief*.32:preset.relief,translucency:0,lightAngle:angle,intensity:strength*(plane?.38:1),...(!plane&&preset.optics&&form!=="diffuse"?{optics:{profile:preset.optics,environment:"softbox",reflection:.65,edge:.25,...(form==="rounded"?{form:"rounded",ior:1.5}:{})}}:{})};
  next[m.id]=surfaceSettings(raw);rows.push({id:m.id,role:m.role,status:plane?"restrained plane":"base surface"});
 }
 return {effects:next,rows,changed:rows.filter(r=>["base surface","restrained plane"].includes(r.status)).length};
}
