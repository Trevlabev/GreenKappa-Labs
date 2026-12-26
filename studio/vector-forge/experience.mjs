import {composeFlash} from "./creative-composer.mjs";
import {TATTOO_BRUSH_PRESETS} from "./brush.mjs";
// Canvas-first experience candidate. All edits use the existing Lite command handlers.
export const DESTINATIONS=Object.freeze([
 {id:"gallery",label:"Gallery",panel:"project"},
 {id:"illustrate",label:"Illustrate",panel:"layers"},
 {id:"tattoo",label:"Tattoo",panel:"body3d"},
 {id:"motion",label:"Motion",panel:"export"}
]);
// Public navigation hierarchy is independent of the established internal routes.
export const HOME_TABS=Object.freeze([
 {id:"projects",label:"Projects",panel:"project",panels:["project","shared"]},
 {id:"director",label:"Director",panel:"ai",panels:["ai"]},
 {id:"body",label:"Body Studio",panel:"body3d",panels:["body3d","placement"]},
 {id:"assets",label:"Assets",panel:"assets",panels:["assets"]}
]);
export function homeTabForPanel(panel){return HOME_TABS.find(tab=>tab.panels.includes(panel))?.id||null;}
export function primaryDestination(workspace,panel,intent="illustrate"){if(["project","shared","assets"].includes(panel))return "gallery";if(["body3d","placement","print","preflight"].includes(panel)||panel==="color"&&intent==="tattoo")return "tattoo";return "illustrate";}
// Motion uses the registered local artwork handoff; no second export engine.
export const TOOL_GROUPS=Object.freeze([
 {label:"Select & transform",items:[["Select","select-mode"],["Transform","move-mode"],["Edit nodes","nodes-mode"]]},
 {label:"Draw & paint",items:[["Draw outline","draw-mode"],["Textured brush","brush-mode"],["Erase brush strokes","erase-mode"],["Paint pixels","raster-paint-mode"],["Erase pixels","raster-erase-mode"],["Smudge pixels","raster-smudge-mode"],["Clone pixels","raster-clone-mode"],["Change stroke width","sculpt-mode"]]},
 {label:"Shapes & canvas",items:[["Add shape","add-shape"],["Pan canvas","pan-mode"]]}
]);
export const PANEL_GROUPS=Object.freeze([
 {label:"Edit artwork",items:[["Layers & objects","layers"],["Brush library","brush"],["Color","color"],["Materials","styles"],["Clean up linework","linework"],["Build shapes","geometry"],["Trace an image","trace"]]},
 {label:"Open & organize",items:[["Projects","project"],["Shared library","shared"],["Asset library","assets"]]},
 {label:"Explore & place",items:[["Creative Director","ai"],["Place on 3D body","body3d"],["Place on photo","placement"]]},
 {label:"Prepare & export",items:[["Export formats","export"],["Print size","print"],["Tattoo preflight","preflight"]]}
]);
export function currentDestination(workspace){
 return ({library:"gallery",studio:"illustrate",color:"illustrate",materials:"illustrate",ai:"director",body:"body",production:"export"})[workspace]||"illustrate";
}
// Shared source-control mappings: raster and textured paint use the same brush settings.
export const PAINT_FIELDS=Object.freeze({
 draw:["pen-width",null,"pen-color"],
 brush:["brush-size","brush-opacity","brush-color"],
 erase:["brush-size","brush-opacity",null],
 "raster-paint":["brush-size","brush-opacity","brush-color"],
 "raster-erase":["brush-size","brush-opacity",null]
});
export function hueFromPoint(dx,dy){
 if(!Number.isFinite(dx)||!Number.isFinite(dy)||Math.hypot(dx,dy)<1e-6)return null;
 return Math.min(359.99,((Math.atan2(dx,-dy)*180/Math.PI)%360+360)%360);
}
export function hexToHSV(hex){
 if(!/^#[0-9a-f]{6}$/i.test(hex))throw Error("Invalid ink color");
 const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255),max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;
 let h=0;if(d)h=max===r?(g-b)/d:max===g?(b-r)/d+2:(r-g)/d+4;
 return [((h*60)%360+360)%360,max?d/max:0,max];
}
export function hsvToHex(h,s,v){
 if(![h,s,v].every(Number.isFinite))throw Error("Invalid ink coordinates");
 h=((h%360)+360)%360;s=Math.max(0,Math.min(1,s));v=Math.max(0,Math.min(1,v));
 const c=v*s,x=c*(1-Math.abs(h/60%2-1)),m=v-c;
 const rgb=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];
 return "#"+rgb.map(n=>Math.round((n+m)*255).toString(16).padStart(2,"0")).join("");
}
// Categories describe installed brush-tip names, not simulated media capabilities.
export function brushLibraryCategory(name){
 const n=String(name).toLowerCase();
 if(n.startsWith("my tip ·"))return "My tips";
 if(/stippl|tattoo|dotwork|whip|pepper shading/.test(n))return "Tattoo & stipple";
 if(/airbrush|wash|soft pigment|watercolor/.test(n))return "Soft paint";
 if(/bristle|gouache|oil|paint|pigment/.test(n))return "Painting";
 if(/graphite|pencil|sketch|charcoal|chalk/.test(n))return "Sketching";
 if(/calligraph|ink|pen|liner|nib|marker|fine line|structural black|technical/.test(n))return "Inking";
 if(/grain|textur|scatter|fabric|surface/.test(n))return "Texture";
 return "Other tips";
}
export function clampInkPanel(x,y,w,h,vw,vh){
 const clamp=(n,max)=>Math.max(8,Math.min(Number.isFinite(n)?n:8,Math.max(8,max-8)));
 return {x:clamp(x,vw-w),y:clamp(y,vh-h)};
}
export const QUICK_ACTIONS=Object.freeze([
 {id:"select",label:"Select",kind:"tool",target:"select-mode"},
 {id:"draw",label:"Draw",kind:"tool",target:"draw-mode"},
 {id:"brush",label:"Brush",kind:"tool",target:"brush-mode"},
 {id:"erase",label:"Eraser",kind:"tool",target:"erase-mode"},
 {id:"brush-erase-toggle",label:"Switch brush / eraser",kind:"paint-toggle",target:"brush-mode"},
 {id:"pick-ink",label:"Pick canvas ink",kind:"ink",target:"pick"},
 {id:"fill-ink",label:"Fill with ink",kind:"ink",target:"fill"},
 {id:"layer-alpha",label:"Toggle alpha lock",kind:"raster",target:"layer-raster-alpha-lock"},
 {id:"layer-pixels",label:"Select painted pixels",kind:"raster",target:"layer-raster-select-alpha"},
 {id:"transform",label:"Transform",kind:"tool",target:"move-mode"},
 {id:"nodes",label:"Edit nodes",kind:"tool",target:"nodes-mode"},
 {id:"shape",label:"Add shape",kind:"tool",target:"add-shape"},
 {id:"navigate",label:"Pan canvas",kind:"tool",target:"pan-mode"},
 {id:"layers",label:"Layers",kind:"panel",target:"layers"},
 {id:"color",label:"Color",kind:"panel",target:"color"},
 {id:"materials",label:"Materials",kind:"panel",target:"styles"},
 {id:"duplicate",label:"Duplicate selection",kind:"selection",target:"duplicate"},
 {id:"fit",label:"Fit canvas",kind:"command",target:"fit"},
 {id:"undo",label:"Undo",kind:"command",target:"undo"},
 {id:"redo",label:"Redo",kind:"command",target:"redo"},
 {id:"save",label:"Save local",kind:"command",target:"save"}
]);
export const DEFAULT_QUICK_ACTIONS=Object.freeze(["select","draw","brush","transform","layers","fit"]);
export function normalizeQuickActions(saved){
 const valid=new Set(QUICK_ACTIONS.map(a=>a.id));
 return DEFAULT_QUICK_ACTIONS.map((fallback,i)=>Array.isArray(saved)&&valid.has(saved[i])?saved[i]:fallback);
}
export const DIRECTOR_INTENT=Object.freeze({
 create:{title:"Create a new design",hint:"Describe a subject, composition and visual direction. Existing artwork is optional."},
 edit:{title:"Revise this artwork",hint:"Describe what should change and what should remain. Current artwork is included."},
 reconstruct:{title:"Rebuild this artwork",hint:"Describe the intended editable reconstruction. Current artwork is included."},
 critique:{title:"Critique this artwork",hint:"Ask for a focused artistic assessment. Current artwork is included."}
});
export function directorInputs({task,canvas=false,reference=false,referenceLoaded=false,portfolio=false,imageNative=false}){
 return {canvas:task!=="create"||canvas,reference:reference&&referenceLoaded,portfolio:portfolio&&!imageNative};
}
export const BODY_TOOLS=Object.freeze({
 camera:[["Orbit","native-mode-orbit"],["Pan","native-mode-pan"],["Front","native-uv-front"],["Back","native-uv-back"],["Left","native-uv-left"],["Right","native-uv-right"],["Zoom out","native-zoom-out"],["Zoom in","native-zoom-in"],["Fit region","native-camera-reset"]],
 tattoo:[["Move","native-mode-move"],["Resize","native-mode-stretch"],["Rotate","native-mode-rotate"],["Warp","native-mode-warp"]]
});
export const PRODUCTION_INTENTS=Object.freeze([
 {id:"share",label:"Share artwork",description:"Flat images or vector artwork for clients and digital use.",formats:["export-png","export-transparent","export-print-png","export-svg"]},
 {id:"edit",label:"Continue editing",description:"Editable SVG, artwork JSON and layered Photoshop documents.",formats:["export-psd","export-project"]},
 {id:"tattoo",label:"Prepare a tattoo",description:"Physical size, linework, print PDF and sampled preflight.",formats:[]},
 {id:"present",label:"Present placement",description:"Anatomical previews or private photo mockups.",formats:[]},
 {id:"archive",label:"Archive project",description:"Portable artwork, anatomy, settings and saved Motion/Geometry backup.",formats:["export-complete","export-studio-archive"]},
 {id:"animate",label:"Animate artwork",description:"Make artwork move in Motion Assist, or export a registered motion package.",formats:["export-motion"]}
]);
const pref="inklith.experience.preview.v1";
// Visual choices are projections of existing controls and local composition plans.
// Changing a choice does not mutate artwork; the normal preview/apply command remains authoritative.
export function installVisualComposition(doc){
 const get=id=>doc.getElementById(id),subject=get("creative-subject"),palette=get("creative-palette"),finish=get("creative-finish"),light=get("creative-light");
 if(!subject||!palette||!finish||!light)return;
 const make=(tag,cls,text)=>{const el=doc.createElement(tag);if(cls)el.className=cls;if(text)el.textContent=text;return el;};
 const choices=[];
 function choose(control,option,host,visual){
  const b=make("button","ik-visual-choice");b.type="button";b.dataset.value=option.value;
  if(visual)b.append(visual);b.append(make("span","",option.textContent));
  b.onclick=()=>{control.value=option.value;control.dispatchEvent(new Event("input",{bubbles:true}));control.dispatchEvent(new Event("change",{bubbles:true}));sync();};
  host.append(b);choices.push([control,b]);
 }
 function group(control,klass,visual){
  const host=make("div","ik-visual-choices "+klass);
  host.setAttribute("role","group");host.setAttribute("aria-label",control.closest("label")?.firstChild?.textContent.trim()||control.id);
  control.closest("label").after(host);
  for(const option of control.options)choose(control,option,host,visual?.(option));
  return host;
 }
 function thumbnail(plan){
  const c=make("canvas","ik-composition-thumb");c.width=c.height=96;c.setAttribute("aria-hidden","true");
  const ctx=c.getContext("2d");if(!ctx)return c;
  ctx.fillStyle="#f3efe8";ctx.fillRect(0,0,96,96);ctx.scale(96/plan.width,96/plan.height);
  for(const e of plan.elements){
   let shape;if(e.type==="path")shape=new Path2D(e.d);else{shape=new Path2D();shape.ellipse(e.x+e.w/2,e.y+e.h/2,e.w/2,e.h/2,0,0,Math.PI*2);}
   ctx.fillStyle=e.fill;ctx.fill(shape);if(e.strokeWidth){ctx.strokeStyle=e.stroke;ctx.lineWidth=e.strokeWidth;ctx.stroke(shape);}
  }return c;
 }
 group(subject,"ik-subject-choices",o=>thumbnail(composeFlash({subject:o.value})));
 group(palette,"ik-palette-choices",o=>{
  const row=make("span","ik-palette-strip");row.setAttribute("aria-hidden","true");
  const colors=[...new Set(composeFlash({palette:o.value}).elements.map(e=>e.fill))];
  for(const color of colors){const chip=make("span");chip.style.backgroundColor=color;row.append(chip);}return row;
 });
 group(finish,"ik-treatment-choices",o=>{
  const chip=make("span","ik-treatment-sample");chip.dataset.treatment=o.value;chip.setAttribute("aria-hidden","true");return chip;
 });
 const indicator=make("output","ik-light-value");light.after(indicator);
 const dial=make("div","ik-light-dial");dial.setAttribute("role","group");dial.setAttribute("aria-label","Light source direction");light.closest("label").after(dial);
 const directions=[["↖","upper left",45],["↑","top",90],["↗","upper right",135],["←","left",0],null,["→","right",180],["↙","lower left",-45],["↓","bottom",-90],["↘","lower right",-135]];
 const sample=make("span","ik-light-preview");sample.setAttribute("aria-hidden","true");
 const directionButtons=[];
 for(const d of directions){
  if(!d){dial.append(sample);continue;}
  const [glyph,name,angle]=d,b=make("button","ik-light-direction",glyph);b.type="button";b.title="Light from "+name;b.setAttribute("aria-label",b.title);
  b.onclick=()=>{light.value=String(angle);light.dispatchEvent(new Event("input",{bubbles:true}));light.dispatchEvent(new Event("change",{bubbles:true}));};dial.append(b);directionButtons.push([angle,b]);
 }
 function sync(){
  for(const [control,b] of choices){b.setAttribute("aria-pressed",String(control.value===b.dataset.value));b.disabled=control.disabled;}
  indicator.value=light.value+"°";const angle=Number(light.value);
  sample.style.background="linear-gradient("+(angle+90)+"deg,#f3e2bc,#b25b55 52%,#25212c)";
  for(const [a,b] of directionButtons){b.setAttribute("aria-pressed",String(a===angle||a===180&&angle===-180));b.disabled=light.disabled;}
  dial.hidden=finish.value!=="directional";
 }
 for(const input of [subject,palette,finish,light])for(const event of ["input","change"])input.addEventListener(event,sync);
 sync();
}
export function installExperience(doc=document){
 const $=id=>doc.getElementById(id),body=doc.body,legacy=doc.querySelector(".workspaces"),account=doc.querySelector(".account-pop");
 if(!legacy||!account||$("experience-bar"))return;
 const make=(tag,cls,text)=>{const el=doc.createElement(tag);if(cls)el.className=cls;if(text)el.textContent=text;return el;};
 const button=(label,fn,cls="")=>{const el=make("button",cls,label);el.type="button";el.addEventListener("click",fn);return el;};
 const bar=make("nav","experience-bar");bar.id="experience-bar";bar.setAttribute("aria-label","Canvas-first studio");
 const menus=[];let openMenu=null,layerPinned=false,lastPaintInk="pen-color";
 function layersVisible(){return body.dataset.activePanel==="layers"&&!body.classList.contains("focus")&&(phone()?body.dataset.phoneSheet!=="canvas":compact()?!body.classList.contains("mobile-controls-closed"):!body.classList.contains("inspector-collapsed"));}
 function rasterFocused(){return !!$("object-list")?.querySelector('.object-row[data-layer-type="raster"][aria-pressed="true"]');}
 const closeMenus=(restore=false)=>{const prior=openMenu;for(const m of menus)m.open=false;openMenu=null;if(restore)prior?.querySelector("summary")?.focus();};
 function menu(id,label,parent=bar){
  const d=make("details","experience-menu");d.id=id;
  const s=make("summary","",label);const content=make("div","experience-pop");d.append(s,content);parent.append(d);menus.push(d);
  d.addEventListener("toggle",()=>{if(d.open){for(const other of menus)if(other!==d)other.open=false;openMenu=d;}else if(openMenu===d)openMenu=null;});
  return {d,s,content};
 }
 const phone=()=>matchMedia("(max-width:600px)").matches,compact=()=>matchMedia("(max-width:900px)").matches;
 function inspector(show,full=false){
  if(phone()){doc.querySelector('#phone-sheet [data-sheet="'+(show?(full||matchMedia("(max-width:360px), (max-height:520px)").matches?"controls":"split"):"canvas")+'"]')?.click();return;}
  if(compact()){if(body.classList.contains("mobile-controls-closed")===show)$("mobile-controls")?.click();return;}
  if(body.classList.contains("focus"))$("focus-mode")?.click();
  if(body.classList.contains("inspector-collapsed")===show)$("inspector-toggle")?.click();
 }
 function route(panel,show=true,full=false){
  closeMenus();const tab=doc.querySelector('.tabs button[data-tab="'+panel+'"]');
  if(!tab)return;tab.click();inspector(show,full);
 }
 function invoke(id){
  const source=$(id);if(!source||source.disabled)return false;source.click();return true;
 }
 function tool(id){
  closeMenus();
  if(body.dataset.activeWorkspace!=="studio")route("layers",false);
  const keepLayers=layerPinned&&layersVisible(),paint=["draw-mode","brush-mode","erase-mode","raster-paint-mode","raster-erase-mode"].includes(id);
  if(paint&&body.classList.contains("experience")&&body.dataset.activeWorkspace==="studio"&&!$(id)?.disabled){
   // Direct toolbar commands do not navigate to the advanced brush inspector.
   doc.dispatchEvent(new CustomEvent("inklith-canvas-paint-tool",{detail:id.slice(0,-5)}));
   if(!keepLayers)inspector(false);
  }else if(invoke(id)&&!keepLayers)inspector(false);
 }
 // Native full screen is an explicit user action; the existing distraction-free
 // canvas remains the in-page fallback, not a second document or editing mode.
 let fallbackFullscreen=false,fullscreenPending=false,fullscreenMenuAction;
 const fullscreenButton=button("",toggleFullscreen,"experience-fullscreen");fullscreenButton.id="studio-fullscreen";
 const fullscreenIcon=doc.createElementNS("http://www.w3.org/2000/svg","svg");fullscreenIcon.setAttribute("viewBox","0 0 24 24");fullscreenIcon.setAttribute("class","ui-icon");fullscreenIcon.setAttribute("aria-hidden","true");
 const fullscreenPath=doc.createElementNS("http://www.w3.org/2000/svg","path");for(const [key,value] of Object.entries({fill:"none",stroke:"currentColor","stroke-width":"1.65","stroke-linecap":"round","stroke-linejoin":"round"}))fullscreenPath.setAttribute(key,value);
 fullscreenIcon.append(fullscreenPath);const fullscreenText=make("span","fullscreen-label");fullscreenButton.append(fullscreenIcon,fullscreenText);
 const fullscreenStatus=make("span","fullscreen-status");fullscreenStatus.setAttribute("role","status");fullscreenStatus.setAttribute("aria-live","polite");fullscreenStatus.id="fullscreen-status";
 const focusExit=button("Show tools",()=>setDistractionFree(false),"experience-focus-exit");focusExit.id="experience-focus-exit";focusExit.hidden=true;doc.querySelector(".workspace").append(focusExit);
 function syncFullscreen(){
  const active=doc.fullscreenElement===doc.documentElement||fallbackFullscreen;
  const label=active?"Exit full screen":"Enter full screen";
  fullscreenButton.setAttribute("aria-label",label);fullscreenButton.title=label;fullscreenButton.setAttribute("aria-pressed",String(active));fullscreenText.textContent=active?"Exit full screen":"Full screen";
  if(fullscreenMenuAction){fullscreenMenuAction.textContent=label;fullscreenMenuAction.setAttribute("aria-pressed",String(active));}
  fullscreenPath.setAttribute("d",active?"M3 9h6V3M21 9h-6V3M21 15h-6v6M3 15h6v6":"M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6");
  focusExit.textContent=fallbackFullscreen?"Exit full screen":"Show tools";
 }
 function canFocusCanvas(){return body.classList.contains("experience")&&body.dataset.activeWorkspace==="studio"&&!body.classList.contains("task-workspace");}
 function setDistractionFree(on){
  if(on&&!canFocusCanvas())return;
  const restoringFullScreen=!on&&fallbackFullscreen;
  closeMenus();if(on&&!fallbackFullscreen)inspector(false);if(!on)fallbackFullscreen=false;
  body.classList.toggle("experience-distraction-free",on);body.classList.toggle("studio-fullscreen-fallback",on&&fallbackFullscreen);focusExit.hidden=!on;syncFullscreen();
  if(on)focusExit.focus({preventScroll:true});else if(restoringFullScreen)fullscreenButton.focus({preventScroll:true});else if(body.classList.contains("experience"))view.s.focus({preventScroll:true});
  window.dispatchEvent(new Event("resize"));
 }
 async function toggleFullscreen(){
  if(fullscreenPending)return;
  closeMenus();fullscreenStatus.textContent="";
  if(fallbackFullscreen){setDistractionFree(false);return;}
  if(doc.fullscreenElement===doc.documentElement){
   fullscreenPending=true;try{await doc.exitFullscreen();}catch{fullscreenStatus.textContent="Use your browser’s full screen exit control.";}finally{fullscreenPending=false;syncFullscreen();}return;
  }
  if(doc.fullscreenElement){fullscreenStatus.textContent="Exit the current full screen view first.";return;}
  fullscreenPending=true;
  try{
   if(doc.fullscreenEnabled&&typeof doc.documentElement.requestFullscreen==="function"){
    try{await doc.documentElement.requestFullscreen();if(doc.fullscreenElement===doc.documentElement)return;}catch{/* Browser or embedding denied the request. */}
   }
   if(canFocusCanvas()){
    fallbackFullscreen=true;setDistractionFree(true);fullscreenStatus.textContent="Expanded canvas. Browser controls may remain visible on this device.";
   }else{
    fullscreenStatus.textContent="Full screen is unavailable in this browser. Open Illustration to expand the canvas.";
    const status=$("status");if(status)status.textContent=fullscreenStatus.textContent;
   }
  }finally{fullscreenPending=false;syncFullscreen();}
 }
 doc.addEventListener("fullscreenchange",()=>{syncFullscreen();window.dispatchEvent(new Event("resize"));});
 syncFullscreen();
 doc.addEventListener("inklith-experience-focus",()=>setDistractionFree(!body.classList.contains("experience-distraction-free")));
 // Primary destinations are always one tap away; no extra menu or document state.
 const modes=make("div","experience-primary-nav");modes.id="experience-mode";modes.setAttribute("role","group");modes.setAttribute("aria-label","Primary workspaces");
 for(const dest of DESTINATIONS){
  const b=button(dest.label,()=>{if(dest.id==="motion"){closeMenus();invoke("open-motion-assist");return;}body.dataset.creativeIntent=dest.id;if(body.dataset.activePanel===dest.panel){closeMenus();return;}route(dest.panel,false,false);},"experience-direct");
  b.dataset.destination=dest.id;b.setAttribute("aria-current","false");modes.append(b);
 }
 bar.append(modes);
 const homeNav=make("div","experience-home-tabs");homeNav.id="experience-home-tabs";homeNav.hidden=true;homeNav.setAttribute("role","group");homeNav.setAttribute("aria-label","Home workspaces");
 const homeButtons=new Map();
 for(const tab of HOME_TABS){const b=button(tab.label,()=>route(tab.panel,tab.id==="director",tab.id==="director"));b.dataset.homeTab=tab.id;b.setAttribute("aria-pressed","false");homeButtons.set(tab.id,b);homeNav.append(b);}
 function syncHomeNavigation(){
  const enabled=body.classList.contains("experience"),tab=enabled?homeTabForPanel(body.dataset.activePanel):null;
  homeNav.hidden=true;bar.classList.toggle("experience-home-bar",tab==="projects"||tab==="assets");bar.classList.toggle("experience-home-projects",tab==="projects"||tab==="assets");
  for(const [id,b] of homeButtons){b.setAttribute("aria-pressed",String(id===tab));b.setAttribute("aria-current",id===tab?"page":"false");}
 }
 // Persistent high-value destinations, rather than nested technical menus.
 // A direct click opens the canonical panel and reveals the workflow controls.
 function revealStudioFeature(panel,id,prepare=null){
  route(panel,true,true);requestAnimationFrame(()=>{if(prepare)prepare();const target=$(id);if(!target)return;for(let parent=target;parent;parent=parent.parentElement)if(parent instanceof HTMLDetailsElement)parent.open=true;const focus=target instanceof HTMLDetailsElement?target.querySelector(":scope > summary"):target;focus?.scrollIntoView({block:"nearest"});focus?.focus({preventScroll:true});});
 }
 function revealInkLibrary(){revealStudioFeature("color","pigment-inventory");}
 function reveal3DTools(){revealStudioFeature("geometry","geometry-feature-guide");}




 const studioDestinations=make("nav","experience-studio-destinations");studioDestinations.id="experience-studio-destinations";studioDestinations.setAttribute("aria-label","Creative studio destinations");
 const destinationButtons=[
  ["ink","Ink & color","Ink inventory, artwork matching and digital palettes",revealInkLibrary],
  ["geometry","3D Studio","Open dimensional creation, editing and saved studies",reveal3DTools],
  ["motion","Motion Studio","Open registered artwork and saved 3D studies in Motion Studio",()=>{closeMenus();invoke("open-motion-assist");}],
  ["body","Body Studio","Place artwork on anatomy or a photo",()=>route("body3d",true)]
 ].map(([id,label,description,run])=>{const b=button(label,run,"experience-studio-destination");b.id="experience-destination-"+id;b.title=description;b.setAttribute("aria-label",label);b.dataset.studioDestination=id;const hint=make("small","experience-destination-hint",({ink:"Match and plan pigments","design-3d":"Create editable preview",geometry:"Images, shapes and volumes",motion:"Animate layers and 3D",body:"Place and preview tattoos"})[id]);hint.setAttribute("aria-hidden","true");b.append(hint);studioDestinations.append(b);return {id,b};});
 function syncStudioDestinations(){const panel=body.dataset.activePanel,active=panel==="color"?"ink":panel==="geometry"?"geometry":["body3d","placement"].includes(panel)?"body":null;for(const {id,b} of destinationButtons){b.setAttribute("aria-current",String(id===active));if(id==="motion")b.disabled=!!$("open-motion-assist")?.disabled;}}
 function actionGroup(parent,title,actions){
  const section=make("section","studio-action-group");section.setAttribute("role","group");section.setAttribute("aria-label",title);
  section.append(make("h3","",title));
  const links=make("div","studio-action-links");links.append(...actions);
  section.append(links);parent.append(section);
 }
 const tools=menu("experience-tools","More tools");
 for(const g of TOOL_GROUPS)actionGroup(tools.content,g.label,g.items.map(([label,id])=>{const b=button(label,()=>tool(id),"experience-choice");b.dataset.command=id;return b;}));
 const animateDirect=button("Animate this artwork",()=>{closeMenus();invoke("open-motion-assist");},"experience-choice");animateDirect.id="experience-animate-artwork";animateDirect.dataset.command="open-motion-assist";actionGroup(tools.content,"Motion Studio",[animateDirect]);
 const layers=button("Layers",()=>{closeMenus();if(layersVisible())inspector(false);else if(body.dataset.activePanel==="layers")inspector(true);else route("layers");},"experience-direct");layers.id="experience-layers";bar.append(layers);
 const edit=menu("experience-edit","Adjust");
 const rasterAdjust=button("Tone & color",()=>{if(invoke("layer-raster-tone"))closeMenus(true);},"experience-choice");
 actionGroup(edit.content,"Active paint layer",[rasterAdjust]);const rasterAdjustGroup=rasterAdjust.closest(".studio-action-group");rasterAdjustGroup.hidden=true;

 const createShortcut=button("Create editable artwork",()=>{route("geometry");const target=$("creative-preview");if(target){target.closest("details").open=true;target.scrollIntoView({block:"nearest"});target.focus({preventScroll:true});}},"experience-choice");
 createShortcut.id="experience-create-shortcut";
 actionGroup(edit.content,"Create & explore",[createShortcut,button("Color & ink library",revealInkLibrary,"experience-choice"),button("3D Studio",reveal3DTools,"experience-choice")]);
 for(const g of PANEL_GROUPS)actionGroup(edit.content,g.label,g.items.map(([label,panel])=>{const b=button(label,()=>route(panel,panel!=="assets",["ai","export","print","preflight"].includes(panel)),"experience-choice");b.dataset.panelTarget=panel;return b;}));
 const view=menu("experience-view","Actions");
 const actionTabs=make("div","experience-action-tabs"),actionGroups=new Map(),actionButtons=new Map();actionTabs.setAttribute("role","group");actionTabs.setAttribute("aria-label","Actions category");view.content.append(actionTabs);
 function chooseActions(id){if(!actionGroups.has(id))return;for(const [key,group] of actionGroups){group.hidden=key!==id;actionButtons.get(key).setAttribute("aria-pressed",String(key===id));}}
 for(const [id,label] of [["project","Project"],["canvas","Canvas"],["share","Share"],["preferences","Preferences"],["help","Help"]]){const group=make("div","experience-action-section"),tab=button(label,()=>chooseActions(id));group.id="experience-actions-"+id;group.setAttribute("role","group");group.setAttribute("aria-label",label+" actions");tab.dataset.actionsCategory=id;tab.setAttribute("aria-controls",group.id);actionGroups.set(id,group);actionButtons.set(id,tab);actionTabs.append(tab);view.content.append(group);}
 const projectActions=actionGroups.get("project"),canvasActions=actionGroups.get("canvas"),shareActions=actionGroups.get("share"),preferenceActions=actionGroups.get("preferences"),helpActions=actionGroups.get("help");chooseActions("project");
 fullscreenMenuAction=button("Enter full screen",toggleFullscreen);canvasActions.append(fullscreenMenuAction);syncFullscreen();
 canvasActions.append(button("Floating reference",()=>{invoke("reference-desk-open");closeMenus();}),button("Fit artwork",()=>{invoke("fit");closeMenus();}),button("Rotate view left",()=>{invoke("rotate-left");closeMenus();}),button("Rotate view right",()=>{invoke("rotate-right");closeMenus();}),button("Reset rotation",()=>{invoke("rotate-reset");closeMenus();}),button("Canvas only",()=>{inspector(false);body.classList.remove("experience-view-controls");closeMenus();}),button("Distraction-free canvas",()=>setDistractionFree(true)),button("Show current controls",()=>{inspector(true);closeMenus();}),button("All canvas settings",()=>{body.classList.toggle("experience-view-controls");closeMenus();}));
 const zoom=make("label","","Zoom");const range=make("input");range.type="range";range.min="50";range.max="400";range.step=$("zoom")?.step||"1";range.setAttribute("aria-label","Canvas zoom");range.addEventListener("input",()=>{const src=$("zoom");if(src){src.value=range.value;src.dispatchEvent(new Event("input",{bubbles:true}));}});zoom.append(range);canvasActions.append(zoom);
 projectActions.append(make("h3","","Project & artwork"),button("Open Home",()=>route("project",false)),button("New named project",()=>{closeMenus();invoke("new-named-project");}),button("Name / rename project",()=>{closeMenus();invoke("rename-project");}),button("Save a copy",()=>{closeMenus();invoke("save-project-copy");}),button("Save local",()=>{invoke("save");closeMenus();}),button("Import artwork or project",()=>route("project",true)),button("Project references & notes",()=>{route("project",true);$( "project-notes").focus();}),button("Add shape",()=>tool("add-shape")),button("Trace a reference",()=>route("trace",true)));
 shareActions.append(make("h3","","Save & produce"),button("Export",()=>route("export",true,true)),button("Print size",()=>route("print",true,true)),button("Tattoo preflight",()=>route("preflight",true,true)),button("Shared project library",()=>route("shared",true)));
 helpActions.append(make("h3","","Touch & Pencil"),make("p","hint","Hold one finger on artwork while drawing, then slide and release to pick ink. Drag the ink chip or a palette swatch onto artwork to fill. Two fingers: pan, pinch to zoom and twist to rotate. Two-finger tap: undo. Three-finger tap: redo. Four-finger tap: toggle distraction-free canvas. Stationary holds repeat history when enabled; a three-finger QuickMenu assignment takes precedence. Layers: two-finger tap opens actions, hold selects painted pixels, swipe right toggles raster alpha lock."),make("h3","","Keyboard shortcuts"),make("p","hint","V Select · D Draw · B Brush · E Erase · T Transform · N Nodes · H Pan · F Fit · Q QuickMenu. Full screen: use the expand button in the header. Escape exits the expanded canvas or closes open menus."),button("Gesture preferences",()=>{chooseActions("preferences");actionButtons.get("preferences").focus();}));
 const quick=make("div","experience-quick");quick.id="experience-quick";
 const fields=[["Size","range"],["Opacity","range"],["Ink","color"]].map(([label,type])=>{const l=make("label","experience-field",label),i=make("input");i.type=type;i.setAttribute("aria-label",label);l.append(i);quick.append(l);i.addEventListener("input",()=>{const src=$(i.dataset.source);if(!src)return;src.value=i.value;src.dispatchEvent(new Event("input",{bubbles:true}));});i.addEventListener("change",()=>{const src=$(i.dataset.source);if(src){src.value=i.value;src.dispatchEvent(new Event("change",{bubbles:true}));}});return {l,i};});
 tools.content.prepend(quick);
 // Persistent paint controls use the canonical inputs, never a second artwork state.
 const rail=make("aside","experience-paint-rail");rail.id="experience-paint-rail";rail.setAttribute("aria-label","Quick paint controls");rail.hidden=true;
 const railFields=[["Size","Size"],["Opacity","Opacity"]].map(([name,label])=>{
  const l=make("label","experience-rail-field",label),i=make("input"),out=make("output");
  i.type="range";i.setAttribute("aria-label","Quick "+name.toLowerCase());l.append(i,out);rail.append(l);
  for(const event of ["input","change"])i.addEventListener(event,()=>{const src=$(i.dataset.source);if(src){src.value=i.value;src.dispatchEvent(new Event(event,{bubbles:true}));out.textContent=i.value+(name==="Opacity"?"%":"");}});
  return {l,i,out};
 });
 const railHistory=make("div","experience-rail-history");railHistory.setAttribute("role","group");railHistory.setAttribute("aria-label","History");
 const historyButtons=["undo","redo"].map(id=>{const name=id==="undo"?"Undo":"Redo",b=button("",()=>invoke(id),"experience-history-button");const svg=$(id)?.querySelector("svg")?.cloneNode(true);if(svg)b.append(svg);b.id="experience-rail-"+id;b.title=name;b.setAttribute("aria-label",name+" artwork");railHistory.append(b);return {b,id};});rail.append(railHistory);
 function syncRailHistory(){for(const {b,id} of historyButtons)b.disabled=!$(id)||$(id).disabled;}
 const ink=menu("experience-ink","Ink",rail);ink.s.setAttribute("aria-label","Ink color");
 const swatch=make("span","experience-ink-swatch");ink.s.prepend(swatch);
 const inkLabel=make("span","experience-ink-label","Ink");ink.s.replaceChildren(swatch,inkLabel);
 const colorPreview=make("div","experience-color-preview");
 const sv=make("div","experience-sv");sv.setAttribute("aria-hidden","true");const dot=make("span","experience-sv-dot");sv.append(dot);
 const disc=make("div","experience-color-disc"),wheel=make("div","experience-hue-wheel"),wheelIndicator=make("span","experience-hue-indicator");
 wheel.setAttribute("aria-hidden","true");wheel.append(wheelIndicator);disc.append(wheel,sv);
 const hue=make("input","experience-hue");hue.type="range";hue.min="0";hue.max="359.99";hue.step=".01";hue.setAttribute("aria-label","Ink hue");
 const saturation=make("input"),value=make("input");for(const [el,label] of [[saturation,"Ink saturation"],[value,"Ink brightness"]]){el.type="range";el.min="0";el.max="100";el.step=".1";el.setAttribute("aria-label",label);}
 const nativeColor=make("input");nativeColor.type="color";nativeColor.setAttribute("aria-label","Exact ink color");
 const hex=make("output","experience-hex");colorPreview.append(nativeColor,hex);
 const inkHeader=make("div","experience-ink-header"),inkHandle=button("Colors",()=>{},"experience-ink-handle"),inkPin=button("Pin",()=>{inkPinned=!inkPinned;inkPin.setAttribute("aria-pressed",String(inkPinned));inkPin.textContent=inkPinned?"Unpin":"Pin";}),inkClose=button("Close",()=>{ink.d.open=false;ink.s.focus();});
 inkHandle.setAttribute("aria-label","Move color panel with arrow keys");inkPin.setAttribute("aria-pressed","false");inkClose.setAttribute("aria-label","Close color panel");inkHeader.append(inkHandle,inkPin,inkClose);
 let inkPinned=false,inkPosition=null,inkDrag=null;
 function positionInk(x,y){
  if(phone()||!ink.d.open)return;const rect=ink.content.getBoundingClientRect(),p=clampInkPanel(x,y,rect.width,rect.height,innerWidth,innerHeight);
  inkPosition=p;ink.content.style.setProperty("--ink-left",p.x+"px");ink.content.style.setProperty("--ink-top",p.y+"px");ink.content.classList.add("experience-ink-moved");
 }
 inkHandle.addEventListener("pointerdown",e=>{if(phone()||e.button!==0)return;const r=ink.content.getBoundingClientRect();inkDrag={id:e.pointerId,x:e.clientX-r.x,y:e.clientY-r.y};inkHandle.setPointerCapture(e.pointerId);e.preventDefault();});
 inkHandle.addEventListener("pointermove",e=>{if(inkDrag?.id===e.pointerId)positionInk(e.clientX-inkDrag.x,e.clientY-inkDrag.y);});
 for(const event of ["pointerup","pointercancel","lostpointercapture"])inkHandle.addEventListener(event,e=>{if(inkDrag?.id===e.pointerId)inkDrag=null;});
 inkHandle.addEventListener("keydown",e=>{const d={ArrowLeft:[-16,0],ArrowRight:[16,0],ArrowUp:[0,-16],ArrowDown:[0,16]}[e.key];if(!d||phone())return;e.preventDefault();const r=ink.content.getBoundingClientRect();positionInk(r.x+d[0],r.y+d[1]);});
 const resetInk=button("Reset panel position",()=>{inkPosition=null;ink.content.classList.remove("experience-ink-moved");});
 window.addEventListener("resize",()=>{if(inkPosition&&ink.d.open&&!phone())positionInk(inkPosition.x,inkPosition.y);});
 ink.d.addEventListener("toggle",()=>{if(ink.d.open&&inkPosition&&!phone())positionInk(inkPosition.x,inkPosition.y);});
 // One stable pointer owner for the swatch drag, even after the menu closes.
 let dropGesture=null,suppressInkClick=false,suppressInkTimer=null;
 const dropChip=make("div","experience-ink-drop-chip");dropChip.hidden=true;dropChip.setAttribute("aria-hidden","true");doc.body.append(dropChip);
 function positionDropChip(e){dropChip.style.left=e.clientX+"px";dropChip.style.top=e.clientY+"px";}
 function cancelSwatchDrag(report=true){if(!dropGesture)return;const g=dropGesture;dropGesture=null;dropChip.hidden=true;if(g.active&&report)doc.dispatchEvent(new Event("inklith-color-drop-cancel"));if(ink.s.hasPointerCapture?.(g.id)){try{ink.s.releasePointerCapture(g.id);}catch{}}}
 function bindDropSwatch(el,color){
  el.classList.add("experience-drag-ink");el.title="Tap to choose ink; drag to a region to fill";
  el.addEventListener("pointerdown",e=>{if(e.button!==0||!e.isPrimary||dropGesture)return;const c=color();if(!/^#[0-9a-f]{6}$/i.test(c||""))return;dropGesture={id:e.pointerId,x:e.clientX,y:e.clientY,color:c,active:false};});
 }
 doc.addEventListener("pointermove",e=>{const g=dropGesture;if(!g||g.id!==e.pointerId)return;if(!g.active&&Math.hypot(e.clientX-g.x,e.clientY-g.y)>10){
   const start=new CustomEvent("inklith-color-drop-start",{detail:{color:g.color},cancelable:true});if(!doc.dispatchEvent(start)){cancelSwatchDrag(false);return;}
   g.active=true;try{ink.s.setPointerCapture(e.pointerId);}catch{}closeMenus();dropChip.style.backgroundColor=g.color;dropChip.hidden=false;
  }if(g.active){e.preventDefault();e.stopImmediatePropagation();positionDropChip(e);}
 },{capture:true});
 doc.addEventListener("pointerdown",e=>{if(suppressInkClick){suppressInkClick=false;clearTimeout(suppressInkTimer);}if(dropGesture?.active&&e.pointerId!==dropGesture.id){cancelSwatchDrag();e.preventDefault();e.stopImmediatePropagation();}},{capture:true});
 doc.addEventListener("pointerup",e=>{const g=dropGesture;if(!g||g.id!==e.pointerId)return;if(!g.active){cancelSwatchDrag(false);return;}e.preventDefault();e.stopImmediatePropagation();suppressInkClick=true;clearTimeout(suppressInkTimer);suppressInkTimer=setTimeout(()=>{suppressInkClick=false;},450);cancelSwatchDrag(false);doc.dispatchEvent(new CustomEvent("inklith-color-drop-end",{detail:{clientX:e.clientX,clientY:e.clientY}}));},{capture:true});
 doc.addEventListener("pointercancel",e=>{if(dropGesture?.id===e.pointerId)cancelSwatchDrag();},{capture:true});
 ink.s.addEventListener("lostpointercapture",e=>{if(e.target===ink.s&&dropGesture?.active&&dropGesture.id===e.pointerId)cancelSwatchDrag();});
 doc.addEventListener("click",e=>{if(suppressInkClick&&e.target.closest?.("#experience-ink")){suppressInkClick=false;clearTimeout(suppressInkTimer);e.preventDefault();e.stopImmediatePropagation();}},{capture:true});
 doc.addEventListener("keydown",e=>{if(e.key==="Escape"&&dropGesture){cancelSwatchDrag();e.preventDefault();e.stopImmediatePropagation();}},{capture:true});
 window.addEventListener("blur",()=>cancelSwatchDrag());
 bindDropSwatch(ink.s,()=>lastInk);
 const exactHex=make("input");exactHex.type="text";exactHex.maxLength=7;exactHex.setAttribute("aria-label","Ink HEX value");
 const rgbFields=["Red","Green","Blue"].map(name=>{const field=make("input");field.type="number";field.min="0";field.max="255";field.step="1";field.setAttribute("aria-label","Ink "+name);return field;});
 const rgbBox=make("div","experience-ink-rgb"),colorError=make("p","hint");colorError.setAttribute("role","status");
 for(const [i,name] of ["R","G","B"].entries()){const l=make("label","",name);l.append(rgbFields[i]);rgbBox.append(l);}
 const recentBox=make("div","experience-swatches"),previousButton=button("Previous color",()=>{if(previousInk)applyInkChoice(previousInk);});
 let recentInk=[],previousInk=null;
 try{const raw=JSON.parse(localStorage.getItem("inklith.recent-ink.v1")||"[]");if(Array.isArray(raw))recentInk=[...new Set(raw.filter(c=>typeof c==="string"&&/^#[0-9a-f]{6}$/i.test(c)))].slice(0,8);}catch{}
 function renderRecent(){recentBox.replaceChildren();for(const c of recentInk){const b=button("",()=>applyInkChoice(c));b.style.backgroundColor=c;b.setAttribute("aria-label","Recent ink "+c);bindDropSwatch(b,()=>c);recentBox.append(b);}previousButton.disabled=!previousInk;previousButton.style.borderColor=previousInk||"";}
 function rememberInk(c){recentInk=[c,...recentInk.filter(x=>x!==c)].slice(0,8);try{localStorage.setItem("inklith.recent-ink.v1",JSON.stringify(recentInk));}catch{}renderRecent();}
 function applyInkChoice(c){if(!inkSource)return;const prior=lastInk;setInk(c);if(prior&&prior!==c)previousInk=prior;rememberInk(c);}
 doc.addEventListener("inklith-canvas-ink-picked",e=>{if(/^#[0-9a-f]{6}$/i.test(e.detail?.color||""))applyInkChoice(e.detail.color);});
 exactHex.addEventListener("change",()=>{const c=exactHex.value.trim().toLowerCase();if(!/^#[0-9a-f]{6}$/.test(c)){colorError.textContent="Enter a six-digit HEX color including #.";return;}colorError.textContent="";applyInkChoice(c);});
 for(const field of rgbFields)field.addEventListener("change",()=>{const values=rgbFields.map(f=>Number(f.value));if(rgbFields.some(f=>!f.value.trim())||values.some(v=>!Number.isInteger(v)||v<0||v>255)){colorError.textContent="RGB channels must be integers from 0 to 255.";return;}colorError.textContent="";applyInkChoice("#"+values.map(v=>v.toString(16).padStart(2,"0")).join(""));});

 const labeled=(label,el)=>{const l=make("label","experience-field",label);l.append(el);return l;};
 const sampleSource=make("select");sampleSource.setAttribute("aria-label","Color pickup source");sampleSource.append(new Option("Visible artwork","composite"),new Option("Active raster pigment","layer"));try{sampleSource.value=localStorage.getItem("inklith.experience.inkSource")==="layer"?"layer":"composite";}catch{}body.dataset.experienceInkSource=sampleSource.value;sampleSource.addEventListener("change",()=>{body.dataset.experienceInkSource=sampleSource.value;try{localStorage.setItem("inklith.experience.inkSource",sampleSource.value);}catch{}});const sampleSourceLabel=labeled("Sample from",sampleSource);
 const fillTolerance=make("input");fillTolerance.type="range";fillTolerance.min=$("raster-fill-tolerance").min;fillTolerance.max=$("raster-fill-tolerance").max;fillTolerance.step=$("raster-fill-tolerance").step||"1";fillTolerance.setAttribute("aria-label","Color drop tolerance");const fillToleranceOutput=make("output");const fillToleranceLabel=labeled("Fill tolerance",fillTolerance);fillToleranceLabel.append(fillToleranceOutput);
 function syncFillTolerance(){const source=$("raster-fill-tolerance");fillTolerance.value=source.value;fillToleranceOutput.textContent=source.value;fillToleranceLabel.hidden=sampleSourceLabel.hidden=!rasterFocused();}
 for(const event of ["input","change"]){fillTolerance.addEventListener(event,()=>{const source=$("raster-fill-tolerance");source.value=fillTolerance.value;source.dispatchEvent(new Event(event,{bubbles:true}));syncFillTolerance();});$("raster-fill-tolerance").addEventListener(event,syncFillTolerance);}
 function armInkFill(){if(!lastInk)return;closeMenus();doc.dispatchEvent(new CustomEvent("inklith-arm-color-fill",{detail:{color:lastInk}}));}
 // Native touch clicks can be deferred (or omitted if the artist touches the
 // canvas again first). A deliberate release on these two canvas commands
 // must arm the existing tool synchronously; preserve ordinary mouse and
 // keyboard click activation, and consume only the corresponding touch click.
 function inkCanvasCommand(label,action){
  const el=button(label,action,"experience-ink-action");
  let press=null,handled=null;
  const remember=id=>{handled={id,time:performance.now()};press=null;};
  el.addEventListener("pointerdown",e=>{if(e.pointerType!=="touch")return;if(!e.isPrimary||e.button!==0){if(press)remember(press.id);return;}handled=null;press={id:e.pointerId,x:e.clientX,y:e.clientY};});
  doc.addEventListener("pointerdown",e=>{if(press&&e.pointerId!==press.id)remember(press.id);},{capture:true});
  el.addEventListener("pointermove",e=>{if(press?.id===e.pointerId&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>10)remember(press.id);});
  for(const type of ["pointercancel","lostpointercapture"])el.addEventListener(type,e=>{if(press?.id===e.pointerId)remember(press.id);});
  el.addEventListener("pointerup",e=>{if(press?.id!==e.pointerId||e.pointerType!=="touch")return;const valid=Math.hypot(e.clientX-press.x,e.clientY-press.y)<=10&&el.contains(doc.elementFromPoint(e.clientX,e.clientY));remember(e.pointerId);if(!valid)return;e.preventDefault();e.stopPropagation();action();});
  el.addEventListener("click",e=>{if(handled&&e.isTrusted&&e.detail!==0&&(e.pointerType==="touch"||e.sourceCapabilities?.firesTouchEvents)&&performance.now()-handled.time<800){e.preventDefault();e.stopImmediatePropagation();handled=null;}},{capture:true});
  return el;
 }
 ink.content.append(inkHeader,inkCanvasCommand("Pick from canvas",()=>{closeMenus();doc.dispatchEvent(new Event("inklith-arm-canvas-ink"));}),inkCanvasCommand("Fill region with ink",armInkFill),sampleSourceLabel,fillToleranceLabel,make("p","hint","Drag the Ink chip or a swatch onto artwork to fill a region."),disc,labeled("Hue",hue),labeled("Saturation",saturation),labeled("Brightness",value),colorPreview,labeled("HEX",exactHex),rgbBox,colorError,previousButton);
 const palette=make("div","experience-swatches");for(const c of ["#16151d","#f3efe8","#32b9af","#8756c9","#f26c48","#ca9c54","#536d55","#ffffff"]){const b=button("",()=>applyInkChoice(c));b.style.backgroundColor=c;b.setAttribute("aria-label","Ink "+c);bindDropSwatch(b,()=>c);palette.append(b);}ink.content.append(palette,make("h3","","Recent colors"),recentBox,resetInk,button("Ink inventory & matching",revealInkLibrary),button("Advanced color & palettes",()=>route("color")));renderRecent();
 let inkSource=null,inkHSV=[0,0,0],lastInk=null;
 function renderInk(){
  const [h,s,v]=inkHSV,c=hsvToHex(h,s,v);swatch.style.backgroundColor=c;wheel.style.setProperty("--wheel-angle",h+"deg");sv.style.setProperty("--ink-hue","hsl("+h+" 100% 50%)");dot.style.left=(s*100)+"%";dot.style.top=((1-v)*100)+"%";hue.value=h;saturation.value=s*100;value.value=v*100;nativeColor.value=c;hex.textContent=c.toUpperCase();exactHex.value=c;rgbFields.forEach((f,i)=>f.value=parseInt(c.slice(1+i*2,3+i*2),16));
 }
 function setInk(c,coordinates=null,commit=true){
  const src=inkSource&&$(inkSource);if(!src)return;
  inkHSV=coordinates||hexToHSV(c);lastInk=c;src.value=c;renderInk();
  src.dispatchEvent(new Event("input",{bubbles:true}));if(commit)src.dispatchEvent(new Event("change",{bubbles:true}));
 }
 function adjustInk(commit=false){const coords=[Number(hue.value),Number(saturation.value)/100,Number(value.value)/100];setInk(hsvToHex(...coords),coords,commit);}
 for(const el of [hue,saturation,value]){el.addEventListener("input",()=>adjustInk(false));el.addEventListener("change",()=>adjustInk(true));}
 nativeColor.addEventListener("change",()=>applyInkChoice(nativeColor.value));
 let colorPointer=null;
 function pointInk(e){const rect=sv.getBoundingClientRect();if(!rect.width||!rect.height)return;const clamp=n=>Math.max(0,Math.min(1,n)),coords=[inkHSV[0],clamp((e.clientX-rect.left)/rect.width),1-clamp((e.clientY-rect.top)/rect.height)];setInk(hsvToHex(...coords),coords,false);}
 function pointHue(e){const r=wheel.getBoundingClientRect();if(!r.width||!r.height)return;const h=hueFromPoint((e.clientX-r.left)/r.width-.5,(e.clientY-r.top)/r.height-.5);if(h===null)return;const coords=[h,inkHSV[1],inkHSV[2]];setInk(hsvToHex(...coords),coords,false);}
 for(const [surface,update] of [[sv,pointInk],[wheel,pointHue]]){
  surface.addEventListener("pointerdown",e=>{if(e.button!==0||colorPointer!==null||!inkSource)return;if(surface===wheel){const r=wheel.getBoundingClientRect(),radius=Math.hypot((e.clientX-r.left)/r.width-.5,(e.clientY-r.top)/r.height-.5);if(radius<.33||radius>.5)return;}e.preventDefault();colorPointer={id:e.pointerId,surface,source:inkSource,prior:lastInk};surface.setPointerCapture(e.pointerId);update(e);});
  surface.addEventListener("pointermove",e=>{if(colorPointer?.id===e.pointerId&&colorPointer.surface===surface&&colorPointer.source===inkSource&&ink.d.open)update(e);});
  for(const event of ["pointerup","pointercancel","lostpointercapture"])surface.addEventListener(event,e=>{const g=colorPointer;if(g?.id!==e.pointerId||g.surface!==surface)return;colorPointer=null;if(g.source===inkSource&&g.prior&&lastInk&&g.prior!==lastInk){$(inkSource)?.dispatchEvent(new Event("change",{bubbles:true}));previousInk=g.prior;rememberInk(lastInk);}});
 }
 // The library temporarily hosts the actual tip, grain and preview nodes.
 // This preserves asset selection, canvas rendering and every existing handler.
 const library=menu("experience-brush-library","Brushes",rail),brushHost=make("div","experience-brush-host");
 const brushSearch=make("input");brushSearch.type="search";brushSearch.placeholder="Find a brush";brushSearch.setAttribute("aria-label","Search brushes");
 const brushCategory=make("select");brushCategory.setAttribute("aria-label","Brush category");
 const brushCards=make("div","experience-brush-cards");brushCards.id="experience-brush-cards";brushCards.setAttribute("aria-label","Installed brush tips");
 const brushPager=make("div","experience-brush-pager"),brushCount=make("output");brushCount.setAttribute("aria-live","polite");
 let brushKey="",favoriteTips=new Set();
 try{const saved=JSON.parse(localStorage.getItem("inklith.brush-favorites.v1")||"[]");if(Array.isArray(saved))favoriteTips=new Set(saved.filter(x=>typeof x==="string"&&x.length<=200).slice(0,1000));}catch{}
 brushPager.append(brushCount);
 const previewObserver=typeof IntersectionObserver==="function"?new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){e.target.dispatchEvent(new Event("inklith-brush-card-preview",{bubbles:true}));previewObserver.unobserve(e.target);}}):null;
 const coreBrushState=make("p","hint","Loading original Core brush tips…");coreBrushState.id="experience-brush-core-state";coreBrushState.setAttribute("role","status");
 const libraryCount=make("strong","", "Brush library");libraryCount.id="experience-brush-total";
 const instrumentHost=make("div","experience-brush-instruments"),instrumentGrid=make("div","experience-instrument-grid"),activeInstrument=make("strong","experience-current-instrument","Round ink"),instrumentDetail=make("small","experience-instrument-detail"),instrumentPreview=make("div","experience-instrument-preview"),curatedButtons=[];
 const instrumentHeader=make("header","experience-brush-header");const eyebrow=make("span","experience-brush-eyebrow","INKLITH / INSTRUMENTS");instrumentHeader.append(eyebrow,activeInstrument,instrumentDetail);
 const editDynamics=make("details","experience-brush-disclosure");editDynamics.id="experience-brush-dynamics";editDynamics.append(make("summary","","Customize current brush"),brushHost);
 const rawTips=make("details","experience-brush-disclosure");rawTips.id="experience-raw-brush-tips";rawTips.append(make("summary","","Browse all brush tips"),libraryCount,coreBrushState,brushSearch,brushCategory,brushPager,brushCards,make("p","hint","Tip samples use standardized dynamics. Experimental Core masks are available; MyPaint settings are reference-only."));
 const savedHost=make("div","experience-saved-brushes");
 const nativePresetHost=make("div","experience-native-preset");nativePresetHost.hidden=true;
 const smoothChoice=button("Smooth vector ink",()=>{$("brush-smooth-select").click();syncInstrumentCards();},"experience-instrument-choice");smoothChoice.id="experience-smooth-ink";smoothChoice.setAttribute("aria-pressed","false");smoothChoice.title="Continuous editable Bézier geometry for round outline work";const shapeChoice=make("label","experience-shape-assist");const shapeProxy=make("input");shapeProxy.type="checkbox";shapeProxy.setAttribute("aria-label","Hold to snap line or ellipse");shapeChoice.append(shapeProxy,make("span","","Hold to snap line or ellipse"));shapeProxy.addEventListener("change",()=>{const source=$("brush-shape-assist");source.checked=shapeProxy.checked;source.dispatchEvent(new Event("change",{bubbles:true}));});instrumentHost.append(smoothChoice,shapeChoice,instrumentGrid,nativePresetHost);
 const drawNow=button("Done",()=>{library.d.open=false;library.s.focus({preventScroll:true});},"experience-brush-return");drawNow.setAttribute("aria-label","Return to canvas");instrumentHeader.append(drawNow);
 library.content.append(instrumentHeader,instrumentPreview,instrumentHost,savedHost,editDynamics,rawTips,button("Create my own brush tip",()=>{route("brush",true,true);$("private-tip-author").open=true;$("private-tip-author").scrollIntoView({block:"nearest"});}));
 for(const preset of TATTOO_BRUSH_PRESETS){
  const b=button("",()=>{const source=$("brush-instrument");source.value=preset.id;source.dispatchEvent(new Event("change",{bubbles:true}));syncInstrumentCards();},"experience-instrument-choice");b.dataset.instrument=preset.id;b.setAttribute("aria-label",preset.name+" — "+preset.description);b.setAttribute("aria-pressed","false");
  const title=make("strong","",preset.name),sample=make("canvas","experience-instrument-stroke");sample.width=192;sample.height=48;sample.dataset.instrumentId=preset.id;sample.setAttribute("aria-hidden","true");b.append(title,sample);b.title=preset.description;instrumentGrid.append(b);curatedButtons.push({b,sample,preset});
 }
 function syncInstrumentCards(){
  const tip=$("asset-pen-tip"),instrument=$("brush-instrument"),name=tip.selectedOptions[0]?.textContent||"Round ink",p=TATTOO_BRUSH_PRESETS.find(x=>x.id===instrument.value);
  const smooth=$("brush-smooth-ink")?.checked;activeInstrument.textContent=smooth?"Smooth vector ink":p?.name||name;smoothChoice.setAttribute("aria-pressed",String(!!smooth));shapeChoice.hidden=!smooth;shapeProxy.checked=$("brush-shape-assist").checked;
  const target=$("experience-layer-target-label")?.textContent?.trim()||"";
  instrumentDetail.textContent=(smooth?"Continuous editable round geometry on vector layers; round pigment on paint layers":p?.description||"Custom brush settings")+(target?" · "+target:"");
  for(const {b,preset} of curatedButtons){b.disabled=![...tip.options].some(o=>!o.disabled&&o.textContent===preset.tip);b.setAttribute("aria-pressed",String(instrument.value===preset.id));}
 }
 let instrumentPreviewKey="";
 function renderInstrumentCards(){syncInstrumentCards();const source=$("asset-pen-tip"),key=[...source.options].map(o=>o.value+":"+o.textContent).join("|");if(key===instrumentPreviewKey)return;instrumentPreviewKey=key;
  for(const {b,sample} of curatedButtons)if(!b.disabled){sample.dispatchEvent(new Event("inklith-brush-card-preview",{bubbles:true}));}
 }
 doc.addEventListener("inklith-brush-state",syncInstrumentCards);
 rawTips.addEventListener("toggle",()=>{if(rawTips.open)renderBrushCards();else{previewObserver?.disconnect();brushCards.replaceChildren();}});

 function renderBrushCards(){

  const source=$("asset-pen-tip");if(!source)return;
  const records=[...source.options].filter(o=>!o.disabled&&!o.textContent.startsWith("Unavailable asset")).map(o=>({id:o.value,name:o.textContent,category:brushLibraryCategory(o.textContent)}));
  libraryCount.textContent=records.length+" available brushes";const badge=library.s.querySelector(".experience-tool-text");if(badge)badge.textContent="Brushes";library.s.title=records.length+" available brush tips";if(!library.d.open||!body.classList.contains("experience"))return;renderInstrumentCards();if(!rawTips.open)return;const coreCount=records.filter(r=>r.id.startsWith("core-")).length;coreBrushState.textContent=coreCount===100?"100 original Core tips · experimental alpha-mask presets.":$("brush-core-state")?.textContent||"Loading original Core brush tips…";const categories=["All tips","Favorites","Studio tips","Core tips (experimental)",...new Set(records.map(r=>r.category))],prior=brushCategory.value;
  const key=categories.join("|");if(key!==brushKey){brushKey=key;brushCategory.replaceChildren(...categories.map(c=>new Option(c,c)));brushCategory.value=categories.includes(prior)?prior:"All tips";}
  const query=brushSearch.value.trim().toLowerCase(),category=brushCategory.value;
  const matches=records.filter(r=>(category==="All tips"||category==="Favorites"&&favoriteTips.has(r.id)||category==="Studio tips"&&!r.id.startsWith("core-")||category==="Core tips (experimental)"&&r.id.startsWith("core-")||category===r.category)&&(!query||(r.name+" "+r.category).toLowerCase().includes(query)));
  previewObserver?.disconnect();brushCards.replaceChildren();const visible=matches;
  for(const [index,r] of visible.entries()){
   const row=make("div","experience-brush-card"),pick=button("",()=>{source.value=r.id;source.dispatchEvent(new Event("change",{bubbles:true}));syncBrushSelection();},"experience-brush-pick");
   pick.dataset.tipId=r.id;pick.setAttribute("aria-label","Select "+r.name);
   const title=make("strong","",r.name),canvas=make("canvas","experience-brush-stroke");canvas.width=192;canvas.height=48;canvas.dataset.tipId=r.id;canvas.setAttribute("aria-hidden","true");pick.append(title,canvas);
   const star=button("",()=>{if(favoriteTips.has(r.id))favoriteTips.delete(r.id);else favoriteTips.add(r.id);try{localStorage.setItem("inklith.brush-favorites.v1",JSON.stringify([...favoriteTips]));}catch{}if(category==="Favorites")renderBrushCards();else syncFavorite();},"experience-brush-favorite");
   const syncFavorite=()=>{const saved=favoriteTips.has(r.id);star.textContent=saved?"★":"☆";star.setAttribute("aria-pressed",String(saved));star.setAttribute("aria-label",(saved?"Remove favorite ":"Favorite ")+r.name);};syncFavorite();
   row.append(pick,star);brushCards.append(row);if(previewObserver&&index>=12&&visible.length>24)previewObserver.observe(canvas);else canvas.dispatchEvent(new Event("inklith-brush-card-preview",{bubbles:true}));
  }
  if(!visible.length)brushCards.append(make("p","hint","No matching brushes."));
  brushCount.textContent=matches.length+" of "+records.length+" brushes · scroll to browse";syncBrushSelection();
 }
 function syncBrushSelection(){const id=$("asset-pen-tip")?.value;for(const b of brushCards.querySelectorAll(".experience-brush-pick"))b.setAttribute("aria-pressed",String(b.dataset.tipId===id));}
 for(const el of [brushSearch,brushCategory])el.addEventListener(el===brushSearch?"input":"change",()=>{renderBrushCards();});
 $("asset-pen-tip")?.addEventListener("change",()=>{syncBrushSelection();syncInstrumentCards();});
 const brushAssetObserver=new MutationObserver(()=>{renderBrushCards();});brushAssetObserver.observe($("asset-pen-tip"),{childList:true,subtree:true});

 const brushNodes=[$("brush-instrument-label"),$("personal-brush-presets"),$("asset-pen-tip")?.closest("label"),$("asset-pen-grain")?.closest("label"),$("brush-sample")?.closest(".brush-sample-wrap"),$("brush-tip-info"),...["brush-smooth-ink","brush-shape-assist","raster-symmetry","brush-size","brush-opacity","brush-flow","brush-spacing","brush-rotation","brush-angle","brush-scatter","brush-spin-jitter","brush-grain-strength","brush-stabilization","brush-taper-start","brush-taper-end","brush-taper-min","brush-speed-size","brush-speed-flow","brush-pressure-size","brush-pressure-flow","raster-hardness","raster-tilt-shape"].map(id=>$(id)?.closest("label")),$("brush-reset-tip"),$("core-pressure-active"),$("core-pressure-clear")].filter(Boolean).map(node=>({node,marker:doc.createComment("brush library origin")}));
 for(const item of brushNodes)item.node.before(item.marker);
 function syncBrushLibrary(){for(const {node,marker} of brushNodes){if(library.d.open&&body.classList.contains("experience")){
   const host=node.id==="brush-instrument-label"?nativePresetHost:node.id==="personal-brush-presets"?savedHost:node.querySelector?.("#brush-sample")||node.id==="brush-tip-info"?instrumentPreview:node.querySelector?.("#asset-pen-tip")?rawTips:brushHost;host.append(node);
  }else if(marker.nextSibling!==node)marker.after(node);}}
 library.d.addEventListener("toggle",()=>{syncBrushLibrary();if(library.d.open){renderBrushCards();syncInstrumentCards();}else{rawTips.open=false;editDynamics.open=false;previewObserver?.disconnect();brushCards.replaceChildren();}});

 // Direct illustration tools are a presentation layer over the existing engine commands.
 const artTools=make("div","experience-art-tools");artTools.id="experience-art-tools";artTools.hidden=true;artTools.setAttribute("role","group");artTools.setAttribute("aria-label","Illustrate quick tools");
 const toolIcon=(target,id,label)=>{const svg=$(id)?.querySelector("svg")?.cloneNode(true);if(svg){svg.setAttribute("aria-hidden","true");target.prepend(svg);}target.title=label;target.setAttribute("aria-label",label);};
 const directTools=[["Select","select-mode"],["Transform","move-mode"],["Draw","draw-mode"]].map(([name,id])=>{const b=button("",()=>tool(id),"experience-art-command");toolIcon(b,id,name);b.append(make("span","ik-tool-label",name));b.id="experience-direct-"+id;b.dataset.directCommand=id;artTools.append(b);return {b,id};});
 const pixelMenu=menu("experience-pixel-menu","Select pixels",artTools);pixelMenu.d.hidden=true;artTools.prepend(pixelMenu.d);
 pixelMenu.s.replaceChildren(make("span","experience-tool-text","Select"));toolIcon(pixelMenu.s,"select-mode","Select pixels");
 const pixelTitle=make("strong","experience-pixel-title","Pixel selection"),pixelTarget=make("p","hint"),pixelGroup=make("div","experience-pixel-shapes"),pixelActions=make("div","experience-pixel-actions"),pixelRefine=make("details","experience-brush-disclosure");pixelRefine.append(make("summary","","Refine selection"));
 const pixelCommands=[];
 function pixelCommand(label,id,host,close=false){const b=button(label,()=>{if(invoke(id)&&close)closeMenus(true);},"experience-choice");b.dataset.pixelCommand=id;pixelCommands.push({b,id});host.append(b);return b;}
 function pixelProxy(label,sourceId,host){const source=$(sourceId),l=make("label","experience-pixel-field",label),input=source.tagName==="SELECT"?make("select"):make("input");input.id="experience-"+sourceId;input.setAttribute("aria-label",label);
  if(source.tagName==="SELECT")input.append(...Array.from(source.options).map(o=>new Option(o.textContent,o.value)));else{input.type=source.type;input.min=source.min;input.max=source.max;input.step=source.step||"1";}
  input.addEventListener("input",()=>{source.value=input.value;source.dispatchEvent(new Event("input",{bubbles:true}));});
  input.addEventListener("change",()=>{source.value=input.value;source.dispatchEvent(new Event("input",{bubbles:true}));source.dispatchEvent(new Event("change",{bubbles:true}));});
  l.append(input);host.append(l);return {input,source};
 }
 const pixelProxies=[];
 pixelMenu.content.append(pixelTitle,pixelTarget);
 pixelProxies.push(pixelProxy("Combine with selection","layer-raster-selection-operation",pixelMenu.content));
 for(const [name,value] of [["Freehand","freehand"],["Rectangle","rectangle"],["Ellipse","ellipse"],["Matching ink","color"]]){
  const b=button(name,()=>{const source=$("layer-raster-selection-shape");if($("raster-select-pixels").getAttribute("aria-pressed")==="true")invoke("layer-raster-select");source.value=value;source.dispatchEvent(new Event("input",{bubbles:true}));if(invoke("layer-raster-select"))closeMenus(true);},"experience-choice");b.dataset.pixelShape=value;pixelGroup.append(b);
 }
 pixelMenu.content.append(pixelGroup);
 const alphaActions=make("div","experience-pixel-actions");pixelCommand("Select pigment alpha","layer-raster-select-alpha",alphaActions,true);pixelCommand("Select reference alpha","layer-raster-select-reference-alpha",alphaActions,true);pixelMenu.content.append(alphaActions);
 pixelProxies.push(pixelProxy("Matching ink tolerance","raster-selection-tolerance",pixelMenu.content));
 pixelMenu.content.append(make("h3","","Work on selected pixels"),pixelActions);
 for(const [name,id,close] of [["Fill region","layer-raster-fill",true],["Tone & color","layer-raster-tone",true],["Copy to new layer","layer-raster-copy-selection",false],["Lift to new layer","layer-raster-lift-selection",false],["Clear selection","layer-raster-clear-selection",false]])pixelCommand(name,id,pixelActions,close);
 pixelProxies.push(pixelProxy("Edge radius (native px)","layer-raster-selection-radius",pixelRefine));
 const refineGrid=make("div","experience-pixel-actions");
 for(const [name,suffix] of [["Select all","all"],["Invert","invert"],["Grow","grow"],["Shrink","shrink"],["Feather","feather"],["Undo refinement","undo"]])pixelCommand(name,"layer-raster-selection-"+suffix,refineGrid);
 pixelRefine.append(refineGrid);pixelMenu.content.append(pixelRefine,button("Select editable elements instead",()=>{closeMenus();tool("select-mode");},"experience-choice"));
 function syncPixelMenu(){
  const selected=rasterFocused(),state=$("drawing-layer-state");rasterAdjustGroup.hidden=!selected;rasterAdjust.disabled=$("layer-raster-tone").disabled;
  pixelMenu.d.hidden=!selected||!body.classList.contains("experience");if(pixelMenu.d.hidden)pixelMenu.d.open=false;
  pixelMenu.s.classList.toggle("experience-active-tool",$("raster-select-pixels").getAttribute("aria-pressed")==="true");
  pixelTarget.textContent=(state?.dataset.targetName||"Paint layer")+" · "+(state?.dataset.targetBlocked==="true"?"Unlock or show to edit":$("layer-raster-copy-selection").disabled?"No active editable pixel selection":"Pixel selection active");
  for(const {b,id} of pixelCommands)b.disabled=$(id).disabled;
  for(const b of pixelGroup.children){b.disabled=$("layer-raster-select").disabled;b.setAttribute("aria-pressed",String($("raster-select-pixels").getAttribute("aria-pressed")==="true"&&$("layer-raster-selection-shape").value===b.dataset.pixelShape));}
  for(const {input,source} of pixelProxies){if(doc.activeElement!==input)input.value=source.value;input.disabled=source.disabled;}
 }
 const pixelObserver=new MutationObserver(syncPixelMenu);for(const {id} of pixelCommands)pixelObserver.observe($(id),{attributes:true,attributeFilter:["disabled","aria-pressed"]});pixelObserver.observe($("raster-select-pixels"),{attributes:true,attributeFilter:["aria-pressed"]});
 pixelMenu.d.addEventListener("toggle",()=>{if(pixelMenu.d.open)syncPixelMenu();else pixelRefine.open=false;});
 const paintTargetLabel=make("small","","");paintTargetLabel.id="experience-layer-target-label";paintTargetLabel.hidden=true;
 doc.addEventListener("inklith-paint-return-to-canvas",()=>{if(body.classList.contains("experience")){closeMenus();if(!layerPinned)inspector(false);}});
 const paintMode=()=>rasterFocused()||["raster-paint-mode","raster-erase-mode","raster-smudge-mode","raster-clone-mode"].some(id=>$(id)?.getAttribute("aria-pressed")==="true");
 const brushActive=()=>["brush-mode","raster-paint-mode"].some(id=>$(id)?.getAttribute("aria-pressed")==="true");
 const eraseActive=()=>["erase-mode","raster-erase-mode"].some(id=>$(id)?.getAttribute("aria-pressed")==="true");
 const brushLabel=make("span","experience-tool-text","Brushes");library.s.replaceChildren(brushLabel);toolIcon(library.s,"brush-mode","Brush library");
 const eraseDirect=button("",()=>{if(eraseActive()){const was=library.d.open;closeMenus();library.d.open=!was;}else tool(paintMode()?"raster-erase-mode":"erase-mode");},"experience-art-command");eraseDirect.id="experience-direct-erase";toolIcon(eraseDirect,"erase-mode","Erase");eraseDirect.append(make("span","ik-tool-label","Erase"));
 const smudgeDirect=button("Smudge",()=>tool("raster-smudge-mode"),"experience-art-command");smudgeDirect.id="experience-direct-smudge";smudgeDirect.hidden=true;smudgeDirect.title="Pick up existing pixels on the active paint layer";smudgeDirect.setAttribute("aria-label","Smudge pixels");artTools.append(library.d,eraseDirect,smudgeDirect,ink.d);bar.append(artTools);
 library.s.addEventListener("click",e=>{if(!body.classList.contains("experience"))return;if(!brushActive()){e.preventDefault();tool(paintMode()?"raster-paint-mode":"brush-mode");library.d.open=true;}});
 // Color remains a panel, even when Select, Transform or Erase is active.
 function syncArtTools(artwork,active){
  artTools.hidden=!artwork;bar.classList.toggle("experience-illustrate-bar",artwork);
  const integrated=artwork&&!phone();
  if(integrated&&layers.parentElement!==artTools)artTools.insertBefore(layers,ink.d);
  else if(!integrated&&layers.parentElement!==bar)bar.insertBefore(layers,edit.d);
  bar.classList.toggle("experience-integrated-layers",integrated);layers.classList.toggle("experience-art-command",integrated);
  for(const {b,id} of directTools){const src=$(id),pixels=id==="draw-mode"&&rasterFocused();if(id==="select-mode")b.hidden=rasterFocused();b.disabled=!src||src.disabled;b.setAttribute("aria-pressed",String(pixels?active==="raster-paint":src?.getAttribute("aria-pressed")==="true"));if(id==="draw-mode"){b.querySelector(".ik-tool-label").textContent=pixels?"Paint":"Draw";b.title=pixels?"Paint on selected raster layer":"Draw editable vector strokes";}}
  eraseDirect.setAttribute("aria-pressed",String(active==="erase"||active==="raster-erase"));smudgeDirect.hidden=!artwork||!rasterFocused();smudgeDirect.disabled=$("raster-smudge-mode").disabled;smudgeDirect.setAttribute("aria-pressed",String($("raster-smudge-mode").getAttribute("aria-pressed")==="true"));
  library.s.classList.toggle("experience-active-tool",["brush","raster-paint"].includes(active));library.s.setAttribute("aria-label","Brush library");ink.s.setAttribute("aria-label","Ink color");
  if(!artwork){ink.d.open=false;library.d.open=false;}
 }
 doc.querySelector(".workspace").append(rail);
 // Progressive disclosure for layer operations; existing controls retain IDs and handlers.
 const layerPanel=doc.querySelector('[data-panel="layers"]'),batchHeading=[...layerPanel.children].find(el=>el.tagName==="H3"&&el.textContent==="Batch selection"),batchEnd=$("layer-geometry");
 const batch=make("details","experience-layer-batch"),batchSummary=make("summary","","Group & move multiple layers");batch.append(batchSummary);
 let batchNodes=[];
 function foldBatch(enabled){
  if(!batchHeading||!batchEnd)return;
  if(enabled&&!batch.isConnected){batchNodes=[];for(let el=batchHeading;el&&el!==batchEnd;el=el.nextElementSibling)batchNodes.push(el);batchHeading.before(batch);batch.append(...batchNodes);batch.open=false;}
  else if(!enabled&&batch.isConnected){batch.before(...batchNodes);batch.remove();}
 }
 // Selected-layer actions use the engine's single current selection and undo history.
 const selectedActions=make("div","experience-layer-actions");selectedActions.id="experience-layer-actions";selectedActions.hidden=true;
 const layerName=make("strong","experience-selected-name"),renameField=make("input");renameField.type="text";renameField.maxLength=100;renameField.setAttribute("aria-label","Selected layer name");
 const rename=button("Rename",()=>{const source=$("component-name");if(!selectedID||!source||!renameField.value.trim())return;source.value=renameField.value.trim();source.dispatchEvent(new Event("change",{bubbles:true}));});
 const renameRow=make("div","experience-rename-row");renameRow.append(renameField,rename);
 const layerButtons=make("div","experience-layer-buttons");
 const layerCommands=[["Visibility","layer-visibility"],["Duplicate","duplicate"],["Forward","front"],["Backward","back"],["Transform","move-mode"],["Delete","remove"]];
 const commandButtons=layerCommands.map(([label,id])=>{const b=button(label,()=>{if(!selectedID)return;if(id==="remove"&&!window.confirm("Delete the selected component? Undo can restore it."))return;if(id==="move-mode")tool(id);else invoke(id);});b.dataset.layerCommand=id;layerButtons.append(b);return {b,id};});
 selectedActions.append(layerName,renameRow,layerButtons);
 $("object-list").after(selectedActions);
 const layerSwitch=$("layer-view-switch"),layerDescription=$("layer-view-description"),artisticObjects=$("layer-artistic-objects"),propertyLinks=$("layer-property-links");
 let layerView="layers",layerContextOpen=false,layerBatchMode=false;
 const layerPin=button("Pin layers",()=>{layerPinned=!layerPinned;layerPin.setAttribute("aria-pressed",String(layerPinned));layerPin.textContent=layerPinned?"Unpin layers":"Pin layers";});layerPin.id="experience-layer-pin";layerPin.setAttribute("aria-pressed","false");
 const layerOptions=make("div","experience-layer-options"),batchToggle=button("Multi-select",()=>{layerBatchMode=!layerBatchMode;syncLayerContext();}),contextClose=button("Close actions",()=>{layerContextOpen=false;syncLayerContext();$("object-list").querySelector('.object-row[aria-pressed="true"]')?.closest(".object-entry")?.querySelector(".object-more")?.focus();});
 batchToggle.id="experience-layer-multi";batchToggle.setAttribute("aria-pressed","false");contextClose.id="experience-layer-context-close";contextClose.hidden=true;
 layerOptions.append(batchToggle,layerPin,contextClose);$("object-list").before(layerOptions);
 const layerPaint=button("Draw on canvas",()=>invoke("active-layer-paint"),"experience-active-layer-paint");layerPaint.id="experience-active-layer-paint";$("object-list").before(layerPaint);const layerIsolate=button("Isolate active layer",()=>invoke("active-layer-isolate"),"experience-active-layer-paint");layerIsolate.id="experience-active-layer-isolate";$("object-list").before(layerIsolate);
 const createLayer=make("details","experience-layer-create ice-stack-only"),createSummary=make("summary","","＋ Add layer"),createActions=make("div","experience-layer-create-actions");
 createSummary.id="experience-layer-create";createLayer.append(createSummary,createActions);
 for(const [name,id] of [["Vector layer","drawing-layer-new"],["Raster layer","layer-add-raster"],["Vector shape","layer-add-vector"]])createActions.append(button(name,()=>{createLayer.open=false;invoke(id);}));
 createActions.append(button("Ungrouped drawing",()=>{createLayer.open=false;const target=$("drawing-layer-target");target.value="";target.dispatchEvent(new Event("change",{bubbles:true}));}));
 $("layer-add-vector").parentElement.classList.add("ice-legacy-create");$("layer-add-vector").parentElement.before(createLayer);
 // Keep real layer rows immediately after two compact entry controls. Move
 // the same canonical search into the compact header and restore it in Classic.
 const layerSearch=$("layer-search").closest("label"),searchOrigin=doc.createComment("layer search origin"),listOrigin=doc.createComment("layer list origin");
 layerSearch.before(searchOrigin);$("object-list").before(listOrigin);
 const stackEntry=make("div","experience-layer-entry ice-stack-only"),activePaintTarget=make("div","experience-paint-target"),targetKind=make("small"),targetName=make("strong");activePaintTarget.append(targetKind,targetName);createLayer.before(stackEntry);stackEntry.append(activePaintTarget,createLayer);
 function syncLayerStackOrder(){if(body.classList.contains("experience")){if(layerSearch.parentElement!==stackEntry)stackEntry.append(layerSearch);if(stackEntry.nextSibling!==$("object-list"))stackEntry.after($("object-list"));}else{if(searchOrigin.nextSibling!==layerSearch)searchOrigin.after(layerSearch);if(listOrigin.nextSibling!==$("object-list"))listOrigin.after($("object-list"));}}


 const rasterActionPanel=$("layer-raster-inspector"),rasterActionOrigin=doc.createComment("raster action origin");rasterActionPanel.before(rasterActionOrigin);
 function syncLayerContext(){
  syncLayerStackOrder();if(body.classList.contains("experience")){if($("object-list").nextElementSibling!==rasterActionPanel)$("object-list").after(rasterActionPanel);}else if(rasterActionOrigin.nextSibling!==rasterActionPanel)rasterActionOrigin.after(rasterActionPanel);const enabled=body.classList.contains("experience"),stack=layerView==="layers";const target=$("drawing-layer-state");targetKind.textContent="PAINT TARGET · "+(target.dataset.targetKind||"Independent strokes");targetName.textContent=(target.dataset.targetName||"Ungrouped drawing")+(target.dataset.targetBlocked==="true"?" · unavailable":"");activePaintTarget.classList.toggle("blocked",target.dataset.targetBlocked==="true");
  layerPanel.classList.toggle("ice-context-open",enabled&&layerContextOpen);
  layerPanel.classList.toggle("ice-batch-mode",enabled&&layerBatchMode);
  layerOptions.hidden=!enabled||!stack;layerPaint.hidden=!enabled||!stack;const paint=$("active-layer-paint");if(paint){layerPaint.textContent=paint.textContent;layerPaint.disabled=paint.disabled;}layerIsolate.hidden=!enabled||!stack;const isolate=$("active-layer-isolate");if(isolate){layerIsolate.textContent=isolate.textContent;layerIsolate.disabled=isolate.disabled;layerIsolate.setAttribute("aria-pressed",isolate.getAttribute("aria-pressed")||"false");}contextClose.hidden=!layerContextOpen;
  batchToggle.setAttribute("aria-pressed",String(layerBatchMode));
  for(const row of $("object-list").querySelectorAll(".object-entry")){const active=row.querySelector('.object-row[aria-pressed="true"]');row.querySelector(".object-more")?.setAttribute("aria-expanded",String(!!active&&layerContextOpen));}
 }
 $("object-list").addEventListener("click",e=>{
  if(!body.classList.contains("experience"))return;
  const row=e.target.closest('.object-row[aria-pressed="true"]');
  if(row?.dataset.gestureSuppress==="true"){delete row.dataset.gestureSuppress;e.preventDefault();e.stopImmediatePropagation();return;}
  if(row&&!layerBatchMode){e.preventDefault();e.stopPropagation();layerContextOpen=!layerContextOpen;syncLayerContext();return;}
 },true);
 $("object-list").addEventListener("click",e=>{
  if(!body.classList.contains("experience"))return;
  const more=e.target.closest(".object-more");if(!more)return;const row=more.closest(".object-entry")?.querySelector(".object-row");if(!row)return;
  const wasSelected=row.getAttribute("aria-pressed")==="true";if(!wasSelected)row.click();
  layerContextOpen=!wasSelected||!layerContextOpen;syncLayerContext();
  if(layerContextOpen){const chosen=$("object-list").querySelector('.object-row[aria-pressed="true"]');chosen?.closest(".object-entry")?.querySelector(".object-more")?.focus({preventScroll:true});}
 });
 doc.addEventListener("inklith-layer-gesture-actions",e=>{if(!body.classList.contains("experience")||!rasterFocused())return;layerContextOpen=true;syncLayerContext();$("layer-raster-opacity-slider")?.scrollIntoView({block:"nearest"});});
 layerPanel.addEventListener("keydown",e=>{if(e.key==="Escape"&&layerContextOpen){layerContextOpen=false;syncLayerContext();$("object-list").querySelector('.object-row[aria-pressed="true"]')?.closest(".object-entry")?.querySelector(".object-more")?.focus();e.stopPropagation();}});
 // Keep the canonical controls in place. The three views only change presentation.
 const stackNodes=[$("layer-object-quick"),$("layer-add-vector").parentElement,layerPanel.querySelector('[data-jump="brush"]'),layerPanel.querySelector(".layer-browser-tools"),layerOptions.previousElementSibling,$("object-list"),layerPanel.querySelector(".ik-empty-layers"),$("layer-show-all").parentElement].filter(Boolean);
 for(const n of stackNodes)n.classList.add("ice-stack-only");
 selectedActions.classList.add("ice-selected-controls");$("layer-raster-inspector").classList.add("ice-selected-controls");$("layer-opacity-controls").classList.add("ice-selected-controls");$("layer-geometry").classList.add("ice-selected-controls");
 const viewDescriptions={layers:"Manage front-to-back paint order, visibility, locks and quick edits.",objects:"Choose an artwork object to edit its color or organize what belongs to it. The paint order stays in Layers.",properties:"Edit the current vector or raster selection; advanced controls open the corresponding workspace."};
 function setLayerView(view){
  if(!Object.hasOwn(viewDescriptions,view))return;layerView=view;layerPanel.dataset.layerView=view;if(view!=="layers")createLayer.open=false;
  $("layer-view-heading").textContent=({layers:"Layers",objects:"Objects",properties:"Properties"})[view];layerDescription.textContent=viewDescriptions[view];
  for(const b of layerSwitch.querySelectorAll("[data-layer-view]"))b.setAttribute("aria-pressed",String(b.dataset.layerView===view));
  propertyLinks.hidden=view!=="properties";if(view==="objects")artisticObjects.open=true;syncLayerContext();
 }
 for(const b of layerSwitch.querySelectorAll("[data-layer-view]"))b.onclick=()=>setLayerView(b.dataset.layerView);
 const markControls=$("secondary-layer-controls"),markOrigin=doc.createComment("layer marking origin");
 markControls.before(markOrigin);
 const layerBrowser=layerPanel.querySelector(".layer-browser-tools"),stackHelp=layerBrowser.nextElementSibling;
 const stackHelpOrigin=doc.createComment("paint order help origin");stackHelp.before(stackHelpOrigin);
 const expandRow=layerBrowser.querySelector(".grid2"),expandOrigin=doc.createComment("expand controls origin");expandRow.before(expandOrigin);
 function syncLayerViews(enabled){
  if(enabled){if(markControls.parentElement!==layerPanel) $("object-list").after(markControls);markControls.classList.add("ice-stack-only","ik-layer-mark-tools");
   if(stackHelp.previousElementSibling!==markControls)markControls.after(stackHelp);
   if(expandRow.previousElementSibling!==stackHelp)stackHelp.after(expandRow);
   for(const el of [stackHelp,expandRow])el.classList.add("ice-stack-only","ik-stack-secondary");
  }
  else {
   markOrigin.after(markControls);markControls.classList.remove("ice-stack-only","ik-layer-mark-tools");
   stackHelpOrigin.after(stackHelp);expandOrigin.after(expandRow);
   for(const el of [stackHelp,expandRow])el.classList.remove("ice-stack-only","ik-stack-secondary");
  }
  layerSwitch.hidden=layerDescription.hidden=!enabled;if(enabled)setLayerView(layerView);else{delete layerPanel.dataset.layerView;$("layer-view-heading").textContent="Layers & objects";propertyLinks.hidden=true;syncLayerContext();}}
 let selectedID="";
 function syncLayerActions(){
  const selectedRow=$("object-list")?.querySelector('.object-row[data-layer-type="vector"][aria-pressed="true"]'),id=selectedRow?.dataset.objectId||"";
  const enabled=body.classList.contains("experience");selectedActions.hidden=!enabled||!id;syncLayerContext();
  if(!id){selectedID="";return;}
  const source=$("component-name"),name=selectedRow.lastElementChild?.textContent||"Selected component";
  layerName.textContent=name;
  if(selectedID!==id||doc.activeElement!==renameField)renameField.value=source?.value||"";
  selectedID=id;
  for(const {b,id} of commandButtons){const original=$(id);b.disabled=!original||original.disabled;if(id==="layer-visibility")b.textContent=original?.textContent||"Visibility";}
 }
 // Gallery uses existing saved thumbnails, project metadata, import inputs and actions.
 const gallery=$("project-stage"),galleryActions=gallery.querySelector(".project-stage-actions"),galleryHeading=gallery.querySelector("h1");
 const galleryCard=make("div","experience-current-project");galleryCard.hidden=true;
 const activeInfo=make("div","experience-current-info"),activeName=make("strong"),activeStatus=make("small");activeInfo.append(make("span","experience-current-kicker","CURRENT ARTWORK"),activeName,activeStatus);
 const currentArtwork=make("div","experience-current-thumbnail");currentArtwork.id="experience-current-thumbnail";currentArtwork.setAttribute("aria-label","Current artwork preview");galleryCard.append(currentArtwork,activeInfo,button("Continue editing",()=>route("layers",false)),button("Rename project",()=>invoke("rename-project")),button("Project settings",()=>inspector(true)));
 galleryActions.before(galleryCard);
 const galleryImports=make("details","experience-gallery-imports"),importSummary=make("summary","","Import artwork or project"),importHost=make("div","experience-import-grid");
 galleryImports.dataset.menuCollapse="";
 galleryImports.append(importSummary,importHost);galleryImports.hidden=true;galleryActions.after(galleryImports);
 const importChoices=[
  ["import-svg","Bring in editable vector artwork from an SVG file."],
  ["import-psd","Restore supported RGB raster layers, basic folders and blending at their native pixels. Unsupported features are refused; never silently flattened."],
  ["import-project","Open an INKLITH artwork file with its editable content."],
  ["import-complete","Restore artwork, anatomy and project settings from a Studio ZIP or unified JSON backup."]
 ];
 const importNodes=importChoices.map(([id,description])=>{
  const input=$(id),node=input.closest("label"),marker=doc.createComment("gallery import origin");
  const host=make("div","experience-import-choice"),hint=make("p","hint",description);
  hint.id="gallery-"+id+"-hint";host.append(hint);importHost.append(host);
  return {input,node,marker,host,hint,originalDescription:input.getAttribute("aria-describedby")};
 });
 for(const {node,marker} of importNodes)node.before(marker);
 const galleryShared=button("Shared library",()=>route("shared",true));galleryShared.className="experience-gallery-shared";galleryShared.hidden=true;galleryActions.append(galleryShared);
 const galleryCount=make("p","experience-gallery-count");galleryCount.hidden=true;galleryImports.after(galleryCount);
 function syncGallery(){
  const enabled=body.classList.contains("experience"),active=enabled&&body.dataset.activePanel==="project";
  galleryCard.hidden=galleryImports.hidden=galleryShared.hidden=galleryCount.hidden=!enabled;const heading=enabled?"Your artwork":"Your studio";if(galleryHeading.textContent!==heading)galleryHeading.textContent=heading;
  if(!active)galleryImports.open=false;
  for(const {input,node,marker,host,hint,originalDescription} of importNodes){
   if(active&&node.parentNode!==host){host.prepend(node);if(input.id==="import-psd")host.append($("psd-import-status"));input.setAttribute("aria-describedby",[originalDescription,hint.id].filter(Boolean).join(" "));}
   else if(!active&&marker.nextSibling!==node){marker.after(node);if(input.id==="import-psd")node.after($("psd-import-status"));if(originalDescription)input.setAttribute("aria-describedby",originalDescription);else input.removeAttribute("aria-describedby");}
  }
  activeName.textContent=$("project-heading").textContent;activeStatus.textContent=$("save-state").textContent;
  const records=[...$("library").querySelectorAll("[data-project-name]")],shown=records.filter(row=>!row.hidden).length;records.forEach((row,i)=>{if(row.dataset.galleryRecent===undefined)row.dataset.galleryRecent=String(records.length-i);let options=row.querySelector(".experience-project-options");const remove=[...row.querySelectorAll("button")].find(b=>b.textContent.trim()==="Remove");if(enabled&&remove&&!options){options=make("details","experience-project-options");const toggle=make("summary","","⋯");toggle.setAttribute("aria-label","Project options for "+(row.querySelector("strong")?.textContent||"artwork"));remove.before(options);options.append(toggle,remove);}else if(!enabled&&options&&remove){options.before(remove);options.remove();}});if(active&&gallerySort.value==="name")sortGallery();
  galleryCount.textContent=shown+" saved "+(shown===1?"project":"projects")+(shown!==records.length?" of "+records.length:"");
  homeWorkspaces.hidden=!enabled;if(active)doc.dispatchEvent(new Event("inklith-gallery-preview"));
 }
 const homeWorkspaces=make("section","experience-home-workspaces");homeWorkspaces.id="experience-home-workspaces";homeWorkspaces.hidden=true;
 homeWorkspaces.append(make("h2","","Creative workspaces"));
 const homeCards=make("div","experience-home-workspace-grid");
 for(const [name,description,panel,show,full,action] of [
  ["Director","Develop briefs and review creative proposals.","ai",true,true],
  ["Body Studio","Place artwork on anatomy or a private photo.","body3d",false,false],
  ["Asset library","Browse and apply reusable creative resources.","assets",false,false],
  ["Production","Inspect, print and export the current artwork.","export",true,true],
  ["Ink & color","Find owned swatches, match artwork or plan a palette.","color",true,true,revealInkLibrary],
  ["3D tools","Turn an isolated image into editable volumes or build shapes.","geometry",true,true,reveal3DTools],
  ["Motion Studio","Animate registered layers or exact saved dimensional studies.","motion",false,false,()=>invoke("open-motion-assist")],
  ["Workflow guides","Choose an artist goal and reveal each real tool step by step.","guides",false,false,()=>invoke("studio-menu-open")]
 ].map(x=>x)){
  const card=button("",action||(()=>route(panel,show,full)),"experience-home-workspace-card");
  card.dataset.homeWorkspace=panel;card.append(make("strong","",name),make("span","",description));homeCards.append(card);
 }
 homeWorkspaces.append(homeCards);$("library").after(homeWorkspaces);
 // Reuse the original asset controls and previews. The classic shell restores
 // their original locations. Collection administration stays in its original panel.
 const assetStage=$("assets-stage"),assetHeader=assetStage.querySelector(".task-stage-header"),assetHeading=assetHeader.querySelector("h1"),assetHint=assetHeader.querySelector("p"),assetKicker=assetHeader.querySelector("small");
 const assetCards=[...assetStage.querySelectorAll(".asset-stage-grid>article")];
 const assetHosts=assetCards.map(card=>{const host=make("div","experience-asset-controls");host.hidden=true;card.querySelector(".asset-preview").before(host);return host;});
 const assetManage=button("Manage collections",()=>{closeMenus();inspector(true);},"experience-assets-manage");assetManage.id="experience-assets-manage";assetManage.hidden=true;assetHeader.append(assetManage);
 const assetSlots=[];
 function assetSlot(node,host){if(!node)throw Error("Missing asset browser control");const marker=doc.createComment("asset browser control origin");node.before(marker);assetSlots.push({node,marker,host});}
 const assetField=id=>$(id).closest("label");
 function assetGroup(host,title,nodes){
  const group=make("section","experience-asset-group");group.setAttribute("role","group");group.setAttribute("aria-label",title);
  group.append(make("h3","",title));host.append(group);
  for(const node of nodes)assetSlot(node,group);
 }
 assetGroup(assetHosts[0],"Find a studio asset",[$("asset-counts"),assetField("asset-search"),assetField("asset-kind"),assetField("asset-library")]);
 assetGroup(assetHosts[0],"Open selected resource",[$("asset-info"),$("asset-open"),$("asset-status")]);
 assetGroup(assetHosts[1],"Load a pack",[assetField("core-pack"),$("core-load")]);
 assetGroup(assetHosts[1],"Find an asset in the pack",[assetField("core-search"),assetField("core-item"),$("core-info")]);
 assetGroup(assetHosts[1],"Use or export",[$("core-use").parentElement,$("core-status")]);
 function syncAssetHome(){
  const enabled=body.classList.contains("experience"),active=enabled&&body.dataset.activePanel==="assets";
  assetManage.hidden=!enabled;
  for(const host of assetHosts)host.hidden=!active;
  const words=enabled?["HOME / ASSETS","Asset library","Browse the studio collection or load a Core pack, preview a resource, then apply it to its workspace."]:["MATERIALS / ASSETS","Asset browser","Select an asset or load an Asset Core pack using the inspector."];
  for(const [el,value] of [[assetKicker,words[0]],[assetHeading,words[1]],[assetHint,words[2]]])if(el.textContent!==value)el.textContent=value;
  for(const {node,marker,host} of assetSlots){if(active){if(node.parentNode!==host)host.append(node);}else if(marker.nextSibling!==node)marker.after(node);}
 }

 // Six configurable shortcuts; every action is an allowlisted existing command.
 const quickHost=make("div","experience-shortcut-host");quickHost.hidden=true;doc.querySelector(".workspace").append(quickHost);
 const shortcut=menu("experience-shortcuts","Quick",quickHost);shortcut.s.setAttribute("aria-label","QuickMenu shortcuts (Q)");
 const shortcutGrid=make("div","experience-shortcut-grid"),config=make("details","experience-shortcut-config");config.append(make("summary","","Customize shortcuts"));
 let shortcutIDs=normalizeQuickActions(null);try{shortcutIDs=normalizeQuickActions(JSON.parse(localStorage.getItem("inklith.experience.quick.v1")));}catch{}
 const shortcutSelects=[],shortcutButtons=[];
 function runShortcut(id){
  const a=QUICK_ACTIONS.find(a=>a.id===id);if(!a)return;
  closeMenus();
  if(a.kind==="tool")tool(a.target);else if(a.kind==="panel")route(a.target);else if(a.kind==="paint-toggle"){const erasing=["erase-mode","raster-erase-mode"].some(id=>$(id)?.getAttribute("aria-pressed")==="true");tool(erasing?"brush-mode":"erase-mode");}else if(a.kind==="ink"){if(a.target==="pick")doc.dispatchEvent(new Event("inklith-arm-canvas-ink"));else armInkFill();}else if(a.kind==="raster"){if(rasterFocused()&&!$(a.target)?.disabled)$(a.target)?.click();}else if(a.kind!=="selection"||selectedID)invoke(a.target);
 }
 function saveShortcuts(){try{localStorage.setItem("inklith.experience.quick.v1",JSON.stringify(shortcutIDs));}catch{}syncShortcuts();}
 for(let i=0;i<DEFAULT_QUICK_ACTIONS.length;i++){
  const b=button("",()=>runShortcut(shortcutIDs[i]));b.dataset.slot=String(i+1);shortcutGrid.append(b);shortcutButtons.push(b);
  const label=make("label","", "Slot "+(i+1)),s=make("select");s.setAttribute("aria-label","Shortcut slot "+(i+1));
  for(const a of QUICK_ACTIONS){const o=make("option","",a.label);o.value=a.id;s.append(o);}s.value=shortcutIDs[i];s.addEventListener("change",()=>{shortcutIDs[i]=s.value;shortcutIDs=normalizeQuickActions(shortcutIDs);saveShortcuts();});label.append(s);config.append(label);shortcutSelects.push(s);
 }
 config.append(button("Restore defaults",()=>{shortcutIDs=normalizeQuickActions(null);saveShortcuts();}));
 shortcut.content.append(make("h3","","QuickMenu"),shortcutGrid,config);
 const shortcutEntry=button("QuickMenu shortcuts",()=>{closeMenus();if(quickHost.hidden)route("layers",false);shortcut.d.open=true;});tools.content.prepend(shortcutEntry);
 function syncShortcuts(){
  const enabled=body.classList.contains("experience"),artwork=currentDestination(body.dataset.activeWorkspace)==="illustrate"&&!body.classList.contains("task-workspace");
  quickHost.hidden=!enabled||!artwork;shortcutEntry.hidden=!enabled||!artwork;if(quickHost.hidden)shortcut.d.open=false;
  shortcutIDs.forEach((id,i)=>{const a=QUICK_ACTIONS.find(a=>a.id===id),b=shortcutButtons[i];b.textContent=a.label;b.disabled=a.kind==="selection"&&!selectedID||a.kind==="command"&&!!$(a.target)?.disabled||a.kind==="raster"&&(!rasterFocused()||!!$(a.target)?.disabled);shortcutSelects[i].value=id;});
 }
 // Touch preferences are UI-only, not document properties.
 const fingerLabel=make("label","","Finger input"),fingerInput=make("select");fingerInput.setAttribute("aria-label","Finger input");
 for(const [id,label] of [["edit","Draw or edit"],["navigate","Navigate only (Pencil-first)"]]){const o=make("option","",label);o.value=id;fingerInput.append(o);}
 const gestureLabel=make("label","","QuickMenu gesture"),gestureInput=make("select");gestureInput.setAttribute("aria-label","QuickMenu gesture");
 for(const [id,label] of [["off","Off"],["hold","Three-finger hold"]]){const o=make("option","",label);o.value=id;gestureInput.append(o);}
 const historyLabel=make("label","","Continuous history gestures"),historyInput=make("select");historyInput.setAttribute("aria-label","Continuous history gestures");for(const [id,label] of [["on","On"],["off","Off"]]){const o=make("option","",label);o.value=id;historyInput.append(o);}
 const inkHoldLabel=make("label","","Hold to pick canvas color"),inkHoldInput=make("select");inkHoldInput.setAttribute("aria-label","Hold to pick canvas color");for(const [v,n] of [["on","On"],["off","Off"]])inkHoldInput.append(new Option(n,v));
 const delayLabel=make("label","","Color pickup hold delay"),delayInput=make("select");delayInput.setAttribute("aria-label","Color pickup hold delay");for(const [v,n] of [["300","Quick (0.3 s)"],["500","Standard (0.5 s)"],["750","Deliberate (0.75 s)"],["1000","Slow (1 s)"]])delayInput.append(new Option(n,v));delayInput.value="500";
 function setTouchPreferences(){
  body.dataset.experienceFingerInput=fingerInput.value==="navigate"?"navigate":"edit";
  body.dataset.experienceQuickGesture=gestureInput.value==="hold"?"hold":"off";
  body.dataset.experienceHistoryHold=historyInput.value==="off"?"off":"on";body.dataset.experienceInkHold=inkHoldInput.value==="off"?"off":"on";body.dataset.experienceInkDelay=delayInput.value||"500";delayInput.disabled=inkHoldInput.value==="off";
 }
 try{fingerInput.value=localStorage.getItem("inklith.experience.fingerInput")==="navigate"?"navigate":"edit";gestureInput.value=localStorage.getItem("inklith.experience.quickGesture")==="hold"?"hold":"off";historyInput.value=localStorage.getItem("inklith.experience.historyHold")==="off"?"off":"on";inkHoldInput.value=localStorage.getItem("inklith.experience.inkHold")==="off"?"off":"on";const delay=localStorage.getItem("inklith.experience.inkDelay");if(["300","500","750","1000"].includes(delay))delayInput.value=delay;}catch{}
 setTouchPreferences();
 for(const el of [fingerInput,gestureInput,historyInput,inkHoldInput,delayInput])el.addEventListener("change",()=>{setTouchPreferences();try{localStorage.setItem("inklith.experience.fingerInput",fingerInput.value);localStorage.setItem("inklith.experience.quickGesture",gestureInput.value);localStorage.setItem("inklith.experience.historyHold",historyInput.value);localStorage.setItem("inklith.experience.inkHold",inkHoldInput.value);localStorage.setItem("inklith.experience.inkDelay",delayInput.value);}catch{}});
 fingerLabel.append(fingerInput);gestureLabel.append(gestureInput);historyLabel.append(historyInput);inkHoldLabel.append(inkHoldInput);delayLabel.append(delayInput);preferenceActions.append(make("h3","","Touch & Pencil"),fingerLabel,inkHoldLabel,delayLabel,historyLabel,gestureLabel,make("p","hint","Two-finger tap / hold: undo / repeat undo. Three-finger tap / hold: redo / repeat redo. QuickMenu takes priority over repeat redo when assigned to three-finger hold. Two fingers move, zoom and rotate the canvas."));
 doc.addEventListener("inklith-experience-quick",()=>{if(!quickHost.hidden){closeMenus();shortcut.d.open=true;shortcut.s.focus();}});
 // Director: move actual controls, not copies, and preserve the existing provider boundary.
 const director=doc.querySelector('[data-panel="ai"]'),prompt=$("ai-prompt").closest("label"),taskTabs=director.querySelector(".task-tabs"),taskLabel=$("ai-mode").closest("label");
 const directorIntro=make("div","experience-director-intro");directorIntro.id="experience-director-intro";directorIntro.hidden=true;
 const introText=make("div"),introTitle=make("strong","","Develop your artwork"),introHint=make("p","hint","Prepare a brief, choose its inputs and review a proposal before applying it. Illustration remains a separate workspace.");
 introText.append(introTitle,introHint);
 const artworkPreview=button("View current artwork",()=>{closeMenus();if(!$("review-board").hidden)invoke("review-close");inspector(false);},"experience-director-artwork");artworkPreview.id="experience-director-artwork";
 directorIntro.append(introText,artworkPreview);taskTabs.before(directorIntro);
 const brief=make("div","experience-director-brief");brief.id="experience-director-brief";
 const intentTitle=make("h3","experience-director-intent"),intentHint=make("p","hint"),briefCount=make("small","experience-brief-count");
 brief.append(intentTitle,intentHint,briefCount);taskLabel.after(brief);
 const refPanel=make("details","experience-director-reference");refPanel.append(make("summary","","Reference & request inputs"));refPanel.id="experience-director-reference";
 const refHeader=make("h3","","References & request inputs"),refBody=make("div","experience-reference-body"),refImage=make("img","experience-reference-image");refImage.alt="Local reference preview";refImage.hidden=true;
 refHeader.id="experience-director-inputs-heading";
 const refStatus=make("p","hint"),refControls=make("div","experience-reference-controls"),inputSummary=make("p","experience-input-summary");inputSummary.setAttribute("role","status");
 const uploadGroup=make("div","experience-reference-group"),canvasGroup=make("div","experience-reference-group"),portfolioGroup=make("div","experience-reference-group");
 uploadGroup.id="experience-uploaded-reference";canvasGroup.id="experience-canvas-reference";portfolioGroup.id="experience-portfolio-reference";
 const uploadControls=make("div","experience-reference-controls"),canvasControls=make("div","experience-reference-controls"),portfolioControls=make("div","experience-reference-controls");
 const canvasHint=make("p","hint");
 refBody.append(refImage,refStatus);
 uploadGroup.append(make("h4","","1. Uploaded reference image"),refBody,uploadControls);
 canvasGroup.append(make("h4","","2. Current illustration canvas"),canvasHint,canvasControls);
 portfolioGroup.append(make("h4","","3. Approved portfolio"),portfolioControls);
 refControls.append(uploadGroup,canvasGroup,portfolioGroup);
 refPanel.append(refHeader,refControls,inputSummary);brief.after(refPanel);
 const artistic=make("details","experience-director-artistic");artistic.id="experience-director-artistic";
 const artisticHeading=make("summary","","Art direction & finish");artisticHeading.id="experience-director-artistic-heading";artistic.dataset.menuCollapse="";
 artistic.append(artisticHeading);const artHost=make("div","experience-director-art-host");artistic.append(artHost);refPanel.after(artistic);
 const workflowBox=make("details","experience-director-workflow");workflowBox.append(make("summary","","Model, workflow & consent"));workflowBox.id="experience-director-workflow";
 const workflowHeading=make("h3","","Workflow, model & permission");workflowHeading.id="experience-director-workflow-heading";
 workflowBox.append(workflowHeading);artistic.after(workflowBox);
 const proposalNotice=make("div","experience-director-proposal");proposalNotice.hidden=true;
 const proposalText=make("p","hint","A proposal is ready to inspect. The original remains unchanged until Apply.");
 proposalNotice.append(proposalText,button("Open proposal review",()=>showDirectorReview()));workflowBox.after(proposalNotice);
 // Mark each original location; the classic layout restores the same nodes.
 const slots=[];
 function slot(node,host){if(!node)return;const marker=doc.createComment("director control origin");node.before(marker);slots.push({node,marker,host});}
 const finishFirst=$("ai-finish").closest("label"),promptMarker=$("phone-prompt-origin");
 // Existing phone disclosure has already tagged the original artistic controls.
 for(let node=finishFirst;node&&node!==promptMarker;){
  const next=node.nextElementSibling;if(node.id!=="phone-director-settings"&&node!==prompt)slot(node,artHost);node=next;
 }
 slot($("ai-workflow").closest("label"),workflowBox);slot($("ai-workflow-hint"),workflowBox);
 slot($("ai-reference").closest("label"),uploadControls);
 slot($("import-reference").closest("label"),uploadControls);slot($("clear-reference"),uploadControls);
 slot($("ai-create-context"),canvasControls);slot($("ai-portfolio").closest("label"),portfolioControls);
 slot($("ai-engine-controls"),workflowBox);slot($("ai-plan-panel"),workflowBox);
 // Privacy and consent remain original controls; no request is triggered by a UI action here.
 const directorBrief=button("Brief",()=>showDirectorBrief(),"experience-direct");directorBrief.id="experience-director-brief-button";
 const directorReview=button("Review",()=>showDirectorReview(),"experience-direct");directorReview.id="experience-director-review-button";
 const directorSetup=menu("experience-director-setup","Setup");
 function focusDirector(target){
  closeMenus();inspector(true,true);
  if(target===artisticHeading)artistic.open=true;for(let a=target.parentElement;a;a=a.parentElement)if(a instanceof HTMLDetailsElement)a.open=true;
  if(target!==artisticHeading)target.setAttribute("tabindex","-1");
  target.scrollIntoView({block:"nearest"});target.focus({preventScroll:true});
 }
 actionGroup(directorSetup.content,"Before requesting a proposal",[
  button("What gets sent",()=>focusDirector(refHeader)),
  button("Model and permission",()=>focusDirector(workflowHeading)),
  button("Style and finish",()=>focusDirector(artisticHeading))
 ]);
 view.d.before(directorBrief,directorSetup.d,directorReview);
 function showDirectorBrief(){focusDirector(intentTitle);}
 function showDirectorReview(){
  closeMenus();
  if($("review-open").hidden||$("ai-submit").disabled)return;
  if(invoke("review-open")&&!$("review-board").hidden){
   inspector(false);const review=$("review-board");review.setAttribute("tabindex","-1");review.focus({preventScroll:true});
  }
 }
 function syncDirectorLayout(){
  const active=body.classList.contains("experience")&&body.dataset.activePanel==="ai";
  const enabled=body.classList.contains("experience");
  for(const el of [directorIntro,brief,refPanel,artistic,workflowBox])el.hidden=!active;
  for(const el of [directorBrief,directorReview,directorSetup.d])el.hidden=!active;
  tools.d.hidden=layers.hidden=edit.d.hidden=active||(enabled&&["project","shared","assets","body3d","placement","export","print","preflight"].includes(body.dataset.activePanel));
  if(active){
   if(prompt.parentNode!==brief)brief.insertBefore(prompt,briefCount);
   for(const {node,host} of slots)if(node.parentNode!==host)host.append(node);
  }else{
   for(const {node,marker} of slots)if(marker.nextSibling!==node)marker.after(node);
   const home=phone()?taskLabel:promptMarker;if(home.nextSibling!==prompt)home.after(prompt);
   artistic.open=false;
  }
  const task=$("ai-mode").value,intent=DIRECTOR_INTENT[task]||DIRECTOR_INTENT.edit;
  intentTitle.textContent=intent.title;intentHint.textContent=intent.hint;
  briefCount.textContent=$("ai-prompt").value.length.toLocaleString()+" / 8,000 brief characters · artistic settings share request budget";
  const reference=$("reference"),loaded=!reference.hidden&&!!reference.getAttribute("src");
  refImage.hidden=!loaded;
  if(loaded){const src=reference.getAttribute("src");if(refImage.getAttribute("src")!==src)refImage.setAttribute("src",src);}else if(refImage.hasAttribute("src"))refImage.removeAttribute("src");
  refStatus.textContent=loaded?($("ai-reference").checked?"Loaded image enabled for the next request. It is excluded from artwork exports.":"Loaded image is local only — not included in the next request."):"No image loaded. Optional: PNG, JPEG or WebP up to 20 MB.";
 canvasHint.textContent=task==="create"?"Optional: use the drawing already on your INKLITH canvas, not the uploaded image. Leave off for an independent design.":"This task automatically includes the current drawing and canvas preview.";

  const imageNative=task==="create"&&$("ai-engine").value==="image";
  const inputs=directorInputs({task,canvas:$("ai-include-canvas").checked,reference:$("ai-reference").checked,referenceLoaded:loaded,portfolio:$("ai-portfolio").checked,imageNative});
  const included=[inputs.reference?"loaded reference preview":null,inputs.canvas?"current artwork (canvas)":null,inputs.portfolio?"approved portfolio references":null].filter(Boolean);
  inputSummary.textContent="Paid request: brief and settings"+(included.length?"; also "+included.join(", "):"; no artwork/reference inputs enabled")+". "+(imageNative&&$("ai-portfolio").checked?"Disable private portfolio for the image engine before generating.":imageNative&&(inputs.canvas||inputs.reference)&&!$("ai-image-allow-inputs").checked?"Image-input permission required before generation.":"Review enabled inputs before submitting.");
  const ready=!$("review-open").hidden,busy=$("ai-submit").disabled;
  proposalNotice.hidden=!active||!ready;
  directorReview.disabled=!ready||busy;directorReview.textContent=busy?"Working…":"Review";
  directorBrief.setAttribute("aria-pressed",String(active&&!body.classList.contains("inspector-collapsed")&&!body.classList.contains("mobile-controls-closed")&&(!phone()||body.dataset.phoneSheet!=="canvas")));
  if(!enabled)proposalNotice.hidden=true;
 }
 for(const id of ["ai-prompt","ai-mode","ai-workflow","ai-engine","ai-include-canvas","ai-reference","ai-portfolio","ai-image-allow-inputs"])for(const event of ["input","change"])$(id).addEventListener(event,syncDirectorLayout);
 const directorObserver=new MutationObserver(syncDirectorLayout);
 directorObserver.observe($("reference"),{attributes:true,attributeFilter:["hidden","src"]});
 for(const id of ["review-open","ai-submit","review-board"])directorObserver.observe($(id),{attributes:true,attributeFilter:["hidden","disabled"]});
 // Body Studio has a separate camera and tattoo interaction model.
 const bodyCamera=menu("experience-body-camera","Camera"),bodyTattoo=menu("experience-body-tattoo","Tattoo"),bodyMore=menu("experience-body-more","Placement options");
 const bodyLayers=button("Layers",()=>{closeMenus();if(body.dataset.activePanel!=="body3d")route("body3d",true);else inspector(true);$("native-layer-stack").scrollIntoView({block:"nearest"});},"experience-direct");bodyLayers.id="experience-body-layers";bar.append(bodyLayers);
 const bodyCommands=[];
 function bodyCommand(label,id,after=null){
  const b=button(label,()=>{if(invoke(id)){closeMenus(true);after?.();}},"experience-choice");b.dataset.bodyCommand=id;bodyCommands.push({b,id});return b;
 }
 const regionHost=make("div","experience-body-region");
 const regionGroup=make("section","studio-action-group");
 regionGroup.setAttribute("role","group");regionGroup.setAttribute("aria-label","Body region & pose");
 regionGroup.append(make("h3","","Body region & pose"),regionHost);bodyCamera.content.append(regionGroup);
 const regionButtons=make("div","ik-region-choices");regionButtons.setAttribute("role","group");regionButtons.setAttribute("aria-label","Common anatomical regions");
 const regionSelect=$("native-uv-region");
 for(const [key,label] of [["headneck","Head & neck"],["torso","Torso"],["l-arm","Left arm"],["r-arm","Right arm"],["l-leg","Left leg"],["r-leg","Right leg"],["full","Full body"]]){
  const b=button(label,()=>{if(regionSelect.disabled||!Array.from(regionSelect.options).some(o=>o.value===key))return;regionSelect.value=key;regionSelect.dispatchEvent(new Event("change",{bubbles:true}));syncRegionChoices();});
  b.dataset.regionKey=key;regionButtons.append(b);
 }
 function syncRegionChoices(){for(const b of regionButtons.children){b.disabled=regionSelect.disabled||!Array.from(regionSelect.options).some(o=>o.value===b.dataset.regionKey);b.setAttribute("aria-pressed",String(regionSelect.value===b.dataset.regionKey));}}
 regionSelect.addEventListener("change",syncRegionChoices);regionHost.append(regionButtons);
 const regionNode=$("native-focus-controls"),regionMarker=doc.createComment("body region origin");regionNode.before(regionMarker);
 const cameraModes=BODY_TOOLS.camera.filter(([,id])=>id.startsWith("native-mode-"));
 const cameraViews=BODY_TOOLS.camera.filter(([,id])=>/^native-uv-(front|back|left|right)$/.test(id));
 const cameraZoom=BODY_TOOLS.camera.filter(([,id])=>id.startsWith("native-zoom-")||id==="native-camera-reset");
 for(const [name,items] of [["Camera movement",cameraModes],["Preset views",cameraViews],["Zoom & fit",cameraZoom]])
  actionGroup(bodyCamera.content,name,items.map(([label,id])=>bodyCommand(label,id)));
 actionGroup(bodyTattoo.content,"Add artwork",[bodyCommand("Add current artwork","native-uv-capture"),bodyCommand("Revise selected from current artwork","native-uv-revise"),button("Import tattoo or existing tattoo image",()=>{closeMenus(true);inspector(true);$("native-uv-image").click();})]);
 actionGroup(bodyTattoo.content,"Place & reshape",[...BODY_TOOLS.tattoo.map(([label,id])=>bodyCommand(label,id)),
  button("Size & rotation",()=>{closeMenus();inspector(true);bodySize.open=true;bodySize.scrollIntoView({block:"nearest"});bodySize.querySelector("summary")?.focus({preventScroll:true});})]);
 actionGroup(bodyMore.content,"Change presentation",[button("Photo mockup",()=>route("placement",true,true)),button("Anatomy settings",()=>{closeMenus();inspector(true,true);}),button("Client skin reference",()=>{closeMenus();inspector(true,true);bodyAppearance.open=true;const box=$("client-skin-reference");if(box){box.open=true;box.scrollIntoView({block:"nearest"});}}),button("Compare skin & tattoo appearance",()=>{closeMenus();invoke("native-appearance-open");})]);
 actionGroup(bodyMore.content,"Edit history",[bodyCommand("Undo tattoo edit","native-undo"),bodyCommand("Redo tattoo edit","native-redo")]);
 actionGroup(bodyMore.content,"Save & export",[bodyCommand("Save placement layout","native-uv-save"),bodyCommand("Export preview PNG","native-uv-view-export"),bodyCommand("Print selected tattoo packet","native-uv-print-packet"),bodyCommand("Print matching editable source","native-uv-print-source")]);
 const photoBack=button("3D anatomy",()=>route("body3d",false),"experience-direct");photoBack.id="experience-photo-back";bar.append(photoBack);
 const photoControls=button("Placement",()=>{closeMenus();inspector(true,true);},"experience-direct");photoControls.id="experience-photo-controls";bar.append(photoControls);
 const photoExport=button("Export",()=>invoke("placement-export"),"experience-direct");photoExport.id="experience-photo-export";bar.append(photoExport);
 const bodyPanel=doc.querySelector('[data-panel="body3d"]'),bodySize=make("details","experience-body-section");bodySize.id="experience-body-size";bodySize.append(make("summary","","Size, rotation & surface"));
 const bodySizeHost=make("div","experience-body-size-host");bodySize.append(bodySizeHost);
 const bodyWidth=$("native-uv-width").closest(".grid2"),bodySizeEnd=$("native-warp-panel");
 bodyWidth.before(bodySize);
 const sizeNodes=[];for(let el=bodyWidth;el&&el!==bodySizeEnd;el=el.nextElementSibling){const marker=doc.createComment("body size origin");el.before(marker);sizeNodes.push({node:el,marker});}
 const bodyAppearance=make("details","experience-body-section");bodyAppearance.id="experience-body-appearance";bodyAppearance.append(make("summary","","Anatomical appearance & camera"));
 const appearanceHost=make("div");bodyAppearance.append(appearanceHost);
 const appearanceHeading=[...bodyPanel.children].find(el=>el.tagName==="H3"&&el.textContent==="Anatomical appearance"),appearanceEnd=$("native-uv-view-export").closest(".grid2"),appearanceNodes=[];
 appearanceHeading.before(bodyAppearance);
 for(let el=appearanceHeading;el&&el!==appearanceEnd;el=el.nextElementSibling){const marker=doc.createComment("body appearance origin");el.before(marker);appearanceNodes.push({node:el,marker});}
 const summary=make("div","experience-body-summary");summary.id="experience-body-summary";
 const selectionTitle=make("strong"),selectionSize=make("small"),selectionHint=make("small");summary.append(selectionTitle,selectionSize,selectionHint);$("native-layer-stack").before(summary);
 const activeMode=make("div","experience-body-mode");activeMode.id="experience-body-mode";activeMode.setAttribute("role","status");
 const modeName=make("strong"),modeHint=make("small"),modeTools=make("div","ik-body-direct-tools");
 modeTools.setAttribute("role","group");modeTools.setAttribute("aria-label","Direct body tools");
 for(const [label,id] of [["Orbit","native-mode-orbit"],["Pan","native-mode-pan"],["Move","native-mode-move"],["Resize","native-mode-stretch"],["Rotate","native-mode-rotate"],["Warp","native-mode-warp"]]){
  const b=bodyCommand(label,id);delete b.dataset.bodyCommand;b.dataset.directBodyCommand=id;b.classList.add("ik-body-direct");modeTools.append(b);
 }
 const cameraGizmo=make("div","ik-camera-gizmo");cameraGizmo.setAttribute("role","group");cameraGizmo.setAttribute("aria-label","Camera view presets");
 for(const [label,id] of [["Front","native-uv-front"],["Left","native-uv-left"],["Right","native-uv-right"],["Back","native-uv-back"]]){const b=bodyCommand(label,id);delete b.dataset.bodyCommand;b.dataset.directBodyCommand=id;cameraGizmo.append(b);}
 activeMode.append(modeName,modeTools,modeHint,cameraGizmo);$("native-stage").querySelector(".native-stage-model").before(activeMode);
 function syncBodyLayout(){
  const enabled=body.classList.contains("experience"),anatomy=enabled&&body.dataset.activePanel==="body3d",photo=enabled&&body.dataset.activePanel==="placement";
  for(const el of [bodyCamera.d,bodyTattoo.d,bodyMore.d,bodyLayers])el.hidden=!anatomy;
  for(const el of [photoBack,photoControls,photoExport])el.hidden=!photo;
  if(anatomy||photo){tools.d.hidden=layers.hidden=edit.d.hidden=true;view.d.hidden=true;}else view.d.hidden=enabled&&body.dataset.activeWorkspace==="production";
  for(const el of [bodySize,bodyAppearance,summary,activeMode])el.hidden=!anatomy;const flow=$("experience-body-workflow");if(flow){flow.hidden=!anatomy;for(const b of flow.querySelectorAll("[data-body-workflow]"))b.disabled=!!$(b.dataset.bodyWorkflow)?.disabled;}
  for(const [records,host] of [[sizeNodes,bodySizeHost],[appearanceNodes,appearanceHost]])for(const {node,marker} of records){if(anatomy){if(node.parentNode!==host)host.append(node);}else if(marker.nextSibling!==node)marker.after(node);}
  if(anatomy){if(regionNode.parentNode!==regionHost)regionHost.append(regionNode);}else if(regionMarker.nextSibling!==regionNode)regionMarker.after(regionNode);
  if(!anatomy){bodySize.open=false;bodyAppearance.open=false;return;}
  const selected=$("native-uv-list").value,locked=$("native-layer-lock").checked;
  selectionTitle.textContent=selected?$("native-layer-name").value||"Selected tattoo":"No tattoo selected";
  selectionSize.textContent=selected?$("native-uv-width").value+" × "+$("native-uv-art-height").value+" in · approximate projected size":"Add current artwork or import an image to begin.";
  selectionHint.textContent=selected?(locked?"Locked — placement changes disabled":$("native-uv-visible").checked?"Visible on anatomy":"Hidden on anatomy"):"";
  const mode=[...BODY_TOOLS.camera,...BODY_TOOLS.tattoo].find(([,id])=>id.startsWith("native-mode-")&&$(id).getAttribute("aria-pressed")==="true");
  const cameraMode=mode&&BODY_TOOLS.camera.some(([,id])=>id===mode[1]);
  modeName.textContent=mode?(cameraMode?"Camera · ":"Tattoo · ")+mode[0]:"Body Studio";
  modeHint.textContent=$("native-gesture-hint").textContent;
  for(const {b,id} of bodyCommands){const src=$(id);b.disabled=!src||src.disabled;if(id.startsWith("native-mode-"))b.setAttribute("aria-pressed",src.getAttribute("aria-pressed")==="true"?"true":"false");}
  bodyCamera.s.textContent=cameraMode?"Camera · "+mode[0]:"Camera";
  syncRegionChoices();
  bodyTattoo.s.textContent=!cameraMode&&mode?"Tattoo · "+mode[0]:"Tattoo";
 }
 // Visible anatomy task actions live with the inspector and invoke its
 // authoritative controls; camera/gesture modes remain in the existing menus.
 const bodyWorkflow=make("section","studio-feature-guide experience-body-workflow");bodyWorkflow.id="experience-body-workflow";bodyWorkflow.setAttribute("aria-label","Body Studio workflow");
 bodyWorkflow.append(make("h3","","Build a tattoo composition"),make("p","hint","1. Choose anatomy · 2. Place and size artwork · 3. Compare and export."));
 const bodyWorkflowGrid=make("div","studio-feature-grid");
 for(const [title,detail,id] of [["Place artwork","Add the current editable artwork","native-uv-capture"],["Revise selected tattoo","Keep placement while updating the artwork","native-uv-revise"],["Add reference","Import a separate existing tattoo","native-uv-image"],["Compare appearance","Same pose, skin and digital ink studies","native-appearance-open"],["Export preview","Render the actual anatomy as PNG","native-uv-view-export"],["Print selected tattoo","Flat calibrated stencil and selected ink reference","native-uv-print-packet"]]){
  const b=button(title,()=>{if(id==="native-uv-image"){inspector(true);invoke(id);}else invoke(id);},"experience-body-workflow-action");b.dataset.bodyWorkflow=id;b.append(make("small","",detail));bodyWorkflowGrid.append(b);
 }
 bodyWorkflow.append(bodyWorkflowGrid);bodyPanel.prepend(bodyWorkflow);
 const bodyObserver=new MutationObserver(syncBodyLayout);
 for(const {id} of bodyCommands)bodyObserver.observe($(id),{attributes:true,attributeFilter:["disabled","aria-pressed"]});
 for(const id of ["native-layer-stack","native-uv-list","native-gesture-hint","native-uv-region-info"])bodyObserver.observe($(id),{childList:true,subtree:true,characterData:true});
 for(const id of ["native-uv-width","native-uv-art-height","native-layer-name","native-layer-lock","native-uv-visible"])for(const event of ["input","change"])$(id).addEventListener(event,syncBodyLayout);
 // Production intent hub: keep every original exporter and its validation path.
 const productionPanel=doc.querySelector('[data-panel="export"]'),productionHeading=productionPanel.querySelector(".ik-panel-heading");
 const productionHub=make("div","experience-production-hub");productionHub.id="experience-production-hub";productionHub.hidden=true;
 const productionTitle=make("h3","","What are you making?"),productionName=make("p","hint"),productionGrid=make("div","experience-production-grid");
 productionHub.append(productionTitle,productionName,productionGrid);productionHeading.after(productionHub);
 const intentSections=new Map(),intentButtons=new Map(),productionSlots=[];
 let productionIntent="share";
 function productionSlot(node,host){if(!node)return;const marker=doc.createComment("production control origin");node.before(marker);productionSlots.push({node,marker,host});}
 function selectProduction(id){
  if(!PRODUCTION_INTENTS.some(x=>x.id===id))return;
  productionIntent=id;
  for(const [key,section] of intentSections)section.hidden=key!==id;
  for(const [key,b] of intentButtons)b.setAttribute("aria-pressed",String(key===id));
 }
 const exportGroups=[
  ["Deliver or keep editing",["share","edit"]],
  ["Tattoo & placement",["tattoo","present"]],
  ["Animation & backup",["animate","archive"]]
 ];
 for(const [label,ids] of exportGroups){
  const group=make("section","studio-production-group");group.setAttribute("role","group");group.setAttribute("aria-label",label);
  const groupChoices=make("div","studio-production-choices");group.append(make("h4","",label),groupChoices);productionGrid.append(group);
  for(const id of ids){
   const intent=PRODUCTION_INTENTS.find(x=>x.id===id);
   const section=make("section","experience-production-section");section.dataset.productionSection=id;section.id="production-task-"+id;
   const heading=make("h3","",intent.label);heading.id="production-task-title-"+id;heading.tabIndex=-1;section.setAttribute("aria-labelledby",heading.id);
   const b=button("",()=>{selectProduction(id);heading.scrollIntoView({block:"nearest"});heading.focus({preventScroll:true});});
   b.dataset.productionIntent=id;b.setAttribute("aria-controls",section.id);
   b.append(make("strong","",intent.label),make("small","",intent.description));groupChoices.append(b);intentButtons.set(id,b);
   section.append(heading,make("p","hint",intent.description));productionHub.append(section);intentSections.set(id,section);
  }
 }
 const share=intentSections.get("share"),editing=intentSections.get("edit"),tattoo=intentSections.get("tattoo"),present=intentSections.get("present"),archive=intentSections.get("archive"),animate=intentSections.get("animate");
 // Shared raster resolution remains one canonical control, used by both PNG and PSD.
 const resolution=$("resolution").closest("label"),resolutionHost=make("div","experience-production-resolution");productionGrid.after(resolutionHost);productionSlot(resolution,resolutionHost);
 for(const id of ["export-png","export-transparent","export-print-png","export-svg"])productionSlot($(id),share);
 share.append(make("p","hint","PNG is a flattened image. SVG retains vector artwork and may contain embedded pixels."));
 for(const id of ["export-psd","export-project"])productionSlot($(id),editing);
 // Move the complete PSD controls, including diagnostics and prepared download.
 const psdFirst=$("psd-layer-mode").closest("label"),motionDetails=$("export-motion").closest("details");
 for(let el=psdFirst;el&&el!==motionDetails;el=el.nextElementSibling)productionSlot(el,editing);
 editing.append(button("Export editable SVG",()=>invoke("export-svg")));
 tattoo.append(button("Size & print PDF",()=>route("print",true,true)),button("Tattoo preflight",()=>route("preflight",true,true)),button("Linework Studio",()=>route("linework",true,true)),make("p","hint","Print at 100% and verify the calibration bar. Sampled analysis and automatic linework require artist review."));
 present.append(button("3D anatomy",()=>route("body3d",false)),button("Private photo mockup",()=>route("placement",true,true)),make("p","hint","Open the relevant placement workspace to prepare and export the preview. Photos stay local."));
 productionSlot($("export-complete"),archive);productionSlot($("export-studio-archive"),archive);
 archive.append(make("p","hint","Studio ZIP includes saved Motion and geometry for this artwork revision. JSON includes artwork, anatomy and settings only. Only explicitly retained project reference previews and notes are included; temporary client photos and personal ink inventory are not embedded. Do not share private project backups without consent."));
 productionSlot(motionDetails,animate);
 animate.append(make("p","hint","Animate directly in Motion Assist, or export a registered package for compatible external animation tools. Original illustration stays unchanged."));
 const productionShare=make("div","experience-production-share");productionHub.append(productionShare);for(const id of ["share-last","share-hint"])productionSlot($(id),productionShare);
 const productionBack=button("Export hub",()=>route("export",true,true),"experience-direct");productionBack.id="experience-production-back";bar.append(productionBack);
 const productionPrint=button("Print",()=>route("print",true,true),"experience-direct");productionPrint.id="experience-production-print";bar.append(productionPrint);
 const productionCheck=button("Preflight",()=>route("preflight",true,true),"experience-direct");productionCheck.id="experience-production-check";bar.append(productionCheck);
 const productionCanvas=button("Canvas / controls",()=>{closeMenus();const hidden=phone()?body.dataset.phoneSheet==="canvas":compact()?body.classList.contains("mobile-controls-closed"):body.classList.contains("inspector-collapsed");inspector(hidden,true);},"experience-direct");productionCanvas.id="experience-production-canvas";bar.append(productionCanvas);
 function syncProductionLayout(){
  const enabled=body.classList.contains("experience"),active=enabled&&body.dataset.activeWorkspace==="production",exporting=active&&body.dataset.activePanel==="export";
  productionHub.hidden=!exporting;
  for(const el of [productionBack,productionPrint,productionCheck,productionCanvas])el.hidden=!active;
  if(active){tools.d.hidden=layers.hidden=edit.d.hidden=view.d.hidden=true;}
  for(const {node,marker,host} of productionSlots){if(exporting){if(node.parentNode!==host)host.append(node);}else if(marker.nextSibling!==node)marker.after(node);}
  if(exporting){
   productionName.textContent=$("project-heading").textContent+" · "+$("stats").textContent;
   selectProduction(productionIntent);
   resolutionHost.hidden=!["share","edit"].includes(productionIntent);
  }
  for(const [el,panel] of [[productionBack,"export"],[productionPrint,"print"],[productionCheck,"preflight"]])el.setAttribute("aria-pressed",String(active&&body.dataset.activePanel===panel));
 }
 const productionObserver=new MutationObserver(syncProductionLayout);
 for(const id of ["project-heading","stats"])productionObserver.observe($(id),{childList:true,characterData:true,subtree:true});
 for(const [id,b] of intentButtons)b.addEventListener("click",()=>{resolutionHost.hidden=!["share","edit"].includes(id);});
 const leftHand=button("Move paint controls to right",()=>{const right=!body.classList.contains("experience-rail-right");body.classList.toggle("experience-rail-right",right);leftHand.textContent=right?"Move paint controls to left":"Move paint controls to right";try{localStorage.setItem("inklith.experience.railSide",right?"right":"left");}catch{}});
 preferenceActions.append(make("h3","","Interface"),leftHand);
 const themeChoice=make("select");themeChoice.setAttribute("aria-label","Illustrate interface theme");const themeSource=$("theme");for(const opt of themeSource.options)themeChoice.append(new Option(opt.textContent,opt.value));themeChoice.value=themeSource.value;themeChoice.addEventListener("change",()=>{themeSource.value=themeChoice.value;themeSource.dispatchEvent(new Event("change",{bubbles:true}));});themeSource.addEventListener("change",()=>{themeChoice.value=themeSource.value;});preferenceActions.append(labeled("Theme",themeChoice));
 view.d.addEventListener("toggle",()=>{if(view.d.open)themeChoice.value=themeSource.value;});
 try{if(localStorage.getItem("inklith.experience.railSide")==="right"){body.classList.add("experience-rail-right");leftHand.textContent="Move paint controls to left";}}catch{}
 bar.append(homeNav);legacy.after(bar);
 const header=doc.querySelector("header.top"),headerActions=header.querySelector(".header-actions");header.insertBefore(modes,headerActions);
 headerActions.prepend(view.d);headerActions.append(fullscreenButton,fullscreenStatus);view.s.textContent="Actions";
 const directorContext=button("Director",()=>{if(body.dataset.activePanel==="ai"){body.dataset.creativeIntent="illustrate";route("layers",false);}else{body.dataset.creativeIntent="illustrate";route("ai",true,false);}},"experience-direct experience-director-context");directorContext.id="experience-director-context";headerActions.prepend(directorContext);
 const artistTasks=make("div","experience-artist-task-tools");artistTasks.id="experience-artist-task-tools";bar.append(artistTasks);
 const inkAction=destinationButtons.find(x=>x.id==="ink").b,geometryAction=destinationButtons.find(x=>x.id==="geometry").b,bodyAction=destinationButtons.find(x=>x.id==="body").b,motionAction=destinationButtons.find(x=>x.id==="motion").b;
 const tattooSteps=make("div","experience-tattoo-steps");tattooSteps.id="experience-tattoo-steps";tattooSteps.setAttribute("aria-label","Tattoo workflow");
 const step=(label,panel)=>{const b=button(label,()=>{body.dataset.creativeIntent="tattoo";route(panel,true,panel!=="body3d");},"experience-direct");b.dataset.tattooStep=panel;tattooSteps.append(b);return b;};
 inkAction.addEventListener("click",()=>{body.dataset.creativeIntent="tattoo";},{capture:true});tattooSteps.append(inkAction);step("Placement","body3d");step("Stencil & print","print");step("Preflight","preflight");bar.prepend(tattooSteps);
 // Keep original command identifiers discoverable from their actual artist context.
 // One Studio doorway; build choices belong in the dimensional workspace.
 artistTasks.append(geometryAction);
 const advancedDestinations=make("div","experience-advanced-destinations");advancedDestinations.append(bodyAction,motionAction);edit.content.append(advancedDestinations);
 const galleryOptions=make("details","experience-gallery-options");galleryOptions.append(make("summary","","More project actions"));
 const oldGalleryButtons=[...galleryActions.querySelectorAll("button")].filter(b=>!b.matches('[data-action="new-named-project"]'));for(const b of oldGalleryButtons)galleryOptions.append(b);
 galleryActions.append(galleryOptions);const galleryNew=galleryActions.querySelector('[data-action="new-named-project"]');galleryNew.classList.add("primary");
 galleryActions.insertBefore(galleryImports,galleryOptions);const gallerySort=make("select");gallerySort.id="experience-gallery-sort";gallerySort.setAttribute("aria-label","Sort artwork");gallerySort.append(new Option("Recently edited","recent"),new Option("Name A–Z","name"));galleryActions.insertBefore(gallerySort,galleryImports);gallerySort.onchange=()=>sortGallery();let sortingGallery=false;function sortGallery(){if(sortingGallery)return;sortingGallery=true;try{const list=$("library"),cards=[...list.querySelectorAll(":scope > [data-project-name]")];const desired=[...cards].sort(gallerySort.value==="name"?(a,b)=>a.dataset.projectName.localeCompare(b.dataset.projectName):(a,b)=>Number(b.dataset.galleryRecent||0)-Number(a.dataset.galleryRecent||0));if(desired.some((card,i)=>card!==cards[i]))for(const card of desired)list.append(card);}finally{sortingGallery=false;}}gallery.querySelector("#library").after(galleryCard,homeWorkspaces);galleryOptions.append(homeButtons.get("assets"),homeButtons.get("projects"));
 projectActions.append(homeButtons.get("director"),homeButtons.get("body"));
 // Native header history is the single accessible visual history surface.
 railHistory.hidden=true;
 function syncProfessionalShell(){
  const enabled=body.classList.contains("experience"),panel=body.dataset.activePanel,primary=primaryDestination(body.dataset.activeWorkspace,panel,body.dataset.creativeIntent),galleryMode=primary==="gallery",tattoo=primary==="tattoo";
  body.dataset.professionalWorkspace=enabled?primary:"classic";if(enabled&&panel==="ai"){if(localCreate.nextElementSibling!==taskTabs)localCreate.after(taskTabs,taskLabel,brief);}else{if(directorTaskMarker.nextSibling!==taskTabs)directorTaskMarker.after(taskTabs);if(directorTaskLabelMarker.nextSibling!==taskLabel)directorTaskLabelMarker.after(taskLabel);if(directorBriefMarker.nextSibling!==brief)directorBriefMarker.after(brief);}const compactDirector=enabled&&phone()?edit.content:enabled&&compact()?artistTasks:headerActions;if(directorContext.parentElement!==compactDirector)compactDirector.prepend(directorContext);const geometryHost=artistTasks;if(geometryAction.parentElement!==geometryHost)geometryHost.append(geometryAction);if(enabled&&panel==="layers"){ $("workspace-label").textContent="Layers";const x=$("layer-view-switch")?.querySelector("[data-layer-view=objects]");if(x)x.textContent="Elements";}
  modes.hidden=!enabled;view.d.hidden=!enabled;directorContext.hidden=!enabled||galleryMode;directorContext.setAttribute("aria-pressed",String(panel==="ai"));
  artistTasks.hidden=!enabled||primary!=="illustrate"||panel==="ai";geometryAction.setAttribute("aria-pressed",String(panel==="geometry"));
  tattooSteps.hidden=!enabled||!tattoo;if(enabled&&tattoo){productionPrint.hidden=true;productionCheck.hidden=true;}for(const b of tattooSteps.querySelectorAll("[data-tattoo-step]"))b.setAttribute("aria-pressed",String(b.dataset.tattooStep===panel));inkAction.setAttribute("aria-pressed",String(panel==="color"&&tattoo));
  bar.hidden=!enabled||galleryMode;
  for(const b of modes.querySelectorAll("[data-destination]")){b.setAttribute("aria-current",b.dataset.destination===primary?"page":"false");if(b.dataset.destination==="motion")b.disabled=!!$("open-motion-assist")?.disabled;}
  // The contextual Director stays beside the artwork on desktop. Phone controls remain a sheet.
  if(panel==="ai"){directorIntro.querySelector("strong").textContent="Create & refine";directorIntro.querySelector("p").textContent="Optional collaborator. The original remains unchanged until you apply a reviewed proposal.";}
  // Gallery shows artwork first, not a catalogue of all development studios.
  homeWorkspaces.hidden=true;galleryCard.hidden=!enabled||!galleryMode;gallerySort.hidden=!enabled;galleryOptions.hidden=!enabled;galleryOptions.open=galleryOptions.open&&galleryMode;for(const b of oldGalleryButtons){if(enabled&&b.parentElement!==galleryOptions)galleryOptions.prepend(b);else if(!enabled&&b.parentElement!==galleryActions)galleryActions.insertBefore(b,galleryOptions);}
 }
 const availability=make("p","experience-director-availability","Checking private service availability…");availability.id="experience-director-availability";availability.setAttribute("role","status");directorIntro.after(availability);let providerState="unknown",providerCheck=null;
 async function checkDirectorAvailability(){if(providerCheck)return;providerState="checking";availability.textContent="Checking private service availability…";providerCheck=(async()=>{try{const response=await fetch("/api/ai/status",{credentials:"same-origin",cache:"no-store"});const data=await response.json();providerState=response.ok&&data.configured===true?"available":"unavailable";availability.textContent=providerState==="available"?"Private generation is available. Requests still require your explicit action and consent.":"Private generation is unavailable. You can still use the local editable artwork tools without paid inference.";}catch{providerState="unavailable";availability.textContent="Private generation service could not be reached. Local artwork tools are available.";}finally{providerCheck=null;syncProviderAvailability();}})();}
 function syncProviderAvailability(){const active=body.classList.contains("experience")&&body.dataset.activePanel==="ai";availability.hidden=!active;availability.dataset.state=providerState;localCreate.hidden=!(active&&providerState!=="available");body.dataset.directorUnavailable=String(active&&providerState!=="available");if(active&&providerState==="unknown")checkDirectorAvailability();const generate=$("ai-submit");if(active&&providerState!=="available"){generate.setAttribute("aria-describedby","experience-director-availability");generate.setAttribute("aria-disabled","true");}else if(generate.getAttribute("aria-describedby")==="experience-director-availability"){generate.removeAttribute("aria-describedby");generate.removeAttribute("aria-disabled");}}
 $("ai-status").addEventListener("click",()=>{providerState="unknown";checkDirectorAvailability();});
 const localCreate=button("Create locally (no paid request)",()=>{body.dataset.creativeIntent="illustrate";route("geometry",true,true);const target=$("creative-preview");if(target){target.closest("details").open=true;target.scrollIntoView({block:"nearest"});}},"experience-director-local");availability.after(localCreate);director.prepend(directorIntro,availability,localCreate);const directorTaskMarker=doc.createComment("director task location"),directorTaskLabelMarker=doc.createComment("director mode location"),directorBriefMarker=doc.createComment("director brief location");taskTabs.before(directorTaskMarker);taskLabel.before(directorTaskLabelMarker);brief.before(directorBriefMarker);

 const toggle=button("Try canvas-first interface",()=>{setEnabled(!body.classList.contains("experience"));try{localStorage.setItem(pref,body.classList.contains("experience")?"1":"0");}catch{}doc.querySelector(".account-menu")?.removeAttribute("open");});toggle.id="experience-toggle";($("studio-appearance")||account).append(toggle);
 function sync(){
  if(!body.classList.contains("experience"))return;
  const dest=currentDestination(body.dataset.activeWorkspace);if(dest!=="illustrate"&&body.classList.contains("experience-distraction-free"))setDistractionFree(false);const primary=primaryDestination(body.dataset.activeWorkspace,body.dataset.activePanel,body.dataset.creativeIntent);
  for(const b of modes.querySelectorAll("[data-destination]"))b.setAttribute("aria-current",b.dataset.destination===primary?"page":"false");
  for(const b of bar.querySelectorAll("[data-command]")){const src=$(b.dataset.command);b.disabled=!src||src.disabled;b.setAttribute("aria-pressed",src?.getAttribute("aria-pressed")==="true"?"true":"false");}
  const active=Object.keys(PAINT_FIELDS).find(id=>$(id+"-mode")?.getAttribute("aria-pressed")==="true");
  const artwork=dest==="illustrate"&&!body.classList.contains("task-workspace");const ids=artwork?(PAINT_FIELDS[active]||[null,null,null]):[null,null,null];
  fields.forEach(({l,i},n)=>{const src=ids[n]?$(ids[n]):null;l.hidden=!src;i.dataset.source=src?.id||"";if(src){if(i.type==="range"){i.min=src.min;i.max=src.max;i.step=src.step||"1";}if(doc.activeElement!==i)i.value=src.value;}});
  animateDirect.hidden=!artwork;
  quick.hidden=!ids.some(Boolean);
  rail.hidden=!artwork||!ids.some(Boolean);syncRailHistory();
  railFields.forEach(({l,i,out},n)=>{const src=ids[n]?$(ids[n]):null;l.hidden=!src;i.dataset.source=src?.id||"";if(src){i.min=src.min;i.max=src.max;i.step=src.step||"1";if(doc.activeElement!==i)i.value=src.value;out.textContent=i.value+(n===1?"%":"");}});
  if(ids[2])lastPaintInk=ids[2];else if(active==="erase"||active==="raster-erase")lastPaintInk="brush-color";
  const nextInk=artwork?(ids[2]||(rasterFocused()?"brush-color":lastPaintInk)):null;ink.d.hidden=!artwork;library.d.hidden=!artwork;
  if(inkSource!==nextInk||lastInk!==$(nextInk)?.value){inkSource=nextInk;lastInk=nextInk?$(nextInk).value:null;if(lastInk)inkHSV=hexToHSV(lastInk);renderInk();}
  syncArtTools(artwork,active);syncPixelMenu();syncFillTolerance();
  const paintState=$("drawing-layer-state");if(paintTargetLabel.parentElement!==layers)layers.append(paintTargetLabel);paintTargetLabel.hidden=!artwork||!paintState?.dataset.targetName;paintTargetLabel.textContent=paintState?.dataset.targetName||"";layers.title=paintState?.textContent||"Layers";layers.setAttribute("aria-label","Layers");
  layers.setAttribute("aria-expanded",String(layersVisible()));
  syncLayerActions();syncGallery();syncShortcuts();syncDirectorLayout();syncBodyLayout();syncProductionLayout();syncHomeNavigation();syncAssetHome();syncStudioDestinations();syncProfessionalShell();syncProviderAvailability();localCreate.hidden=!(body.dataset.activePanel==="ai"&&providerState!=="available");
  if(doc.activeElement!==range&&$("zoom"))range.value=$("zoom").value;
 }
 function setEnabled(enabled){
  if(!enabled)doc.dispatchEvent(new Event("inklith-exit-layer-isolation"));
  body.classList.toggle("experience",enabled);bar.hidden=!enabled;toggle.textContent=enabled?"Return to classic interface":"Try canvas-first interface";
  foldBatch(enabled);syncLayerViews(enabled);
  if(enabled){if(currentDestination(body.dataset.activeWorkspace)==="illustrate"||body.dataset.activePanel==="project")inspector(false);sync();}
  else{closeMenus();syncBrushLibrary();rail.hidden=true;body.classList.remove("experience-view-controls","experience-distraction-free","studio-fullscreen-fallback");fallbackFullscreen=false;focusExit.hidden=true;syncFullscreen();}
  syncLayerActions();syncGallery();syncShortcuts();syncDirectorLayout();syncBodyLayout();syncProductionLayout();syncHomeNavigation();syncAssetHome();syncStudioDestinations();syncProfessionalShell();syncProviderAvailability();localCreate.hidden=!(enabled&&body.dataset.activePanel==="ai"&&providerState!=="available");
  window.dispatchEvent(new Event("resize"));
 }
 doc.addEventListener("pointerdown",e=>{if(openMenu&&!openMenu.contains(e.target)){if(openMenu===ink.d&&inkPinned&&e.target.closest?.("#viewport"))return;closeMenus();}});
 doc.addEventListener("keydown",e=>{if($("shape-picker-dialog").open)return;if(e.key==="Escape"&&body.classList.contains("experience-distraction-free")){setDistractionFree(false);e.preventDefault();return;}if(e.key==="Escape"&&openMenu){closeMenus(true);return;}if(e.ctrlKey||e.metaKey||e.altKey||e.repeat||e.defaultPrevented||e.target?.closest?.("input,textarea,select,[contenteditable=true]")||quickHost.hidden)return;
  const key=e.key.toLowerCase();
  if(key==="q"){e.preventDefault();const wasOpen=shortcut.d.open;closeMenus();shortcut.d.open=!wasOpen;if(!wasOpen)shortcut.s.focus();return;}
  const keys={v:"select-mode",d:"draw-mode",b:"brush-mode",e:"erase-mode",t:"move-mode",n:"nodes-mode",h:"pan-mode"};
  if(Object.hasOwn(keys,key)){e.preventDefault();tool(keys[key]);}else if(key==="f"){e.preventDefault();invoke("fit");}
 });
 const layerObserver=new MutationObserver(()=>{syncLayerActions();syncShortcuts();syncRailHistory();const source=body.classList.contains("experience")&&currentDestination(body.dataset.activeWorkspace)==="illustrate";if(source&&!PAINT_FIELDS[Object.keys(PAINT_FIELDS).find(id=>$(id+"-mode")?.getAttribute("aria-pressed")==="true")]?.[2])sync();});layerObserver.observe($("object-list"),{childList:true,subtree:true});layerObserver.observe($("layer-visibility"),{childList:true,attributes:true,attributeFilter:["disabled"]});
 for(const id of ["undo","redo"])layerObserver.observe($(id),{attributes:true,attributeFilter:["disabled"]});
 const galleryObserver=new MutationObserver(syncGallery);for(const id of ["project-heading","save-state"])galleryObserver.observe($(id),{childList:true,characterData:true,subtree:true});galleryObserver.observe($("library"),{childList:true,subtree:true,attributes:true,attributeFilter:["hidden"]});
 const targetObserver=new MutationObserver(sync);targetObserver.observe($("drawing-layer-state"),{childList:true,attributes:true,attributeFilter:["data-target-name","data-target-kind","data-target-blocked"]});
 const observer=new MutationObserver(sync);observer.observe($("open-motion-assist"),{attributes:true,attributeFilter:["disabled"]});observer.observe(body,{attributes:true,attributeFilter:["data-active-workspace","data-active-panel","class"]});
 for(const g of TOOL_GROUPS)for(const [,id] of g.items){const el=$(id);if(el)observer.observe(el,{attributes:true,attributeFilter:["aria-pressed","disabled"]});}
 for(const id of ["zoom","pen-width","pen-color","brush-size","brush-opacity","brush-color"])for(const event of ["input","change"])$(id)?.addEventListener(event,sync);
 for(const m of menus)m.addEventListener("toggle",sync);
 // A compact overlay must not conceal the source controls on viewport change.
 for(const query of ["(max-width:600px)","(max-width:900px)"])matchMedia(query).addEventListener?.("change",()=>{if(body.classList.contains("experience")){closeMenus();if(currentDestination(body.dataset.activeWorkspace)==="illustrate"||body.dataset.activePanel==="project")inspector(false);sync();}});
 // New installations use the accepted canvas-first experience; explicit classic preference survives.
 let enabled=true;try{enabled=localStorage.getItem(pref)!=="0";}catch{}
 const query=new URLSearchParams(location.search).get("experience");if(query==="1"||query==="0")enabled=query==="1";
 installVisualComposition(doc);
 setEnabled(enabled);
}
if(typeof document!=="undefined")installExperience();
