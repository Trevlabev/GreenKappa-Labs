// Render-only coverage compositor for disjoint sparse paint and mask tiles.
// Adjacent antialiased SVG images under source-over lose coverage at fractional
// coordinates. Sum premultiplied tile coverage in an isolated group, and apply
// the authored layer opacity/blend/clip once. Tiled masks must composite the
// isolated tiles OVER the implicit white background, never add onto white.
const NS="http://www.w3.org/2000/svg",MARK="data-vf-tile-composite",V1="additive-v1",V2="additive-mask-v2",BACKGROUND="data-vf-tile-mask-background",WHITE="white-v1";
const paintSelector=' g[data-vf-raster="tile-layer"]',maskSelector=' g[data-vf-raster="tile-mask"]';
const cssFor=(version,selectors)=>selectors.map(s=>{
 const pre='svg['+MARK+'="'+version+'"]'+s;
 return pre+'{isolation:isolate}'+pre+'>image[data-vf-raster="tile"],'+pre+'>g>image[data-vf-preview-tile]{mix-blend-mode:plus-lighter}';
}).join("");
export const TILE_PRESENTATION_CSS=cssFor(V1,[paintSelector]);
export const TILE_MASK_PRESENTATION_CSS=cssFor(V2,[paintSelector,maskSelector]);
const nativeMask=node=>node?.namespaceURI===NS&&node.localName==="g"&&node.getAttribute("data-vf-raster")==="tile-mask";
const registeredWhite=(rect,g)=>rect?.namespaceURI===NS&&rect.localName==="rect"&&!rect.children.length&&rect.getAttribute("fill")==="#fff"&&["x","y","width","height"].every(k=>rect.hasAttribute(k)&&g.hasAttribute(k)&&Number(rect.getAttribute(k))===Number(g.getAttribute(k)))&&[...rect.attributes].every(a=>!a.namespaceURI&&["x","y","width","height","fill",BACKGROUND].includes(a.name));
// Exposes only the actual content element to the live stroke controller. In
// canonical state this is the original first/only child; on the materialized
// stage the generated white sibling precedes the unchanged tile group.
export function renderedRasterMaskContent(mask){
 const first=mask?.firstElementChild,next=first?.nextElementSibling;
 return first?.getAttribute(BACKGROUND)===WHITE&&nativeMask(next)?next:first;
}
export function renderTiledPaintSeams(svg){
 if(svg.hasAttribute(MARK))return svg;
 const masks=[...svg.querySelectorAll('g[data-vf-raster="tile-mask"]')];
 if(!masks.length&&!svg.querySelector('g[data-vf-raster="tile-layer"]'))return svg;
 const version=masks.length?V2:V1;
 let defs=[...svg.children].find(el=>el.localName==="defs"),created=!defs;
 if(created){defs=svg.ownerDocument.createElementNS(NS,"defs");svg.prepend(defs);}
 for(const g of masks){
  const rect=g.firstElementChild,mask=g.parentNode;
  if(mask?.localName!=="mask"||mask.children.length!==1||!registeredWhite(rect,g)||rect.hasAttribute(BACKGROUND))throw Error("Invalid native tile mask presentation source.");
  rect.setAttribute(BACKGROUND,WHITE);mask.insertBefore(rect,g);
 }
 const style=svg.ownerDocument.createElementNS(NS,"style");style.setAttribute(MARK,version);if(created)style.setAttribute("data-vf-tile-new-defs","true");style.textContent=version===V2?TILE_MASK_PRESENTATION_CSS:TILE_PRESENTATION_CSS;
 svg.setAttribute(MARK,version);defs.append(style);return svg;
}
// Accept only the exact generated CSS artifact; reconstitute the unchanged
// canonical white-backed mask topology before ordinary source validation.
// V1 (paint-only presentation, including older files with canonical untouched
// masks) stays readable. Unknown markers, CSS and extra attributes fail closed.
export function normalizeTiledPaintSeams(svg){
 const nodes=[...svg.querySelectorAll("["+MARK+"]")],backgrounds=[...svg.querySelectorAll("["+BACKGROUND+"]")],root=svg.getAttribute(MARK);
 if(root===null&&!nodes.length&&!backgrounds.length&&!svg.hasAttribute(BACKGROUND))return svg;
 if(![V1,V2].includes(root)||nodes.length!==1||svg.hasAttribute(BACKGROUND)||root===V1&&backgrounds.length)throw Error("Invalid native tile presentation marker.");
 const style=nodes[0],defs=style.parentNode,newDefs=style.getAttribute("data-vf-tile-new-defs"),css=root===V2?TILE_MASK_PRESENTATION_CSS:TILE_PRESENTATION_CSS;
 if(style.namespaceURI!==NS||style.localName!=="style"||defs?.namespaceURI!==NS||defs.localName!=="defs"||defs.parentNode!==svg||style.getAttribute(MARK)!==root||style.textContent!==css||style.children.length||[...style.attributes].some(a=>a.namespaceURI||![MARK,"data-vf-tile-new-defs"].includes(a.name))||newDefs!==null&&newDefs!=="true")throw Error("Invalid native tile presentation style.");
 if(root===V2){
  const masks=[...svg.querySelectorAll('g[data-vf-raster="tile-mask"]')];
  if(!masks.length||backgrounds.length!==masks.length)throw Error("Invalid native tile mask presentation.");
  for(const rect of backgrounds){
   const mask=rect.parentNode,g=rect.nextElementSibling;
   if(rect.getAttribute(BACKGROUND)!==WHITE||!nativeMask(g)||mask?.namespaceURI!==NS||mask.localName!=="mask"||mask.parentNode?.localName!=="defs"||mask.children.length!==2||mask.firstElementChild!==rect||!registeredWhite(rect,g)||g.querySelector("["+BACKGROUND+"]"))throw Error("Invalid native tile mask presentation.");
   rect.removeAttribute(BACKGROUND);g.prepend(rect);
  }
 }
 style.remove();svg.removeAttribute(MARK);if(newDefs==="true"&&!defs.children.length&&!defs.textContent.trim()&&!defs.attributes.length)defs.remove();return svg;
}
