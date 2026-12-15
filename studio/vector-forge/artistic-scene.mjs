// Semantic identity is embedded in native SVG; no parallel project format.
export const OBJECT_KINDS=Object.freeze(["character","anatomy","mask","armor","fabric","accessory","ornament","effect","background","other"]);
export const ART_ROLES=Object.freeze(["base","plane","shadow","occlusion","highlight","contour","detail","texture","other"]);
export const COMPONENT_ACTIONS=Object.freeze(["fill","stroke","gradient","ramp","material","clear_material"]);
export function validateComponentScope(ids){
 if(!Array.isArray(ids)||ids.length<1||ids.length>48||ids.some(id=>typeof id!=="string"||!/^vf-[\w-]{1,150}$/.test(id))||new Set(ids).size!==ids.length)throw Error("Invalid semantic component scope (1–48 unique regions).");
 return [...ids];
}
export function assertComponentOperations(operations,scope){
 const allowed=new Set(validateComponentScope(scope));
 if(!Array.isArray(operations)||operations.some(o=>!o||!allowed.has(o.target)||!COMPONENT_ACTIONS.includes(o.action)))throw Error("Proposal exceeds component scope or changes structural geometry.");
}

// SOI-01/02: exclusive direct membership, optional independent semantic tree.
export const LOGICAL_GROUP_ATTR="data-vf-logical-groups";
const logicalId=id=>typeof id==="string"&&/^soi-[\w-]{1,100}$/.test(id);
const regionId=id=>typeof id==="string"&&/^vf-[\w-]{1,150}$/.test(id);
const MAX_DEPTH=32;
function graph(groups){
 const byId=new Map(groups.map(g=>[g.id,g])),children=new Map();
 for(const g of groups){
  const parent=g.parentId??null;
  if(parent!==null&&!byId.has(parent))throw Error("Unknown semantic parent.");
  if(!children.has(parent))children.set(parent,[]);
  children.get(parent).push(g);
  const seen=new Set([g.id]);let p=parent;
  while(p!==null){
   if(seen.has(p))throw Error("Semantic hierarchy cannot contain cycles.");
   if(seen.size>=MAX_DEPTH)throw Error("Semantic hierarchy exceeds 32 levels.");
   seen.add(p);const ancestor=byId.get(p);if(!ancestor)throw Error("Unknown semantic parent.");p=ancestor.parentId??null;
  }
 }
 return {byId,children};
}
export function validateLogicalGroups(raw){
 if(!raw||typeof raw!=="object"||Array.isArray(raw)||Object.keys(raw).sort().join(",")!=="groups,version"||![1,2].includes(raw.version)||!Array.isArray(raw.groups)||raw.groups.length>256)throw Error("Invalid logical object registry.");
 const groups=[],ids=new Set(),members=new Set(),v2=raw.version===2;
 for(const g of raw.groups){
  if(!g||typeof g!=="object"||Array.isArray(g)||Object.keys(g).sort().join(",")!==(v2?"id,kind,members,name,parentId":"id,kind,members,name")||!logicalId(g.id)||ids.has(g.id)||typeof g.name!=="string"||!g.name.trim()||g.name.length>80||/[\u0000-\u001f\u007f]/.test(g.name)||!OBJECT_KINDS.includes(g.kind)||!Array.isArray(g.members)||!v2&&!g.members.length||g.members.length>4096||v2&&g.parentId!==null&&!logicalId(g.parentId))throw Error("Invalid logical object.");
  ids.add(g.id);
  for(const id of g.members){if(!regionId(id)||members.has(id)||members.size>=4096)throw Error("Logical objects require unique source regions; maximum 4096 memberships.");members.add(id);}
  groups.push({id:g.id,name:g.name.trim(),kind:g.kind,members:[...g.members],...(v2?{parentId:g.parentId}:{})});
 }
 const {children}=graph(groups);
 if(groups.some(g=>!g.members.length&&!children.get(g.id)?.length))throw Error("Empty semantic leaf.");
 return {version:raw.version,groups};
}
export function decodeLogicalGroups(value){
 if(value==null)return {version:1,groups:[]};
 if(typeof value!=="string"||value.length>180000)throw Error("Logical object metadata exceeds limit.");
 return validateLogicalGroups(JSON.parse(value));
}
export function encodeLogicalGroups(value){
 const text=JSON.stringify(validateLogicalGroups(value));if(text.length>180000)throw Error("Logical object metadata exceeds limit.");return text;
}
function prune(value){
 let groups=value.groups;
 while(true){
  const parents=new Set(groups.map(g=>g.parentId).filter(Boolean));
  const kept=groups.filter(g=>g.members.length||parents.has(g.id));
  if(kept.length===groups.length)return validateLogicalGroups({version:value.version,groups});
  groups=kept;
 }
}
function asTree(value){
 const v=validateLogicalGroups(value);
 return {version:2,groups:v.groups.map(g=>({...g,parentId:g.parentId??null}))};
}
export function reconcileLogicalGroups(value,available,remap=new Map()){
 const valid=validateLogicalGroups(value),allowed=new Set(available);
 return prune({version:valid.version,groups:valid.groups.map(g=>({...g,members:g.members.map(id=>remap.get(id)??id).filter(id=>allowed.has(id))}))});
}
export function changeLogicalGroup(value,operation,available){
 const next=validateLogicalGroups(value),allowed=new Set(available);
 if(!operation||!["create","update","delete"].includes(operation.action)||!logicalId(operation.id))throw Error("Invalid logical object operation.");
 const i=next.groups.findIndex(g=>g.id===operation.id);
 if(operation.action==="create"&&i!==-1||operation.action!=="create"&&i===-1)throw Error("Logical object identity conflict.");
 if(operation.action==="delete"){
  const removed=next.groups.splice(i,1)[0];
  for(const g of next.groups)if(g.parentId===removed.id)g.parentId=removed.parentId;
  return prune(next);
 }
 const group={id:operation.id,name:operation.name,kind:operation.kind,members:operation.members,...(next.version===2?{parentId:i===-1?null:next.groups[i].parentId}:{})};
 if(!Array.isArray(group.members)||group.members.some(id=>!allowed.has(id)))throw Error("Choose editable source regions only.");
 if(i===-1)next.groups.push(group);else next.groups[i]=group;
 return validateLogicalGroups(next);
}
// Only these explicit operations upgrade v1 metadata. They never change geometry or region ownership.
export function reparentLogicalGroup(value,id,parentId){
 const next=asTree(value),g=next.groups.find(g=>g.id===id);
 if(!g||parentId!==null&&!next.groups.some(g=>g.id===parentId))throw Error("Choose existing semantic objects.");
 g.parentId=parentId;
 graph(next.groups); // reject cycles even if a later prune could hide them
 return prune(next);
}
export function wrapLogicalGroup(value,childId,parent){
 const next=asTree(value),child=next.groups.find(g=>g.id===childId);
 if(!child||!parent||!logicalId(parent.id)||next.groups.some(g=>g.id===parent.id))throw Error("Invalid semantic parent identity.");
 next.groups.push({id:parent.id,name:parent.name,kind:parent.kind,members:[],parentId:child.parentId});
 child.parentId=parent.id;
 return validateLogicalGroups(next);
}
export function logicalGroupRows(value){
 const v=validateLogicalGroups(value),{children}=graph(v.groups),rows=[];
 const visit=(g,depth)=>{rows.push({...g,depth});for(const child of children.get(g.id)||[])visit(child,depth+1);};
 for(const root of children.get(null)||[])visit(root,0);
 return rows;
}
export function logicalDescendantMembers(value,id){
 const v=validateLogicalGroups(value),{byId,children}=graph(v.groups),out=[];
 const visit=g=>{out.push(...g.members);for(const child of children.get(g.id)||[])visit(child);};
 if(!byId.has(id))throw Error("Unknown semantic object.");
 visit(byId.get(id));return out;
}

