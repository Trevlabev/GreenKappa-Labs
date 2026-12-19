// Move original control nodes, never clone inputs or rebind existing handlers.
// Navigation is independent of scene data and never performs an edit.
export const WORKSPACES=Object.freeze([
 ["direct","Direct","Start with a creative brief or a quick movement."],
 ["choreo","Choreograph","Build sequences, reusable recipes and editable motion blocks."],
 ["perform","Perform","Record a gesture or draw an editable route."],
 ["relationships","Relationships","Guide artwork roles, pivots, links and spring response."],
 ["transform","Transform","Map source and destination artwork components into editable morphs."],
 ["camera","Camera","Set framing, cinematic movement and depth."],
 ["export","Export","Render a video or save editable assets."],
 ["advanced","Advanced","Inspect layers and numerical keyframes."]
].map(Object.freeze));
export function mountMotionWorkspace(root=document){
 const nav=root.getElementById("motion-workspaces"),aside=root.querySelector("main>aside"),quick=aside.querySelector(".quick-motion"),panels=new Map();
 const items={direct:[quick.querySelector(".motion-intelligence"),quick.querySelector(".motion-director"),quick.querySelector("#quick-presets")],choreo:[quick.querySelector(".composer"),quick.querySelector(".block-editor")],perform:[root.querySelector(".perform-controls")],relationships:[quick.querySelector(".artwork-intelligence"),quick.querySelector(".linked-motion")],transform:[quick.querySelector(".transform-controls")],camera:[quick.querySelector(".cinematic-camera")],export:[aside.querySelector(".motion-output")],advanced:[aside.querySelector(".artwork-layers"),aside.querySelector("#advanced-motion")]};
 if(!nav||Object.values(items).flat().some(x=>!x))throw Error("Motion workspace controls missing.");
 const shared=root.createElement("div");shared.className="motion-shared";for(const id of ["preset-target","clip-duration","preset-strength"])shared.append(root.getElementById(id).closest("label"));
 quick.replaceChildren();quick.append(shared);
 for(const [id,name,description] of WORKSPACES){
  const panel=root.createElement("div"),heading=root.createElement("h2"),hint=root.createElement("p");panel.id="workspace-"+id;panel.className="workspace-panel";heading.textContent=name;hint.className="hint workspace-description";hint.textContent=description;panel.append(heading,hint,...items[id]);quick.append(panel);panels.set(id,panel);
 }
 const buttons=[...nav.querySelectorAll("button[data-workspace]")],timeline=root.getElementById("advanced-timeline"),advanced=root.getElementById("advanced-motion");
 let current="direct";
 function updateTimeline(){timeline.hidden=current!=="advanced"||!advanced.open;}
 function activate(id,focus=false){if(!panels.has(id))return;current=id;
  for(const [key,p] of panels)p.hidden=key!==id;
  for(const b of buttons){b.setAttribute("aria-pressed",String(b.dataset.workspace===id));if(b.dataset.workspace===id&&focus)b.focus();}
  aside.dataset.workspace=id;shared.hidden=id==="transform";root.querySelector("main>.preview").hidden=id==="transform";root.getElementById("transform-preview").hidden=id!=="transform";updateTimeline();root.dispatchEvent(new CustomEvent("motion-workspace-change",{detail:id}));
 }
 for(const b of buttons)b.addEventListener("click",()=>{if(!b.disabled)activate(b.dataset.workspace);});
 advanced.addEventListener("toggle",updateTimeline);
 activate(current);
 return {activate,get current(){return current;}};
}

// Display labels only: retain exact IDs, source names and scene ordering.
export function motionTargetLabels(objects){
 const base=o=>o.name+(o.kind==="group"?" (group)":"");
 const counts=new Map(),reserved=new Set(["Whole artwork","Artboard center","Saved focal point"]),used=new Set(reserved),result=new Map();
 for(const o of objects){const name=base(o);counts.set(name,(counts.get(name)||0)+1);}
 const originals=new Set(counts.keys());
 for(const o of objects){
  const name=base(o);
  let label=name;
  if(counts.get(name)>1||reserved.has(name)){
   label=name+" · "+o.id;
   while(originals.has(label)||used.has(label))label+=" · "+o.id;
  }
  used.add(label);result.set(o.id,label);
 }
 return result;
}
// A preview background is presentation state, not a renderer or export parameter.
export function mountPreviewBackgrounds(root=document){
 for(const select of root.querySelectorAll("select[data-preview-stage]")){
  const stage=root.getElementById(select.dataset.previewStage);
  if(!stage)continue;
  const sync=()=>{stage.dataset.previewBackground=["checker","light","neutral","dark"].includes(select.value)?select.value:"checker";};
  select.addEventListener("change",sync);sync();
 }
}
