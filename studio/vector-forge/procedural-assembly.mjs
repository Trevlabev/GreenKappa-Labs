import {smoothSemanticFamily} from "./semantic-solids.mjs";
import {encodeProjectedTexture,PROJECTED_TEXTURE_LIMIT} from "./geometry-texture.mjs";
// Browser adapter for the recovered bounded Geometry R5 assembly evaluator.
import {evaluateFramedJSON,exportAssembly,rotate} from "./frames.mjs";
import {artworkExtrusionRecipe,artworkOutlineSample,geometryFaceColor,normalizeProfile,regionMaskTopology,artworkAxialMesh} from "./procedural-geometry-core.mjs";
import {poseAssembly,pivotTowardParentMesh} from "./pivot-pose.mjs";
const identity=[0,0,0,1],zero=[0,0,0];
// Artist-directed structural hierarchy partition. All original member IDs
// are retained exactly once; groups lacking drawable members are transparent
// ancestors, never fabricated geometry. No interpretation of hidden content.
export function authoredStructuralBranches(groups,depth=1,{refineIds=[]}={}){
 if(!Array.isArray(groups)||groups.length>512||![1,2].includes(depth)||!Array.isArray(refineIds)||refineIds.length>4||new Set(refineIds).size!==refineIds.length)throw Error("Choose a bounded authored hierarchy depth.");
 const byId=new Map(),owners=new Set();for(const g of groups){if(!g||typeof g.id!=="string"||byId.has(g.id)||!Array.isArray(g.members))throw Error("Invalid authored structure.");byId.set(g.id,g);for(const member of g.members){if(typeof member!=="string"||owners.has(member))throw Error("An artwork member must belong to exactly one authored object.");owners.add(member);}}
 const refine=new Set(refineIds);if([...refine].some(id=>!byId.has(id)))throw Error("Unknown authored branch refinement.");
 const active=groups.filter(g=>g.members.length),definitions=new Map(),targets=new Map();
 for(const g of active){let id=g.id;const seen=new Set(),chain=[];while(id){if(seen.has(id)||!byId.has(id)||seen.size>64)throw Error("Invalid authored parent hierarchy.");seen.add(id);const item=byId.get(id);if(item.members.length)chain.unshift(item.id);id=item.parentId??null;}const initial=chain[Math.min(depth,chain.length-1)],target=refine.has(initial)?chain[Math.min(depth+1,chain.length-1)]:initial;targets.set(g.id,{target,chain});if(!definitions.has(target)){const part=byId.get(target);definitions.set(target,{...part,members:[],parentId:null});}}
 for(const g of active){const {target}=targets.get(g.id);definitions.get(target).members.push(...g.members);}
 for(const p of definitions.values()){const chain=targets.get(p.id).chain,at=chain.indexOf(p.id);for(let i=at-1;i>=0;i--)if(definitions.has(chain[i])){p.parentId=chain[i];break;}}
 return [...definitions.values()];
}
export function exampleAssemblyRecipe(){
 const part=(id,parent,construction)=>({id,parent,rotation:identity,offset:zero,...(parent?{parentAnchor:"top",childAnchor:"base"}:{}),...construction});
 const shape=(family,parameters,material)=>({version:1,id:family,family,parameters,material});
 return JSON.stringify({version:2,id:"linked-study",parts:[
  part("base",null,{recipe:shape("plate",{width:.8,length:.55,depth:.12,chamfer:.1,bevel:.15},[.21,.33,.43,1])}),
  part("stem","base",{sweep:{profile:Array.from({length:12},(_,i)=>[+.08*Math.cos(i*Math.PI/6),+.08*Math.sin(i*Math.PI/6)]),path:[[0,0,0],[0,.4,0],[.15,.8,0],[.4,1.1,0]],scales:[1,1,.8,.6]},material:[.16,.59,.5,1]}),
  part("head","stem",{recipe:shape("crystal",{radius:.16,height:.46,sides:6,tip:.3},[.71,.43,.24,1]),pivot:[0,-.23,0]})
 ]},null,2);
}
export function assemblyFromOutline(outline,{width,depth}){
 const source=JSON.parse(exampleAssemblyRecipe()),root=source.parts[0];
 root.recipe=artworkExtrusionRecipe(outline,{width,depth,material:root.recipe.material});
 source.id="outline-assembly";
 return JSON.stringify(source,null,2);
}
// Selected painted contours become separately editable tapered relief parts,
// with a single shared artboard scale and explicit articulated parent links.
export function assemblyFromArtwork(parts,{width,depth,taper=.78,rounded=false,rootId=null,inflated=false,preserveColor=false,sculpt=null,paintOrder=false,attachPivots=false,expandedStructure=false}){
 if(!Array.isArray(parts)||parts.length<1||parts.length>(expandedStructure?24:12)||!Number.isFinite(width)||width<.02||width>4||!Number.isFinite(depth)||depth<.001||depth>.2||!Number.isFinite(taper)||taper<.5||taper>1)throw Error("Choose a bounded number of closed solid parts and width/depth.");
 if(sculpt!==null&&(!inflated||!Number.isFinite(sculpt.frontShare)||sculpt.frontShare<.15||sculpt.frontShare>.85||!Number.isFinite(sculpt.relief)||Math.abs(sculpt.relief)>1))throw Error("Choose bounded sculpt settings for inflated geometry.");
 const data=parts.map(p=>{
  if(typeof p.id!=="string"||!Array.isArray(p.material)||p.material.length!==4)throw Error("Each selected component needs an identity and solid color.");
  if(p.procedure!==undefined&&(!["inflated","rounded","thin-volume","axial-volume"].includes(p.procedure)||!Number.isFinite(p.depthScale)||p.depthScale<.25||p.depthScale>2||!Number.isFinite(p.frontShare)||p.frontShare<.15||p.frontShare>.85))throw Error("Invalid bounded procedural plan part.");
  const id=p.id.toLowerCase().replace(/[^a-z0-9-]/g,"-").slice(0,40);if(!/^[a-z][a-z0-9-]{0,39}$/.test(id))throw Error("Invalid selected part identity.");
  const label=typeof p.label==="string"?p.label.replace(/[\x00-\x1f\x7f]/g," ").trim().slice(0,100):"";return {...p,label,id,sourceId:p.id,...artworkOutlineSample(p.outline,{sampleCurves:true})};
 });
 if(new Set(data.map(p=>p.id)).size!==data.length)throw Error("Selected identities collide; rename parts before constructing.");
 const xmin=Math.min(...data.map(p=>p.ends[0][0])),xmax=Math.max(...data.map(p=>p.ends[0][1])),zmin=Math.min(...data.map(p=>p.ends[1][0])),zmax=Math.max(...data.map(p=>p.ends[1][1]));
 const scale=width/((rounded||inflated)?Math.max(xmax-xmin,zmax-zmin):xmax-xmin),center=[(xmin+xmax)/2,(zmin+zmax)/2],root=rootId?data.find(p=>p.sourceId===rootId):data[0];if(!root)throw Error("Choose a root among the selected regions.");
 const map=new Map(data.map((p,i)=>{
  const profile=p.points.map(([x,z])=>[(x-p.center[0])*scale,(z-p.center[1])*scale]);let axialDepth=null;
  if(p.procedure==="axial-volume"&&!p.mask){try{const d=Math.max(.001,Math.min(1,p.span*scale*(p.depthScale??1)));artworkAxialMesh(profile,d,32);axialDepth=d;}catch{/* Source symmetry unsupported; use validated inflated volume. */}}
  const thickness=axialDepth??((rounded||inflated)?Math.max(.001,depth*Math.min(1,Math.sqrt(p.span*(p.ends[1][1]-p.ends[1][0]))*scale/width)*(p.depthScale??1)):depth);
  return [p.sourceId,{...p,profile,axialDepth,thickness,position:[(p.center[0]-center[0])*scale,i*depth*.16,-(p.center[1]-center[1])*scale]}];
 }));
 const result=data.map((p,i)=>{
  const self=map.get(p.sourceId),parent=p.sourceId===root.sourceId?null:map.get(p.parentId)||map.get(root.sourceId);
  // Explicit selected hierarchy can be used when available; no physical joints inferred.
  if(parent&&parent.sourceId===self.sourceId)throw Error("A part cannot parent itself.");
  const profile=self.profile;
  const offset=parent?self.position.map((v,k)=>v-parent.position[k]+(k===1?(parent.thickness-self.thickness)*(1-(sculpt?.frontShare??.5)):0)):self.position;
  const field=preserveColor&&(inflated||rounded)&&p.colorField?{colorField:p.colorField}:{};
  const axialDepth=self.axialDepth;
  const useInflated=axialDepth===null&&(!!p.mask||(inflated&&p.procedure!=="rounded"));
  let sculptField={};if(sculpt){const f=p.colorField;if(!f)throw Error("A local image region is required for tone-sculpted geometry.");const values=f.rgb.match(/.{6}/g).map(h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)).reduce((n,c,i)=>n+c*[.2126,.7152,.0722][i],0)),lo=Math.min(...values),hi=Math.max(...values);
   const gray=values.map(v=>Math.round(hi-lo>=2?255*(v-lo)/(hi-lo):128).toString(16).padStart(2,"0")).join("");
   sculptField={surface:{frontShare:p.frontShare??sculpt.frontShare,relief:sculpt.relief,heightField:{grid:f.grid,gray}}};
  }if(p.mask&&!rounded&&!inflated)throw Error("Perforated regions require a rounded volume.");
  return {id:self.id,...(p.label?{label:p.label}:{}),parent:parent?.id??null,rotation:[0,0,0,1],offset,...(parent?{parentAnchor:"base",childAnchor:"base"}:{}),recipe:{version:1,id:self.id,family:axialDepth!==null?"artwork-axial-volume":useInflated?"artwork-inflated-volume":rounded?"artwork-rounded-volume":"artwork-relief",parameters:axialDepth!==null?{profile,depth:axialDepth,segments:32,...field,...(preserveColor&&p.projectedField?{projectedField:p.projectedField}:{})}:useInflated?{profile,depth:self.thickness,subdivisions:p.fineContour&&!p.mask&&profile.length>48?1:p.mask?.kind==="solid"&&parts.length===1&&p.mask.w<=32&&p.mask.h<=32?3:2,...(p.mask?{mask:p.mask}:{}),...sculptField,...field,...(preserveColor&&p.projectedField?{projectedField:p.projectedField}:{})}:rounded?{profile,depth:self.thickness,rings:9,...field}:{profile,depth,taper},material:p.material},pivot:[0,0,0]};
 });
 const assembled={version:2,id:inflated?"artwork-inflated-assembly":rounded?"artwork-rounded-assembly":"artwork-relief-assembly",parts:result};
 if(paintOrder&&inflated&&parts.length>1){
  // Source overlap is measured in the isolated raster masks, not guessed
  // from parenting. For explicitly selected paint-order projection, place a
  // foreground shell's near surface in front of overlapped prior shells.
  // This is editable shallow relief registration, not recovered 3D anatomy.
  const rest=evaluateFramedJSON(JSON.stringify(assembled)),nodeById=new Map(rest.nodes.map(n=>[n.id,n])),shifts=new Map();
  const minFront=new Map(rest.nodes.map(n=>[n.id,Math.min(...n.asset.mesh.positions.map(q=>rotate(n.worldRotation,q)[1]+n.worldTranslation[1]))]));
  for(const p of data){const own=nodeById.get(p.id);let shift=0;for(const sourceId of p.paintFrontOf??[]){const behind=map.get(sourceId);if(!behind||behind.id===p.id||!shifts.has(behind.id))continue;const target=minFront.get(behind.id)+shifts.get(behind.id)-Math.min(depth*.14,map.get(p.sourceId).thickness*.3);shift=Math.min(shift,target-minFront.get(p.id));}shifts.set(own.id,Math.max(-depth*3,shift));}
  for(const p of assembled.parts)p.offset[1]+=shifts.get(p.id)-(p.parent?shifts.get(p.parent):0);
 }
 if(attachPivots&&inflated&&parts.length>1){const rest=evaluateFramedJSON(JSON.stringify(assembled));for(const p of assembled.parts)if(p.parent){try{p.pivot=pivotTowardParentMesh(rest,p.id);}catch{/* A reviewed manual pivot remains necessary for unresolved rims. */}}}
 return JSON.stringify(assembled,null,2);
}
export function compileAssemblyStudy(text,pose=null){
 const rest=evaluateFramedJSON(text);
 let assembly=rest;
 if(pose!==null){
  const {partId,axis,degrees}=pose, direction=["x","y","z"].indexOf(axis);
  if(typeof partId!=="string"||!rest.nodes.some(n=>n.id===partId)||direction<0||!Number.isFinite(degrees)||Math.abs(degrees)>180)throw new RangeError("Choose a part, axis and angle from -180° to 180°.");
  const a=degrees*Math.PI/360,q=[0,0,0,Math.cos(a)];q[direction]=Math.sin(a);
  assembly=poseAssembly(rest,new Map([[partId,q]]));
 }
 if(assembly.faces>24000||assembly.vertices>12000)throw new RangeError("Assembly exceeds the preview budget.");
 const glb=exportAssembly(assembly);
 const positions=[],faces=[],faceMaterials=[],faceSmooth=[],vertexColors=[],vertexUVs=[],faceTextures=[];
 for(const part of assembly.nodes){
  const offset=positions.length;
  for(const [k,p] of part.asset.mesh.positions.entries()){positions.push(rotate(part.worldRotation,p).map((v,i)=>v+part.worldTranslation[i]));vertexColors.push(part.asset.mesh.vertexColors?.[k]??part.asset.recipe.material.slice(0,3));vertexUVs.push(part.asset.mesh.vertexUVs?.[k]??[0,0]);}
  for(const f of part.asset.mesh.faces){faces.push(f.map(i=>i+offset));faceMaterials.push(geometryFaceColor(part.asset,f));faceTextures.push(part.asset.recipe.parameters?.projectedField??null);faceSmooth.push(["artwork-rounded-volume","artwork-inflated-volume","artwork-axial-volume"].includes(part.asset.recipe.family)||smoothSemanticFamily(part.asset.recipe.family)||part.asset.mesh.smooth===true);}
 }
 return {glb,source:JSON.parse(text),pose,partIds:rest.nodes.map(n=>n.id),asset:{mesh:{positions,faces,faceMaterials,faceSmooth,vertexColors,vertexUVs,faceTextures},recipe:{id:assembly.id,family:"linked-assembly"},report:{partCount:assembly.nodes.length,vertexCount:positions.length,faceCount:faces.length}}};
}