// Exact references to existing artist-confirmed registry relationships. No inferred links or geometry changes.
export function logicalReferenceIndex(value){
 const v=validateLogicalGroups(value),{byId,children}=graph(v.groups),ownerByRegion=new Map();
 for(const g of v.groups)for(const id of g.members)ownerByRegion.set(id,g.id);
 const describe=id=>{const g=byId.get(id);return {id:g.id,name:g.name,kind:g.kind};};
 const path=id=>{const out=[];for(let current=id;current!==null;current=byId.get(current).parentId??null)out.push(describe(current));return out.reverse();};
 const descend=id=>{const out=[];const visit=g=>{out.push(...g.members);for(const child of children.get(g.id)||[])visit(child);};visit(byId.get(id));return out;};
 return Object.freeze({
  owner(region){if(!regionId(region))return null;const id=ownerByRegion.get(region);return id?{object:describe(id),path:path(id)}:null;},
  object(id){if(!byId.has(id))throw Error("Unknown semantic object.");const g=byId.get(id);return {object:describe(id),path:path(id),parent:g.parentId??null,children:(children.get(id)||[]).map(c=>describe(c.id)),directMembers:[...g.members],descendantMembers:descend(id)};}
 });
}

// Apply only reviewed new groups, atomically through existing registry validation.
export function applyReviewedLogicalGroups(value,groups,available,proposed){
 let next=validateLogicalGroups(value);
 if(!Array.isArray(groups)||!groups.length||groups.length>64||!Array.isArray(proposed)||proposed.length>64)throw Error("Choose reviewed semantic proposals.");
 const seen=new Set(),candidateMembers=new Set();
 for(const p of proposed){
  if(!p||!Array.isArray(p.members)||p.members.length<2||p.members.length>32||p.members.some(id=>!regionId(id)||candidateMembers.has(id)))throw Error("Invalid semantic proposal membership.");
  for(const id of p.members)candidateMembers.add(id);
 }
 for(const g of groups){
  if(!g||!Number.isInteger(g.proposalIndex)||g.proposalIndex<0||g.proposalIndex>=proposed.length||seen.has(g.proposalIndex)||!Array.isArray(g.members)||g.members.length<2||g.members.some(id=>!proposed[g.proposalIndex].members.includes(id)))throw Error("Review only source members in one proposed group.");
  seen.add(g.proposalIndex);
  next=changeLogicalGroup(next,{action:"create",id:g.id,name:g.name,kind:g.kind,members:g.members},available);
 }
 return next;
}

