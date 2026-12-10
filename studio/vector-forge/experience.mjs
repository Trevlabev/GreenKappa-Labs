// Canvas-first experience candidate. All edits use the existing Lite command handlers.
export const DESTINATIONS=Object.freeze([
 {id:"gallery",label:"Gallery",panel:"project"},
 {id:"illustrate",label:"Illustrate",panel:"layers"},
 {id:"director",label:"Director",panel:"ai"},
 {id:"body",label:"Body Studio",panel:"body3d"}
]);
// Motion is intentionally not exposed before an integrated engine exists.
export const TOOL_GROUPS=Object.freeze([
 {label:"Select & transform",items:[["Select","select-mode"],["Transform","move-mode"],["Edit nodes","nodes-mode"]]},
 {label:"Draw & paint",items:[["Draw contour","draw-mode"],["Textured brush","brush-mode"],["Erase brush","erase-mode"],["Pixel paint","raster-paint-mode"],["Pixel erase","raster-erase-mode"],["Width sculpt","sculpt-mode"]]},
 {label:"Construct & navigate",items:[["Add shape","add-shape"],["Pan canvas","pan-mode"]]}
]);
export const PANEL_GROUPS=Object.freeze([
 {label:"Artwork",items:[["Layers & objects","layers"],["Brush library","brush"],["Color","color"],["Materials","styles"],["Linework","linework"],["Geometry","geometry"],["Trace image","trace"],["Assets","assets"]]},
 {label:"Projects & placement",items:[["Local gallery","project"],["Shared library","shared"],["Anatomy","body3d"],["Photo mockup","placement"]]},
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
export const QUICK_ACTIONS=Object.freeze([
 {id:"select",label:"Select",kind:"tool",target:"select-mode"},
 {id:"draw",label:"Draw",kind:"tool",target:"draw-mode"},
 {id:"brush",label:"Brush",kind:"tool",target:"brush-mode"},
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
 {id:"share",label:"Share artwork",description:"Flat images or vector artwork for clients and digital use.",formats:["export-png","export-transparent","export-svg"]},
 {id:"edit",label:"Continue editing",description:"Editable SVG, artwork JSON and layered Photoshop documents.",formats:["export-psd","export-project"]},
 {id:"tattoo",label:"Prepare a tattoo",description:"Physical size, linework, print PDF and sampled preflight.",formats:[]},
 {id:"present",label:"Present placement",description:"Anatomical previews or private photo mockups.",formats:[]},
 {id:"archive",label:"Archive project",description:"Portable artwork, anatomy and settings backup.",formats:["export-complete"]},
 {id:"animate",label:"Animate artwork",description:"Make artwork move in Motion Assist, or export a registered motion package.",formats:["export-motion"]}
]);
const pref="inklith.experience.preview.v1";
export function installExperience(doc=document){
 const $=id=>doc.getElementById(id),body=doc.body,legacy=doc.querySelector(".workspaces"),account=doc.querySelector(".account-pop");
 if(!legacy||!account||$("experience-bar"))return;
 const make=(tag,cls,text)=>{const el=doc.createElement(tag);if(cls)el.className=cls;if(text)el.textContent=text;return el;};
 const button=(label,fn,cls="")=>{const el=make("button",cls,label);el.type="button";el.addEventListener("click",fn);return el;};
 const bar=make("nav","experience-bar");bar.id="experience-bar";bar.setAttribute("aria-label","Canvas-first studio");
 const menus=[];let openMenu=null;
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
  if(invoke(id))inspector(false);
 }
 const modes=menu("experience-mode","Illustrate");
 for(const dest of DESTINATIONS){const b=button(dest.label,()=>route(dest.panel,!["illustrate","gallery","body"].includes(dest.id),dest.id==="director"),"experience-choice");b.dataset.destination=dest.id;modes.content.append(b);}
 const tools=menu("experience-tools","Tools");
 for(const g of TOOL_GROUPS){tools.content.append(make("h3","",g.label));for(const [label,id] of g.items){const b=button(label,()=>tool(id),"experience-choice");b.dataset.command=id;tools.content.append(b);}}
 const layers=button("Layers",()=>{if(body.dataset.activePanel==="layers"&&!body.classList.contains("inspector-collapsed")&&!body.classList.contains("mobile-controls-closed")&&!body.classList.contains("focus"))inspector(false);else route("layers");},"experience-direct");layers.id="experience-layers";bar.append(layers);
 const edit=menu("experience-edit","Edit");
 for(const g of PANEL_GROUPS){edit.content.append(make("h3","",g.label));for(const [label,panel] of g.items){const b=button(label,()=>route(panel,true,["export","print","preflight"].includes(panel)),"experience-choice");b.dataset.panelTarget=panel;edit.content.append(b);}}
 const view=menu("experience-view","View");
 view.content.append(button("Fit artwork",()=>{invoke("fit");closeMenus();}),button("Rotate view left",()=>{invoke("rotate-left");closeMenus();}),button("Rotate view right",()=>{invoke("rotate-right");closeMenus();}),button("Reset rotation",()=>{invoke("rotate-reset");closeMenus();}),button("Canvas only",()=>{inspector(false);body.classList.remove("experience-view-controls");closeMenus();}),button("Show current controls",()=>{inspector(true);closeMenus();}),button("All canvas settings",()=>{body.classList.toggle("experience-view-controls");closeMenus();}));
 const zoom=make("label","","Zoom");const range=make("input");range.type="range";range.min="50";range.max="400";range.step=$("zoom")?.step||"1";range.setAttribute("aria-label","Canvas zoom");range.addEventListener("input",()=>{const src=$("zoom");if(src){src.value=range.value;src.dispatchEvent(new Event("input",{bubbles:true}));}});zoom.append(range);view.content.append(zoom);
 view.content.append(button("Save local",()=>{invoke("save");closeMenus();}),button("Export",()=>route("export",true,true)));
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
 const ink=menu("experience-ink","Ink",rail);ink.s.setAttribute("aria-label","Ink color");
 const swatch=make("span","experience-ink-swatch");ink.s.prepend(swatch);
 const inkLabel=make("span","experience-ink-label","Ink");ink.s.replaceChildren(swatch,inkLabel);
 const colorPreview=make("div","experience-color-preview");
 const sv=make("div","experience-sv");sv.setAttribute("aria-hidden","true");const dot=make("span","experience-sv-dot");sv.append(dot);
 const hue=make("input","experience-hue");hue.type="range";hue.min="0";hue.max="359.99";hue.step=".01";hue.setAttribute("aria-label","Ink hue");
 const saturation=make("input"),value=make("input");for(const [el,label] of [[saturation,"Ink saturation"],[value,"Ink brightness"]]){el.type="range";el.min="0";el.max="100";el.step=".1";el.setAttribute("aria-label",label);}
 const nativeColor=make("input");nativeColor.type="color";nativeColor.setAttribute("aria-label","Exact ink color");
 const hex=make("output","experience-hex");colorPreview.append(nativeColor,hex);
 const labeled=(label,el)=>{const l=make("label","experience-field",label);l.append(el);return l;};
 ink.content.append(make("h3","","Ink color"),sv,labeled("Hue",hue),labeled("Saturation",saturation),labeled("Brightness",value),colorPreview);
 const palette=make("div","experience-swatches");for(const c of ["#16151d","#f3efe8","#32b9af","#8756c9","#f26c48","#ca9c54","#536d55","#ffffff"]){const b=button("",()=>setInk(c));b.style.backgroundColor=c;b.setAttribute("aria-label","Ink "+c);palette.append(b);}ink.content.append(palette,button("Advanced color & palettes",()=>route("color")));
 let inkSource=null,inkHSV=[0,0,0],lastInk=null;
 function renderInk(){
  const [h,s,v]=inkHSV,c=hsvToHex(h,s,v);swatch.style.backgroundColor=c;sv.style.setProperty("--ink-hue","hsl("+h+" 100% 50%)");dot.style.left=(s*100)+"%";dot.style.top=((1-v)*100)+"%";hue.value=h;saturation.value=s*100;value.value=v*100;nativeColor.value=c;hex.textContent=c.toUpperCase();
 }
 function setInk(c,coordinates=null){
  const src=inkSource&&$(inkSource);if(!src)return;
  inkHSV=coordinates||hexToHSV(c);lastInk=c;src.value=c;renderInk();
  src.dispatchEvent(new Event("input",{bubbles:true}));src.dispatchEvent(new Event("change",{bubbles:true}));
 }
 function adjustInk(){const coords=[Number(hue.value),Number(saturation.value)/100,Number(value.value)/100];setInk(hsvToHex(...coords),coords);}
 for(const el of [hue,saturation,value])el.addEventListener("input",adjustInk);
 nativeColor.addEventListener("input",()=>setInk(nativeColor.value));
 let colorPointer=null;
 function pointInk(e){const rect=sv.getBoundingClientRect();if(!rect.width||!rect.height)return;const clamp=n=>Math.max(0,Math.min(1,n)),coords=[inkHSV[0],clamp((e.clientX-rect.left)/rect.width),1-clamp((e.clientY-rect.top)/rect.height)];setInk(hsvToHex(...coords),coords);}
 sv.addEventListener("pointerdown",e=>{if(e.button!==0||colorPointer!==null)return;colorPointer=e.pointerId;sv.setPointerCapture(e.pointerId);pointInk(e);});
 sv.addEventListener("pointermove",e=>{if(e.pointerId===colorPointer)pointInk(e);});
 for(const event of ["pointerup","pointercancel","lostpointercapture"])sv.addEventListener(event,e=>{if(e.pointerId===colorPointer)colorPointer=null;});
 // The library temporarily hosts the actual tip, grain and preview nodes.
 // This preserves asset selection, canvas rendering and every existing handler.
 const library=menu("experience-brush-library","Brushes",rail),brushHost=make("div","experience-brush-host");library.content.append(make("h3","","Brush library"),brushHost,button("Full brush settings",()=>route("brush")));
 const brushNodes=[$("asset-pen-tip")?.closest("label"),$("asset-pen-grain")?.closest("label"),$("brush-sample")?.closest(".brush-sample-wrap"),$("brush-tip-info")].filter(Boolean).map(node=>({node,marker:doc.createComment("brush library origin")}));
 for(const item of brushNodes)item.node.before(item.marker);
 function syncBrushLibrary(){for(const {node,marker} of brushNodes){if(library.d.open&&body.classList.contains("experience"))brushHost.append(node);else if(marker.nextSibling!==node)marker.after(node);}}
 library.d.addEventListener("toggle",syncBrushLibrary);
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
 $("object-list").before(selectedActions);
 let selectedID="";
 function syncLayerActions(){
  const selectedRow=$("object-list")?.querySelector('.object-row[aria-pressed="true"]'),id=selectedRow?.dataset.objectId||"";
  const enabled=body.classList.contains("experience");selectedActions.hidden=!enabled||!id;
  if(!id){selectedID="";return;}
  const source=$("component-name"),name=selectedRow.lastElementChild?.textContent||"Selected component";
  layerName.textContent=name;
  if(selectedID!==id||doc.activeElement!==renameField)renameField.value=source?.value||"";
  selectedID=id;
  for(const {b,id} of commandButtons){const original=$(id);b.disabled=!original||original.disabled;if(id==="layer-visibility")b.textContent=original?.textContent||"Visibility";}
 }
 // Gallery uses existing saved thumbnails, project metadata, import inputs and actions.
 const gallery=$("project-stage"),galleryActions=gallery.querySelector(".project-stage-actions");
 const galleryCard=make("div","experience-current-project");galleryCard.hidden=true;
 const activeInfo=make("div","experience-current-info"),activeName=make("strong"),activeStatus=make("small");activeInfo.append(make("span","experience-current-kicker","CURRENT ARTWORK"),activeName,activeStatus);
 galleryCard.append(activeInfo,button("Continue editing",()=>route("layers",false)),button("Project settings",()=>inspector(true)));
 galleryActions.before(galleryCard);
 const galleryImports=make("details","experience-gallery-imports"),importSummary=make("summary","","Import artwork or project"),importHost=make("div","experience-import-grid");galleryImports.append(importSummary,importHost);galleryImports.hidden=true;galleryActions.after(galleryImports);
 const importNodes=["import-svg","import-project","import-complete"].map(id=>$(id)?.closest("label")).filter(Boolean).map(node=>({node,marker:doc.createComment("gallery import origin")}));
 for(const {node,marker} of importNodes)node.before(marker);
 const galleryShared=button("Shared library",()=>route("shared",true));galleryShared.className="experience-gallery-shared";galleryShared.hidden=true;galleryActions.append(galleryShared);
 const galleryCount=make("p","experience-gallery-count");galleryCount.hidden=true;galleryImports.after(galleryCount);
 function syncGallery(){
  const enabled=body.classList.contains("experience"),active=enabled&&body.dataset.activePanel==="project";
  galleryCard.hidden=galleryImports.hidden=galleryShared.hidden=galleryCount.hidden=!enabled;
  if(!active)galleryImports.open=false;
  for(const {node,marker} of importNodes){if(active){if(node.parentNode!==importHost)importHost.append(node);}else if(marker.nextSibling!==node)marker.after(node);}
  activeName.textContent=$("project-heading").textContent;activeStatus.textContent=$("save-state").textContent;
  const records=[...$("library").querySelectorAll("[data-project-name]")],shown=records.filter(row=>!row.hidden).length;
  galleryCount.textContent=shown+" saved "+(shown===1?"project":"projects")+(shown!==records.length?" of "+records.length:"");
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
  if(a.kind==="tool")tool(a.target);else if(a.kind==="panel")route(a.target);else if(a.kind!=="selection"||selectedID)invoke(a.target);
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
  shortcutIDs.forEach((id,i)=>{const a=QUICK_ACTIONS.find(a=>a.id===id),b=shortcutButtons[i];b.textContent=a.label;b.disabled=a.kind==="selection"&&!selectedID||a.kind==="command"&&!!$(a.target)?.disabled;shortcutSelects[i].value=id;});
 }
 // Touch preferences are UI-only, not document properties.
 const fingerLabel=make("label","","Finger input"),fingerInput=make("select");fingerInput.setAttribute("aria-label","Finger input");
 for(const [id,label] of [["edit","Draw or edit"],["navigate","Navigate only (Pencil-first)"]]){const o=make("option","",label);o.value=id;fingerInput.append(o);}
 const gestureLabel=make("label","","QuickMenu gesture"),gestureInput=make("select");gestureInput.setAttribute("aria-label","QuickMenu gesture");
 for(const [id,label] of [["off","Off"],["hold","Three-finger hold"]]){const o=make("option","",label);o.value=id;gestureInput.append(o);}
 function setTouchPreferences(){
  body.dataset.experienceFingerInput=fingerInput.value==="navigate"?"navigate":"edit";
  body.dataset.experienceQuickGesture=gestureInput.value==="hold"?"hold":"off";
 }
 try{fingerInput.value=localStorage.getItem("inklith.experience.fingerInput")==="navigate"?"navigate":"edit";gestureInput.value=localStorage.getItem("inklith.experience.quickGesture")==="hold"?"hold":"off";}catch{}
 setTouchPreferences();
 for(const el of [fingerInput,gestureInput])el.addEventListener("change",()=>{setTouchPreferences();try{localStorage.setItem("inklith.experience.fingerInput",fingerInput.value);localStorage.setItem("inklith.experience.quickGesture",gestureInput.value);}catch{}});
 fingerLabel.append(fingerInput);gestureLabel.append(gestureInput);view.content.append(make("h3","","Touch & Pencil"),fingerLabel,gestureLabel,make("p","hint","Two-finger tap: undo. Three-finger tap: redo. Two fingers move, zoom and rotate the canvas. Hold three fingers to open QuickMenu when enabled."));
 doc.addEventListener("inklith-experience-quick",()=>{if(!quickHost.hidden){closeMenus();shortcut.d.open=true;shortcut.s.focus();}});
 // Director: move actual controls, not copies, and preserve the existing provider boundary.
 const director=doc.querySelector('[data-panel="ai"]'),prompt=$("ai-prompt").closest("label"),taskTabs=director.querySelector(".task-tabs"),taskLabel=$("ai-mode").closest("label");
 const brief=make("div","experience-director-brief");brief.id="experience-director-brief";
 const intentTitle=make("h3","experience-director-intent"),intentHint=make("p","hint"),briefCount=make("small","experience-brief-count");
 brief.append(intentTitle,intentHint,briefCount);taskLabel.after(brief);
 const refPanel=make("div","experience-director-reference");refPanel.id="experience-director-reference";
 const refHeader=make("h3","","References & inputs"),refBody=make("div","experience-reference-body"),refImage=make("img","experience-reference-image");refImage.alt="Local reference preview";refImage.hidden=true;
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
 artistic.append(make("summary","","Art direction & finish"));const artHost=make("div","experience-director-art-host");artistic.append(artHost);refPanel.after(artistic);
 const workflowBox=make("div","experience-director-workflow");workflowBox.id="experience-director-workflow";workflowBox.append(make("h3","","Workflow & generation"));artistic.after(workflowBox);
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
 const directorArt=button("Art settings",()=>{showDirectorBrief();artistic.open=true;artistic.scrollIntoView({block:"nearest"});},"experience-direct");directorArt.id="experience-director-art-button";
 view.d.before(directorBrief,directorReview,directorArt);
 function showDirectorBrief(){closeMenus();inspector(true,true);brief.scrollIntoView({block:"start"});}
 function showDirectorReview(){closeMenus();if($("review-open").hidden||$("ai-submit").disabled)return;if(invoke("review-open")&&!$("review-board").hidden)inspector(false);}
 function syncDirectorLayout(){
  const active=body.classList.contains("experience")&&body.dataset.activePanel==="ai";
  const enabled=body.classList.contains("experience");
  for(const el of [brief,refPanel,artistic,workflowBox])el.hidden=!active;
  for(const el of [directorBrief,directorReview,directorArt])el.hidden=!active;
  tools.d.hidden=layers.hidden=edit.d.hidden=active||(enabled&&["body3d","placement","export","print","preflight"].includes(body.dataset.activePanel));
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

  const imageNative=task==="create"&&$("ai-workflow").value==="advanced"&&$("ai-engine").value==="image";
  const inputs=directorInputs({task,canvas:$("ai-include-canvas").checked,reference:$("ai-reference").checked,referenceLoaded:loaded,portfolio:$("ai-portfolio").checked,imageNative});
  const included=[inputs.reference?"loaded reference preview":null,inputs.canvas?"current artwork (canvas)":null,inputs.portfolio?"approved portfolio references":null].filter(Boolean);
  inputSummary.textContent="Paid request: brief and settings"+(included.length?"; also "+included.join(", "):"; no artwork/reference inputs enabled")+". "+(imageNative&&$("ai-portfolio").checked?"Disable private portfolio for the image engine before generating.":imageNative&&(inputs.canvas||inputs.reference)&&!$("ai-image-allow-inputs").checked?"Image-input permission required before generation.":"Review enabled inputs before submitting.");
  const ready=!$("review-open").hidden,busy=$("ai-submit").disabled;
  proposalNotice.hidden=!active||!ready;
  directorReview.disabled=!ready||busy;directorReview.textContent=busy?"Working…":"Review";
  directorBrief.setAttribute("aria-pressed",String(active&&!body.classList.contains("inspector-collapsed")&&!body.classList.contains("mobile-controls-closed")));
  if(!enabled)proposalNotice.hidden=true;
 }
 for(const id of ["ai-prompt","ai-mode","ai-workflow","ai-engine","ai-include-canvas","ai-reference","ai-portfolio","ai-image-allow-inputs"])for(const event of ["input","change"])$(id).addEventListener(event,syncDirectorLayout);
 const directorObserver=new MutationObserver(syncDirectorLayout);
 directorObserver.observe($("reference"),{attributes:true,attributeFilter:["hidden","src"]});
 for(const id of ["review-open","ai-submit","review-board"])directorObserver.observe($(id),{attributes:true,attributeFilter:["hidden","disabled"]});
 // Body Studio has a separate camera and tattoo interaction model.
 const bodyCamera=menu("experience-body-camera","Camera"),bodyTattoo=menu("experience-body-tattoo","Tattoo"),bodyMore=menu("experience-body-more","More");
 const bodyLayers=button("Layers",()=>{closeMenus();if(body.dataset.activePanel!=="body3d")route("body3d",true);else inspector(true);$("native-layer-stack").scrollIntoView({block:"nearest"});},"experience-direct");bodyLayers.id="experience-body-layers";bar.append(bodyLayers);
 const bodyCommands=[];
 function addBodyCommand(host,label,id,after=null){
  const b=button(label,()=>{if(invoke(id)){closeMenus();after?.();}},"experience-choice");b.dataset.bodyCommand=id;host.append(b);bodyCommands.push({b,id});return b;
 }
 for(const [label,id] of BODY_TOOLS.camera)addBodyCommand(bodyCamera.content,label,id);
 const regionHost=make("div","experience-body-region");bodyCamera.content.prepend(regionHost);
 const regionNode=$("native-uv-region").closest("label"),regionMarker=doc.createComment("body region origin");regionNode.before(regionMarker);
 for(const [label,id] of BODY_TOOLS.tattoo)addBodyCommand(bodyTattoo.content,label,id);
 bodyTattoo.content.append(make("h3","","Add or edit tattoo"));
 addBodyCommand(bodyTattoo.content,"Add current artwork","native-uv-capture");
 bodyTattoo.content.append(button("Import tattoo image",()=>{closeMenus();inspector(true);$("native-uv-image").click();}),button("Size & rotation",()=>{closeMenus();inspector(true);bodySize.open=true;bodySize.scrollIntoView({block:"nearest"});}));
 bodyMore.content.append(button("Photo mockup",()=>route("placement",true,true)),button("3D anatomy",()=>route("body3d",false)));
 addBodyCommand(bodyMore.content,"Undo tattoo edit","native-undo");addBodyCommand(bodyMore.content,"Redo tattoo edit","native-redo");
 addBodyCommand(bodyMore.content,"Save placement layout","native-uv-save");addBodyCommand(bodyMore.content,"Export preview PNG","native-uv-view-export");
 bodyMore.content.append(button("All anatomy settings",()=>{closeMenus();inspector(true,true);}));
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
 const modeName=make("strong"),modeHint=make("small");activeMode.append(modeName,modeHint);$("native-stage").querySelector(".native-stage-model").before(activeMode);
 function syncBodyLayout(){
  const enabled=body.classList.contains("experience"),anatomy=enabled&&body.dataset.activePanel==="body3d",photo=enabled&&body.dataset.activePanel==="placement";
  for(const el of [bodyCamera.d,bodyTattoo.d,bodyMore.d,bodyLayers])el.hidden=!anatomy;
  for(const el of [photoBack,photoControls,photoExport])el.hidden=!photo;
  if(anatomy||photo){tools.d.hidden=layers.hidden=edit.d.hidden=true;view.d.hidden=true;}else view.d.hidden=enabled&&body.dataset.activeWorkspace==="production";
  for(const el of [bodySize,bodyAppearance,summary,activeMode])el.hidden=!anatomy;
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
  bodyTattoo.s.textContent=!cameraMode&&mode?"Tattoo · "+mode[0]:"Tattoo";
 }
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
 for(const intent of PRODUCTION_INTENTS){
  const b=button("",()=>selectProduction(intent.id));b.dataset.productionIntent=intent.id;
  b.append(make("strong","",intent.label),make("small","",intent.description));productionGrid.append(b);intentButtons.set(intent.id,b);
  const section=make("div","experience-production-section");section.dataset.productionSection=intent.id;
  section.append(make("h3","",intent.label),make("p","hint",intent.description));productionHub.append(section);intentSections.set(intent.id,section);
 }
 const share=intentSections.get("share"),editing=intentSections.get("edit"),tattoo=intentSections.get("tattoo"),present=intentSections.get("present"),archive=intentSections.get("archive"),animate=intentSections.get("animate");
 // Shared raster resolution remains one canonical control, used by both PNG and PSD.
 const resolution=$("resolution").closest("label"),resolutionHost=make("div","experience-production-resolution");productionGrid.after(resolutionHost);productionSlot(resolution,resolutionHost);
 for(const id of ["export-png","export-transparent","export-svg"])productionSlot($(id),share);
 share.append(make("p","hint","PNG is a flattened image. SVG retains vector artwork and may contain embedded pixels."));
 for(const id of ["export-psd","export-project"])productionSlot($(id),editing);
 // Move the complete PSD controls, including diagnostics and prepared download.
 const psdFirst=$("psd-layer-mode").closest("label"),motionDetails=$("export-motion").closest("details");
 for(let el=psdFirst;el&&el!==motionDetails;el=el.nextElementSibling)productionSlot(el,editing);
 editing.append(button("Export editable SVG",()=>invoke("export-svg")));
 tattoo.append(button("Size & print PDF",()=>route("print",true,true)),button("Tattoo preflight",()=>route("preflight",true,true)),button("Linework Studio",()=>route("linework",true,true)),make("p","hint","Print at 100% and verify the calibration bar. Sampled analysis and automatic linework require artist review."));
 present.append(button("3D anatomy",()=>route("body3d",false)),button("Private photo mockup",()=>route("placement",true,true)),make("p","hint","Open the relevant placement workspace to prepare and export the preview. Photos stay local."));
 productionSlot($("export-complete"),archive);
 archive.append(make("p","hint","Contains artwork, anatomy and project settings. Temporary reference photos and external asset files are not embedded."));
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
 view.content.append(leftHand);
 try{if(localStorage.getItem("inklith.experience.railSide")==="right"){body.classList.add("experience-rail-right");leftHand.textContent="Move paint controls to left";}}catch{}
 legacy.after(bar);
 const toggle=button("Try canvas-first interface",()=>{setEnabled(!body.classList.contains("experience"));try{localStorage.setItem(pref,body.classList.contains("experience")?"1":"0");}catch{}doc.querySelector(".account-menu")?.removeAttribute("open");});toggle.id="experience-toggle";account.append(toggle);
 function sync(){
  if(!body.classList.contains("experience"))return;
  const dest=currentDestination(body.dataset.activeWorkspace);modes.s.textContent=DESTINATIONS.find(d=>d.id===dest)?.label||"Export";
  for(const b of bar.querySelectorAll("[data-destination]"))b.setAttribute("aria-current",b.dataset.destination===dest?"page":"false");
  for(const b of bar.querySelectorAll("[data-command]")){const src=$(b.dataset.command);b.disabled=!src||src.disabled;b.setAttribute("aria-pressed",src?.getAttribute("aria-pressed")==="true"?"true":"false");}
  const active=Object.keys(PAINT_FIELDS).find(id=>$(id+"-mode")?.getAttribute("aria-pressed")==="true");
  const ids=dest==="illustrate"&&!body.classList.contains("task-workspace")?(PAINT_FIELDS[active]||[null,null,null]):[null,null,null];
  fields.forEach(({l,i},n)=>{const src=ids[n]?$(ids[n]):null;l.hidden=!src;i.dataset.source=src?.id||"";if(src){if(i.type==="range"){i.min=src.min;i.max=src.max;i.step=src.step||"1";}if(doc.activeElement!==i)i.value=src.value;}});
  quick.hidden=!ids.some(Boolean);
  rail.hidden=!ids.some(Boolean);
  railFields.forEach(({l,i,out},n)=>{const src=ids[n]?$(ids[n]):null;l.hidden=!src;i.dataset.source=src?.id||"";if(src){i.min=src.min;i.max=src.max;i.step=src.step||"1";if(doc.activeElement!==i)i.value=src.value;out.textContent=i.value+(n===1?"%":"");}});
  const nextInk=ids[2];ink.d.hidden=!nextInk;library.d.hidden=!active||active==="draw";
  if(inkSource!==nextInk||lastInk!==$(nextInk)?.value){inkSource=nextInk;lastInk=nextInk?$(nextInk).value:null;if(lastInk)inkHSV=hexToHSV(lastInk);renderInk();}
  if(rail.hidden){ink.d.open=false;library.d.open=false;}
  layers.setAttribute("aria-expanded",String(body.dataset.activePanel==="layers"&&!body.classList.contains("inspector-collapsed")&&!body.classList.contains("mobile-controls-closed")&&!body.classList.contains("focus")));
  syncLayerActions();syncGallery();syncShortcuts();syncDirectorLayout();syncBodyLayout();syncProductionLayout();
  if(doc.activeElement!==range&&$("zoom"))range.value=$("zoom").value;
 }
 function setEnabled(enabled){
  body.classList.toggle("experience",enabled);bar.hidden=!enabled;toggle.textContent=enabled?"Return to classic interface":"Try canvas-first interface";
  foldBatch(enabled);
  if(enabled){if(currentDestination(body.dataset.activeWorkspace)==="illustrate")inspector(false);sync();}
  else{closeMenus();syncBrushLibrary();rail.hidden=true;body.classList.remove("experience-view-controls");}
  syncLayerActions();syncGallery();syncShortcuts();syncDirectorLayout();syncBodyLayout();syncProductionLayout();
  window.dispatchEvent(new Event("resize"));
 }
 doc.addEventListener("pointerdown",e=>{if(openMenu&&!openMenu.contains(e.target))closeMenus();});
 doc.addEventListener("keydown",e=>{if(e.key==="Escape"&&openMenu){closeMenus(true);return;}if(e.ctrlKey||e.metaKey||e.altKey||e.repeat||e.defaultPrevented||e.target?.closest?.("input,textarea,select,[contenteditable=true]")||quickHost.hidden)return;
  const key=e.key.toLowerCase();
  if(key==="q"){e.preventDefault();const wasOpen=shortcut.d.open;closeMenus();shortcut.d.open=!wasOpen;if(!wasOpen)shortcut.s.focus();return;}
  const keys={v:"select-mode",d:"draw-mode",b:"brush-mode",e:"erase-mode",t:"move-mode",n:"nodes-mode",h:"pan-mode"};
  if(Object.hasOwn(keys,key)){e.preventDefault();tool(keys[key]);}else if(key==="f"){e.preventDefault();invoke("fit");}
 });
 const layerObserver=new MutationObserver(()=>{syncLayerActions();syncShortcuts();});layerObserver.observe($("object-list"),{childList:true,subtree:true});layerObserver.observe($("layer-visibility"),{childList:true,attributes:true,attributeFilter:["disabled"]});
 for(const id of ["undo","redo"])layerObserver.observe($(id),{attributes:true,attributeFilter:["disabled"]});
 const galleryObserver=new MutationObserver(syncGallery);for(const id of ["project-heading","save-state"])galleryObserver.observe($(id),{childList:true,characterData:true,subtree:true});galleryObserver.observe($("library"),{childList:true,subtree:true,attributes:true,attributeFilter:["hidden"]});
 const observer=new MutationObserver(sync);observer.observe(body,{attributes:true,attributeFilter:["data-active-workspace","data-active-panel","class"]});
 for(const g of TOOL_GROUPS)for(const [,id] of g.items){const el=$(id);if(el)observer.observe(el,{attributes:true,attributeFilter:["aria-pressed","disabled"]});}
 for(const id of ["zoom","pen-width","pen-color","brush-size","brush-opacity","brush-color"])for(const event of ["input","change"])$(id)?.addEventListener(event,sync);
 for(const m of menus)m.addEventListener("toggle",sync);
 // A compact overlay must not conceal the source controls on viewport change.
 for(const query of ["(max-width:600px)","(max-width:900px)"])matchMedia(query).addEventListener?.("change",()=>{if(body.classList.contains("experience")){closeMenus();if(currentDestination(body.dataset.activeWorkspace)==="illustrate")inspector(false);sync();}});
 // New installations use the accepted canvas-first experience; explicit classic preference survives.
 let enabled=true;try{enabled=localStorage.getItem(pref)!=="0";}catch{}
 const query=new URLSearchParams(location.search).get("experience");if(query==="1"||query==="0")enabled=query==="1";
 setEnabled(enabled);
}
if(typeof document!=="undefined")installExperience();