// Local color-region proposals from transparent image/artwork, not semantic
// recognition or monocular depth estimation. Candidate boundaries use actual
// occupied pixels; bounded perforated regions retain reviewed open cutouts.
import {discoverConnectedRegions} from "./semantic-trace.mjs";
import {traceRaster} from "./trace-core.mjs";
export function rasterVolumeProposals({rgba,w,h},{tolerance=32,limit=10,mode="color",includeCoverage=false,allowFineMask=false,preferOutline=false,minRegionArea=null,adaptiveTexture=false,adaptiveContour=false}={}){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>320||h>320||w*h*4!==rgba?.length)throw Error("Use a bounded local raster sample.");
 const minArea=minRegionArea===null?Math.max(14,Math.floor(w*h*.003)):minRegionArea;if(!Number.isInteger(minArea)||minArea<8||minArea>w*h)throw Error("Invalid local region threshold.");
 const discovery=discoverConnectedRegions(rgba,w,h,{mode,tolerance,edgeTolerance:tolerance,minArea,limit});
 if(discovery.opaque>w*h*.94)throw Error("Isolate the subject on transparent artwork first. An opaque photograph cannot establish hidden geometry or separate its background reliably.");
 const proposals=[],rejectionReasons={};let rejected=0;
 for(const candidate of discovery.candidates){
  try{
   const data=new Uint8Array(w*h*4);for(let i=0;i<candidate.mask.length;i++)if(candidate.mask[i])data.set([...candidate.color,255],4*i);
   const t=traceRaster(data,w,h,{colors:2,minArea:1,returnContours:true,smoothing:false});
   if(!t.contours.length)throw Error("No contour");
   let mask=null,holeCount=0,sample;
   const b=candidate.bounds,original={w:b.w,h:b.h,bits:Array.from({length:b.w*b.h},(_,i)=>candidate.mask[(b.y+Math.floor(i/b.w))*w+b.x+i%b.w]?"1":"0").join("")};
   const topology=regionMaskTopology(original);
   const simple=t.contours.length===1&&!topology.holes;
   const outline=loop=>adaptiveContour?fitRasterVolumeContour(loop,candidate.mask,w,h,candidate.bounds):smoothRasterVolumeContour(loop);
   if(simple&&(preferOutline||mode!=="alpha"||topology.ambiguous)){try{sample=outline(t.contours[0]);}catch(e){if(mode!=="alpha"||topology.ambiguous)throw e;}}
   if(!sample){
    if(topology.components!==1||(!topology.holes&&!simple)||topology.ambiguous)throw Error("Ambiguous compound region");
    // Try bounded resolutions; never accept a sampled mask with a changed
    // number of through-holes, disconnected material or diagonal pinches.
    for(const side of (allowFineMask?[32,28,24,20,16,40,48,56,64]:[32,28,24,20,16])){
     const mw=Math.max(1,Math.round(side*b.w/Math.max(b.w,b.h))),mh=Math.max(1,Math.round(side*b.h/Math.max(b.w,b.h))),samples=[];
     for(let y=0;y<mh;y++)for(let x=0;x<mw;x++){let yes=0;for(let j=0;j<3;j++)for(let i=0;i<3;i++){const sx=Math.min(b.w-1,Math.floor((x+(i+.5)/3)*b.w/mw)),sy=Math.min(b.h-1,Math.floor((y+(j+.5)/3)*b.h/mh));yes+=Number(original.bits[sy*b.w+sx]);}samples.push(yes);}
     // Try conservative area thresholds only for explicit fine structural
     // review, never fabricate disconnected parts or close original holes.
     // On fine grids additionally require substantial source-mask overlap.
     let best=null,bestIoU=0;for(const threshold of side>32?[5,4,6,3,7]:[5]){
      const bits=samples.map(yes=>yes>=threshold?"1":"0").join(""),draft={w:mw,h:mh,bits};if(side>32&&bits.split("1").length-1>1600)continue;
      const result=regionMaskTopology(draft);if(result.components!==1||result.holes!==topology.holes||result.ambiguous)continue;
      if(side<=32){best=draft;break;}
      let intersection=0,union=0;for(let oy=0;oy<b.h;oy++)for(let ox=0;ox<b.w;ox++){const src=original.bits[oy*b.w+ox]==="1",mapped=bits[Math.min(mh-1,Math.floor((oy+.5)*mh/b.h))*mw+Math.min(mw-1,Math.floor((ox+.5)*mw/b.w))]==="1";intersection+=src&&mapped;union+=src||mapped;}
      const iou=union?intersection/union:0;if(iou>=.70&&iou>bestIoU){best=draft;bestIoU=iou;}
     }if(best){mask=best;holeCount=topology.holes;break;}
    }if(!mask){if(!simple)throw Error("Cutout cannot be preserved within the mesh budget");sample=outline(t.contours[0]);}
    if(mask){
    // Store bounded source contour guides separately from the topology mask.
    // They can refine the rim but never add, erase or bridge any opening.
    if(t.contours.length===holeCount+1&&t.contours.length<=8)try{mask.guides=t.contours.map(loop=>smoothRasterVolumeContour(loop).map(([x,y])=>[Math.max(0,Math.min(1,(x-b.x)/b.w)),Math.max(0,Math.min(1,(y-b.y)/b.h))].map(v=>Number(v.toFixed(6)))));}catch{}
    if(simple&&!mask.guides){mask=null;sample=outline(t.contours[0]);}else{if(simple)mask.kind="solid";sample=[[b.x,b.y],[b.x+b.w,b.y],[b.x+b.w,b.y+b.h],[b.x,b.y+b.h]];}
    }
   }
   const d=sample.map((p,i)=>(i?"L":"M")+p.map(v=>Number(v.toFixed(4))).join(" ")).join(" ")+" Z",id="image-region-"+(proposals.length+1),hex="#"+candidate.color.map(c=>c.toString(16).padStart(2,"0")).join("");
   const colorField=sampleRegionColorField(rgba,w,h,candidate,sample);
   const projectedField=adaptiveTexture?sampleProjectedTexture(rgba,w,h,candidate.mask,sample,Math.max(16,Math.floor((PROJECTED_TEXTURE_LIMIT-limit*16)*candidate.samples/Math.max(1,discovery.opaque))+16)):sampleRegionColorField(rgba,w,h,candidate,sample,Math.max(12,Math.min(144,Math.floor(144*Math.sqrt(candidate.samples/discovery.opaque)))));
   proposals.push({...(includeCoverage?{coverageMask:candidate.mask}:{}),...(adaptiveContour&&!mask&&sample.length>48?{fineContour:true}:{}),colorField,projectedField,holeCount,...(mask?{mask}:{}),id,outline:{d,matrix:[1,0,0,1,0,0]},material:candidate.color.map(c=>c/255).concat(1),hex,samples:candidate.samples,bounds:candidate.bounds});
  }catch(e){rejected++;const reason=String(e?.message||"Unsupported geometry").slice(0,120);rejectionReasons[reason]=(rejectionReasons[reason]??0)+1;}
 }
 return {proposals,rejected,rejectionReasons,remaining:discovery.opaque-proposals.reduce((sum,p)=>sum+p.samples,0),omitted:discovery.omitted,w,h};
}
// Use artist-authored semantic objects or separately named source layers, not
// guessed anatomy. Disconnected regions remain separate volume candidates.
export function semanticRasterVolumeProposals(parts,full,{limit=12,allowFineMask=false,recoverVisible=false,preferOutline=false,auditProjection=false,refineSmall=false,adaptiveTexture=false,adaptiveContour=false}={}){
 if(!Array.isArray(parts)||parts.length<1||parts.length>24||!Number.isInteger(limit)||limit<1||limit>24||!full?.rgba||full.rgba.length!==full.w*full.h*4)throw Error("Choose a bounded set of authored source parts.");
 const ids=new Set(),drafts=[],primary=new Map(),sourceDiagnostics=[];let rejected=0,omitted=0;
 for(const part of parts){if(typeof part.id!=="string"||ids.has(part.id)||part.w!==full.w||part.h!==full.h||part.rgba.length!==full.rgba.length)throw Error("Semantic parts must have unique IDs and a shared source registration.");ids.add(part.id);}
 for(const [position,part] of parts.entries()){
  let localArea=0;if(refineSmall)for(let i=3;i<part.rgba.length;i+=4)if(part.rgba[i]>=96)localArea++;
  let result;try{result=rasterVolumeProposals(part,{mode:"alpha",limit:Math.min(4,limit),includeCoverage:true,allowFineMask,preferOutline,adaptiveContour,minRegionArea:refineSmall?Math.min(part.w*part.h,Math.max(8,Math.floor(localArea*.015))):null});}catch(e){rejected++;sourceDiagnostics.push({sourceId:part.id,label:part.label||part.id,rejected:1,reason:String(e?.message||"Unsupported region")});continue;}
  rejected+=result.rejected;omitted+=result.omitted;if(result.rejected||result.omitted||result.remaining)sourceDiagnostics.push({sourceId:part.id,label:part.label||part.id,rejected:result.rejected,omitted:result.omitted,remaining:result.remaining,reasons:result.rejectionReasons});
  for(const [i,p] of result.proposals.entries()){const id="semantic-part-"+(position+1)+"-"+(i+1),label=String(part.label||part.id).slice(0,70)+(result.proposals.length>1?" "+(i+1):"");drafts.push({...p,id,label,sourcePart:part.id,...(part.plannedOwner?{plannedOwner:part.plannedOwner}:{}),sourceParent:part.parentId??null,assumedSubpart:i>0,position,...(part.procedure?{procedure:part.procedure,depthScale:part.depthScale,frontShare:part.frontShare}:{})});}
 }
 const ranked=[...drafts].sort((a,b)=>b.samples-a.samples||a.position-b.position||a.id.localeCompare(b.id)),chosen=new Set(ranked.slice(0,limit).map(x=>x.id));omitted+=Math.max(0,drafts.length-limit);
 const kept=drafts.filter(p=>chosen.has(p.id));for(const p of [...kept].sort((a,b)=>b.samples-a.samples))if(!primary.has(p.sourcePart))primary.set(p.sourcePart,p.id);
 const byPart=new Map(parts.map(p=>[p.id,p]));function parentOf(p){if(primary.get(p.sourcePart)!==p.id)return primary.get(p.sourcePart);let id=p.sourceParent,seen=new Set([p.sourcePart]);while(id&&!seen.has(id)){seen.add(id);if(primary.has(id))return primary.get(id);id=byPart.get(id)?.parentId??null;}return null;}
 const candidates=kept.map(p=>({...p,parentId:parentOf(p),paintFrontOf:kept.filter(q=>{if(q.position>=p.position||q.sourcePart===p.sourcePart)return false;let shared=0;const threshold=Math.max(5,Math.ceil(Math.min(p.samples,q.samples)*.015));for(let i=0;i<p.coverageMask.length;i++){if(p.coverageMask[i]&&q.coverageMask[i]&&++shared>=threshold)return true;}return false;}).map(q=>q.id)})),root=[...candidates].filter(p=>!p.parentId).sort((a,b)=>b.samples-a.samples||a.position-b.position)[0],covered=new Uint8Array(full.w*full.h);
 for(const p of candidates)for(let i=0;i<covered.length;i++)if(p.coverageMask[i])covered[i]=1;
 let visible=0,remaining=0;for(let i=0;i<covered.length;i++)if(full.rgba[i*4+3]>=128){visible++;if(!covered[i])remaining++;}
 let recovered=0,recoveredSamples=0;
 // A whole-design opt-in can separately represent visible pixels of unresolved
 // branches without pretending those patches are recovered semantic objects.
 // Masked-out source pixels remain transparent; no existing part is merged,
 // altered or silently replaced. Existing root anchors only group the scene.
 if(recoverVisible&&root&&remaining>0&&remaining>=visible*.02&&candidates.length<limit){
  const rgba=new Uint8ClampedArray(full.rgba.length);for(let i=0;i<covered.length;i++)if(!covered[i]&&full.rgba[i*4+3]>=128)rgba.set(full.rgba.subarray(i*4,i*4+4),i*4);
  const room=limit-candidates.length,possibilities=[];
  for(const mode of ["alpha","color"]){try{const result=rasterVolumeProposals({rgba,w:full.w,h:full.h},{mode,tolerance:36,limit:Math.min(12,room),includeCoverage:true,allowFineMask,preferOutline});if(result.proposals.length)possibilities.push(result);}catch{}}
  possibilities.sort((a,b)=>a.remaining-b.remaining||a.proposals.length-b.proposals.length);
  for(const p of possibilities[0]?.proposals??[]){const id="visible-recovery-"+(++recovered);for(let i=0;i<covered.length;i++)if(p.coverageMask[i]&&!covered[i]&&full.rgba[i*4+3]>=128){covered[i]=1;remaining--;recoveredSamples++;}
   candidates.push({...p,id,label:"Unresolved visible patch "+recovered,sourcePart:id,parentId:root.id,assumedSubpart:true,paintFrontOf:[]});}
 }
 // Each per-object discovery had a private texture budget. Reallocate one
 // shared budget for the linked assembly, rather than multiplying 144² by
 // the number of semantic parts and producing an invalid recipe.
 const totalSamples=candidates.reduce((n,p)=>n+p.samples,0);
 function reducedField(field,grid){if(!field||field.grid<=grid)return field;let rgb="";for(let y=0;y<grid;y++)for(let x=0;x<grid;x++){const sx=Math.min(field.grid-1,Math.floor((x+.5)*field.grid/grid)),sy=Math.min(field.grid-1,Math.floor((y+.5)*field.grid/grid));rgb+=field.rgb.slice((sy*field.grid+sx)*6,(sy*field.grid+sx)*6+6);}return {grid,rgb};}
 const sourceById=new Map(parts.map(part=>[part.id,part.rgba]));
 const proposals=candidates.map(({coverageMask,sourceParent,position,...p})=>{
  const source=sourceById.get(p.sourcePart)||full.rgba,budget=16+Math.floor((PROJECTED_TEXTURE_LIMIT-candidates.length*16)*p.samples/Math.max(1,totalSamples));
  const projectedField=adaptiveTexture?sampleProjectedTexture(source,full.w,full.h,coverageMask,artworkOutlineSample(p.outline,{sampleCurves:true}).points,budget):reducedField(p.projectedField,Math.max(12,Math.floor(Math.sqrt(16000*p.samples/Math.max(1,totalSamples)))));
  return {...p,projectedField};
 });
 return {proposals,rejected,omitted,remaining,sourceDiagnostics,w:full.w,h:full.h,rootId:root?.id??null,semantic:true,recovered,recoveredSamples,coverage:visible?1-remaining/visible:0,...(auditProjection?{sourceSilhouette:Uint8Array.from({length:full.w*full.h},(_,i)=>full.rgba[i*4+3]>=128?1:0)}:{})};
}

