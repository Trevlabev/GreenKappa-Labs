import {evaluateAssembly,exportAssembly} from './assembly.mjs';
const check=(v,m)=>{if(!v)throw new RangeError(m)}, vec=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(x=>typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<=100), q=v=>vec(v,4)&&Math.abs(Math.hypot(...v)-1)<1e-8;
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
export const rotate=(q,v)=>add(v,mul(cross(q.slice(0,3),add(cross(q.slice(0,3),v),mul(v,q[3]))),2));
export const multiply=(a,b)=>[...add(add(mul(a.slice(0,3),b[3]),mul(b.slice(0,3),a[3])),cross(a.slice(0,3),b.slice(0,3))),a[3]*b[3]-dot(a.slice(0,3),b.slice(0,3))];
const inverse=q=>[-q[0],-q[1],-q[2],q[3]], I=[0,0,0,1];
function fields(o,required,optional=[]){check(o&&Object.getPrototypeOf(o)===Object.prototype&&required.every(k=>Object.hasOwn(o,k))&&Object.keys(o).every(k=>required.includes(k)||optional.includes(k)),'unexpected fields');}
// JSON-only boundary: no accessors, prototypes, or arbitrary object graphs accepted.
export function evaluateFramedJSON(text,opts={}){check(typeof text==='string'&&text.length<=200000,'recipe byte budget');opts.signal?.throwIfAborted();const p=JSON.parse(text);fields(p,['version','id','parts']);check(p.version===2&&Array.isArray(p.parts)&&p.parts.length>=1&&p.parts.length<=32,'version/part budget');const map=new Map();for(const n of p.parts){fields(n,['id','parent','rotation','offset'],['recipe','sweep','material','parentAnchor','childAnchor','parentFrame','childFrame','pivot','label']);check(!Object.hasOwn(n,'label')||(typeof n.label==='string'&&n.label.trim().length>0&&n.label.length<=100&&!/[\x00-\x1f\x7f]/.test(n.label)),'part label');check(typeof n.id==='string'&&/^[a-z][a-z0-9-]{0,39}$/.test(n.id)&&!map.has(n.id)&&q(n.rotation)&&vec(n.offset,3),'part');check(Boolean(n.recipe)!==Boolean(n.sweep),'one construction');if(n.sweep){fields(n.sweep,['profile','path','scales'],['smooth','vertexColors','closed']);check(!Object.hasOwn(n.sweep,'closed')||typeof n.sweep.closed==='boolean','closed sweep flag');check(!Object.hasOwn(n.sweep,'smooth')||typeof n.sweep.smooth==='boolean','smooth sweep flag');check(vec(n.material,4)&&n.material.every(x=>x>=0&&x<=1)&&n.material[3]===1,'material');}else check(!Object.hasOwn(n,'material'),'duplicate material');for(const k of ['parentFrame','childFrame'])if(Object.hasOwn(n,k))check(q(n[k]),'frame');if(Object.hasOwn(n,'pivot'))check(vec(n.pivot,3),'pivot');if(n.parent===null)check(!['parentAnchor','childAnchor','parentFrame','childFrame'].some(k=>Object.hasOwn(n,k)),'root attachment');else check(['base','top'].includes(n.parentAnchor)&&['base','top'].includes(n.childAnchor),'anchor');map.set(n.id,n);}
const ordered=[],done=new Set();while(ordered.length<map.size){opts.signal?.throwIfAborted();let count=ordered.length;for(const n of map.values())if(!done.has(n.id)&&(n.parent===null||done.has(n.parent))){ordered.push(n);done.add(n.id)}check(ordered.length>count,'cycle or missing parent');}
const legacy={version:1,id:p.id,parts:ordered.map(n=>{let {parentFrame,childFrame,pivot,label,...part}=n;part.rotation=n.parent===null?n.rotation:multiply(multiply(parentFrame??I,n.rotation),inverse(childFrame??I));return part})};const a=evaluateAssembly(legacy,opts);for(let i=0;i<a.nodes.length;i++){const n=a.nodes[i],src=ordered[i];if(src.label)n.label=src.label;n.asset.pivot=src.pivot??[0,0,0];n.frames={parent:src.parentFrame??I,child:src.childFrame??I};}return a;}
export {exportAssembly};

// Display metadata is independent of the exact part ID used for geometry and tracks.
export function geometryPartLabel(parts,id){const part=parts?.find(p=>p.id===id),name=part?.label||id;if(part?.label&&parts.filter(p=>p.label===name).length>1)return name+" · "+(parts.indexOf(part)+1);return name;}

// Format generated/parsed recipes for the same existing byte admission
// boundary. Pretty whitespace must not turn a valid compact plan into an
// unbuildable one, particularly when native vertex color arrays are present.
export function framedRecipeText(recipe){
 const compact=JSON.stringify(recipe);
 check(typeof compact==="string"&&compact.length<=200000,"recipe byte budget");
 const pretty=JSON.stringify(recipe,null,2);
 return pretty.length<=200000?pretty:compact;
}

// Resize a native sweep while retaining exact, previously observed
// centerline attachments. No nearest-knot guessing for off-axis children;
// normal named base/top anchors continue to act on their own. This mutates
// only the caller's isolated candidate, not the validated saved study.
export function scaleFramedSweep(recipe,partId,crossSectionPercent,pathLengthPercent,depthBendPercent=100){
 check(Number.isFinite(crossSectionPercent)&&crossSectionPercent>0&&crossSectionPercent<=200&&Number.isFinite(pathLengthPercent)&&pathLengthPercent>0&&pathLengthPercent<=200&&Number.isFinite(depthBendPercent)&&depthBendPercent>=10&&depthBendPercent<=200,"invalid sweep scale");
 const part=recipe?.parts?.find(p=>p.id===partId);
 check(part?.sweep,"choose a native sweep");
 const old=part.sweep.path,origin=old[0],scaled=old.map(v=>v.map((x,k)=>origin[k]+(x-origin[k])*pathLengthPercent/100*(k===2?depthBendPercent/100:1)));
 if(pathLengthPercent!==100||depthBendPercent!==100)for(const child of recipe.parts.filter(x=>x.parent===partId)){
  const anchor=child.parentAnchor==="top"?old.length-1:child.parentAnchor==="base"?0:-1;
  if(anchor<0)continue;
  const target=add(old[anchor],child.offset),matches=old.map((p,i)=>Math.hypot(...sub(p,target))<1e-8?i:-1).filter(i=>i>=0);
  if(matches.length===1)child.offset=sub(scaled[matches[0]],scaled[anchor]);
 }
 part.sweep.profile=part.sweep.profile.map(v=>v.map(x=>x*crossSectionPercent/100));
 part.sweep.path=scaled;
 return recipe;
}
