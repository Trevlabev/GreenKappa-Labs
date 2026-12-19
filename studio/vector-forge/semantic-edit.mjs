import {ART_ROLES,logicalReferenceIndex,validateComponentScope} from "./artistic-scene.mjs";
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
