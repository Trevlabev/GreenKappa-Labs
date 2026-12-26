import {sampleSkinReference} from "./skin-reference.mjs";
export function installSkinReference({skinInput,getProjectId,canApply,diagnostics}){
 const host=document.createElement("details");host.className="inspector-module";host.id="client-skin-reference";
 host.innerHTML=`<summary>Client skin reference (local)</summary><p class="hint">Only choose a reference photograph with permission. Select a region that contains skin without ink, highlights or shadow. These are uncalibrated photographed screen colors, not measured pigmentation or healing predictions. Only the chosen swatch is saved with the placement.</p><label>Choose or capture a local photo<input id="skin-reference-file" type="file" accept="image/png,image/jpeg,image/webp"></label><div id="skin-reference-grid" role="group" aria-label="Reference samples, ordered from top-left to bottom-right"></div><button id="skin-reference-apply" type="button" class="primary" disabled>Apply selected reference color</button><button id="skin-reference-clear" type="button">Clear reference samples</button><p id="skin-reference-status" role="status" class="hint">No client photo loaded.</p>`;
 skinInput.closest("label").after(host);const $=id=>host.querySelector("#"+id);
 let selected=null,owner=null,epoch=0;
 const status=x=>{$("skin-reference-status").textContent=x;};
 function clear(){epoch++;selected=null;owner=null;$("skin-reference-grid").replaceChildren();$("skin-reference-apply").disabled=true;status("No client photo loaded.");}
 $("skin-reference-clear").onclick=clear;
 $("skin-reference-file").onchange=async()=>{
  const file=$("skin-reference-file").files?.[0];$("skin-reference-file").value="";if(!file)return;clear();
  const ticket=epoch,project=getProjectId();let bitmap,canvas,finished=false;const trace=diagnostics?.enabled("TRACE")?diagnostics.begin("body.skin-reference"):null;
  try{
   if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>12000000)throw Error("Choose PNG, JPEG or WebP under 12 MB.");
   bitmap=await createImageBitmap(file);if(!bitmap.width||!bitmap.height||bitmap.width*bitmap.height>24000000)throw Error("Photo exceeds the bounded 24-megapixel reference limit.");
   const scale=Math.min(1,256/Math.max(bitmap.width,bitmap.height));canvas=document.createElement("canvas");canvas.width=Math.max(3,Math.round(bitmap.width*scale));canvas.height=Math.max(3,Math.round(bitmap.height*scale));const ctx=canvas.getContext("2d",{willReadFrequently:true});ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
   const samples=sampleSkinReference(ctx.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height);
   if(ticket!==epoch||project!==getProjectId())return;
   owner=project;const grid=$("skin-reference-grid");grid.style.cssText="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px";grid.replaceChildren();
   samples.forEach((hex,i)=>{const b=document.createElement("button");b.type="button";b.disabled=!hex;b.textContent=hex||"No sample";b.style.cssText="min-width:0;min-height:44px;overflow-wrap:anywhere";if(hex)b.style.background=hex;b.style.color=hex&&parseInt(hex.slice(1,3),16)+parseInt(hex.slice(3,5),16)+parseInt(hex.slice(5,7),16)>360?"#111":"#fff";b.setAttribute("aria-label","Reference row "+(Math.floor(i/3)+1)+" column "+(i%3+1)+" "+(hex||"empty"));b.setAttribute("aria-pressed","false");
    b.onclick=()=>{if(owner!==getProjectId()){clear();status("Project changed; choose the reference again.");return;}selected=hex;for(const item of grid.children)item.setAttribute("aria-pressed",String(item===b));$("skin-reference-apply").disabled=false;status("Selected "+hex+" from the photo. Confirm to apply it.");};grid.append(b);});
   status("Nine spatial screen-color samples. Choose a suitable skin-only area.");if(trace){diagnostics.finish(trace,{status:"success",metrics:{eligibleCount:samples.filter(Boolean).length}});finished=true;}
  }catch(e){if(trace){diagnostics.finish(trace,{status:"rejected",code:"INVALID_INPUT"});finished=true;}if(ticket===epoch)status(e.message);}finally{if(trace&&!finished)diagnostics.finish(trace,{status:"cancelled",code:"CANCELLED"});bitmap?.close();if(canvas)canvas.width=canvas.height=1;}
 };
 $("skin-reference-apply").onclick=()=>{if(!selected||owner!==getProjectId()){clear();status("Project changed; choose the reference again.");return;}if(!canApply()){status("Open and wait for Body Studio to restore this project before applying.");return;}skinInput.value=selected;skinInput.dispatchEvent(new Event("input",{bubbles:true}));skinInput.dispatchEvent(new Event("change",{bubbles:true}));const applied=selected;clear();status("Applied "+applied+" to the anatomical screen-color preview. Reference photo was not retained.");};
 return {clear};
}
