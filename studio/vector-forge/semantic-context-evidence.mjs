import {proposeSemanticGroups} from "./transform-tools.mjs";
import {readSemanticGradient} from "./semantic-edit.mjs";
const N=32,area=b=>b.width*b.height;
const inside=(b,x,y)=>x>=b.x&&y>=b.y&&x<b.x+b.width&&y<b.y+b.height;
function path(el){
 if(el.localName==="path"){
  const d=el.getAttribute("d");if(!d||d.length>16000)return;
  return new Path2D(d);
 }
 const p=new Path2D(),b=el.getBBox();
 if(el.localName==="rect"){
  const ownX=el.hasAttribute("rx"),ownY=el.hasAttribute("ry");
  const rx=ownX?el.rx.baseVal.value:ownY?el.ry.baseVal.value:0,ry=ownY?el.ry.baseVal.value:rx;
  if(![rx,ry,b.width,b.height].every(x=>Number.isFinite(x)&&x>=0))return;
  if(rx&&ry){if(typeof p.roundRect!=="function")return;p.roundRect(b.x,b.y,b.width,b.height,{x:Math.min(rx,b.width/2),y:Math.min(ry,b.height/2)});}
  else p.rect(b.x,b.y,b.width,b.height);
 }
 else if(el.localName==="polygon"){const q=el.points;if(q.numberOfItems<3||q.numberOfItems>512)return;for(let i=0;i<q.numberOfItems;i++){const v=q.getItem(i);if(!Number.isFinite(v.x)||!Number.isFinite(v.y))return;i?p.lineTo(v.x,v.y):p.moveTo(v.x,v.y);}p.closePath();}
 else if(["ellipse","circle"].includes(el.localName))p.ellipse(b.x+b.width/2,b.y+b.height/2,b.width/2,b.height/2,0,0,Math.PI*2);
 else return;
 return p;
}
// Obtain independent per-source geometry masks, never flattened artwork or
// composited visibility. Opaque direct native gradient fills share the same
// geometric silhouette; transparent or inherited paint servers remain unresolved.
function opaqueGradient(root,el,record,style){
 const grad=readSemanticGradient(root,record.fill);
 if(!grad||grad.stops.some(s=>+s.opacity!==1)||+style.fillOpacity!==1)return false;
 const computed=style.fill.match(/^url\(["']?#([^"')]+)["']?\)$/)?.[1];
 if(computed!==grad.id)return false;
 // The editor measures inside a hidden staging host; explicit hidden source
 // attributes have already been excluded by measureSemanticSources.
 for(let p=el;p;p=p.parentElement){const c=getComputedStyle(p);if(+c.opacity!==1||c.display==="none"||c.maskImage&&c.maskImage!=="none"||c.clipPath&&c.clipPath!=="none"||c.filter&&c.filter!=="none")return false;if(p===root)break;}
 const def=[...root.querySelectorAll("[id]")].find(e=>e.id===grad.id);
 return [...def.children].every(stop=>+getComputedStyle(stop).stopOpacity===1&&/^rgb\(\s*\d+[, ]+\d+[, ]+\d+\s*\)$/.test(getComputedStyle(stop).stopColor));
}
// Stroke pixels remain deliberately excluded.
export function evidence(records,root,elements,{method="joint",signal}={}){
 if(!["mask","joint","vector"].includes(method)||records.length>512||elements.length>4096)throw Error("Evidence budget or method");
 const inv=root.getScreenCTM().inverse(),byId=new Map(elements.map(e=>[e.id,e])),out=new Map();
 const canvas=document.createElement("canvas");canvas.width=canvas.height=N;
 const ctx=canvas.getContext("2d",{willReadFrequently:true});
 try{
 for(const r of records){
  signal?.throwIfAborted();
  const el=byId.get(r.id),b=r.bounds;
  if(r.owner!==null||!area(b)||!el||!root.contains(el))continue;
  const style=getComputedStyle(el);
  if(style.fill==="none"||+style.fillOpacity===0||style.fill.startsWith("url(")&&!opaqueGradient(root,el,r,style))continue;
  const p=path(el);if(!p)continue;
  const m=inv.multiply(el.getScreenCTM()),local=m.inverse();if(!Number.isFinite(local.a))continue;
  const row={r,b};
  if(method!=="mask"){const q=root.createSVGPoint();row.contains=(x,y)=>{q.x=local.a*x+local.c*y+local.e;q.y=local.b*x+local.d*y+local.f;return el.isPointInFill(q)};}
  if(method!=="vector"){
   ctx.resetTransform();ctx.clearRect(0,0,N,N);
   ctx.scale(N/b.width,N/b.height);ctx.translate(-b.x,-b.y);
   ctx.transform(m.a,m.b,m.c,m.d,m.e,m.f);ctx.fill(p,style.fillRule);
   const rgba=ctx.getImageData(0,0,N,N).data;
   row.alpha=Uint8Array.from({length:N*N},(_,i)=>rgba[i*4+3]);
  }
  out.set(r.id,row);
 }
 return out;
 }finally{canvas.width=canvas.height=1}
}
function alphaAt(row,x,y){
 const b=row.b;
 return inside(b,x,y)?row.alpha[Math.min(N-1,Math.floor((y-b.y)*N/b.height))*N+Math.min(N-1,Math.floor((x-b.x)*N/b.width))]:0;
}
function support(a,b,raster,adaptiveVector=true){
 const n=raster?N:5;
 let hit=0,total=0;
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=b.b.x+(i+.5)*b.b.width/n,y=b.b.y+(j+.5)*b.b.height/n;
  const w=raster?b.alpha[j*N+i]:Number(b.contains(x,y));
  if(!w)continue;
  total+=w;
  hit+=raster?Math.min(w,alphaAt(a,x,y)):Number(a.contains(x,y));
 }
 // Uniform samples can miss fine-line, narrow, or edge-only filled
 // artwork entirely. When sparse, use the existing independently rasterized
 // silhouette to locate exact native-vector probes, never treat raster alpha
 // alone as vector evidence. Bound additional work to 128 probes per pair.
 if(!raster&&adaptiveVector&&total<3){
  let candidates=[];
  if(b.alpha){for(let i=0;i<b.alpha.length;i++)if(b.alpha[i]>=64)candidates.push([b.b.x+(i%N+.5)*b.b.width/N,b.b.y+(Math.floor(i/N)+.5)*b.b.height/N]);}
  else for(let y=0;y<11;y++)for(let x=0;x<11;x++)candidates.push([b.b.x+(x+.5)*b.b.width/11,b.b.y+(y+.5)*b.b.height/11]);
  if(candidates.length>128)candidates=Array.from({length:128},(_,i)=>candidates[Math.floor(i*candidates.length/128)]);
  let recoveredHit=0,recoveredTotal=0;for(const [x,y] of candidates)if(b.contains(x,y)){recoveredTotal++;recoveredHit+=Number(a.contains(x,y));}
  if(recoveredTotal>=3)return recoveredHit/recoveredTotal;
  return null; // sparse or subpixel ambiguity is not support
 }
 return total?hit/total:null;
}
// Directed containment DAG. Do not bridge independent shells through ambiguous details.
export function infer(records,root,elements,{method="joint",signal,adaptiveVector=true}={}){
 signal?.throwIfAborted();
 const seed=proposeSemanticGroups(records,{method:"multi-scale"});
 const rows=evidence(records,root,elements,{method,signal});
 const nodes=[...rows.values()].sort((a,b)=>area(b.b)-area(a.b)||a.r.paintIndex-b.r.paintIndex);
 const parents=new Map(),edges=[],uncertain=new Set(),blocked=new Set();
 let comparisons=0;
 for(const child of nodes){
  signal?.throwIfAborted();
  const candidates=[],b=child.b;
  for(const parent of nodes){
   const a=parent.b;
   if(area(a)<area(b)*1.08)break;
   if(!inside(a,b.x+b.width/2,b.y+b.height/2))continue;
   if(++comparisons>4096)throw RangeError("Use a smaller semantic region");
   const mask=method==="vector"?null:support(parent,child,true);
   const vector=method==="mask"?null:support(parent,child,false,adaptiveVector);
   const strength=method==="mask"?mask:method==="vector"?vector:Math.min(mask??0,vector??0);
   if(strength<.35)blocked.add([child.r.id,parent.r.id].sort().join("/"));
   if(strength<.90)continue;
   const edge={part:child.r.id,container:parent.r.id,vector,mask,strength,area:area(a),relation:"possible-part-of"};
   candidates.push(edge);edges.push(edge);
  }
  candidates.sort((a,b)=>a.area-b.area||b.strength-a.strength);
  if(candidates.length>1&&candidates[1].area<candidates[0].area*1.12){uncertain.add(child.r.id);continue}
  if(candidates.length)parents.set(child.r.id,candidates[0].container);
 }
 // A common shell, even inside a composition, can connect distinct supported child branches.
 // Abstain rather than silently label the shell a background or merge its descendants.
 // Compare comparable-size candidate pairs too: previous containment tests
 // only considered a substantially larger putative parent, allowing two
 // equal-envelope but disjoint filled contours to be merged by AABB affinity.
 let contourVetoes=0,contourPairs=0;
 for(const g of seed.proposals)for(let i=0;i<g.members.length;i++)for(let j=i+1;j<g.members.length;j++){
  signal?.throwIfAborted();const a=rows.get(g.members[i]),b=rows.get(g.members[j]);if(!a||!b)continue;
  const overlap=Math.max(0,Math.min(a.b.x+a.b.width,b.b.x+b.b.width)-Math.max(a.b.x,b.b.x))*Math.max(0,Math.min(a.b.y+a.b.height,b.b.y+b.b.height)-Math.max(a.b.y,b.b.y));
  if(overlap/Math.min(area(a.b),area(b.b))<.2)continue;if(++contourPairs>4096)throw new RangeError("Use a smaller semantic region for contour verification");
  const evidencePair=[];if(method!=="vector")evidencePair.push(support(a,b,true),support(b,a,true));if(method!=="mask")evidencePair.push(support(a,b,false,adaptiveVector),support(b,a,false,adaptiveVector));
  if(evidencePair.every(v=>v!==null&&v<.06)){const key=[a.r.id,b.r.id].sort().join("/");if(!blocked.has(key))contourVetoes++;blocked.add(key);}
 }
 const boxes=nodes.map(n=>n.b), minX=Math.min(...boxes.map(b=>b.x)),minY=Math.min(...boxes.map(b=>b.y));
 const maxX=Math.max(...boxes.map(b=>b.x+b.width)),maxY=Math.max(...boxes.map(b=>b.y+b.height));
 const envelopeArea=(maxX-minX)*(maxY-minY), children=new Map(),suspectContainers=new Set();
 for(const [child,parent] of parents){if(!children.has(parent))children.set(parent,[]);children.get(parent).push(child);}
 const disjoint=(a,b)=>a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y;
 for(const [container,parts] of children){
  signal?.throwIfAborted();
  if(!(envelopeArea>0))continue;
  const supported=parts.filter(id=>children.has(id));
  if(supported.some((a,i)=>supported.slice(i+1).some(b=>disjoint(rows.get(a).b,rows.get(b).b))))suspectContainers.add(container);
 }
 // Prefer the outermost ambiguous shell. Descendant ambiguity is still
 // reviewed in the existing branch alternatives rather than bridging groups.
 for(const id of [...suspectContainers]){
  for(let p=parents.get(id);p;p=parents.get(p)){if(suspectContainers.has(p)){suspectContainers.delete(id);break;}}
 }
 const branchOf=new Map();
 for(const id of rows.keys()){
  let branch=id,parent=parents.get(branch);
  while(parent&&!suspectContainers.has(parent)){branch=parent;parent=parents.get(branch);}
  if(parent)branchOf.set(id,{container:parent,branch});
 }
 // Keep evidence but remove ownership links to and from the ambiguous shell.
 for(const [child,parent] of parents)if(suspectContainers.has(child)||suspectContainers.has(parent))parents.delete(child);
 for(const id of suspectContainers)uncertain.add(id);
 const ids=records.filter(r=>r.owner===null&&area(r.bounds)).sort((a,b)=>a.paintIndex-b.paintIndex).map(r=>r.id);
 const owner=new Map(ids.map(x=>[x,[x]]));
 const join=(x,y,seedEdge=false)=>{
  const a=owner.get(x),b=owner.get(y);
  if(a===b||a.length+b.length>32||uncertain.has(x)||uncertain.has(y))return;
  if(a.some(i=>suspectContainers.has(i))||b.some(i=>suspectContainers.has(i)))return;
  if(a.some(i=>b.some(j=>{const x=branchOf.get(i),y=branchOf.get(j);return x&&y&&x.container===y.container&&x.branch!==y.branch;})))return;
  if(seedEdge&&a.some(i=>b.some(j=>!rows.has(i)||!rows.has(j)||blocked.has([i,j].sort().join("/")))))return;
  const merged=[...a,...b];
  for(const i of merged)owner.set(i,merged);
 };
 for(const [x,y] of parents)join(x,y);
 for(const g of seed.proposals)for(const x of g.members.slice(1))join(g.members[0],x,true);
 const groups=[...new Set(owner.values())].filter(g=>g.length>1);
 const proposals=groups.slice(0,64).map(g=>({members:ids.filter(id=>g.includes(id)),ambiguous:true}));
 const assigned=new Set(proposals.flatMap(g=>g.members));
 const nested=[];
 for(const {members} of proposals)for(const id of members){
  const subset=members.filter(x=>{while(x&&x!==id)x=parents.get(x);return x===id});
  if(subset.length>1&&subset.length<members.length)nested.push({anchor:id,members:subset});
 }
 signal?.throwIfAborted();
 return {method,proposals,nested,edges,contourVetoes,contourPairs,suspectContainers:[...suspectContainers],unresolved:[...uncertain],eligibleCount:ids.length,protectedCount:seed.protectedCount,degenerateCount:seed.degenerateCount,omittedGroups:groups.length-proposals.length,unassigned:ids.filter(x=>!assigned.has(x)),unsupported:ids.filter(x=>!rows.has(x)),maskBytes:method==="vector"?0:rows.size*N*N};
}
