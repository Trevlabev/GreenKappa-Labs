// Authored compositional grammars, not an image model. All paint components
// and semantic parentage are materialized in the existing structured schema.
import {planStructuredLayout} from "./quality.mjs";
const palettes={
 botanical:["#25212c","#b25b55","#e0b76d","#416b60","#f3e2bc"],
 nocturne:["#191b31","#465779","#cd976e","#6c9a9d","#e5d8bb"],
 monochrome:["#222228","#555662","#b6b3a8","#777987","#f0ede3"],
 etching:["#242322","#66635b","#aba69b","#454a44","#f4f0e6"]
};
const round=x=>Math.round(x*1000)/1000;
// Arc-length-parametrized authored spine. Equal fractions represent equal
// spatial progression, so fins, scales and shading share one flexible frame.
export function artworkSpine(control){
 if(!Array.isArray(control)||control.length<4||control.length>12||control.some(p=>!Array.isArray(p)||p.length!==2||p.some(v=>!Number.isFinite(v))))throw Error("Invalid artistic spine controls.");
 const track=[];for(let i=0;i<control.length-1;i++){const a=control[Math.max(0,i-1)],b=control[i],c=control[i+1],d=control[Math.min(control.length-1,i+2)];for(let j=0;j<20;j++){const t=j/20,q=t*t,r=q*t;track.push([0,1].map(k=>.5*((2*b[k])+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*q+(-a[k]+3*b[k]-3*c[k]+d[k])*r)));}}track.push(control.at(-1).slice());
 const distances=[0];for(let i=1;i<track.length;i++)distances.push(distances.at(-1)+Math.hypot(track[i][0]-track[i-1][0],track[i][1]-track[i-1][1]));const length=distances.at(-1);if(length<1)throw Error("Degenerate artistic spine.");
 const point=f=>{const dist=Math.max(0,Math.min(1,f))*length;let i=distances.findIndex(x=>x>=dist);if(i<1)return track[0];const n=distances[i]-distances[i-1],t=n?(dist-distances[i-1])/n:0;return track[i-1].map((v,k)=>v+(track[i][k]-v)*t);};
 const frame=f=>{const p=point(f),a=point(f-.0025),b=point(f+.0025),dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);if(l<1e-8)throw Error("Spine frame is degenerate.");return {x:p[0],y:p[1],tx:dx/l,ty:dy/l,nx:-dy/l,ny:dx/l};};
 return {length,frame,clearance(f){const a=frame(Math.max(0,f-.018)),b=frame(Math.min(1,f+.018)),angle=Math.acos(Math.max(-1,Math.min(1,a.tx*b.tx+a.ty*b.ty))),arc=Math.min(1,f+.018)-Math.max(0,f-.018);let cap=angle>1e-5?length*arc/angle*.72:Infinity;const p=frame(f);for(let i=0;i<=40;i++){const u=i/40,delta=Math.abs(u-f);if(delta<.095)continue;const q=frame(u),d=Math.hypot(q.x-p.x,q.y-p.y);if(d<length*delta*.60)cap=Math.min(cap,d*.44);}return Math.max(1,cap);}};
}
export function composeFlash({subject="moth",variation=.5,palette="botanical",finish="flat",lightAngle=45}={}){
 if(!["moth","vessel","mask","orchid","koi","chrysanthemum","fernwork","scarab","serpent"].includes(subject)||!Object.hasOwn(palettes,palette)||!Number.isFinite(variation)||variation<0||variation>1||!["flat","directional"].includes(finish)||!Number.isFinite(lightAngle)||Math.abs(lightAngle)>180)throw Error("Choose a supported subject, palette and composition variation.");
 const [ink,main,gold,green,paper]=palettes[palette],elements=[],labels={moth:"Nocturnal moth",vessel:"Botanical amphora",mask:"Art Nouveau mask",orchid:"Wild orchid study",koi:"Flowing koi study",chrysanthemum:"Ornamental chrysanthemum",fernwork:"Botanical fernwork",scarab:"Articulated jewel scarab",serpent:"Ornamental serpent dragon"};
 const path=(key,parent,label,cmds,fill,strokeWidth=3,transform=([x,y])=>[x,y])=>{
  const converted=cmds.map(([cmd,...points])=>[cmd,...points.map(p=>transform(p).map(round))]),points=converted.flatMap(c=>c.slice(1));
  const x=Math.min(...points.map(p=>p[0]))-.02,y=Math.min(...points.map(p=>p[1]))-.02,w=Math.max(...points.map(p=>p[0]))-x+.02,h=Math.max(...points.map(p=>p[1]))-y+.02;
  const d=converted.map(([cmd,...ps])=>cmd+ps.map(p=>p.join(" ")).join(" ")).join(" ")+" Z";
  elements.push({key,parent,label,type:"path",x,y,w,h,d,fill,stroke:ink,strokeWidth});
 };
 const ellipse=(key,parent,label,cx,cy,rx,ry,fill,strokeWidth=2)=>elements.push({key,parent,label,type:"ellipse",x:round(cx-rx),y:round(cy-ry),w:round(2*rx),h:round(2*ry),fill,stroke:ink,strokeWidth});
 const P=(x,y)=>[x,y];
 const shape=(key,parent,label,array,fill,sw=3,tx)=>path(key,parent,label,array.map(([c,...v])=>[c,...Array.from({length:v.length/2},(_,i)=>P(v[2*i],v[2*i+1]))]),fill,sw,tx);
 if(subject==="moth"){
  const spread=.86+.26*variation;
  for(const [side,sgn] of [["left",-1],["right",1]]){
   const t=([x,y])=>[240+sgn*(x-240)*spread,y], sideName=side[0].toUpperCase()+side.slice(1),tx=x=>t([x,0])[0];
   shape(side+"-hind","body",sideName+" Hindwing",[["M",250,226],["C",322,198,403,242,416,304],["C",422,350,375,385,329,381],["C",286,378,260,320,250,226]],green,4,t);
   shape(side+"-hind-mark",side+"-hind",sideName+" Hindwing crescent",[["M",282,264],["C",334,261,394,292,392,328],["C",362,359,313,341,282,264]],gold,2.2,t);
   shape(side+"-hind-shadow",side+"-hind",sideName+" Hindwing scallop",[["M",303,317],["C",327,343,360,354,386,338],["C",375,365,345,373,326,354],["C",318,344,309,330,303,317]],main,1.7,t);
   shape(side+"-fore","body",sideName+" Forewing",[["M",250,221],["C",273,159,330,101,416,89],["C",438,89,448,113,441,146],["C",427,204,390,246,337,267],["C",305,277,277,261,250,221]],main,4,t);
   shape(side+"-fore-panel",side+"-fore",sideName+" Forewing inner panel",[["M",270,218],["C",296,167,355,120,420,109],["C",413,167,386,218,333,239],["C",308,247,286,239,270,218]],paper,2.4,t);
   shape(side+"-vein",side+"-fore",sideName+" Forewing vein",[["M",278,218],["C",315,212,365,166,413,120],["C",389,164,340,226,278,225]],ink,0,t);
   shape(side+"-rim",side+"-fore",sideName+" Forewing border",[["M",337,252],["C",380,236,410,203,430,158],["C",426,207,381,247,337,259]],green,1.5,t);
   ellipse(side+"-eye",side+"-fore",sideName+" Eyespot",tx(380),170,18*spread,22,gold,2);
   ellipse(side+"-eye-core",side+"-eye",sideName+" Eyespot core",tx(380),170,7*spread,11,ink,0);
   shape(side+"-antenna","head",sideName+" Antenna",[["M",246,158],["C",252,117,278,76,303,71],["C",284,86,264,125,252,159]],ink,0,t);
   ellipse(side+"-antenna-tip",side+"-antenna",sideName+" Antenna tip",tx(304),71,4.5,5,gold,1.5);
  }
  shape("body",null,"Segmented body",[["M",240,167],["C",218,174,215,212,218,265],["C",220,320,230,347,240,360],["C",250,347,260,320,262,265],["C",265,212,262,174,240,167]],ink,3);
  for(let i=0;i<4;i++){const y=226+i*25,rx=16-i*2;ellipse("segment-"+i,"body","Abdominal segment "+(i+1),240,y,rx,7,i%2?gold:green,1.5);}
  ellipse("thorax","body","Thorax",240,201,22,31,main,3);ellipse("head","body","Head",240,163,23,22,green,3);
  for(const side of [-1,1])ellipse("eye-"+(side<0?"l":"r"),"head","Eye",240+side*12,158,5,7,gold,1.2);
 }else if(subject==="vessel"){
  const width=.85+.27*variation;const t=([x,y])=>[240+(x-240)*width,y];
  // Closed silhouette has bilateral symmetry and a true editable revolution path.
  for(const [side,sign] of [["left",-1],["right",1]])shape(side+"-handle","vessel","Scroll handle "+side,[["M",300,155],["C",370,103,410,172,384,230],["C",368,267,330,265,313,239],["C",347,247,359,215,356,194],["C",353,170,335,159,300,175]],green,4,([x,y])=>t([240+sign*(x-240),y]));
  shape("vessel",null,"Vessel silhouette",[["M",180,70],["L",300,70],["C",312,75,308,88,294,92],["C",282,135,289,154,324,185],["C",357,222,359,285,329,333],["C",306,370,282,390,286,414],["L",301,428],["L",179,428],["L",194,414],["C",198,390,174,370,151,333],["C",121,285,123,222,156,185],["C",191,154,198,135,186,92],["C",172,88,168,75,180,70]],main,4,t);
  shape("neck","vessel","Neck collar",[["M",187,92],["L",293,92],["C",285,113,286,137,292,147],["C",266,158,215,158,188,147],["C",194,137,195,113,187,92]],gold,2.5,t);
  shape("medallion","vessel","Central cartouche",[["M",240,176],["C",293,176,320,212,319,272],["C",318,330,280,363,240,363],["C",200,363,162,330,161,272],["C",160,212,187,176,240,176]],paper,3,t);
  shape("stem","medallion","Flower stem",[["M",236,337],["C",230,290,242,261,238,220],["L",243,220],["C",247,261,235,292,244,337]],green,1.5,t);
  for(let i=0;i<3;i++)for(const [side,sign] of [["l",-1],["r",1]]){
   const y=270+i*22,tx=([x,v])=>t([240+sign*(x-240),v]);
   shape("leaf-"+i+side,"stem","Botanical leaf "+(i+1)+side,[["M",240,y],["C",262,y-26,280,y-18,289,y-19],["C",275,y+8,255,y+14,240,y]],green,2,tx);
  }
  for(let i=0;i<5;i++){const a=i*2*Math.PI/5,tx=([x,y])=>t([240+(x-240)*Math.cos(a)-(y-225)*Math.sin(a),225+(x-240)*Math.sin(a)+(y-225)*Math.cos(a)]);
   shape("petal-"+i,"flower","Flower petal "+(i+1),[["M",240,224],["C",220,209,224,190,240,188],["C",256,190,260,209,240,224]],gold,2,tx);}
  ellipse("flower","medallion","Flower center",240,225,10*width,10,main,2);
  shape("foot","vessel","Foot band",[["M",194,405],["C",220,409,260,409,286,405],["L",286,416],["L",299,427],["L",181,427],["L",194,416]],green,3,t);
 }else if(subject==="koi"){
  // A continuous joint-free swimming spine drives the whole design. Variation
  // changes arc, silhouette and scale cadence together rather than moving
  // independent decoration. The same frame determines fins, eye positions,
  // gills, and scale spacing, keeping ornament inside the authored body.
  const amp=48+variation*31,turn=1.63+variation*.19;
  const frame=t=>{const a=(t-.12)*Math.PI*turn,x=240+amp*Math.sin(a)-18*t,y=70+300*t,dx=amp*Math.PI*turn*Math.cos(a)-18,dy=300,l=Math.hypot(dx,dy);return {x,y,tx:dx/l,ty:dy/l,nx:-dy/l,ny:dx/l};};
  const radius=t=>{if(t<.115)return Math.max(2,43*Math.sqrt(Math.max(0,1-((.115-t)/.115)**2)));const v=(t-.115)/.885;return Math.max(3,43*(1-.88*Math.pow(v,1.18))+4*Math.sin(Math.PI*v));};
  const pt=(t,u=0,f=0)=>{const q=frame(t);return [q.x+q.nx*u+q.tx*f,q.y+q.ny*u+q.ty*f];};
  const C=(p,q,r)=>["C",...p,...q,...r],M=p=>["M",...p],L=p=>["L",...p];
  const smooth=points=>{const commands=[M(points[0])];for(let i=0;i<points.length;i++){const a=points[(i-1+points.length)%points.length],b=points[i],c=points[(i+1)%points.length],d=points[(i+2)%points.length];commands.push(C([b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6],[c[0]-(d[0]-b[0])/6,c[1]-(d[1]-b[1])/6],c));}return commands;};
  // Low, sweeping water accents are independent ornamental layers.
  shape("eddy-left",null,"Curling water ribbon",[["M",64,286],["C",24,256,30,205,77,183],["C",53,210,50,240,79,263],["C",112,287,124,310,112,335],["C",109,307,81,298,64,286]],green,1.7);
  shape("eddy-right",null,"Countercurrent ribbon",[["M",386,194],["C",426,213,439,253,416,286],["C",398,313,373,314,366,343],["C",384,311,418,286,410,255],["C",407,228,395,211,386,194]],green,1.7);
  const tail=.976,tw=radius(tail),tailTip=pt(tail,0,78);
  shape("tail","body","Flowing tail fin",[M(pt(tail,-tw)),C(pt(tail,-28,19),pt(tail,-62,52),pt(tail,-43,78)),C(pt(tail,-22,72),pt(tail,-11,53),pt(tail,0,45)),C(pt(tail,13,61),pt(tail,27,82),pt(tail,48,76)),C(pt(tail,61,45),pt(tail,24,11),pt(tail,tw))],green,4);
  for(let j=1;j<=3;j++)for(const sign of [-1,1]){const u=sign*(9+j*9);shape("tail-ray-"+sign+"-"+j,"tail","Tail fin ray",[M(pt(tail,sign*tw*.6)),C(pt(tail,u*.4,19),pt(tail,u,43),pt(tail,u,66)),C(pt(tail,u*.85,41),pt(tail,u*.3,17),pt(tail,sign*tw*.6))],paper,1.2);}
  for(const [side,sign,t] of [["left",-1,.25],["right",1,.30]]){
   const r=radius(t),anchor=pt(t,sign*r*.77),tip=pt(t,sign*(r+58),29);
   shape(side+"-fin","body",side+" pectoral fin",[M(anchor),C(pt(t,sign*(r+19),-13),pt(t,sign*(r+56),2),tip),C(pt(t,sign*(r+43),54),pt(t,sign*(r+19),44),pt(t,sign*r*.69,23)),L(anchor)],green,3.6);
   for(let j=0;j<3;j++)shape(side+"-fin-ray-"+j,side+"-fin",side+" fin ray",[M(pt(t,sign*r*.82,5+j*5)),C(pt(t,sign*(r+20+j*6),6+j*7),pt(t,sign*(r+39+j*3),19+j*7),pt(t,sign*(r+43+j*2),28+j*5)),C(pt(t,sign*(r+35+j*3),22+j*5),pt(t,sign*(r+19),11+j*6),pt(t,sign*r*.82,5+j*5))],paper,1);
  }
  const rails=[0,.008,.02,.038,.06,.09,...Array.from({length:23},(_,i)=>.115+.885*i/22)],body=[...rails.map(t=>pt(t,-radius(t))),...rails.slice().reverse().map(t=>pt(t,radius(t)))];
  shape("body",null,"Koi body",smooth(body),paper,3.7);
  // Two organic color fields follow the anatomical frame and leave a readable
  // dark contour; their depth and color are editable independently.
  const field=(name,from,to,lo,hi,fill)=>{const ts=Array.from({length:11},(_,i)=>from+(to-from)*i/10),mid=(lo+hi)/2,half=(hi-lo)/2,w=t=>Math.max(.05,Math.sin(Math.PI*(t-from)/(to-from))**.45)*(1+.12*Math.sin(t*21+variation));const pts=[...ts.map(t=>pt(t,radius(t)*(mid-half*w(t)))),...ts.slice().reverse().map(t=>pt(t,radius(t)*(mid+half*w(t))))];shape(name,"body",name.replaceAll("-"," "),smooth(pts),fill,1.15);};
  field("shoulder-color-patch",.13,.45,-.82,.30,main);field("midbody-color-patch",.40,.71,-.22,.82,main);field("tail-color-patch",.73,.93,-.66,.60,gold);
  const rows=8+Math.round(variation*3);
  for(let j=0;j<rows;j++){const t=.25+j*(.60/(rows-1)),r=radius(t),stagger=j%2?.08:0;for(let k=-1;k<=1;k++){const u=(k*.43+stagger)*r,span=Math.min(8,r*.19),f=Math.min(8,r*.21);shape("scale-"+j+"-"+(k+1),"body","Scale plate "+(j+1)+"."+(k+2),[M(pt(t,u-span,-f*.55)),C(pt(t,u-span,0),pt(t,u-span*.35,f),pt(t,u,f)),C(pt(t,u+span*.35,f),pt(t,u+span,0),pt(t,u+span,-f*.55)),C(pt(t,u+span*.35,-f*.16),pt(t,u-span*.35,-f*.16),pt(t,u-span,-f*.55))],(t<.45&&k<=0||t>=.40&&t<.71&&k>=0)?main:t>.73?gold:paper,.85);}}
  // Head markings and paired eyes use the same moving frame, so every authored
  // variation retains anatomical registration.
  for(const [side,sign] of [["left",-1],["right",1]]){const t=.11,r=radius(t),eye=pt(t,sign*r*.55);ellipse(side+"-eye","body",side+" eye",eye[0],eye[1],5.7,6.7,paper,1.5);ellipse(side+"-iris",side+"-eye",side+" iris",eye[0],eye[1],3,3.5,ink,0);const g=.19,gr=radius(g);shape(side+"-gill","body",side+" gill arc",[M(pt(g,sign*gr*.68,-9)),C(pt(g,sign*gr*.83,0),pt(g,sign*gr*.78,10),pt(g,sign*gr*.57,16)),C(pt(g,sign*gr*.70,7),pt(g,sign*gr*.69,0),pt(g,sign*gr*.68,-9))],ink,0);}
  shape("mouth-line","body","Rounded mouth",[M(pt(.032,-9)),C(pt(.018,-4),pt(.018,4),pt(.032,9)),C(pt(.029,4),pt(.029,-4),pt(.032,-9))],ink,0);
  const shine=Array.from({length:8},(_,i)=>.14+i*.07);shape("spine-highlight","body","Spine highlight",smooth([...shine.map(t=>pt(t,radius(t)*.06)),...shine.slice().reverse().map(t=>pt(t,radius(t)*.15))]),paper,0);
 }else if(subject==="chrysanthemum"){
  // Hand-authored floral construction: three overlapping petal whorls,
  // curved tapered folds, asymmetric foliage and a continuous stem.
  const cx=244+17*(variation-.5),cy=187-12*(variation-.5),turn=-.23+.46*variation;
  shape("flower-stem",null,"Curving floral stem",[["M",cx-9,cy+62],["C",cx-34,298,176,375,190,449],["L",203,449],["C",186,370,cx-18,300,cx+7,cy+60]],green,2.5);
  const leaves=[
   ["left lower leaf",["M",195,397],["C",159,341,89,352,54,390],["C",70,385,78,403,98,395],["C",111,411,129,404,141,415],["C",163,414,181,411,195,397]],
   ["right lower leaf",["M",203,402],["C",258,337,346,351,391,402],["C",373,395,363,409,346,404],["C",330,421,308,411,294,423],["C",261,431,229,414,203,402]],
   ["left upper leaf",["M",218,345],["C",188,290,119,280,75,311],["C",97,302,108,321,128,313],["C",145,328,163,319,178,344],["C",191,353,205,352,218,345]],
   ["right upper leaf",["M",225,338],["C",267,285,324,276,380,308],["C",359,308,352,326,334,320],["C",316,343,297,329,278,351],["C",259,356,241,348,225,338]]
  ];
  for(const [i,l] of leaves.entries()){const key="flower-leaf-"+i;shape(key,"flower-stem",l[0],l.slice(1),green,3);const a=l[1].slice(1),b=l[2].slice(-2),mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;shape(key+"-vein",key,l[0]+" central vein",[["M",a[0],a[1]],["Q",mx,my-8,b[0]+(a[0]-b[0])*.12,b[1]],["Q",mx,my+1,a[0],a[1]]],paper,.4);}
  const rings=[{n:12,inner:16,length:147,wide:37,offset:0,fill:main,stroke:2.7},{n:9,inner:11,length:105,wide:29,offset:.27,fill:main,stroke:2.0},{n:7,inner:7,length:68,wide:19,offset:-.12,fill:gold,stroke:1.55}];
  for(const [ring,def] of rings.entries()){
   for(let i=0;i<def.n;i++){const angle=2*Math.PI*i/def.n+turn+def.offset+.035*Math.sin(i*2.3+variation*3),c=Math.cos(angle),d=Math.sin(angle),len=def.length*(1+.075*Math.sin(i*1.36+variation*2)),w=def.wide*(1+.13*Math.cos(i*1.7+variation)),curl=(ring===0?36:ring===1?29:19)+10*Math.sin(i*.83+ring*.5+variation*2),base=def.inner,key="chrysanthemum-petal-"+ring+"-"+i,tx=([x,y])=>[cx+c*x-d*y,cy+d*x+c*y];
    shape(key,"flower-heart",["Outer","Middle","Inner"][ring]+" petal "+(i+1),[["M",base,-3],["C",base+len*.26,-w*.78,len*.66,-w*.5+curl*.32,len*.86,-w*.28+curl*.66],["C",len*1.04,curl*.77,len*1.025,curl+11,len*.89,curl+18],["C",len*.71,curl+w*.48,len*.42,w*.62+curl*.25,base+len*.08,5],["C",base+len*.02,3,base,0,base,-3]],def.fill,def.stroke,tx);
    if(ring<2){shape(key+"-fold",key,"Petal "+(i+1)+" folded highlight",[["M",base+8,0],["C",len*.34,-w*.2,len*.66,-w*.15+curl*.32,len*.92,curl*.80],["C",len*.79,curl*.50+w*.16,len*.43,w*.12,base+8,0]],ring===0?gold:paper,.35,tx);}
   }
  }
  ellipse("flower-heart","flower-stem","Layered central flower heart",cx,cy,19,18,main,1.8);
  for(let i=0;i<5;i++){const a=turn+i*Math.PI*2/5;ellipse("flower-heart-dot-"+i,"flower-heart","Central pollen highlight "+(i+1),cx+8*Math.cos(a),cy+8*Math.sin(a),3.4,3.1,gold,.7);}
 }else if(subject==="serpent"){
  // Sinuous fantasy dragon constructed from a single arc-length frame:
  // contour, belly, scales and fins inherit the same changing proportions.
  const v=(variation-.5)*30,spine=artworkSpine([[251,103],[174-v,142],[181-v,211],[297+v,244],[315,306],[245-v*.5,338],[172-v*.3,350],[131,383],[161,417],[239,429],[325,393-v*.6]]);
  const frame=t=>spine.frame(t),radius=t=>7+27*(1-t)**.72+5*Math.sin(Math.PI*t),pt=(t,u=0,w=0)=>{const q=frame(t);return [q.x+q.nx*u+q.tx*w,q.y+q.ny*u+q.ty*w];};
  const M=p=>["M",...p],C=(p,q,r)=>["C",...p,...q,...r],L=p=>["L",...p];
  const smooth=points=>{const commands=[M(points[0])];for(let i=0;i<points.length;i++){const a=points[(i-1+points.length)%points.length],b=points[i],c=points[(i+1)%points.length],d=points[(i+2)%points.length];commands.push(C([b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6],[c[0]-(d[0]-b[0])/6,c[1]-(d[1]-b[1])/6],c));}return commands;};
  const rails=Array.from({length:31},(_,i)=>i/30);
  // Taper the tail to a flowing point without changing the registered spine.
  const radiusSamples=Array.from({length:101},(_,i)=>{const t=i/100;return Math.min(spine.clearance(t),t>.91?radius(t)*Math.max(.075,(1-t)/.09):radius(t));});const r=t=>{const x=Math.max(0,Math.min(100,t*100)),i=Math.min(99,Math.floor(x)),f=x-i;return radiusSamples[i]+(radiusSamples[i+1]-radiusSamples[i])*f;};
  // Rounded convex local corners are safer than unconstrained spline
  // overshoot at tight U-turns. Recheck actual sampled quadratic edges and
  // contract the same shared spine radius wherever independent edges cross.
  const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],closed=points=>[M(mid(points.at(-1),points[0])),...points.map((p,i)=>["Q",...p,...mid(p,points[(i+1)%points.length])])];
  const ribbon=(ts,lo,hi)=>[...ts.map(t=>({t,p:pt(t,r(t)*lo)})),...ts.slice().reverse().map(t=>({t,p:pt(t,r(t)*hi)}))];
  const crossings=points=>{const samples=[];for(let i=0;i<points.length;i++){const a=mid(points[(i+points.length-1)%points.length].p,points[i].p),b=points[i].p,c=mid(b,points[(i+1)%points.length].p);for(let j=0;j<4;j++){const t=j/4,u=1-t;samples.push({t:points[i].t,p:[0,1].map(k=>u*u*a[k]+2*u*t*b[k]+t*t*c[k])});}}
   const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);const hit=[];
   for(let i=0;i<samples.length;i++)for(let j=i+2;j<samples.length;j++){if(i===0&&j===samples.length-1)continue;const a=samples[i].p,b=samples[(i+1)%samples.length].p,c=samples[j].p,d=samples[(j+1)%samples.length].p;if(cross(a,b,c)*cross(a,b,d)<-1e-9&&cross(c,d,a)*cross(c,d,b)<-1e-9)hit.push(samples[i].t,samples[j].t);}return hit;
  };
  const strip=Array.from({length:22},(_,i)=>.035+i*.9/21);
  for(let iteration=0;iteration<12;iteration++){const hits=[...crossings(ribbon(rails,-1,1)),...crossings(ribbon(strip,.35,.85))];if(!hits.length)break;for(const hit of new Set(hits.map(t=>Math.round(t*100))))for(let k=Math.max(0,hit-4);k<=Math.min(100,hit+4);k++)radiusSamples[k]*=.86;}
  const bodyRibbon=ribbon(rails,-1,1),bellyRibbon=ribbon(strip,.35,.85);if(crossings(bodyRibbon).length||crossings(bellyRibbon).length)throw Error("The requested body proportions cross at a tight turn; choose a different silhouette.");
  // Dorsal ridges are painted behind the main ribbon, separately articulated.
  for(let i=0;i<7;i++){const t=.16+i*.095,rr=r(t),tip=pt(t,-rr-16*(1-t),-8);shape("spine-fin-"+i,"serpent-body","Dorsal spine "+(i+1),[M(pt(t,-rr*.78,-12)),C(pt(t,-rr-8,-13),pt(t,-rr-12,-14),tip),C(pt(t,-rr-5,2),pt(t,-rr*.9,9),pt(t,-rr*.73,13)),L(pt(t,-rr*.78,-12))],gold,1.4);}
  shape("serpent-body",null,"Serpentine body silhouette",closed(bodyRibbon.map(q=>q.p)),green,3.6);
  shape("serpent-belly","serpent-body","Curved abdominal band",closed(bellyRibbon.map(q=>q.p)),paper,1.3);
  for(let j=0;j<9;j++){const t=.10+j*.087,rr=r(t);
   for(let k=0;k<3;k++){const u=rr*(-.66+k*.34),span=Math.min(9,rr*.22),length=Math.min(16,rr*.46),key="serpent-scale-"+j+"-"+k;
    shape(key,"serpent-body","Engraved scale "+(j+1)+"."+(k+1),[M(pt(t,u-span,-length*.5)),C(pt(t,u-span,1),pt(t,u-span*.45,length),pt(t,u,length)),C(pt(t,u+span*.45,length),pt(t,u+span,1),pt(t,u+span,-length*.5)),C(pt(t,u+span*.44,-length*.15),pt(t,u-span*.44,-length*.15),pt(t,u-span,-length*.5))],j%3===0?gold:main,.85);
   }
   shape("belly-rib-"+j,"serpent-belly","Abdominal segment "+(j+1),[M(pt(t,rr*.38,-4)),C(pt(t,rr*.52,-1),pt(t,rr*.72,5),pt(t,rr*.84,4)),C(pt(t,rr*.67,3),pt(t,rr*.48,1),pt(t,rr*.38,-4))],ink,0);
  }
  // Head-local coordinate system: negative tangent points outward from neck.
  const head=frame(0),H=([x,y])=>[head.x-head.tx*x+head.nx*y,head.y-head.ty*x+head.ny*y];
  for(const [side,sign] of [["left",-1],["right",1]]){
   const T=([x,y])=>H([x,y*sign]);
   shape(side+"-horn","serpent-head",side+" swept horn",[["M",10,18],["C",-8,39,-18,58,-2,72],["C",-2,50,20,34,27,24]],gold,2.2,T);
   shape(side+"-whisker","serpent-head",side+" ornamental whisker",[["M",38,14],["C",54,36,67,52,86,41],["C",66,55,52,40,36,18]],ink,0,T);
  }
  shape("serpent-head","serpent-body","Dragon head silhouette",[["M",-10,-27],["C",10,-42,29,-33,43,-21],["C",67,-19,77,-12,77,0],["C",77,14,63,19,43,21],["C",29,33,8,41,-10,26],["C",-20,12,-20,-14,-10,-27]],green,3,H);
  for(const [side,sign] of [["left",-1],["right",1]]){
   const T=([x,y])=>H([x,y*sign]);
   shape(side+"-cheek","serpent-head",side+" cheek plane",[["M",3,17],["C",10,28,23,29,38,17],["C",25,15,14,8,3,17]],main,1.25,T);
   shape(side+"-brow","serpent-head",side+" carved brow",[["M",12,16],["C",20,7,37,7,44,15],["C",36,18,25,18,12,16]],gold,1.3,T);
   const e=T([29,14]);ellipse(side+"-eye","serpent-head",side+" gold eye",e[0],e[1],5.5,5.5,paper,1);
   ellipse(side+"-pupil",side+"-eye",side+" narrow pupil",e[0],e[1],1.9,3.8,ink,.1);
   const n=T([60,9]);ellipse(side+"-nostril","serpent-head",side+" nostril",n[0],n[1],3.5,2.4,ink,0);
  }
  shape("serpent-crown","serpent-head","Central crest",[["M",3,-5],["C",16,-14,31,-11,45,0],["C",31,11,16,14,3,5]],gold,1.6,H);
  shape("serpent-snout","serpent-head","Engraved muzzle ridge",[["M",47,-2],["Q",64,-7,74,0],["Q",60,5,47,2]],paper,.5,H);
  shape("serpent-jaw","serpent-head","Fine jaw engraving",[["M",49,-17],["Q",57,-8,70,-7],["Q",57,-10,49,-17]],ink,.45,H);
  shape("serpent-tongue","serpent-head","Forked tongue",[["M",76,-2],["Q",84,-3,94,-10],["L",89,-2],["L",99,2],["Q",83,3,76,2]],main,.75,H);

 }else if(subject==="fernwork"){
  // Three tapered pinnate fronds share a curved root. All leaflets and folds
  // are constructed in each stem's local tangent/normal frame.
  const lean=(variation-.5)*24;
  shape("fern-root",null,"Curving ornamental root",[["M",237,450],["C",234,410,244,380,237,350],["L",245,350],["C",252,381,242,412,242,450]],ink,.4);
  const branches=[
   {key:"left",label:"Left frond",n:6,start:[244,370],a:[195,270],b:[90,250],end:[62+lean,115],spread:50},
   {key:"right",label:"Right frond",n:5,start:[244,372],a:[300,276],b:[393,274],end:[418+lean,148],spread:49},
   {key:"crown",label:"Crown frond",n:7,start:[240,355],a:[220,256],b:[279+lean,145],end:[237+lean,43],spread:46}
  ];
  for(const {key,label,start,a,b,end,n,spread} of branches){
   const at=t=>{let u=1-t;const p=[0,1].map(i=>u*u*u*start[i]+3*u*u*t*a[i]+3*u*t*t*b[i]+t*t*t*end[i]),v=[0,1].map(i=>3*u*u*(a[i]-start[i])+6*u*t*(b[i]-a[i])+3*t*t*(end[i]-b[i])),l=Math.hypot(...v);return {p,t:[v[0]/l,v[1]/l],n:[-v[1]/l,v[0]/l]};};
   const world=(t,x,y)=>{const f=at(t);return [f.p[0]+x*f.n[0]+y*f.t[0],f.p[1]+x*f.n[1]+y*f.t[1]];};
   const M=p=>["M",...p],C=(p,q,r)=>["C",...p,...q,...r],L=p=>["L",...p];
   const rails=Array.from({length:13},(_,i)=>i/12),width=t=>Math.max(.62,2.2*(1-t));
   shape("fern-"+key,"fern-root",label+" rachis",[M(world(0,-width(0),0)),...rails.slice(1).map(t=>L(world(t,-width(t),0))),...rails.slice().reverse().map(t=>L(world(t,width(t),0)))],ink,.35);
   for(let i=0;i<n;i++)for(const sign of [-1,1]){
    const t=.19+i*.67/(n-1)+(sign>0?.024:0),length=spread*1.19*(.62+.49*Math.sin(Math.PI*t))*(1-.53*t)*(1+.085*Math.sin(i*2.3+sign+variation*2)),rise=length*(.57+.13*variation),w=length*(.26+.035*Math.cos(i*2.7+variation)),bend=sign*(2.4+3*variation);
    const name="fern-"+key+"-"+i+(sign<0?"-l":"-r"),p=(x,y)=>world(t,sign*x,y),tip=p(length,rise);
    // Alternating rounded lobes and shallow sinuses create a serrated
    // organic contour, with width governed by taper instead of a stock oval.
    const leafPoint=(u,side)=>{if(u===0)return p(-2.3,side*1.4);const body=Math.sin(Math.PI*u)**.72*w*(.97+.13*Math.sin(u*Math.PI*7+variation*.8));const bow=rise*(u**1.14);return p(length*u-side*body*.38,bow+side*body*.79);};
    const edge=[M(leafPoint(0,-1))];for(let j=1;j<=10;j++){const u=(j-1)/10,v=j/10;edge.push(C(leafPoint(u+(v-u)*.28,-1),leafPoint(u+(v-u)*.78,-1),leafPoint(v,-1)));}for(let j=9;j>=0;j--){const u=(j+1)/10,v=j/10;edge.push(C(leafPoint(u+(v-u)*.28,1),leafPoint(u+(v-u)*.78,1),leafPoint(v,1)));}
    shape(name,"fern-"+key,label+" pinna "+(i+1)+(sign<0?" left":" right"),edge,i%3===0?paper:palette==="etching"?"#d4d0c5":green,.85);
    if(sign===((i%2)?1:-1))shape(name+"-vein",name,label+" pinna "+(i+1)+" vein",[M(p(2,1)),C(p(length*.31,rise*.22),p(length*.68,rise*.57+bend),p(length*.91,rise*.91)),C(p(length*.63,rise*.59+bend+1.3),p(length*.28,rise*.29),p(2,1))],ink,0);
   }
   const p=(x,y)=>world(.92,x,y),len=24+variation*7;
   shape("fern-"+key+"-terminal","fern-"+key,label+" terminal spear",[M(p(0,0)),C(p(-12,len*.36),p(-6,len*.76),p(0,len)),C(p(8,len*.72),p(10,len*.28),p(0,0))],palette==="etching"?paper:green,1.15);
  }
 }else if(subject==="scarab"){
  // Jewelled carapace, independent femur/tibia hierarchy, articulated plates
  // and engraving. Both anatomical halves use the same proportion frame.
  const s=.92+.16*variation,cx=240,tx=sign=>([x,y])=>[cx+sign*(x-cx)*s,y];
  for(const [side,sgn] of [["left",-1],["right",1]]){
   const t=tx(sgn);
   for(let j=0;j<3;j++){
    const y=180+j*64,tipX=365+j*6,tipY=y+(j===0?-45:j===1?8:51),key=side+"-leg-"+j,hingeX=280+6*j;
    shape(key,"carapace",side+" articulated femur "+(j+1),[["M",hingeX,y],["C",318,y-15,341,tipY-15,tipX,tipY],["L",tipX-6,tipY+9],["C",338,tipY+5,314,y+4,hingeX,y+10]],green,2.3,t);
    shape(key+"-tibia",key,side+" tibia "+(j+1),[["M",tipX-5,tipY+2],["Q",tipX+20,tipY+3,tipX+42,tipY+(j===0?-17:30)],["Q",tipX+12,tipY+17,tipX-10,tipY+10]],ink,0,t);
    ellipse(key+"-joint",key,side+" leg joint "+(j+1),t([tipX-5,0])[0],tipY+4,6*s,6,gold,1.4);
   }
   shape(side+"-antenna","head",side+" curved antenna",[["M",254,109],["C",270,62,294,49,313,67],["C",286,52,271,86,261,112]],ink,0,t);
   shape(side+"-antenna-tip",side+"-antenna",side+" antenna fan",[["M",310,64],["Q",323,46,333,59],["Q",329,77,310,70]],gold,1.2,t);
  }
  shape("carapace",null,"Scarab abdomen",[["M",240,137],["C",168,133,139,201,151,290],["C",161,375,193,421,240,439],["C",287,421,319,375,329,290],["C",341,201,312,133,240,137]],ink,3);
  for(const [side,sgn] of [["left",-1],["right",1]]){
   const t=tx(sgn),key=side+"-elytron";
   shape(key,"carapace",side+" sculpted wing case",[["M",245,177],["C",278,163,318,190,321,253],["C",321,327,289,396,246,424],["C",253,338,249,253,245,177]],main,3,t);
   shape(key+"-border",key,side+" chased rim",[["M",258,189],["C",296,189,314,220,312,264],["C",309,325,285,375,257,402],["C",280,355,296,313,298,258],["C",302,223,285,199,258,189]],gold,1.2,t);
   for(let j=0;j<5;j++){let y=215+j*33,x=263+9*Math.sin(j*Math.PI/5);shape(key+"-inlay-"+j,key,side+" engraved jewel "+(j+1),[["M",x,y],["Q",x+17,y-14,x+27,y+3],["Q",x+17,y+17,x,y]],green,1.1,t);ellipse(key+"-bead-"+j,key,side+" jewel highlight "+(j+1),t([x+14,0])[0],y+1,2.8*s,3,paper,.45);}
  }
  // Thin chased metal rails run around the inset jewels rather than
  // flattening their painted layers. They remain part of each hinged cover.
  for(const [side,sgn] of [["left",-1],["right",1]]){
   const t=tx(sgn),key=side+"-elytron";
   shape(key+"-rail",key,side+" engraved inner rail",[["M",251,195],["C",256,253,253,332,250,404],["C",260,341,262,252,251,195]],paper,.4,t);
   shape(key+"-filigree",key,side+" fine outer filigree",[["M",301,201],["C",315,248,302,298,291,331],["C",284,354,274,377,263,388],["C",283,359,296,310,304,272],["C",310,242,309,220,301,201]],ink,0,t);
   shape(key+"-engraved-tip",key,side+" terminal engraved scroll",[["M",257,405],["C",269,380,276,379,274,391],["C",272,399,263,406,257,405],["C",267,399,271,395,268,391],["C",263,392,260,401,257,405]],gold,.6,t);
  }
  shape("thorax","carapace","Embossed shield",[["M",240,101],["C",181,102,167,133,164,183],["C",187,201,213,197,240,176],["C",267,197,293,201,316,183],["C",313,133,299,102,240,101]],green,3);
  shape("shield-inlay","thorax","Shield inlay",[["M",240,115],["C",218,132,212,145,216,164],["Q",240,183,264,164],["C",268,145,262,132,240,115]],gold,2);
  ellipse("shield-jewel","shield-inlay","Central shield jewel",240,151,12,18,main,1.6);
  for(const [side,sgn] of [["left",-1],["right",1]])shape(side+"-shield-scroll","thorax",side+" shield scroll",[["M",255,127],["C",278,110,297,125,302,151],["C",296,169,275,175,270,159],["C",269,148,283,140,289,150],["C",281,144,274,155,279,160],["C",293,168,302,145,290,132],["C",278,120,265,123,255,127]],gold,.7,tx(sgn));
  shape("shield-crest","shield-inlay","Chased central crest",[["M",237,119],["Q",240,115,243,119],["L",241,136],["L",239,136]],paper,.45);
  shape("head","thorax","Scarab head",[["M",240,69],["C",209,68,190,89,192,115],["Q",240,141,288,115],["C",290,89,271,68,240,69]],ink,2.5);
  for(const [side,sgn] of [["left",-1],["right",1]]){const t=tx(sgn);ellipse(side+"-eye","head",side+" reflecting eye",t([266,0])[0],101,10*s,9,gold,1.5);ellipse(side+"-eye-glint",side+"-eye",side+" eye glint",t([267,0])[0],98,3,3,paper,0);}

 }else if(subject==="orchid"){
  // Asymmetric branch grammar: independent stems, organic lobes and articulated
  // flower/leaf subtrees. Variation changes both bend and individual petal silhouettes.
  const lean=22*(variation-.5),bend=([x,y])=>[x+lean*(1-y/460),y];
  shape("stem",null,"Curved orchid stem",[
   ["M",214,444],["C",213,358,241,277,255,196],["C",263,157,257,136,258,126],["L",265,125],["C",272,160,266,195,260,224],["C",251,302,231,374,223,445]],green,2.6,bend);
  shape("branch","stem","Secondary flowering branch",[["M",245,280],["C",214,261,185,242,147,245],["L",147,239],["C",190,235,221,253,248,272]],green,2,bend);
  shape("bud-stem","stem","Budding branch",[["M",258,216],["C",286,192,310,174,333,174],["L",335,180],["C",300,185,286,207,258,224]],green,1.8,bend);
  for(const [i,x,y,angle,len] of [[0,222,393,-65,1.14],[1,232,353,55,1.08],[2,246,301,-80,.92],[3,259,246,72,.62]]){
   const a=angle*Math.PI/180,span=len*(.88+.24*variation),tx=([u,v])=>bend([x+(u*Math.cos(a)-v*Math.sin(a))*span,y+(u*Math.sin(a)+v*Math.cos(a))*span]);
   shape("leaf-"+i,"stem","Orchid leaf "+(i+1),[["M",0,0],["C",-25,-31,-31,-67,-7,-115],["C",1,-127,7,-135,11,-139],["C",35,-90,25,-37,0,0]],green,2.8,tx);
   shape("leaf-vein-"+i,"leaf-"+i,"Leaf midrib "+(i+1),[["M",0,-5],["C",6,-43,9,-89,11,-129],["C",14,-92,12,-45,2,-5]],gold,.6,tx);
  }
  for(const [prefix,cx,cy,scale,rotation,parent] of [["primary",265,125,1,12,"stem"],["secondary",149,240,.66,-33,"branch"]]){
   const petalScale=.90+.20*variation,tx=(angle)=>{const a=(rotation+angle)*Math.PI/180;return ([u,v])=>bend([cx+scale*(u*Math.cos(a)-v*Math.sin(a)),cy+scale*(u*Math.sin(a)+v*Math.cos(a))]);};
   for(let i=0;i<5;i++){
    const polar=[-76,-144,-10,128,60][i],spread=(i%2?.91:1.07)*petalScale,n=8*Math.sin(i*2.3+variation*3);
    shape(prefix+"-petal-"+i,prefix+"-center","Orchid petal "+(i+1),[["M",0,3],["C",-22*spread,-7,-47*spread,-39,-36*spread,-64+n],["C",-19*spread,-88+n,15*spread,-94+n,35*spread,-65+n],["C",51*spread,-40,23*spread,-7,0,3]],i%2?paper:main,2.8,tx(polar));
    if(prefix==="primary")shape(prefix+"-vein-"+i,prefix+"-petal-"+i,"Petal fold "+(i+1),[["M",0,-1],["C",-3,-23,-13,-48,-4,-68+n],["C",-9,-48,4,-20,3,-1]],i%2?gold:paper,.6,tx(polar));
   }
   shape(prefix+"-lip",prefix+"-center","Orchid lip",[["M",-17,-5],["C",-27,17,-34,38,-13,44],["C",-3,50,3,36,14,43],["C",37,37,31,14,17,-5],["C",9,13,-9,13,-17,-5]],gold,2.2,tx(0));
   const c=bend([cx,cy]);ellipse(prefix+"-center",parent,"Orchid flower "+prefix,c[0],c[1],11*scale,12*scale,green,2);
  }
  shape("bud","bud-stem","Unopened orchid bud",[["M",333,181],["C",305,163,316,131,340,124],["C",359,132,365,158,333,181]],main,2.6,bend);
  shape("bud-fold","bud","Bud fold",[["M",333,177],["C",327,160,332,141,340,132],["C",337,149,342,164,333,177]],paper,1,bend);
 }else{
  const width=.85+.24*variation,t=([x,y])=>[240+(x-240)*width,y];
  for(const [s,sign] of [["l",-1],["r",1]]){const tx=([x,y])=>t([240+sign*(x-240),y]);
   shape("wisp-"+s,"face","Crown braid "+s,[["M",245,80],["C",340,20,415,64,416,124],["C",420,181,374,185,389,243],["C",348,243,322,182,340,137],["C",351,99,299,100,260,140]],green,3,tx);
   shape("crown-petal-"+s,"wisp-"+s,"Crown filigree "+s,[["M",270,104],["C",308,62,365,67,391,119],["C",353,105,316,109,270,104]],gold,2,tx);
  }
  shape("face",null,"Face silhouette",[["M",240,109],["C",160,100,131,157,140,229],["C",148,310,185,364,240,395],["C",295,364,332,310,340,229],["C",349,157,320,100,240,109]],paper,4,t);
  for(const [s,sign] of [["l",-1],["r",1]]){
   const tx=([x,y])=>t([240+sign*(x-240),y]),x=tx([289,0])[0];
   shape("cheek-"+s,"face","Cheek plane "+s,[["M",264,251],["C",298,232,319,242,318,274],["C",303,316,277,330,259,333],["C",272,305,275,276,264,251]],main,1.6,tx);
   shape("brow-"+s,"face","Brow arch "+s,[["M",255,202],["C",277,176,306,175,326,195],["C",299,189,280,192,257,211]],ink,0,tx);
   shape("eye-"+s,"face","Eye almond "+s,[["M",254,228],["C",274,204,301,203,322,221],["C",304,246,274,249,254,228]],gold,2.7,tx);
   ellipse("iris-"+s,"eye-"+s,"Iris "+s,x,224,13*width,15,green,2);
   ellipse("pupil-"+s,"iris-"+s,"Pupil "+s,x,224,5*width,7,ink,0);
   shape("earring-"+s,"face","Pendant "+s,[["M",326,272],["C",350,290,357,315,335,338],["C",313,318,316,294,326,272]],gold,2,tx);
  }
  shape("nose","face","Nose contour",[["M",239,208],["C",234,236,226,267,230,277],["C",236,287,251,285,260,279],["C",241,276,242,253,242,211]],main,1.5,t);
  shape("lips","face","Lips",[["M",214,316],["C",225,302,236,305,240,309],["C",248,304,257,304,267,316],["C",255,330,225,330,214,316]],main,2,t);
  ellipse("jewel","face","Forehead jewel",240,157,13*width,19,gold,2.7);
  ellipse("jewel-core","jewel","Forehead jewel core",240,157,5*width,8,green,1.5);
 }
 // Authored roles are assigned from construction semantics, never guessed from
 // appearance. Related regions retain independent ownership for scoped editing.
 for(const e of elements){
  const k=e.key;
  if(subject==="moth"){
   e.kind="anatomy";e.role=/-(fore|hind)$|^(body|thorax|head)$/.test(k)?"base":/panel|mark|segment/.test(k)?"plane":/shadow/.test(k)?"shadow":/vein|antenna$|rim/.test(k)?"contour":/tip/.test(k)?"highlight":"detail";
  }else if(subject==="vessel"){
   e.kind=/leaf|petal|flower|stem|medallion/.test(k)?"ornament":"accessory";e.role=k==="vessel"?"base":/handle|neck|foot/.test(k)?"plane":k==="stem"?"contour":/medallion/.test(k)?"plane":"detail";
  }else if(subject==="koi"){
   e.kind=k.startsWith("eddy")?"ornament":"anatomy";e.role=k==="body"||k==="tail"||k.endsWith("-fin")?"base":/color|light/.test(k)?"plane":/ray|gill|scale/.test(k)?"contour":/highlight/.test(k)?"highlight":"detail";
  }else if(subject==="chrysanthemum"){
   e.kind="ornament";e.role=k.endsWith("-fold")||k.endsWith("-vein")||k.includes("-dot-")?"highlight":/flower-leaf-|chrysanthemum-petal-|flower-heart/.test(k)?"base":"contour";
  }else if(subject==="serpent"){
   e.kind="anatomy";e.role=k==="serpent-body"||k==="serpent-head"||k.startsWith("spine-fin-")||k.endsWith("-horn")?"base":/belly|cheek|crown/.test(k)?"plane":/scale|rib|whisker|brow/.test(k)?"contour":/snout/.test(k)?"highlight":"detail";

  }else if(subject==="fernwork"){
   e.kind="ornament";e.role=k.endsWith("-vein")?"contour":/^fern-(left|right|crown)$|fern-root/.test(k)?"contour":"base";
  }else if(subject==="scarab"){
   e.kind="anatomy";e.role=/bead|glint/.test(k)?"highlight":/inlay|jewel|joint|border|rail|filigree|engraved|scroll|crest/.test(k)?"detail":/tibia|antenna/.test(k)?"contour":"base";

  }else if(subject==="orchid"){
   e.kind="ornament";e.role=/petal|^leaf-\d+$|^bud$/.test(k)?"base":/center|lip/.test(k)?"plane":/vein|fold/.test(k)?"highlight":"contour";
  }else{
   e.kind=/earring|jewel|wisp|crown/.test(k)?"ornament":"mask";e.role=k==="face"?"base":/cheek/.test(k)?"shadow":/wisp|eye|nose/.test(k)&&!/iris|pupil/.test(k)?"plane":/brow/.test(k)?"contour":/jewel-core/.test(k)?"highlight":"detail";
  }
 }
 const raw={version:1,name:"Editable "+labels[subject],width:480,height:480,elements,...(finish==="directional"?{treatment:{mode:finish,angle:lightAngle}}:{})};
 planStructuredLayout(raw,()=>0,{complexLocal:["koi","chrysanthemum","fernwork","scarab","serpent"].includes(subject)});return raw;
}
