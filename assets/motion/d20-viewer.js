/* TableArc concept viewer: decode the exact studio GLB on demand; no external dependencies. */
(()=>{
'use strict';
const host=document.getElementById('tablearc-d20');if(!host)return;
const svg=host.querySelector('svg'),status=host.querySelector('.gm-d20-status'),ns='http://www.w3.org/2000/svg';let model=null,loading=false,rx=.25,ry=.45;
const el=(tag,attrs={})=>{const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n;};
async function load(){
 if(model||loading||!host.open)return;loading=true;status.textContent='Loading model…';
 try{
 const res=await fetch('/assets/motion/TA_D20_Concept.glb');if(!res.ok)throw Error('model request');
 const a=await res.arrayBuffer(),v=new DataView(a);
 if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==a.byteLength)throw Error('GLB header');
 const len=v.getUint32(12,true),doc=JSON.parse(new TextDecoder().decode(new Uint8Array(a,20,len)));const binStart=20+len+8;
 const primitive=doc.meshes[0].primitives[0],pos=doc.accessors[primitive.attributes.POSITION],idx=doc.accessors[primitive.indices];
 if(pos.count!==12||idx.count!==60||pos.componentType!==5126||idx.componentType!==5125)throw Error('unexpected mesh');
 const p0=binStart+(doc.bufferViews[pos.bufferView].byteOffset||0)+(pos.byteOffset||0),i0=binStart+(doc.bufferViews[idx.bufferView].byteOffset||0)+(idx.byteOffset||0);
 const vertices=Array.from({length:12},(_,i)=>[0,1,2].map(j=>v.getFloat32(p0+i*12+j*4,true)));
 const faces=Array.from({length:20},(_,i)=>[0,1,2].map(j=>v.getUint32(i0+i*12+j*4,true)));
 if(faces.flat().some(i=>i>=12)||vertices.flat().some(x=>!Number.isFinite(x)))throw Error('invalid vertices');
 model={vertices,faces};status.textContent='20 triangular faces · rotate with the controls.';render();
 }catch{status.textContent='Model unavailable. Download the GLB to inspect it in a compatible viewer.';}finally{loading=false;}
}
function render(){
 if(!model)return;
 const cx=Math.cos(rx),sx=Math.sin(rx),cy=Math.cos(ry),sy=Math.sin(ry);
 const vv=model.vertices.map(([x,y,z])=>{const xx=x*cy+z*sy,zz=-x*sy+z*cy;return [xx,y*cx-zz*sx,y*sx+zz*cx];});
 const projected=vv.map(([x,y,z])=>[160+x*275/(3.4-z),120-y*275/(3.4-z)]);
 const title=el('title');title.textContent='Rotated TableArc D20 concept';svg.replaceChildren(title);
 const items=model.faces.map((ids,i)=>{const [a,b,c]=ids.map(j=>vv[j]),u=b.map((x,k)=>x-a[k]),w=c.map((x,k)=>x-a[k]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],center=[0,1,2].map(k=>(a[k]+b[k]+c[k])/3),norm=Math.hypot(...n),facing=n[0]*(-center[0])+n[1]*(-center[1])+n[2]*(3.4-center[2]);return {ids,i,n,center,norm,facing};}).filter(f=>f.facing>0).sort((a,b)=>a.center[2]-b.center[2]);
 for(const f of items){const points=f.ids.map(i=>projected[i]),light=Math.max(0,(f.n[0]*-.45+f.n[1]*.65+f.n[2]*.61)/f.norm),color='rgb('+[17+Math.round(light*41),38+Math.round(light*60),64+Math.round(light*81)].join(',')+')';svg.append(el('polygon',{points:points.map(p=>p.join(',')).join(' '),fill:color,stroke:'#d9b36b','stroke-width':1.5,'stroke-linejoin':'round'}));const x=points.reduce((n,p)=>n+p[0],0)/3,y=points.reduce((n,p)=>n+p[1],0)/3;const t=el('text',{x,y:y+3,'text-anchor':'middle','font-size':12,'font-weight':700,fill:'#f4d99f'});t.textContent=String(f.i+1);svg.append(t);}
}
host.addEventListener('toggle',load);host.querySelector('.gm-d20-controls').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!model)return;if(b.hasAttribute('data-d20-reset')){rx=.25;ry=.45;}else{rx+=Number(b.dataset.d20X||0)*.25;ry+=Number(b.dataset.d20Y||0)*.25;}render();});if(host.open)load();
})();