// Capture spatial variation only from pixels assigned to this approved region.
// Grid is bounded, contains no external URL or raw image payload. Empty grid
// cells take the nearest occupied cell, never a different region's color.
// Allocate a rectangular texture in source sample coordinates rather than
// wasting most texels across a thin stem's short axis. No upsampling of a
// legacy field and no per-pixel color quantization. Empty cells extend only
// colors from this actual region, never a different source layer.
export function sampleProjectedTexture(rgba,w,h,mask,points,budget){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>320||h>320||rgba?.length!==w*h*4||mask?.length!==w*h||!Array.isArray(points)||points.length<3||!Number.isInteger(budget)||budget<4||budget>PROJECTED_TEXTURE_LIMIT)throw Error("Invalid projected source sample.");
 const minX=Math.min(...points.map(p=>p[0])),maxX=Math.max(...points.map(p=>p[0])),minY=Math.min(...points.map(p=>p[1])),maxY=Math.max(...points.map(p=>p[1])),spanX=maxX-minX,spanY=maxY-minY;
 if(!Number.isFinite(spanX)||!Number.isFinite(spanY)||spanX<=0||spanY<=0)throw Error("Invalid source projection extent.");
 const nativeW=Math.max(2,Math.min(320,Math.ceil(spanX))),nativeH=Math.max(2,Math.min(320,Math.ceil(spanY))),count=Math.min(budget,nativeW*nativeH);
 const tw=Math.max(2,Math.min(nativeW,Math.floor(count/2),Math.floor(Math.sqrt(count*nativeW/nativeH)))),th=Math.max(2,Math.min(nativeH,Math.floor(count/tw))),n=tw*th;
 const totals=new Uint32Array(n*4),assigned=new Int32Array(n).fill(-1),queue=new Int32Array(n),rgb=new Uint8Array(n*3);let tail=0;
 for(let i=0;i<mask.length;i++)if(mask[i]){const x=i%w,y=Math.floor(i/w),u=Math.max(0,Math.min(tw-1,Math.round((x+.5-minX)/spanX*(tw-1)))),v=Math.max(0,Math.min(th-1,Math.round((y+.5-minY)/spanY*(th-1)))),cell=(v*tw+u)*4;for(let c=0;c<3;c++)totals[cell+c]+=rgba[i*4+c];totals[cell+3]++;}
 for(let i=0;i<n;i++)if(totals[4*i+3]){assigned[i]=i;queue[tail++]=i;for(let c=0;c<3;c++)rgb[i*3+c]=Math.round(totals[i*4+c]/totals[i*4+3]);}
 if(!tail)throw Error("Region contains no sampled color");
 for(let head=0;head<tail;head++){const i=queue[head],x=i%tw,y=Math.floor(i/tw);for(const j of [x?i-1:-1,x+1<tw?i+1:-1,y?i-tw:-1,y+1<th?i+tw:-1]){if(j<0||assigned[j]>=0)continue;assigned[j]=assigned[i];queue[tail++]=j;rgb.set(rgb.subarray(assigned[i]*3,assigned[i]*3+3),j*3);}}
 return encodeProjectedTexture(tw,th,rgb);
}
function sampleRegionColorField(rgba,w,h,candidate,points,grid=12){
 const minX=Math.min(...points.map(p=>p[0])),maxX=Math.max(...points.map(p=>p[0])),minY=Math.min(...points.map(p=>p[1])),maxY=Math.max(...points.map(p=>p[1])),cells=Array.from({length:grid*grid},()=>[0,0,0,0]);
 for(let i=0;i<candidate.mask.length;i++)if(candidate.mask[i]){const x=i%w,y=Math.floor(i/w),u=Math.max(0,Math.min(grid-1,Math.round((x+.5-minX)/(maxX-minX)*(grid-1)))),v=Math.max(0,Math.min(grid-1,Math.round((y+.5-minY)/(maxY-minY)*(grid-1)))),a=cells[v*grid+u];for(let c=0;c<3;c++)a[c]+=rgba[i*4+c];a[3]++;}
 const filled=cells.map((a,i)=>a[3]?i:-1).filter(i=>i>=0);
 if(!filled.length)throw Error("Region contains no sampled color");
 if(grid>16){
  const nearest=new Int32Array(grid*grid).fill(-1),queue=[...filled];for(const i of filled)nearest[i]=i;
  for(let head=0;head<queue.length;head++){const i=queue[head],x=i%grid,y=Math.floor(i/grid);for(const j of [x>0?i-1:-1,x<grid-1?i+1:-1,y>0?i-grid:-1,y<grid-1?i+grid:-1])if(j>=0&&nearest[j]<0){nearest[j]=nearest[i];queue.push(j);}}
  return {grid,rgb:Array.from(nearest,i=>cells[i].slice(0,3).map(v=>Math.round(v/cells[i][3]).toString(16).padStart(2,"0")).join("")).join("")};
 }
 const rgb=cells.map((a,i)=>{if(!a[3]){let best=filled[0],dist=Infinity;for(const j of filled){const d=(j%grid-i%grid)**2+(Math.floor(j/grid)-Math.floor(i/grid))**2;if(d<dist){best=j;dist=d;}}a=cells[best];}return a.slice(0,3).map(v=>Math.round(v/a[3]).toString(16).padStart(2,"0")).join("");}).join("");
 return {grid,rgb};
}

