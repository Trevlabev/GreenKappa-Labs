// Authored compositional grammars, not an image model. All paint components
// and semantic parentage are materialized in the existing structured schema.
import {planStructuredLayout} from "./quality.mjs";
const palettes={
 botanical:["#25212c","#b25b55","#e0b76d","#416b60","#f3e2bc"],
 nocturne:["#191b31","#465779","#cd976e","#6c9a9d","#e5d8bb"],
 monochrome:["#222228","#555662","#b6b3a8","#777987","#f0ede3"]
};
const round=x=>Math.round(x*1000)/1000;
export function composeFlash({subject="moth",variation=.5,palette="botanical",finish="flat",lightAngle=45}={}){
 if(!["moth","vessel","mask","orchid"].includes(subject)||!Object.hasOwn(palettes,palette)||!Number.isFinite(variation)||variation<0||variation>1||!["flat","directional"].includes(finish)||!Number.isFinite(lightAngle)||Math.abs(lightAngle)>180)throw Error("Choose a supported subject, palette and composition variation.");
 const [ink,main,gold,green,paper]=palettes[palette],elements=[],labels={moth:"Nocturnal moth",vessel:"Botanical amphora",mask:"Art Nouveau mask",orchid:"Wild orchid study"};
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
  }else if(subject==="orchid"){
   e.kind="ornament";e.role=/petal|^leaf-\d+$|^bud$/.test(k)?"base":/center|lip/.test(k)?"plane":/vein|fold/.test(k)?"highlight":"contour";
  }else{
   e.kind=/earring|jewel|wisp|crown/.test(k)?"ornament":"mask";e.role=k==="face"?"base":/cheek/.test(k)?"shadow":/wisp|eye|nose/.test(k)&&!/iris|pupil/.test(k)?"plane":/brow/.test(k)?"contour":/jewel-core/.test(k)?"highlight":"detail";
  }
 }
 const raw={version:1,name:"Editable "+labels[subject],width:480,height:480,elements,...(finish==="directional"?{treatment:{mode:finish,angle:lightAngle}}:{})};
 planStructuredLayout(raw,()=>0);return raw;
}
