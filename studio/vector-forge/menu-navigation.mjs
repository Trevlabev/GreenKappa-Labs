// Shared navigation behaviour for the illustration and Motion Studio interfaces.
const $=(selector,root=document)=>root.querySelector(selector);
const all=(selector,root=document)=>Array.from(root.querySelectorAll(selector));
const visible=el=>!!el?.getClientRects().length&&getComputedStyle(el).visibility!=="hidden";
const label=el=>el?.getAttribute("aria-label")||el?.textContent.trim()||"";
const button=(text,handler)=>{const b=document.createElement("button");b.type="button";b.textContent=text;b.onclick=handler;return b;};
const motion=!!$("#motion-workspaces");
const sectionNames={
 library:["Projects","Open, import or recover artwork."],studio:["Illustration","Draw, select and organize artwork."],
 color:["Color","Palettes and color adjustments."],materials:["Materials","Surface effects and assets."],
 ai:["Director","Create or review a proposal."],body:["Body Studio","Place artwork on anatomy or a photo."],
 production:["Production","Check size, print and export."],
 direct:["Quick motion","Choose artwork and a starting motion. Direct."],choreo:["Timeline","Edit tracks and timing. Choreograph."],
 perform:["Record a move","Record your drag and edit a route. Perform."],relationships:["Link layers","Set parent and follower relationships."],
 transform:["Transform","Adjust position, scale and rotation."],camera:["Camera","Frame the artwork and preview."],
 export:["Export","Render and deliver your animation."],advanced:["Advanced","Open detailed motion and keyframe controls."]
};
if(motion)for(const d of all("main aside details"))d.dataset.menuCollapse="";
const entry=$("#studio-menu-open");
const dialog=$("#studio-menu-dialog");
const motionFiles=$("#motion-file-menu");
if(motionFiles){
 const closeFiles=(restore=false)=>{
  if(!motionFiles.open)return;
  motionFiles.open=false;
  if(restore)$(":scope > summary",motionFiles)?.focus();
 };
 document.addEventListener("pointerdown",event=>{
  if(!motionFiles.contains(event.target))closeFiles();
 });
 motionFiles.addEventListener("click",event=>{
  if(event.target instanceof HTMLElement&&event.target.closest("button:not(:disabled)"))closeFiles(true);
 });
 $("#scene-file")?.addEventListener("change",()=>closeFiles(true));
}
// Keep dropdowns inside the visible screen even when toolbar placement/layout changes.
let alignFrame=0;
function alignOpenMenus(){
 cancelAnimationFrame(alignFrame);
 alignFrame=requestAnimationFrame(()=>{
  const viewport=window.visualViewport,left=(viewport?.offsetLeft||0)+8;
  const width=Math.min(viewport?.width||Infinity,document.documentElement.clientWidth);
  const right=Math.max(left,(viewport?.offsetLeft||0)+width-8);
  for(const pop of all(".experience-menu[open] > .experience-pop,#motion-file-menu[open] > .motion-file-panel")){
   if(!visible(pop))continue;
   pop.style.setProperty("--studio-menu-safe-width",Math.max(1,right-left)+"px");
   pop.style.setProperty("--studio-menu-shift","0px");
   const r=pop.getBoundingClientRect();
   const shift=r.left<left?left-r.left:r.right>right?right-r.right:0;
   pop.style.setProperty("--studio-menu-shift",Math.round(shift*100)/100+"px");
  }
 });
}
document.addEventListener("toggle",event=>{
 if(event.target instanceof HTMLElement&&event.target.matches(".experience-menu,#motion-file-menu"))alignOpenMenus();
},true);
window.addEventListener("resize",alignOpenMenus,{passive:true});
window.visualViewport?.addEventListener("resize",alignOpenMenus,{passive:true});
window.visualViewport?.addEventListener("scroll",alignOpenMenus,{passive:true});
function focusWorkspace(b){
 b.click();
 const panel=!motion&&$(`[data-panel="${CSS.escape(document.body.dataset.activePanel||"")}"]`);
 const heading=panel?all("h1,h2,h3",panel).find(visible):null;
 const target=heading||$("#studio-preview-anchor");
 if(target){target.setAttribute("tabindex","-1");target.focus();}
}
// Discover the existing workflow controls from any workspace, including a collapsed inspector.
const workflowTools=[
 ["Edit semantic objects","Select and edit logical artwork regions","layers","#logical-edit > summary"],
 ["Create structured artwork","Editable local contours and layout JSON","geometry","#structured-layout-json"],
 ["Compose editable artwork","Moth, amphora, Art Nouveau mask and orchid compositions","geometry","#creative-preview"],
 ["Add contour engraving","Editable hatching, curved stroke and stipple detail inside selected native fills","geometry","#contour-engraving > summary"],
 ["Create botanical ornament","Local editable botanical contours and semantic components","geometry","#ornament-preview"],
 ["Plan owned ink palette","Review a distinct inventory-aware palette","color","#pigment-plan-palette"],
 ["Archive complete studio project","Download artwork, anatomy and saved Motion and geometry","export","#export-studio-archive","archive"],
 ["Open 3D Studio","Create, refine, animate and reopen dimensional studies without changing artwork","geometry","#geometry-feature-guide"],
 ["Reimagine current design as 3D","Build a true spatial interpretation with editable primitive constructions","geometry","#geometry-reimagine-convert"],
 ["Convert current design to 3D","Generate an editable preview from the active design; original artwork is preserved","geometry","#geometry-quick-convert"],
 ["Build editable 3D geometry","Construct artwork volumes, image regions, linked assemblies and native 3D motion models","geometry","#procedural-geometry > summary"],
 ["Find ink swatches","Browse manufacturer references and your owned pigments","color","#pigment-inventory > summary"],
 ["Sample an ink chart","Capture local reference screen colors with explicit provenance","color","#pigment-chart-sampler > summary"],
 ["Suggest multi-swatch color match","Compare owned references against a target; digital color only, not physical mixing","color","#pigment-multiple-blend > summary"],
 ["Preview artwork on skin color","Digital compositing with selected skin display reference","color","#pigment-artwork-skin-preview"],
 ["Export pigment reference sheet","Printable selected pigments, blends and palette","color","#pigment-export-reference"],
 ["Prepare stencil and print","Actual-size print, native-resolution dark-ink mask, mirrored and tiled PDF","print","#print-kind"],
 ["New print-resolution canvas","Create named letter, A4, square or custom physical dimensions","project","#new-named-project"],
 ["Keep a project reference and notes","Explicitly retain a local reference preview and design notes in backups","project","#reference-keep"],
 ["Select and fill raster pixels","Geometric, freehand or matching-ink selection, additive and subtractive regions, connected fill","brush","#raster-select-pixels"],
 ["Tone & color on paint layer","Preview native brightness, contrast and saturation changes to the selected pixels or layer","layers","#layer-raster-tone"],
 ["Raster symmetry","Mirror or replicate native paint strokes in rotational sectors on the active layer","brush","#raster-symmetry"],
 ["Save personal brush instruments","Save reusable tip, grain and pressure dynamics","brush","#personal-brush-presets > summary"],
 ["Create a private custom brush tip","Use local artwork or an image as a 64-pixel stamp; no image retained","brush","#private-tip-author > summary"],
 ["Export tattoo production packet","Native stencil PDF, original color reference, digital ink plan and editable design","print","#print-packet"],
 ["Review stencil output on screen","Preview the actual artwork and mirror before print export","print","#print-review"],
 ["Export actual-size PNG","Transparent artwork at current physical dimensions with 300 PPI metadata","export","#export-print-png"],
 ["Convert image to editable 3D volumes","Discover transparent image regions, choose surfaces, review colors and build","geometry","#procedural-image-workflow"],
 ["Build 3D from selected artwork","Rounded or inflated linked parts from editable components","geometry","#procedural-assembly-inflated"],
 ["Animate editable 3D parts","Build linked assembly and author part pivot tracks","geometry","#procedural-geometry > summary"],
 ["Reopen saved 3D study","Resume exact local project geometry or dimensional animation","geometry","#geometry-project-studies"],
 ["Review artwork ink coverage","Measure the visible digital color share and compare owned or catalog references","color","#pigment-match-artwork"],
 ["Match a custom color","Choose a target and compare digital ink references","color","#pigment-custom-hex"],
 ["Match owned ink","Pigment inventory and color comparison","color","#pigment-inventory > summary"],
 ["Sample client skin","Private reference image for Body Studio","body3d","#client-skin-reference > summary"],
 ["Compare skin and tattoo appearance","Render the same anatomical placement or selected tattoo close-up with artist-controlled skin tones and ink display settings; not a healed prediction","body3d","#native-appearance-open"],
 ["Place existing tattoo","Import isolated tattoo reference on anatomical surface","body3d","#native-uv-image"],
 ["Animate artwork from layers","Send editable artwork to Motion Assist","export","#open-motion-assist","animate"]
];
function revealWorkflow(panel,selector,intent,guided=false){
 const tab=$('.tabs button[data-tab="'+panel+'"]');if(!tab)return;
 tab.click();
 requestAnimationFrame(()=>{
 if(matchMedia("(max-width:600px)").matches)$('#phone-sheet [data-sheet="controls"]')?.click();
 else if(matchMedia("(max-width:900px)").matches){if(document.body.classList.contains("mobile-controls-closed"))$("#mobile-controls")?.click();}
 else{
  if(document.body.classList.contains("focus"))$("#focus-mode")?.click();
  if(document.body.classList.contains("inspector-collapsed"))$("#inspector-toggle")?.click();
 }
 if(panel==="layers"&&document.body.classList.contains("experience"))$("#layer-view-switch [data-layer-view=objects]")?.click();
 if(intent&&document.body.classList.contains("experience"))$('[data-production-intent="'+intent+'"]')?.click();
 requestAnimationFrame(()=>{if(selector.startsWith("#procedural-image-")||selector==="#procedural-assembly-inflated"){const family=$("#procedural-geometry-family");if(family&&family.value!=="linked-assembly"){family.value="linked-assembly";family.dispatchEvent(new Event("change",{bubbles:true}));}}const target=$(selector);if(!target)return;
 for(let parent=target.parentElement;parent;parent=parent.parentElement)if(parent instanceof HTMLDetailsElement)parent.open=true;
 if(!visible(target)){const fallback=guided&&target.closest("label");if(fallback&&visible(fallback)){fallback.tabIndex=-1;fallback.scrollIntoView({block:"center"});fallback.focus({preventScroll:true});return;}focusWorkspace(tab);return;}target.scrollIntoView({block:guided?"center":"nearest"});target.focus({preventScroll:true});});
 });
}
// Artist-intent guides share the exact router and controls used by Find Tools.
// Each step navigates only; it never applies a change or sends a provider call.
const artistGuides=motion?[
 {id:"motion-2d",title:"Animate an illustration",note:"Choose a registered object and create a reversible 2D motion.",steps:[
 ["Choose artwork","Open a registered Illustration project or artwork ZIP; preserve the original masters.","#package-file",null],
 ["Set a keyframe","Choose an object, property and time, then set an explicit key.","#set-key","advanced"],
 ["Link parts","Choose follower and leader, then review the relationship.","#link-panel > summary","relationships"],
 ["Render animation","Preview motion, then export a supported GIF or video.","#export-video","export"]]},
 {id:"motion-3d",title:"Animate editable 3D parts",note:"Open a saved assembly, set keyframes and keep a separate variation.",steps:[
 ["Open a 3D study","Follow the numbered controls inside 3D motion studies: choose a study, edit keyframes, then save or export without leaving the editor.","#motion-geometry-library",null,"modal"]]},
 {id:"motion-rig",title:"Reuse an animation rig",note:"Transfer exact registered identities, pivots and tracks to compatible artwork.",steps:[
 ["Open rig controls","In Project files, open Reusable Motion rig and review the matching exact parts.","#motion-rig-menu > summary",null],
 ["Check source relationships","Review authored source-family relationships before applying.","#semantic-articulation > summary","relationships"],
 ["Save the motion scene","Save the scene with its Illustration project or export the editable source.","#save-project-motion",null]]}
]:[
 {id:"artwork",title:"Create editable artwork",note:"Start with a composition or draw your own; edit independent parts.",steps:[
 ["Choose a composition","Choose a subject, palette, direction and treatment, then review its editable preview.","#creative-preview","geometry"],
 ["Draw or trace artwork","Import an image and review a local trace; preserve the source until Apply.","#trace-source","trace"],
 ["Edit semantic objects","Select a named object, choose color or transform, preview the scoped change and Apply.","#logical-edit > summary","layers"]]},
 {id:"ink",title:"Plan ink and color",note:"Use owned swatches and catalog references to make reviewable digital choices.",steps:[
 ["Find owned ink","Browse, search or import your inventory and manufacturer references.","#pigment-inventory > summary","color"],
 ["Review artwork colors","Select Match artwork to see measured visible color coverage and nearest owned/catalog references.","#pigment-match-artwork","color"],
 ["Compare a custom color","Enter a target, review candidates, and explicitly apply only to the current selected fill.","#pigment-custom-hex","color"],
 ["Plan an owned palette","Review distinct owned matches, then apply deliberately. Digital estimates, not ink quantities.","#pigment-plan-palette","color"],
 ["Preview a skin reference","Choose a skin display color and coverage before transferring into Body Studio.","#pigment-artwork-skin-preview","color"]]},
 {id:"image-3d",title:"Turn an image into 3D",note:"Review isolated visible silhouettes, build editable volumes and refine depth.",steps:[
 ["Choose an isolated image","Use a transparent image or current artwork; background isolation is artist-controlled.","#procedural-image-workflow","geometry"],
 ["Discover and review parts","Choose whole connected silhouettes or color regions; inspect inclusion, names and hierarchy.","#procedural-image-discover","geometry"],
 ["Build reviewed volumes","Choose rounded or sculpted surface and depth, then Build. Unsupported contours are refused.","#procedural-image-build","geometry"],
 ["Refine the part","Change depth, offset, material and pivot after building. Original artwork is unchanged.","#geometry-edit-part","geometry"],
 ["Save the editable study","Save the study with this exact artwork revision. Export GLB if needed.","#geometry-save-project","geometry"]]},
 {id:"body",title:"Place and study a tattoo",note:"Place artwork, fit the anatomy and compare digital appearance without changing the tattoo.",steps:[
 ["Place current artwork","Choose a body region and Add current artwork; drag or resize the selected layer.","#native-uv-capture","body3d"],
 ["Revise selected tattoo","Update the selected tattoo with current artwork without losing its fitted placement.","#native-uv-revise","body3d"],
 ["Print selected tattoo packet","Selected flat artwork at its approximate projected size; calibrated stencil, color and ink reference.","#native-uv-print-packet","body3d"],
 ["Print matching editable source","Render a larger selected tattoo only when its exact captured editable artwork still matches.","#native-uv-print-source","body3d"],
 ["Add a separate existing tattoo","Import an isolated reference tattoo and lock its layer if needed.","#native-uv-image","body3d"],
 ["Articulate supported anatomy","Use the supported joint control. The actual UV placement stays attached.","#native-bend","body3d"],
 ["Compare skin and tattoo appearance","With visible placement selected, open comparisons and choose camera or close-up. These are digital display studies.","#native-appearance-open","body3d"],
 ["Export anatomical preview","Save the layout or export the actual preview PNG.","#native-uv-view-export","body3d"]]},
 {id:"motion",title:"Animate artwork and 3D",note:"Open Motion Studio with registered layers and existing native studies.",steps:[
 ["Open the current artwork in Motion","Use the direct handoff to recover the saved scene or build a registered one.","#open-motion-assist","export","animate"],
 ["Save 3D geometry first","Build a linked assembly and save its exact editable study, then open 3D motion studies in Motion Studio.","#geometry-save-project","geometry"],
 ["Reopen an existing geometry study","Select the original study or a saved motion variation for editing.","#geometry-project-studies","geometry"]]},
 {id:"save",title:"Save and deliver a project",note:"Preserve editable artwork and studio state together.",steps:[
 ["Export a complete Studio ZIP","Includes artwork, settings, Body and exact saved Motion/Geometry studies.","#export-studio-archive","export","archive"],
 ["Restore a saved project","Open a Studio ZIP as a new local project, not an overwrite.","#import-complete","project"],
 ["Prepare output formats","Choose editing, placement or production formats using the existing export panel.","#export-svg","export"]]}
];
function openGuideStep(step){
 const [, ,selector,panel,intent]=step;
 if(!motion){revealWorkflow(panel,selector,intent,true);return;}
 if(intent==="click"||intent==="modal"){$(selector)?.click();return;}
 if(panel)$('#motion-workspaces [data-workspace="'+panel+'"]')?.click();
 requestAnimationFrame(()=>{const target=$(selector);if(!target)return;for(let p=target.parentElement;p;p=p.parentElement)if(p instanceof HTMLDetailsElement)p.open=true;const focus=visible(target)?target:target.closest("label");if(!focus)return;if(focus!==target)focus.tabIndex=-1;focus.scrollIntoView({block:"center"});focus.focus({preventScroll:true});});
}
if(entry&&dialog){
 const results=$("#studio-menu-results"),search=$("#studio-menu-search"),message=$("#studio-menu-message");
 const guide=document.createElement("section");guide.id="studio-artist-guide";guide.setAttribute("aria-label","Guided creative workflows");
 const guideHeading=document.createElement("h3");guideHeading.textContent="Start with a creative goal";
 const guideIntro=document.createElement("p");guideIntro.className="hint";guideIntro.textContent="Choose a workflow for short, actionable steps. Every step opens the real control; nothing is applied automatically.";
 const cards=document.createElement("div");cards.id="studio-guide-cards";
 const steps=document.createElement("section");steps.id="studio-guide-steps";steps.hidden=true;
 guide.append(guideHeading,guideIntro,cards,steps);results.before(guide);
 const coach=document.createElement("section");coach.id="studio-guide-coach";coach.hidden=true;coach.setAttribute("aria-label","Current workflow guidance");
 const coachHead=document.createElement("div");coachHead.className="studio-coach-head";const coachTitle=document.createElement("strong");coachTitle.id="studio-guide-current";coachTitle.setAttribute("role","status");const dismiss=button("Exit guide",()=>{coach.hidden=true;activeGuide=null;});dismiss.id="studio-guide-exit";dismiss.setAttribute("aria-label","Exit guide");coachHead.append(coachTitle,dismiss);
 const coachNote=document.createElement("p");coachNote.className="hint";
 const coachActions=document.createElement("div");coachActions.className="studio-coach-actions";
 const previous=button("Previous",()=>showStep(activeGuide,index-1)),advance=button("Next step",()=>showStep(activeGuide,index+1)),overview=button("All steps",()=>{if(!activeGuide)return;search.value="";refresh();dialog.showModal();renderGuide(activeGuide.id);});
 previous.id="studio-guide-previous";advance.id="studio-guide-next";previous.setAttribute("aria-label","Previous step");advance.setAttribute("aria-label","Next step");overview.setAttribute("aria-label","All guide steps");coachActions.append(previous,advance,overview);coach.append(coachHead,coachNote,coachActions);
 const coachHost=motion?$("main aside"):$("#studio-inspector");coachHost?.prepend(coach);
 let activeGuide=null,index=0;
 function actionable(spec){return spec.steps.filter(([, ,selector])=>$(selector));}
 function showStep(spec,atIndex){
  if(!spec)return;const available=actionable(spec);if(atIndex<0||atIndex>=available.length)return;activeGuide=spec;index=atIndex;const step=available[index];if(step[4]==="modal"){coach.hidden=true;activeGuide=null;openGuideStep(step);return;}coach.hidden=false;coachTitle.textContent=(index+1)+" / "+available.length+" · "+step[0];coachNote.textContent=step[1];previous.disabled=index===0;advance.disabled=index===available.length-1;
  openGuideStep(step);
 }

 function renderGuide(id=null){
  cards.hidden=!!id;steps.hidden=!id;results.hidden=!!id;steps.replaceChildren();if(!id)return;
  const spec=artistGuides.find(g=>g.id===id);if(!spec)return;
  const back=button("All workflows",()=>{renderGuide();cards.querySelector("[data-guide='"+id+"']")?.focus();});back.className="studio-guide-back";
  const heading=document.createElement("h3");heading.textContent=spec.title;const description=document.createElement("p");description.className="hint";description.textContent=spec.note;
  const list=document.createElement("ol");list.className="studio-guide-list";
  for(const [stepIndex,step] of actionable(spec).entries()){const [title,detail]=step;const li=document.createElement("li"),b=button(title,()=>{dialog.close();showStep(spec,stepIndex);});b.className="studio-guide-step";b.setAttribute("aria-label",title);const small=document.createElement("small");small.textContent=detail;b.append(small);li.append(b);list.append(li);}
  steps.append(back,heading,description,list);back.focus({preventScroll:true});
 }
 for(const g of artistGuides){const b=button(g.title,()=>renderGuide(g.id));b.dataset.guide=g.id;b.className="studio-guide-card";const detail=document.createElement("small");detail.textContent=g.note;b.append(detail);cards.append(b);}
 const groups=()=> {
  const routeNav=motion?$("#motion-workspaces"):$(".workspaces");
  const routes=all("button[data-workspace]",routeNav).filter(b=>!b.disabled).map(b=>{
   const title=sectionNames[b.dataset.workspace]?.[0]??label(b);
   return {title,detail:sectionNames[b.dataset.workspace]?.[1]??"",current:b.getAttribute("aria-pressed")==="true",run(){focusWorkspace(b);}};
  });
  const rail=motion?$("main aside"):$("#studio-inspector");
  const tabs=motion?[]:all('.tabs button[data-tab]',rail).filter(visible).map(b=>({title:label(b),detail:"",current:b.getAttribute("aria-pressed")==="true",run(){focusWorkspace(b);}}));
  const sectionRoot=motion?rail:$(`[data-panel="${CSS.escape(document.body.dataset.activePanel||"")}"]`,rail);
  const sections=sectionRoot?all("details > summary",sectionRoot).filter(el=>visible(el)&&label(el)).map(el=>({
   title:label(el),detail:"In the current panel",run(){el.closest("details").open=true;el.focus();}
  })):[];
  const files=motion&&$("#motion-file-menu > summary");
  const project=files?[{title:"Project files",detail:"Open a motion scene to resume, or save a scene, PNG frame, or source ZIP.",run(){files.parentElement.open=true;files.focus();}},...($("#motion-geometry-library")?[{title:"3D motion studies",detail:"Open saved dimensional project animation, preview or export native GLB, PNG, GIF and video",run(){$("#motion-geometry-library").click();}}]:[])]:[];
  const workflows=motion?[["Reusable Motion rig","Review and apply registered layer pivots, tracks and relationships","#motion-rig-menu"],["Local motion diagnostics","Capture redacted playback and export issues","#motion-diagnostics-menu"]].filter(([, ,selector])=>$(selector)).map(([title,detail,selector])=>({title,detail,run(){files.parentElement.open=true;const d=$(selector);d.open=true;d.querySelector("summary").focus();d.scrollIntoView({block:"nearest"});}})).concat($("#semantic-articulation")?[{title:"Suggest authored articulation",detail:"Review relationships from Illustration semantic hierarchy",run(){$('#motion-workspaces [data-workspace="relationships"]').click();const link=$("#link-panel"),detail=$("#semantic-articulation");link.open=true;detail.open=true;detail.querySelector("summary").focus();detail.scrollIntoView({block:"nearest"});}}]:[]).concat([["Find semantic transform matches","Review exact region and complete object identities between registered artwork packages","#transform-correspondence-review"],["Export editable matched path frame","Export compatible native contour portions of the current transformation","#transform-vector-frame"]].filter(([, ,selector])=>$(selector)).map(([title,detail,selector])=>({title,detail,run(){$('#motion-workspaces [data-workspace="transform"]').click();const control=$(selector);control.scrollIntoView({block:"nearest"});control.focus({preventScroll:true});}}))):workflowTools.filter(([, ,panel,selector])=>$(selector)&&$('.tabs button[data-tab="'+panel+'"]')).map(([title,detail,panel,selector,intent])=>({title,detail,run(){revealWorkflow(panel,selector,intent);}}));
  // Search all authored inspector modules across inactive panels. Keep
  // the unfiltered menu compact; indexing opens existing controls only.
  const allFeatures=[];
  if(!motion&&search.value.trim())for(const panel of all(".inspector section[data-panel]",rail)){
   const key=panel.dataset.panel;if(key===document.body.dataset.activePanel)continue;
   const tab=$('.tabs button[data-tab="'+CSS.escape(key)+'"]');if(!tab)continue;
   for(const [i,summary] of all("details > summary",panel).entries()){
    const title=label(summary);if(!title||title.length>120)continue;
    let excluded=false;for(let p=summary;p&&p!==panel;p=p.parentElement)if(p.hidden){excluded=true;break;}if(excluded)continue;
    if(!summary.id)summary.id="studio-feature-index-"+key+"-"+i;
    const selector="#"+CSS.escape(summary.id);allFeatures.push({title:label(tab)+": "+title,detail:"Open this existing panel directly",run(){revealWorkflow(key,selector);}});
   }
  }
  return [["Guided workflows",artistGuides.map(g=>({title:g.title,detail:g.note+" · Step-by-step guide",guideId:g.id}))],["Workspaces",routes],["Workflow tools",workflows],["Project",project],["Panels in this workspace",tabs],["Controls in this panel",sections],["Other studio features",allFeatures]];
 };
 function refresh(){
  const terms=search.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);let count=0;
  guide.hidden=!!terms.length;if(!terms.length)renderGuide();else results.hidden=false;
  const body=document.createDocumentFragment();
  for(const [title,items] of groups()){
   if(!terms.length&&!["Workspaces","Controls in this panel"].includes(title))continue;
   const matches=items.filter(x=>terms.every(t=>(x.title+" "+x.detail).toLocaleLowerCase().includes(t)));
   if(!matches.length)continue;
   const group=document.createElement("section"),heading=document.createElement("h3");heading.textContent=title;group.append(heading);
   const choices=document.createElement("ul");
   for(const item of matches){
    const row=document.createElement("li"),b=button(item.title,()=>{if(item.guideId){search.value="";refresh();renderGuide(item.guideId);return;}dialog.close();item.run();});b.className="studio-menu-choice";b.setAttribute("aria-label",item.title);
    if(item.current)b.setAttribute("aria-current","page");
    if(item.detail){const desc=document.createElement("small");desc.textContent=item.detail;desc.id="studio-menu-choice-"+count;b.setAttribute("aria-describedby",desc.id);b.append(desc);}
    row.append(b);choices.append(row);count++;
   }
   group.append(choices);body.append(group);
  }
  results.replaceChildren(body);message.textContent=!terms.length?"Choose a guide below or type to search every tool.":count?(count===1?"1 destination":count+" destinations"):"No matches. Try a workspace name, like Color.";
 }
 entry.textContent="Tools & guides";entry.onclick=()=>{if(motionFiles)motionFiles.open=false;search.value="";refresh();dialog.showModal();search.focus();};
 search.oninput=refresh;
 $("#studio-menu-close").onclick=()=>dialog.close();
 dialog.addEventListener("close",()=>{if(!document.activeElement||document.activeElement===document.body||dialog.contains(document.activeElement))entry.focus();});
}