// Simplify pixel stair-steps by bounded closed-contour distance, then soften
// only subpixel local turns. Preserve coarse corners, keep artist review,
// reject self-crossings and retain the previous valid contour if needed.
export function smoothRasterVolumeContour(raw,{tolerance=.85,maxPoints=48,minArea=1,soften=.6}={}){
 if(!Array.isArray(raw)||raw.length<3||raw.length>4096||![.85,.4,.2].includes(tolerance)||![48,64].includes(maxPoints)||![1,.1,.01].includes(minArea)||![.6,.2,0].includes(soften))throw Error("Source contour exceeds the bounded smoothing budget.");
 let sample=raw.map(p=>[...p]);
 const a=sample[0],far=sample.reduce((best,p,i)=>Math.hypot(p[0]-a[0],p[1]-a[1])>Math.hypot(sample[best][0]-a[0],sample[best][1]-a[1])?i:best,1);
 const distanceToSegment=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],len=dx*dx+dy*dy,t=len?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/len)):0;return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);};
 function simplify(points){if(points.length<=2)return points;let max=0,at=0;for(let i=1;i<points.length-1;i++){let d=distanceToSegment(points[i],points[0],points.at(-1));if(d>max){max=d;at=i;}}return max<=tolerance?[points[0],points.at(-1)]:[...simplify(points.slice(0,at+1)).slice(0,-1),...simplify(points.slice(at))];}
 if(raw.length>4){const reduced=simplify(sample.slice(0,far+1)).slice(0,-1).concat(simplify(sample.slice(far).concat([sample[0]])).slice(0,-1));if(reduced.length>=3)sample=reduced;}
 while(sample.length>3){let min=Infinity,index=-1;for(let i=0;i<sample.length;i++){const u=sample[(i+sample.length-1)%sample.length],v=sample[i],q=sample[(i+1)%sample.length],area=Math.abs((v[0]-u[0])*(q[1]-v[1])-(v[1]-u[1])*(q[0]-v[0]));if(area<min){min=area;index=i;}}if(sample.length<=maxPoints&&min>minArea)break;sample.splice(index,1);}
 const softened=sample.map((v,i)=>{const u=sample[(i+sample.length-1)%sample.length],q=sample[(i+1)%sample.length],du=[u[0]-v[0],u[1]-v[1]],dq=[q[0]-v[0],q[1]-v[1]],lu=Math.hypot(...du),lq=Math.hypot(...dq),cos=(du[0]*dq[0]+du[1]*dq[1])/(lu*lq||1);if(cos>-.6)return v;const delta=[(du[0]+dq[0])*.1,(du[1]+dq[1])*.1],scale=Math.min(1,soften/(Math.hypot(...delta)||1));return v.map((x,k)=>Number((x+delta[k]*scale).toFixed(4)));});
 // normalizeProfile also validates winding and rejects geometry that crosses itself.
 const check=points=>{const min=[0,1].map(i=>Math.min(...points.map(p=>p[i]))),max=[0,1].map(i=>Math.max(...points.map(p=>p[i]))),scale=Math.max(max[0]-min[0],max[1]-min[1]);if(!scale)throw Error("Empty contour");return normalizeProfile(points.map(p=>p.map((v,i)=>(v-min[i])/scale))).map(p=>p.map((v,i)=>Number((v*scale+min[i]).toFixed(4))));};
 try{return check(softened);}catch{return check(sample);}
}

