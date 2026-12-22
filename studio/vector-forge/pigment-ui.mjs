import {readPigmentCatalog,mergePigmentCatalog,pigmentEnvelope,rankPigments,comparePigmentPair,suggestPigmentPair,planOwnedPalette,normalizePigmentProject,digitalSkinPreview,pigmentReferenceSheet} from "./pigment-inventory.mjs";
import {ETERNAL_REFERENCE,ETERNAL_REFERENCE_URL} from "./eternal-ink-reference.mjs";
const KEY="inklith-lite-pigment-inventory-v1";
export function installPigmentInventory({panel,getPalette,extractArtwork,applySwatch,editablePalette,applyPalettePlan,download,diagnostics,projectChanged=()=>{},storage=localStorage}){
 const view=document.createElement("details");view.className="inspector-module";view.id="pigment-inventory";
 view.innerHTML=`<summary>Pigment inventory &amp; artwork matching</summary><p class="hint">Add catalog swatches or import a catalog you have permission to use. Screen colors are reference values, not measured ink or healed-skin predictions. Everything stays on this device unless exported.</p>
 <button type="button" id="pigment-load-eternal">Add Eternal Ink 2022 reference catalog</button><p class="hint">296 manufacturer-reference swatches, sampled from the <a href="${ETERNAL_REFERENCE_URL}" target="_blank" rel="noopener noreferrer">2022 value chart</a>; digital approximations, not measured colors. Imported as not owned; existing ownership and custom colors are preserved.</p><label>Brand <input id="pigment-brand" maxlength="80" autocomplete="off"></label><label>Ink name <input id="pigment-name" maxlength="80" autocomplete="off"></label><label>Catalog swatch <input id="pigment-hex" type="color" value="#123456"></label><label><input id="pigment-owned" type="checkbox" checked> In my inventory</label><button type="button" id="pigment-save" class="primary">Save pigment</button>
 <label>Inventory <select id="pigment-select"></select></label><button type="button" id="pigment-apply-fill">Apply selected owned swatch to selected artwork fill</button><p class="hint">Select a single solid vector component first. This changes only its digital fill; Undo restores the original.</p><button type="button" id="pigment-apply-reference">Apply selected catalog reference color</button><button type="button" id="pigment-toggle-owned">Toggle owned status</button><button type="button" id="pigment-edit">Edit selected</button><button type="button" id="pigment-remove">Remove selected</button>
 <label>Import catalog or inventory JSON <input type="file" id="pigment-import" accept=".json,application/json"></label><p class="hint">Import version 1 JSON with an inks array of brand, name, hex, and optional owned. Existing ownership survives catalog refresh when owned is omitted.</p><button type="button" id="pigment-export">Export inventory / catalog template</button>
 <hr><button type="button" id="pigment-match-artwork" class="primary">Match colors from current artwork</button><button type="button" id="pigment-match-palette">Match workshop palette</button><label><input type="checkbox" id="pigment-owned-only" checked> Only inks in my inventory</label><div id="pigment-matches"></div>
 <h3>Inventory-aware artwork palette</h3><p class="hint">Suggest a distinct owned digital swatch for every editable solid fill, minimizing total perceptual distance. Protected and unsupported fills stay unchanged. Review before applying; this is not a healed-ink prediction.</p><button id="pigment-plan-palette" type="button">Plan distinct owned palette</button><div id="pigment-palette-plan"></div><button id="pigment-apply-palette" type="button" disabled>Apply reviewed palette</button><h3>Experimental digital color comparison</h3><p class="hint">Compare two owned swatches in digital color space. This is not a physical mixing ratio, tattoo recommendation or healed-result simulation.</p><label>Target artwork color <select id="pigment-target"></select></label><button id="pigment-suggest" type="button">Suggest a digital comparison pair</button><label>Swatch A <select id="pigment-mix-a"></select></label><label>Swatch B <select id="pigment-mix-b"></select></label><label>Digital blend weight <input type="range" id="pigment-mix-ratio" min="0" max="100" step="5" value="50"></label><div id="pigment-mix-result"></div><label>Digital blend name <input id="pigment-recipe-name" maxlength="80" autocomplete="off"></label><button id="pigment-save-recipe" type="button">Save digital blend to project</button><h3>Project pigment references</h3><p class="hint">Saved palette and digital blends travel with the artwork, even when the personal ink library changes.</p><label>Skin display reference <input id="pigment-project-skin" type="color" value="#bb8b72"></label><label>Display color weight (not physical opacity) <input id="pigment-project-opacity" type="range" min="0" max="100" value="75"></label><div id="pigment-project-references"></div><button type="button" id="pigment-export-reference">Export artist reference sheet (SVG)</button><p id="pigment-status" role="status" aria-live="polite" class="hint"></p>`;
 (panel.querySelector(".ik-panel-heading")||panel.firstElementChild).after(view);const $=id=>view.querySelector("#"+id);
 const browser=document.createElement("div");browser.className="ik-pigment-browser";
 const search=document.createElement("input");search.type="search";search.placeholder="Search inks by name, brand or hex";search.setAttribute("aria-label","Search pigment library");
 const cards=document.createElement("div");cards.className="ik-pigment-cards";cards.setAttribute("role","group");cards.setAttribute("aria-label","Catalog swatches");
 const more=document.createElement("button");more.type="button";more.textContent="Show more";
 browser.append(search,cards,more);$("pigment-brand").closest("label").before(browser);
 let shown=36;
 function renderCards(){
  const query=search.value.trim().toLowerCase(),selected=$("pigment-select").value;
  const matches=rows.filter(x=>[x.brand,x.name,x.hex].some(v=>v.toLowerCase().includes(query)));
  cards.replaceChildren();for(const x of matches.slice(0,shown)){
   const b=document.createElement("button");b.type="button";b.className="ik-pigment-card";b.dataset.pigment=x.id;b.setAttribute("aria-pressed",String(x.id===selected));
   const chip=document.createElement("span");chip.className="ik-pigment-chip";chip.style.backgroundColor=x.hex;
   const name=document.createElement("strong");name.textContent=x.name;const meta=document.createElement("small");meta.textContent=x.brand+(x.owned?" · owned":" · catalog");
   b.append(chip,name,meta);b.onclick=()=>{$("pigment-select").value=x.id;$("pigment-select").dispatchEvent(new Event("change",{bubbles:true}));};cards.append(b);
  }more.hidden=matches.length<=shown;if(!matches.length){const empty=document.createElement("p");empty.className="hint";empty.textContent=query?"No matching inks.":"Add or import pigments to build your library.";cards.append(empty);}
 }
 search.oninput=()=>{shown=36;renderCards();};more.onclick=()=>{shown+=36;renderCards();};
 $("pigment-select").addEventListener("change",()=>{for(const b of cards.querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.pigment===$("pigment-select").value));});
 const status=message=>{$("pigment-status").textContent=message;};
 let rows=[],lastPalette=null,unreadable=false,palettePlan=null,project=normalizePigmentProject(null);
 function updateProject(next){project=normalizePigmentProject(next);renderProject();projectChanged();}
 function renderProject(){
  $("pigment-project-skin").value=project.skin;$("pigment-project-opacity").value=String(project.opacity);
  const host=$("pigment-project-references");host.replaceChildren();
  function line(name,hex){const p=document.createElement("p");p.className="hint";p.append(swatch(hex,name+" · "+hex),document.createTextNode(" → "),swatch(digitalSkinPreview(hex,project.skin,project.opacity),"digital skin preview"));host.append(p);return p;}
  if(project.selected)line(project.selected.brand+" · "+project.selected.name,project.selected.hex);
  for(const x of project.palette)line("Palette "+x.target+" → "+x.pigment.name,x.pigment.hex);
  project.recipes.forEach((r,i)=>{const p=line(r.name+" · "+(100-r.weight)+":"+r.weight,comparePigmentPair(r.a.hex,r.b.hex,r.weight/100));const remove=document.createElement("button");remove.type="button";remove.textContent="Remove blend";remove.onclick=()=>updateProject({...project,recipes:project.recipes.filter((_,n)=>n!==i)});p.append(remove);});
  if(!host.childNodes.length)host.textContent="No project pigment references yet.";
 }
 $("pigment-select").addEventListener("change",()=>{const x=rows.find(p=>p.id===$("pigment-select").value);updateProject({...project,selected:x||null});});
 $("pigment-load-eternal").onclick=()=>{try{const imported=readPigmentCatalog(ETERNAL_REFERENCE),current=new Set(rows.map(r=>r.id));persist(mergePigmentCatalog(rows,imported.filter(r=>!current.has(r.id))));status("Manufacturer reference catalog loaded; current entries preserved.");}catch(e){status(e.message);}};
 $("pigment-project-skin").oninput=()=>updateProject({...project,skin:$("pigment-project-skin").value});
 $("pigment-project-opacity").onchange=()=>updateProject({...project,opacity:Number($("pigment-project-opacity").value)});
 $("pigment-save-recipe").onclick=()=>{try{const a=rows.find(x=>x.id===$("pigment-mix-a").value&&x.owned),b=rows.find(x=>x.id===$("pigment-mix-b").value&&x.owned),name=$("pigment-recipe-name").value.trim();if(!a||!b||!name||project.recipes.length>=48)throw Error("Choose two owned swatches, a name and fewer than 48 saved blends.");updateProject({...project,recipes:[...project.recipes,{a,b,name,weight:Number($("pigment-mix-ratio").value)}]});status("Digital blend snapshot saved to this project.");}catch(e){status(e.message);}};
 $("pigment-export-reference").onclick=()=>{download(new Blob([pigmentReferenceSheet(project)],{type:"image/svg+xml"}),"inklith-pigment-reference.svg");};
 
 const saved=()=>{const raw=storage.getItem(KEY);return raw?mergePigmentCatalog([],readPigmentCatalog(JSON.parse(raw))):[];};
 function persist(next){if(unreadable)throw Error("Inventory cannot be read. Export/recover the original before changes.");storage.setItem(KEY,JSON.stringify(pigmentEnvelope(next)));rows=next;refresh();}
 function guard(fn,operation){return async()=>{const token=operation&&diagnostics?.enabled("TRACE")?diagnostics.begin(operation):null;try{await fn();if(token)diagnostics.finish(token,{status:"success",metrics:{sourceCount:rows.length}});}catch(e){if(token)diagnostics.finish(token,{status:"rejected",code:"INVALID_INPUT"});status(e.message||"Pigment operation failed.");}};}
 function swatch(hex,label){const el=document.createElement("span");el.textContent=label;const color=document.createElement("span");color.style.cssText="display:inline-block;width:16px;height:16px;border:1px solid currentColor;margin-right:6px;vertical-align:middle;background:"+hex;el.prepend(color);return el;}
 function refresh(){
  palettePlan=null;$("pigment-apply-palette").disabled=true;$("pigment-palette-plan").replaceChildren();
  for(const [id,items] of [["pigment-select",rows],["pigment-mix-a",rows.filter(x=>x.owned)],["pigment-mix-b",rows.filter(x=>x.owned)]]){
   const el=$(id),prior=el.value;el.replaceChildren(new Option("Choose pigment",""),...items.map(x=>new Option(x.brand+" · "+x.name+(x.owned?" · owned":""),x.id)));if(items.some(x=>x.id===prior))el.value=prior;
  }
  status(rows.filter(x=>x.owned).length+" owned of "+rows.length+" catalog pigments.");
  renderCards();if(lastPalette)showMatches(lastPalette);mix();
 }
 function showMatches(colors){
  lastPalette=colors;
  const wanted=$("pigment-target"),prior=wanted.value;wanted.replaceChildren(...colors.map(hex=>new Option(hex,hex)));if(colors.includes(prior))wanted.value=prior;
  const result=$("pigment-matches");result.replaceChildren();
  for(const row of rankPigments(colors,rows,{ownedOnly:$("pigment-owned-only").checked})){
   const line=document.createElement("div");line.className="hint";line.append(swatch(row.target,"Artwork "+row.target),document.createElement("br"));
   if(!row.matches.length)line.append("No matching inventory entries. Add swatches or turn off owned-only.");
   for(const x of row.matches){const entry=document.createElement("div");entry.append(swatch(x.hex,x.brand+" · "+x.name+" "+x.hex+(x.owned?" · owned":" · not owned")+" · distance "+x.distance.toFixed(3)));line.append(entry);}
   result.append(line);
  }
 }
 function mix(){
  const target=$("pigment-mix-result"),a=rows.find(x=>x.id===$("pigment-mix-a").value),b=rows.find(x=>x.id===$("pigment-mix-b").value),n=Number($("pigment-mix-ratio").value);target.replaceChildren();
  if(!a||!b||!a.owned||!b.owned){target.textContent="Select two owned swatches.";return;}
  const color=comparePigmentPair(a.hex,b.hex,n/100);target.append(swatch(color,color+" · digital "+(100-n)+":"+n));
 }
 try{rows=saved();refresh();}catch(e){unreadable=true;status(e.message+" Original inventory retained.");}
 $("pigment-save").onclick=guard(()=>{persist(mergePigmentCatalog(rows,readPigmentCatalog({version:1,inks:[{brand:$("pigment-brand").value,name:$("pigment-name").value,hex:$("pigment-hex").value,owned:$("pigment-owned").checked}]})));},"pigment.inventory");
 $("pigment-apply-fill").onclick=guard(()=>{const x=rows.find(p=>p.id===$("pigment-select").value);if(!x?.owned)throw Error("Choose an owned pigment.");if(typeof applySwatch!=="function")throw Error("No editable artwork is open.");applySwatch(x.hex);status("Digital swatch applied to the selected component only. Undo restores its original color.");},"pigment.match");
 $("pigment-apply-reference").onclick=guard(()=>{const x=rows.find(p=>p.id===$("pigment-select").value);if(!x)throw Error("Choose a catalog swatch.");applySwatch(x.hex);updateProject({...project,selected:x});status("Digital catalog reference applied to selected fill.");},"pigment.match");
 $("pigment-toggle-owned").onclick=guard(()=>{const x=rows.find(p=>p.id===$("pigment-select").value);if(!x)throw Error("Choose a pigment.");persist(mergePigmentCatalog(rows,[{...x,owned:!x.owned}]));},"pigment.inventory");
 $("pigment-edit").onclick=guard(()=>{const x=rows.find(p=>p.id===$("pigment-select").value);if(!x)throw Error("Choose a pigment.");$("pigment-brand").value=x.brand;$("pigment-name").value=x.name;$("pigment-hex").value=x.hex;$("pigment-owned").checked=x.owned;});
 $("pigment-remove").onclick=guard(()=>{const x=rows.find(p=>p.id===$("pigment-select").value);if(!x)throw Error("Choose a pigment.");if(confirm("Remove "+x.brand+" / "+x.name+" from this local catalog?"))persist(rows.filter(p=>p.id!==x.id));});
 $("pigment-import").onchange=guard(async()=>{const f=$("pigment-import").files?.[0];$("pigment-import").value="";if(!f)return;if(f.size>250000)throw Error("Catalog exceeds 250 KB.");persist(mergePigmentCatalog(rows,readPigmentCatalog(JSON.parse(await f.text()))));},"pigment.inventory");
 $("pigment-export").onclick=guard(()=>{const raw=unreadable?storage.getItem(KEY):JSON.stringify(pigmentEnvelope(rows),null,2);download(new Blob([raw||""],{type:"application/json"}),"inklith-pigment-inventory.json");});
 $("pigment-plan-palette").onclick=guard(()=>{
  const base=editablePalette();const plan=planOwnedPalette(base.colors,rows);palettePlan={base,plan};
  const host=$("pigment-palette-plan");host.replaceChildren();
  for(const row of plan){const line=document.createElement("p");line.className="hint";line.append(swatch(row.target,row.target),document.createTextNode(" → "),swatch(row.pigment.hex,row.pigment.brand+" · "+row.pigment.name+" · "+row.distance.toFixed(3)));host.append(line);}
  $("pigment-apply-palette").disabled=false;status("Review "+plan.length+" distinct owned digital swatches; artwork unchanged.");
 },"pigment.match");
 $("pigment-apply-palette").onclick=guard(()=>{
  if(!palettePlan)throw Error("Plan an owned palette first.");applyPalettePlan(palettePlan.base,palettePlan.plan);updateProject({...project,palette:palettePlan.plan});palettePlan=null;$("pigment-apply-palette").disabled=true;status("Reviewed digital palette applied in one undoable edit.");
 },"pigment.match");
 $("pigment-match-artwork").onclick=guard(async()=>showMatches(await extractArtwork()),"pigment.match");
 $("pigment-suggest").onclick=guard(()=>{const target=$("pigment-target").value;if(!target)throw Error("Match artwork or a workshop palette first.");const best=suggestPigmentPair(target,rows);if(!best)throw Error("At least two owned pigments are needed.");$("pigment-mix-a").value=best.a.id;$("pigment-mix-b").value=best.b.id;$("pigment-mix-ratio").value=String(best.fraction*100);mix();status("Digital comparison closest among sampled pairs: "+best.hex+" · distance "+best.distance.toFixed(3)+". Not an ink mixing recipe.");},"pigment.compare");

 $("pigment-match-palette").onclick=guard(()=>showMatches(getPalette()),"pigment.match");
 $("pigment-owned-only").onchange=guard(()=>{if(lastPalette)showMatches(lastPalette);});
 for(const id of ["pigment-mix-a","pigment-mix-b","pigment-mix-ratio"])$(id).oninput=mix;
 renderProject();
 view.readProject=()=>structuredClone(project);
 view.restoreProject=value=>{project=normalizePigmentProject(value);renderProject();$("pigment-select").value=project.selected?.id||"";renderCards();};
 return view;
}
