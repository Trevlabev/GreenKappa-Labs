// Experimental CI-03/04 review adapter. No persistent registry or automatic apply.
import {infer} from './semantic-context-evidence.mjs';
const area=b=>b.width*b.height;
const valid=r=>r.owner===null&&area(r.bounds)>0;
const sorted=(ids,order)=>[...ids].sort((a,b)=>order.get(a)-order.get(b));
const proposal=members=>({members,ambiguous:true});
const revisionValid=r=>typeof r==='string'&&r.length>0&&r.length<=256;
export function prepareReview(records,root,elements,{revision,signal,adaptiveVector=true}={}){
 if(!revisionValid(revision)||!root?.isConnected||!Array.isArray(records)||!Array.isArray(elements)||records.length>512||elements.length>4096)throw Error('Invalid review source');
 signal?.throwIfAborted();
 const source=root.outerHTML,measurement=JSON.stringify(records),originalElements=[...elements],ids=originalElements.map(e=>e.id);
 if(source.length>4_000_000||new Set(ids).size!==ids.length||new Set(records.map(r=>r.id)).size!==records.length||originalElements.some(e=>!root.contains(e))||records.some(r=>!ids.includes(r.id)))throw Error('Invalid review scope');
 const baseline=infer(records,root,elements,{signal,adaptiveVector}),eligible=records.filter(valid).sort((a,b)=>a.paintIndex-b.paintIndex);
 const order=new Map(eligible.map((r,i)=>[r.id,i])),byId=new Map(eligible.map(r=>[r.id,r]));
 const incoming=new Map(),parents=new Map(),unresolved=new Set();
 for(const e of baseline.edges){if(!byId.has(e.part)||!byId.has(e.container))continue;let list=incoming.get(e.part);if(!list)incoming.set(e.part,list=[]);list.push(e);}
 for(const [id,edges] of incoming){signal?.throwIfAborted();edges.sort((a,b)=>a.area-b.area||b.strength-a.strength||order.get(a.container)-order.get(b.container));if(edges.length>1&&edges[1].area<edges[0].area*1.12){unresolved.add(id);continue;}parents.set(id,edges[0].container);}
 const children=new Map();for(const [id,p] of parents){if(!children.has(p))children.set(p,[]);children.get(p).push(id);}
 const boxes=eligible.map(r=>r.bounds),envelope=(Math.max(...boxes.map(b=>b.x+b.width))-Math.min(...boxes.map(b=>b.x)))*(Math.max(...boxes.map(b=>b.y+b.height))-Math.min(...boxes.map(b=>b.y)));
 const sortShells=(a,b)=>area(b.bounds)-area(a.bounds)||a.paintIndex-b.paintIndex;
 const sceneShells=eligible.filter(r=>envelope>0&&area(r.bounds)>=.90*envelope&&(children.get(r.id)?.length??0)>=2);
 // Keep established scene-wide review behavior. If none applies, surface
 // a foreground container whose actual fill evidence supports disjoint branches.
 const shells=(sceneShells.length?sceneShells:eligible.filter(r=>baseline.suspectContainers.includes(r.id))).sort(sortShells);
 const descendants=id=>{const out=[],stack=[id],seen=new Set();while(stack.length){const x=stack.pop();if(seen.has(x))throw Error('Containment cycle');seen.add(x);out.push(x);stack.push(...(children.get(x)??[]));}return sorted(out,order);};
 let choices=null,separateShells=0,affected=new Set(),safe=baseline.proposals.map(p=>proposal([...p.members]));
 if(shells.length){
  // Multiple near-equal shells are ambiguous too: withhold their affected scopes, do not guess an owner.
  for(const shell of shells)for(const id of descendants(shell.id))affected.add(id);
  // Withhold any unresolved shape with evidence into the affected scope; also withhold baseline groups crossing it.
  for(const id of unresolved)if((incoming.get(id)??[]).some(e=>affected.has(e.container)))affected.add(id);
  safe=safe.filter(p=>!p.members.some(id=>affected.has(id)));
  if(shells.length===1){const anchor=shells[0].id,scope=descendants(anchor),branches=(children.get(anchor)??[]).map(descendants);const canResolve=scope.length===affected.size&&scope.length<=32&&branches.every(g=>g.length<=32)&&safe.length+branches.filter(g=>g.length>1).length<=64;
   if(canResolve){const split=branches.filter(g=>g.length>1).map(proposal),unified=[proposal(scope)];choices={anchor,scope,branches,alternatives:{background:split,container:unified}};
    // Child groups are shared by both interpretations, but selecting one is still artist review.
    safe=[...safe,...split];
   }
  }else{
   // Distinct foreground shells in complex sheets must not suppress all
   // editable interior structures. Recover only independent reviewed branches,
   // never merge the shells or infer which outer contour owns them.
   const disjoint=(a,b)=>a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y;
   const isolated=shells.every((a,i)=>shells.slice(i+1).every(b=>disjoint(a.bounds,b.bounds)));
   if(isolated){
    const scopes=shells.map(shell=>({anchor:shell.id,ids:descendants(shell.id),branches:(children.get(shell.id)??[]).map(descendants)}));
    const all=scopes.flatMap(s=>s.ids);
    const conflict=all.length!==new Set(all).size||all.length!==affected.size||all.some(id=>unresolved.has(id));
    const branchGroups=scopes.flatMap(s=>s.branches.filter(g=>g.length>1&&g.length<=32));
    if(!conflict&&branchGroups.length&&safe.length+branchGroups.length<=64){safe=[...safe,...branchGroups.map(proposal)];separateShells=scopes.length;}
   }
  }
 }
 const format=(proposals,decision=null)=>{const assigned=new Set(proposals.flatMap(p=>p.members));return {method:'context-review',proposals:structuredClone(proposals),contourVetoes:baseline.contourVetoes,contourPairs:baseline.contourPairs,eligibleCount:baseline.eligibleCount,protectedCount:baseline.protectedCount,degenerateCount:baseline.degenerateCount,omittedGroups:baseline.omittedGroups,unassigned:eligible.filter(r=>!assigned.has(r.id)).map(r=>r.id),unsupported:[...baseline.unsupported],maskBytes:baseline.maskBytes,nested:[],unresolved:[...new Set([...baseline.unresolved,...affected])],separateShells,review:choices?structuredClone(choices):null,decision};};
 const base=format(safe);
 return Object.freeze({inspect:()=>structuredClone(base),choose:(choice,live)=>{
  signal?.throwIfAborted();
  if(!live||live.revision!==revision||live.root!==root||!root.isConnected||root.outerHTML!==source||!Array.isArray(live.records)||!Array.isArray(live.elements)||JSON.stringify(live.records)!==measurement||JSON.stringify(live.elements.map(e=>e.id))!==JSON.stringify(ids)||live.elements.some((e,i)=>e!==originalElements[i]||!root.contains(e)))throw Error('Stale semantic review');
  if(!choice||Object.keys(choice).sort().join(',')!=='anchor,interpretation'||!choices||choice.anchor!==choices.anchor||!['background','container'].includes(choice.interpretation))throw Error('Unsupported semantic interpretation');
  const outside=safe.filter(p=>!p.members.some(id=>affected.has(id))),selected=[...outside,...choices.alternatives[choice.interpretation]];
  return format(selected,{anchor:choice.anchor,interpretation:choice.interpretation,provenance:'artist-reviewed-context',baseRevision:revision});
 }});
}