// Update membership of one existing card wording object. Physical scope and source appearance
// must be verified by the caller before applying this metadata-only transaction.
export function reviseCardMembership(value,{target,slot,oldIds,lineCount,available,allIds,protectedIds},allocate){
 const ref=logicalReferenceIndex(value).object(target);
 if(ref.object.kind!=="other"||ref.object.name!==slot||ref.path.length!==2||ref.path[0].name!=="Graphic card"||ref.children.length||!Array.isArray(oldIds)||!oldIds.length||JSON.stringify(ref.directMembers)!==JSON.stringify(oldIds))throw Error("Invalid exact wording scope.");
 if(!Number.isInteger(lineCount)||lineCount<1||lineCount>16||typeof allocate!=="function"||![available,allIds,protectedIds].every(Array.isArray)||new Set(available).size!==available.length||new Set(allIds).size!==allIds.length||oldIds.some(id=>!available.includes(id)||!allIds.includes(id)||protectedIds.includes(id)))throw Error("Protected or unavailable wording.");
 const ids=oldIds.slice(0,lineCount),used=new Set(allIds);
 while(ids.length<lineCount){const id=allocate();if(!regionId(id)||used.has(id))throw Error("Wording identity conflict.");used.add(id);ids.push(id);}
 const retired=oldIds.filter(id=>!ids.includes(id)),created=ids.filter(id=>!oldIds.includes(id)),nextAvailable=available.filter(id=>!retired.includes(id)).concat(created);
 return {ids,retired,created,registry:changeLogicalGroup(value,{action:"update",id:target,name:ref.object.name,kind:ref.object.kind,members:ids},nextAvailable)};
}
