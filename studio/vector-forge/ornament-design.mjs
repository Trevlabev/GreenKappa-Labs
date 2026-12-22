// Bounded, deterministic tattoo-flash ornament authoring. Produces the existing
// structured layout schema, with independent Bézier regions and semantic names.
import {planStructuredLayout} from "./quality.mjs";
const hex=s=>typeof s==="string"&&/^#[0-9a-f]{6}$/i.test(s);
const r=n=>Math.round(n*1000)/1000;
export function ornamentDesign({petals=8,spread=.72,rotation=0,ink="#24212b",outer="#b75858",inner="#d0a45a",accent="#41634e"}={}){
 if(![6,8,10].includes(petals)||!Number.isFinite(spread)||spread<.45||spread>.9||!Number.isFinite(rotation)||Math.abs(rotation)>180||![ink,outer,inner,accent].every(hex))throw Error("Choose 6, 8 or 10 petals, bounded spread, rotation and four solid swatches.");
 const C=240,theta=2*Math.PI/petals,elements=[],polar=(angle,radius,side=0)=>[r(C+Math.cos(angle)*radius-Math.sin(angle)*side),r(C+Math.sin(angle)*radius+Math.cos(angle)*side)];
 const path=(key,parent,label,pts,fill,strokeWidth)=>{
  const flat=pts.flatMap(s=>s.slice(1));const xs=flat.map(p=>p[0]),ys=flat.map(p=>p[1]),x=Math.min(...xs)-.01,y=Math.min(...ys)-.01,w=Math.max(...xs)-x+.01,h=Math.max(...ys)-y+.01;
  const d=pts.map(s=>s[0]+s.slice(1).map(p=>p.join(" ")).join(" ")).join(" ")+" Z";
  elements.push({key,parent,label,type:"path",x,y,w,h,fill,stroke:ink,strokeWidth,d});
 };
 const ellipse=(key,parent,label,cx,cy,rx,ry,fill,strokeWidth)=>elements.push({key,parent,label,type:"ellipse",x:r(cx-rx),y:r(cy-ry),w:r(rx*2),h:r(ry*2),fill,stroke:ink,strokeWidth});
 for(let i=0;i<petals;i++){
  const angle=rotation*Math.PI/180+i*theta,wing=130*Math.tan(theta/2)*spread;
  const key="petal-"+(i+1),start=polar(angle,48),tip=polar(angle,197);
  path(key,"heart","Outer petal "+(i+1),[["M",start],["C",polar(angle,82,wing*.84),polar(angle,148,wing),tip],["C",polar(angle,148,-wing),polar(angle,82,-wing*.84),start]],outer,3);
  // Separate inset leaf; its parent identity is explicit, not overlap-inferred.
  const a=polar(angle,65),b=polar(angle,155);
  path("inset-"+(i+1),key,"Inset leaf "+(i+1),[["M",a],["C",polar(angle,91,wing*.46),polar(angle,124,wing*.42),b],["C",polar(angle,124,-wing*.42),polar(angle,91,-wing*.46),a]],i%2?accent:inner,2.4);
  const [cx,cy]=polar(angle+theta/2,163);
  ellipse("bead-"+(i+1),"heart","Separating bead "+(i+1),cx,cy,7,7,inner,2);
 }
 ellipse("heart",null,"Central ring",C,C,49,49,ink,0);
 ellipse("heart-inset","heart","Central inset",C,C,35,35,inner,2.5);
 if(petals<10)ellipse("heart-core","heart","Central core",C,C,16,16,accent,2.5);
 // The existing structured validator rejects out-of-bounds paths, cycles and
 // excess complexity before the ordinary reviewed illustration can be built.
 const raw={version:1,name:"Editable botanical radial ornament",width:480,height:480,elements};
 planStructuredLayout(raw,()=>0);
 return raw;
}
