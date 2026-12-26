import {ART_ROLES,logicalReferenceIndex,validateComponentScope} from "./artistic-scene.mjs";
import {hexToOklch,oklchToHex} from "./advanced.mjs";
import {IDENTITY,svgMatrix,transformInParent,translation,about} from "./transform-tools.mjs";
const hex=/^#[0-9a-f]{6}$/i;
const supportedShapes=new Set(["path","rect","circle","ellipse","polygon","polyline","line"]);
const literalPaint=/^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i;

// Only local, self-contained native gradients with explicitly authored stops.
// No inherited paint server, CSS, external reference or unknown stop is inferred.
export function readSemanticGradient(root,paint){
 const id=typeof paint==="string"&&paint.match(/^url\(#([A-Za-z_][\w:.-]*)\)$/)?.[1];
 if(!id||!root?.querySelectorAll)return null;
 const matches=[...root.querySelectorAll("[id]")].filter(e=>e.id===id);
 if(matches.length!==1)return null;
 const g=matches[0],allowed=new Set(["id","x1","y1","x2","y2","cx","cy","fx","fy","r","fr","gradientUnits","gradientTransform","spreadMethod"]);
 if(!["linearGradient","radialGradient"].includes(g.localName)||g.parentElement?.localName!=="defs"||[...g.attributes].some(a=>a.namespaceURI||!allowed.has(a.name)))return null;
 const children=[...g.children];if(children.length<2||children.length>32||children.some(e=>e.localName!=="stop"||e.children.length||[...e.attributes].some(a=>a.namespaceURI||!["offset","stop-color","stop-opacity"].includes(a.name))))return null;
 const stops=children.map(e=>({color:e.getAttribute("stop-color"),opacity:e.getAttribute("stop-opacity")??"1",offset:e.getAttribute("offset")??"0"}));
 if(stops.some(s=>!literalPaint.test(s.color??"")||!/^\d*\.?\d+%?$/.test(s.offset)||!/^\d*\.?\d+$/.test(s.opacity)||+s.opacity<0||+s.opacity>1))return null;
 const offsets=stops.map(s=>parseFloat(s.offset)/(s.offset.endsWith("%")?100:1));
 if(offsets.some((v,i)=>v<0||v>1||(i&&v<offsets[i-1])))return null;
 return {id,kind:g.localName,markup:g.outerHTML,stops,offsets};
}

const six=value=>value.length===4?"#"+[...value.slice(1)].map(x=>x+x).join(""):value.toLowerCase();
// Map the authored central stop to the chosen color and keep relative perceptual
// lightness ordering. Compress contrast near black/white rather than flatten it.
export function recolorGradientStops(gradient,fill){
 if(!hex.test(fill)||!gradient?.stops?.length||gradient.stops.length!==gradient.offsets?.length)throw Error("Invalid gradient revision.");
 const colors=gradient.stops.map(s=>hexToOklch(six(s.color))),target=hexToOklch(fill);
 const anchor=gradient.offsets.reduce((best,x,i)=>Math.abs(x-.5)<Math.abs(gradient.offsets[best]-.5)?i:best,0);
 const origin=colors[anchor],low=Math.min(...colors.map(c=>c.l)),high=Math.max(...colors.map(c=>c.l));
 const down=origin.l>low?Math.min(1,target.l/(origin.l-low)):1,up=high>origin.l?Math.min(1,(1-target.l)/(high-origin.l)):1;
 return colors.map((c,i)=>i===anchor?fill.toLowerCase():oklchToHex(target.l+(c.l-origin.l)*(c.l<origin.l?down:up),target.c*Math.max(.35,Math.min(1.5,origin.c>.005?c.c/origin.c:1)),target.h));
}

export function planSemanticColor(registry,target,scope,role,fill,source,channel="fill"){
 if(!["direct","tree"].includes(scope)||!(role==="all"||ART_ROLES.includes(role))||typeof fill!=="string"||!hex.test(fill)||typeof source!=="function"||!["fill","stroke"].includes(channel))throw Error("Invalid semantic edit settings.");
 const object=logicalReferenceIndex(registry).object(target);
 const ids=validateComponentScope(scope==="direct"?object.directMembers:object.descendantMembers);
 const edits=[];
 for(const id of ids){
  const part=source(id);
  if(!part||part.id!==id)throw Error("A source component is no longer available.");
  if(role!=="all"&&part.role!==role)continue;
  if(part.protected)throw Error("This scope includes a locked or protected layer. Choose a narrower role or scope.");
  if(!supportedShapes.has(part.shape))throw Error("Only editable vector paint can change.");
  if(part.gradient&&part[channel]==="url(#"+part.gradient.id+")"){
   const colors=recolorGradientStops(part.gradient,fill);
   if(colors.every((v,i)=>v===six(part.gradient.stops[i].color)))continue;
   edits.push(Object.freeze({id,channel,from:part[channel],to:fill.toLowerCase(),gradient:part.gradient,colors}));continue;
  }
  if(!literalPaint.test(part[channel]??""))throw Error("Only explicit, solid hex "+channel+" colors or supported local gradients can be changed. Choose a narrower scope.");
  if(part[channel].toLowerCase()===fill.toLowerCase())continue;
  edits.push(Object.freeze({id,channel,from:part[channel],to:fill.toLowerCase()}));
 }
 if(!edits.length)throw Error("No matching colors would change.");
 return Object.freeze(edits);
}

// A clone is the only writable target. Validate the entire transaction before changing any node.
export function applySemanticColorPlan(plan,target,root=null){
 if(typeof target!=="function")throw Error("Missing semantic edit target.");
 validateComponentScope(plan?.map?.(change=>change.id));
 const reserved=new Set(root?[...root.querySelectorAll("[id]")].map(e=>e.id):[]);
 const pending=plan.map(change=>{
  if(!["fill","stroke"].includes(change.channel)||!hex.test(change.to)||!change.gradient&&!literalPaint.test(change.from))throw Error("Invalid semantic edit payload.");
  const node=target(change.id);
  if(!node||node.id!==change.id||!supportedShapes.has(node.localName)||node.getAttribute(change.channel)!==change.from)throw Error("The selected source changed. Preview again.");
  if(!change.gradient)return [node,change.channel,change.to,null];
  const observed=readSemanticGradient(root,change.from);
  if(!observed||JSON.stringify(observed)!==JSON.stringify(change.gradient)||JSON.stringify(recolorGradientStops(observed,change.to))!==JSON.stringify(change.colors))throw Error("The gradient source changed. Preview again.");
  const original=[...root.querySelectorAll("[id]")].find(e=>e.id===observed.id),clone=original.cloneNode(true);
  const stem="vf-semantic-"+change.channel+"-"+change.id.slice(0,100).replace(/[^\w-]/g,"-");let id=stem,n=1;while(reserved.has(id))id=stem+"-"+n++;reserved.add(id);
  clone.id=id;[...clone.children].forEach((stop,i)=>stop.setAttribute("stop-color",change.colors[i]));
  return [node,change.channel,"url(#"+id+")",[original.parentElement,clone]];
 });
 for(const [node,channel,fill,addition] of pending){if(addition)addition[0].append(addition[1]);node.setAttribute(channel,fill);}
 return pending.length;
}


// Offsets are in artboard coordinates. Express the same translation inside
// each existing parent and prepend it to the shape's unchanged transform.
export function planSemanticMove(registry,target,scope,role,dx,dy,source){
 if(!["direct","tree"].includes(scope)||!(role==="all"||ART_ROLES.includes(role))||typeof source!=="function")throw Error("Invalid semantic edit settings.");
 if(![dx,dy].every(n=>Number.isFinite(n)&&Math.abs(n)<=10000)||dx===0&&dy===0)throw Error("Enter a nonzero offset between −10,000 and 10,000 artboard units.");
 const object=logicalReferenceIndex(registry).object(target);
 const ids=validateComponentScope(scope==="direct"?object.directMembers:object.descendantMembers);
 const edits=[];
 for(const id of ids){
  const part=source(id);
  if(!part||part.id!==id)throw Error("A source component is no longer available.");
  if(role!=="all"&&part.role!==role)continue;
  if(part.protected)throw Error("This scope includes a locked or protected layer. Choose a narrower role or scope.");
  if(!supportedShapes.has(part.shape))throw Error("Only editable vector shapes can move. Choose a narrower scope.");
  if(!Array.isArray(part.parent)||part.parent.length!==6||!part.parent.every(Number.isFinite)||!(part.transform===null||typeof part.transform==="string"))throw Error("A selected component has an unsupported coordinate system.");
  const shift=transformInParent(translation(dx,dy),part.parent,IDENTITY);
  const prefix=svgMatrix(translation(shift[4],shift[5]));
  edits.push(Object.freeze({id,from:part.transform,to:prefix+(part.transform?" "+part.transform:"")}));
 }
 if(!edits.length)throw Error("No matching components to move.");
 return Object.freeze(edits);
}

export function applySemanticMovePlan(plan,target){
 if(typeof target!=="function")throw Error("Missing semantic edit target.");
 validateComponentScope(plan?.map?.(change=>change.id));
 const pending=plan.map(change=>{
  const valid=change.to?.match?.(/^matrix\(1 0 0 1 ([-+e.0-9]+) ([-+e.0-9]+)\)(.*)$/);
  if(!valid||![valid[1],valid[2]].every(x=>Number.isFinite(Number(x)))||valid[3]!==(change.from?" "+change.from:"")||!(change.from===null||typeof change.from==="string"))throw Error("Invalid semantic move payload.");
  const node=target(change.id);
  if(!node||node.id!==change.id||!supportedShapes.has(node.localName)||node.getAttribute("transform")!==change.from)throw Error("The selected source changed. Preview again.");
  return [node,change.to];
 });
 for(const [node,transform] of pending)node.setAttribute("transform",transform);
 return pending.length;
}


// One artboard-space rotation/scale around the combined exact-scope envelope.
// Each component keeps its existing transform, geometry and paint order.
export function planSemanticTransform(registry,target,scope,role,{kind,angle,sx,sy},source){
 if(!["direct","tree"].includes(scope)||!(role==="all"||ART_ROLES.includes(role))||typeof source!=="function"||!["rotate","scale"].includes(kind))throw Error("Invalid semantic transform settings.");
 if(kind==="rotate"&&(!Number.isFinite(angle)||!angle||Math.abs(angle)>360))throw Error("Enter a nonzero rotation up to 360 degrees.");
 if(kind==="scale"&&(![sx,sy].every(v=>Number.isFinite(v)&&v>=.1&&v<=5)||sx===1&&sy===1))throw Error("Enter width and height between 10% and 500%, with at least one changed.");
 const object=logicalReferenceIndex(registry).object(target);
 const ids=validateComponentScope(scope==="direct"?object.directMembers:object.descendantMembers),parts=[];
 for(const id of ids){
  const p=source(id);if(!p||p.id!==id)throw Error("A source component is no longer available.");
  if(role!=="all"&&p.role!==role)continue;
  if(p.protected)throw Error("This scope includes a locked or protected layer. Choose a narrower role or scope.");
  const b=p.bounds;
  if(!supportedShapes.has(p.shape)||!Array.isArray(p.parent)||p.parent.length!==6||!p.parent.every(Number.isFinite)||!(p.transform===null||typeof p.transform==="string")||!b||![b.x,b.y,b.width,b.height].every(Number.isFinite)||b.width<0||b.height<0)throw Error("A selected component has unsupported geometry or coordinates.");
  parts.push(p);
 }
 if(!parts.length)throw Error("No matching components to transform.");
 const left=Math.min(...parts.map(p=>p.bounds.x)),top=Math.min(...parts.map(p=>p.bounds.y)),right=Math.max(...parts.map(p=>p.bounds.x+p.bounds.width)),bottom=Math.max(...parts.map(p=>p.bounds.y+p.bounds.height));
 const pivot={x:(left+right)/2,y:(top+bottom)/2},r=(angle||0)*Math.PI/180,delta=about(kind==="rotate"?[Math.cos(r),Math.sin(r),-Math.sin(r),Math.cos(r),0,0]:[sx,0,0,sy,0,0],pivot);
 return Object.freeze(parts.map(p=>Object.freeze({id:p.id,from:p.transform,to:svgMatrix(transformInParent(delta,p.parent,IDENTITY))+(p.transform?" "+p.transform:"")})));
}
export function applySemanticTransformPlan(plan,target){
 if(typeof target!=="function")throw Error("Missing semantic edit target.");
 validateComponentScope(plan?.map?.(change=>change.id));
 const pending=plan.map(change=>{
  const m=change.to?.match?.(/^matrix\(([-+e.0-9]+) ([-+e.0-9]+) ([-+e.0-9]+) ([-+e.0-9]+) ([-+e.0-9]+) ([-+e.0-9]+)\)(.*)$/);
  if(!m||!m.slice(1,7).every(x=>Number.isFinite(Number(x)))||Number(m[1])*Number(m[4])-Number(m[2])*Number(m[3])<=1e-8||m[7]!==(change.from?" "+change.from:"")||!(change.from===null||typeof change.from==="string"))throw Error("Invalid semantic transform payload.");
  const n=target(change.id);if(!n||n.id!==change.id||!supportedShapes.has(n.localName)||n.getAttribute("transform")!==change.from)throw Error("The selected source changed. Preview again.");
  return [n,change.to];
 });
 for(const [n,to] of pending)n.setAttribute("transform",to);
 return pending.length;
}
