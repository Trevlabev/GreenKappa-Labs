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
 ["Build editable 3D geometry","Construct artwork volumes, image regions, linked assemblies and native 3D motion","geometry","#procedural-geometry > summary"],
 ["Find ink swatches","Browse manufacturer references and your owned pigments","color","#pigment-inventory > summary"],
 ["Sample an ink chart","Capture local reference screen colors with explicit provenance","color","#pigment-chart-sampler > summary"],
 ["Suggest multi-swatch color match","Compare owned references against a target; digital only","color","#pigment-multiple-blend > summary"],
 ["Preview artwork on skin color","Digital compositing with selected skin display reference","color","#pigment-artwork-skin-preview"],
 ["Export pigment reference sheet","Printable selected pigments, blends and palette","color","#pigment-export-reference"],
 ["Convert image to editable 3D volumes","Discover transparent image regions, choose surfaces, review colors and build","geometry","#procedural-image-workflow"],
 ["Build 3D from selected artwork","Rounded or inflated linked parts from editable components","geometry","#procedural-assembly-inflated"],
 ["Animate editable 3D parts","Build linked assembly and author part pivot tracks","geometry","#procedural-geometry > summary"],
 ["Reopen saved 3D study","Resume exact local project geometry or dimensional animation","geometry","#geometry-project-studies"],
 ["Match owned ink","Pigment inventory and color comparison","color","#pigment-inventory > summary"],
 ["Sample client skin","Private reference image for Body Studio","body3d","#client-skin-reference > summary"],
 ["Compare skin and tattoo appearance","Render the same anatomical placement with artist-controlled skin and ink display settings","body3d","#native-appearance-open"],
 ["Place existing tattoo","Import isolated tattoo reference on anatomical surface","body3d","#native-uv-image"],
 ["Animate artwork from layers","Send editable artwork to Motion Assist","export","#open-motion-assist","animate"]
];
function revealWorkflow(panel,selector,intent){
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
 requestAnimationFrame(()=>{if(["#procedural-image-workflow","#procedural-assembly-inflated"].includes(selector)){const family=$("#procedural-geometry-family");if(family&&family.value!=="linked-assembly"){family.value="linked-assembly";family.dispatchEvent(new Event("change",{bubbles:true}));}}const target=$(selector);if(!target)return;
 for(let parent=target.parentElement;parent;parent=parent.parentElement)if(parent instanceof HTMLDetailsElement)parent.open=true;
 if(!visible(target)){focusWorkspace(tab);return;}target.scrollIntoView({block:"nearest"});target.focus({preventScroll:true});});
 });
}
if(entry&&dialog){
 const results=$("#studio-menu-results"),search=$("#studio-menu-search"),message=$("#studio-menu-message");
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
  return [["Workspaces",routes],["Workflow tools",workflows],["Project",project],["Panels in this workspace",tabs],["Controls in this panel",sections],["Other studio features",allFeatures]];
 };
 function refresh(){
  const terms=search.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);let count=0;
  const body=document.createDocumentFragment();
  for(const [title,items] of groups()){
   const matches=items.filter(x=>terms.every(t=>(x.title+" "+x.detail).toLocaleLowerCase().includes(t)));
   if(!matches.length)continue;
   const group=document.createElement("section"),heading=document.createElement("h3");heading.textContent=title;group.append(heading);
   const choices=document.createElement("ul");
   for(const item of matches){
    const row=document.createElement("li"),b=button(item.title,()=>{dialog.close();item.run();});b.className="studio-menu-choice";b.setAttribute("aria-label",item.title);
    if(item.current)b.setAttribute("aria-current","page");
    if(item.detail){const desc=document.createElement("small");desc.textContent=item.detail;desc.id="studio-menu-choice-"+count;b.setAttribute("aria-describedby",desc.id);b.append(desc);}
    row.append(b);choices.append(row);count++;
   }
   group.append(choices);body.append(group);
  }
  results.replaceChildren(body);message.textContent=count?(count===1?"1 destination":count+" destinations"):"No matches. Try a workspace name, like Color.";
 }
 entry.onclick=()=>{if(motionFiles)motionFiles.open=false;search.value="";refresh();dialog.showModal();search.focus();};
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