// Compare a bounded contour with its actual assigned source pixels. Scanline
// fill avoids quadratic point-in-polygon work for every pixel. This is a local
// sampled silhouette check, not a claim of actual 3D or inferred structure.
export function rasterContourAgreement(points,mask,w,h,bounds){
 const x0=Math.max(0,Math.floor(bounds.x)-2),x1=Math.min(w,Math.ceil(bounds.x+bounds.w)+2),y0=Math.max(0,Math.floor(bounds.y)-2),y1=Math.min(h,Math.ceil(bounds.y+bounds.h)+2);let src=0,covered=0,intersection=0;
 for(let y=y0;y<y1;y++){
  const yy=y+.5,crossings=[];for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];if((a[1]>yy)!==(b[1]>yy))crossings.push(a[0]+(yy-a[1])*(b[0]-a[0])/(b[1]-a[1]));}crossings.sort((a,b)=>a-b);
  let j=0;for(let x=x0;x<x1;x++){const xx=x+.5;while(j<crossings.length&&crossings[j]<=xx)j++;const yes=(j%2)===1,source=!!mask[y*w+x];src+=source;covered+=yes;intersection+=yes&&source;}
 }
 return {recall:src?intersection/src:0,iou:src+covered-intersection?intersection/(src+covered-intersection):0};
}
export function fitRasterVolumeContour(raw,mask,w,h,bounds){
 const baseline=smoothRasterVolumeContour(raw);let best=baseline,score=rasterContourAgreement(baseline,mask,w,h,bounds).iou;
 if(score>=.97)return best;
 for(const config of [{tolerance:.4,maxPoints:48,minArea:.1,soften:.2},{tolerance:.2,maxPoints:64,minArea:.01,soften:0}]){try{const sample=smoothRasterVolumeContour(raw,config),next=rasterContourAgreement(sample,mask,w,h,bounds).iou;if(next>score+.012){best=sample;score=next;}if(score>=.985)break;}catch{/* Keep independently validated prior contour. */}}
 return best;
}
// Explicit foreground isolation for flat backgrounds only. Flood from the
// perimeter through similar colors; an enclosed similarly-colored design is
// never erased merely because it shares a color with the background.
export function isolateFlatBackground({rgba,w,h},color,tolerance=18){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>320||h>320||rgba?.length!==w*h*4||!Array.isArray(color)||color.length!==3||!color.every(v=>Number.isInteger(v)&&v>=0&&v<=255)||!Number.isFinite(tolerance)||tolerance<0||tolerance>80)throw Error("Invalid flat-background isolation settings.");
 const result=new Uint8ClampedArray(rgba),seen=new Uint8Array(w*h),queue=new Int32Array(w*h);let head=0,tail=0,removed=0;
 const eligible=i=>{const k=i*4;return rgba[k+3]<24||Math.hypot(rgba[k]-color[0],rgba[k+1]-color[1],rgba[k+2]-color[2])<=tolerance;};
 const add=i=>{if(i<0||i>=w*h||seen[i]||!eligible(i))return;seen[i]=1;queue[tail++]=i;};
 for(let x=0;x<w;x++){add(x);add((h-1)*w+x);}for(let y=0;y<h;y++){add(y*w);add(y*w+w-1);}
 while(head<tail){const i=queue[head++],k=i*4;if(result[k+3]){result[k+3]=0;removed++;}const x=i%w,y=Math.floor(i/w);if(x)add(i-1);if(x+1<w)add(i+1);if(y)add(i-w);if(y+1<h)add(i+w);}
 if(!removed)throw Error("No matching boundary-connected background pixels. Pick a flat background color.");
 if(!result.some((v,i)=>i%4===3&&v>=24))throw Error("Isolation would remove the whole image. Reduce tolerance or choose a different background.");
 return {rgba:result,w,h,removed};
}

