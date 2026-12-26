// Artist-controlled, local native material editing. Keeps source artwork,
// geometry, transforms, exact saved recipes and untouched colors independent.
const check=(v,m)=>{if(!v)throw RangeError(m)},rgb=v=>Array.isArray(v)&&v.length===3&&v.every(x=>Number.isFinite(x)&&x>=0&&x<=1);
const rgba=v=>Array.isArray(v)&&v.length===4&&rgb(v.slice(0,3))&&v[3]===1;
export function semanticMaterialState(part){
 const base=part?.sweep?part.material:part?.recipe?.material,field=part?.sweep?.vertexColors,accent=part?.recipe?.parameters?.edgeColor;
 check(rgba(base),"Invalid native material.");
 check(field===undefined||Array.isArray(field)&&field.length>0&&field.every(rgb),"Invalid native vertex material field.");
 check(accent===undefined||rgb(accent),"Invalid procedural accent.");
 return {kind:field?"field":accent?"accent":"solid",base:base.slice(0,3),accent:accent?.slice()??null,count:field?.length??0};
}
// Exact preservation unless the artist explicitly chooses a color change.
// Tint is a bounded RGB blend, not an estimate of physical pigment behavior.
// A 75% limit retains at least one quarter of source color differences.
export function editSemanticMaterial(part,{mode="preserve",color,accent,amount=40}={}){
 const state=semanticMaterialState(part),next=structuredClone(part),writeBase=v=>{if(next.sweep)next.material=[...v,1];else next.recipe.material=[...v,1]};
 check(["preserve","tint","solid"].includes(mode),"Invalid material edit mode.");
 check(color===undefined||rgb(color),"Choose a valid material color.");
 check(accent===undefined||rgb(accent),"Choose a valid accent color.");
 if(state.kind==="field"){
  check(accent===undefined,"Native source color field has no separate accent.");
  if(mode==="preserve"){check(color===undefined,"Choose an explicit tint or solid override before changing a source color field.");return next;}
  check(rgb(color),"Choose an explicit color.");
  if(mode==="solid"){delete next.sweep.vertexColors;writeBase(color);return next;}
  check(Number.isFinite(amount)&&amount>=0&&amount<=75,"Choose a tint from 0% to 75%.");
  if(amount===0)return next;
  const t=amount/100,blend=c=>c.map((x,i)=>Math.round((x*(1-t)+color[i]*t)*1e6)/1e6);
  next.sweep.vertexColors=next.sweep.vertexColors.map(blend);writeBase(blend(state.base));return next;
 }
 check(mode!=="tint","Tint requires an existing native color field.");
 if(state.kind==="accent"){
  if(mode==="solid"){check(rgb(color),"Choose a solid color.");writeBase(color);next.recipe.parameters.edgeColor=color.slice();return next;}
  if(color!==undefined)writeBase(color);
  if(accent!==undefined)next.recipe.parameters.edgeColor=accent.slice();
  return next;
 }
 check(accent===undefined,"This part has no procedural accent.");
 if(mode==="solid")check(rgb(color),"Choose a solid color.");
 if(color!==undefined)writeBase(color);
 return next;
}
