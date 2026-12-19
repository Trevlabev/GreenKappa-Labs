import {ART_ROLES,logicalReferenceIndex,validateComponentScope} from "./artistic-scene.mjs";
import {IDENTITY,svgMatrix,transformInParent,translation} from "./transform-tools.mjs";
const hex=/^#[0-9a-f]{6}$/i;
const supportedShapes=new Set(["path","rect","circle","ellipse","polygon","polyline","line"]);
const literalPaint=/^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i;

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
  if(!supportedShapes.has(part.shape)||!literalPaint.test(part[channel]??""))throw Error("Only explicit, solid hex "+channel+" colors can be changed. Choose a narrower scope.");
  if(part[channel].toLowerCase()===fill.toLowerCase())continue;
  edits.push(Object.freeze({id,channel,from:part[channel],to:fill.toLowerCase()}));
 }
 if(!edits.length)throw Error("No matching colors would change.");
 return Object.freeze(edits);
}

// A clone is the only writable target. Validate the entire transaction before changing any node.
export function applySemanticColorPlan(plan,target){
 if(typeof target!=="function")throw Error("Missing semantic edit target.");
 validateComponentScope(plan?.map?.(change=>change.id));
 const pending=plan.map(change=>{
  if(!["fill","stroke"].includes(change.channel)||!literalPaint.test(change.from)||!hex.test(change.to))throw Error("Invalid semantic edit payload.");
  const node=target(change.id);
  if(!node||node.id!==change.id||!supportedShapes.has(node.localName)||node.getAttribute(change.channel)!==change.from)throw Error("The selected source changed. Preview again.");
  return [node,change.channel,change.to];
 });
 for(const [node,channel,fill] of pending)node.setAttribute(channel,fill);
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