// Compare actual validated mesh triangles, orthographically projected back into
// original sampled artwork coordinates. This is a *front silhouette* measure,
// not a 3D ground truth, depth, color accuracy, or hidden-side reconstruction
// claim. Bound rasterization work; never return a fabricated score.
export function projectedAssemblyCoverage(assembly,parts,{width,w,h,sourceMask,includeMask=false}){
 if(!assembly?.nodes?.length||!Array.isArray(parts)||!parts.length||!Number.isFinite(width)||width<=0||!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>320||h>320||!(sourceMask instanceof Uint8Array)||sourceMask.length!==w*h)throw Error("Invalid front-projection evidence.");
 const outlines=parts.map(p=>artworkOutlineSample(p.outline,{sampleCurves:true}));
 const min=[0,1].map(i=>Math.min(...outlines.map(p=>p.ends[i][0]))),max=[0,1].map(i=>Math.max(...outlines.map(p=>p.ends[i][1]))),center=min.map((v,i)=>(v+max[i])/2),scale=width/Math.max(max[0]-min[0],max[1]-min[1]);
 if(!Number.isFinite(scale)||scale<=0)throw Error("Invalid source registration.");
 const mask=new Uint8Array(w*h),cross=(a,b,x,y)=>(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);let work=0;
 for(const node of assembly.nodes){
  const points=node.asset.mesh.positions.map(v=>{const q=rotate(node.worldRotation,v).map((x,i)=>x+node.worldTranslation[i]);return [q[0]/scale+center[0],-q[2]/scale+center[1]];});
  for(const f of node.asset.mesh.faces){const [a,b,c]=f.map(i=>points[i]),area=cross(a,b,c[0],c[1]);if(Math.abs(area)<1e-10)continue;
   const x0=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0])-.5)),x1=Math.min(w-1,Math.floor(Math.max(a[0],b[0],c[0])-.5)),y0=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1])-.5)),y1=Math.min(h-1,Math.floor(Math.max(a[1],b[1],c[1])-.5));if(x1<x0||y1<y0)continue;
   work+=(x1-x0+1)*(y1-y0+1);if(work>8000000)throw Error("Front-projection evidence exceeds the sampling budget.");
   const sign=Math.sign(area);for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const i=y*w+x;if(mask[i])continue;const X=x+.5,Y=y+.5;if(sign*cross(a,b,X,Y)>=-1e-8&&sign*cross(b,c,X,Y)>=-1e-8&&sign*cross(c,a,X,Y)>=-1e-8)mask[i]=1;}
  }
 }
 let source=0,projected=0,overlap=0;for(let i=0;i<mask.length;i++){source+=!!sourceMask[i];projected+=mask[i];overlap+=!!sourceMask[i]&&!!mask[i];}
 if(!source||!projected)throw Error("No comparable visible source or projected mesh.");
 return {source,projected,overlap,recall:overlap/source,precision:overlap/projected,iou:overlap/(source+projected-overlap),...(includeMask?{mask}:{})};
}