// Native disclosures preserve Tab and Enter. Escape only closes the nearest open disclosure containing focus.
document.addEventListener("keydown",event=>{
 if(event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey||event.repeat)return;
 const target=event.target;
 if(!(target instanceof HTMLElement))return;
 const modal=target.closest("dialog[open]");
 if(modal){
  if(modal===dialog&&event.key==="Escape"){event.preventDefault();event.stopImmediatePropagation();dialog.close();entry.focus();}
  return;
 }
 if(event.key==="Escape"){
  const details=target.closest("details[open]");
  if(details&&details.matches(".account-menu,.experience-menu,.inspector-module,.experience-layer-batch,[data-menu-collapse]")){
   // Modal/select widgets retain their normal Escape behaviour.
   if(target.matches("select,input[type=color],input[type=file]"))return;
   event.preventDefault();event.stopImmediatePropagation();details.open=false;$( ":scope > summary",details)?.focus();
  }
  return;
 }
 if(!["ArrowRight","ArrowLeft","Home","End"].includes(event.key)||!(target instanceof HTMLButtonElement))return;
 const group=target.closest(".workspaces,.tabs,#motion-workspaces,#experience-mode,#experience-home-tabs,#layer-view-switch");
 if(!group||(!motion&&target.parentElement!==group))return;
 const items=all(motion?"button[data-workspace]":":scope > button",group).filter(b=>!b.disabled&&visible(b)),i=items.indexOf(target);
 if(i<0||items.length<2)return;
 const reverse=getComputedStyle(group).direction==="rtl"?-1:1;
 const next=event.key==="Home"?0:event.key==="End"?items.length-1:(i+items.length+reverse*(event.key==="ArrowRight"?1:-1))%items.length;
 event.preventDefault();event.stopImmediatePropagation();items[next].focus();
},true);
