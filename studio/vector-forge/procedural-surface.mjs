// Original deterministic, periodic material fields, not imported shader code.
export const PROCEDURAL_SURFACES=Object.freeze({brushed:"Brushed metal",ceramic:"Ceramic glaze",enamel:"Enamel microrelief",leather:"Pebbled leather",rubber:"Matte rubber",woven:"Woven textile"});
const unit=x=>Math.min(1,Math.max(0,x)),byte=x=>Math.round(unit(x)*255),wrap=(x,n)=>((x%n)+n)%n;
export function proceduralSpec(raw){
 if(!raw||!Object.hasOwn(PROCEDURAL_SURFACES,raw.family)||!Number.isInteger(raw.seed)||raw.seed<0||raw.seed>4294967295||!Number.isFinite(raw.depth)||raw.depth<0||raw.depth>1||!Number.isFinite(raw.direction)||raw.direction<0||raw.direction>360)throw Error("Invalid procedural surface parameters.");
 return {version:1,family:raw.family,seed:raw.seed,depth:raw.depth,direction:raw.direction};
}
function hash(x,y,seed){
 let n=(Math.imul(x+101,0x45d9f3b)^Math.imul(y+173,0x27d4eb2d)^seed)>>>0;
 n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);return ((n^(n>>>16))>>>0)/4294967295;
}
function value(u,v,nx,ny,seed){
 const x=u*nx,y=v*ny,ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,s=fx*fx*(3-2*fx),t=fy*fy*(3-2*fy);
 const a=hash(wrap(ix,nx),wrap(iy,ny),seed),b=hash(wrap(ix+1,nx),wrap(iy,ny),seed),c=hash(wrap(ix,nx),wrap(iy+1,ny),seed),d=hash(wrap(ix+1,nx),wrap(iy+1,ny),seed);
 return (a+(b-a)*s)*(1-t)+(c+(d-c)*s)*t;
}
function cells(u,v,seed){
 // Periodic nearest cell center; distances are computed in a 4-by-4 tile.
 const x=u*4,y=v*4,ix=Math.floor(x),iy=Math.floor(y);let d1=Infinity,d2=Infinity;
 for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const a=ix+dx,b=iy+dy,px=a+.15+.7*hash(wrap(a,4),wrap(b,4),seed),py=b+.15+.7*hash(wrap(a,4),wrap(b,4),seed^0xa453);const d=Math.hypot(x-px,y-py);if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}
 return unit((d2-d1)*1.8);
}
export function generateProceduralSurface(raw){
 const spec=proceduralSpec(raw),size=8,{seed,depth,family,direction}=spec,height=[],roughness=[],normal=[],phase=hash(0,0,seed)*Math.PI*2;
 // Select a periodic integer lattice direction closest to the requested angle.
 const angle=direction*Math.PI/180,dir=[Math.cos(angle),Math.sin(angle)],lattice=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]].reduce((a,b)=>{const score=p=>(p[0]*dir[0]+p[1]*dir[1])/Math.hypot(...p);return score(b)>score(a)?b:a;});
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=(x+.5)/size,v=(y+.5)/size,n=value(u,v,3,3,seed),fine=value(u,v,7,7,seed^0x4f8c),cell=cells(u,v,seed),band=Math.sin((lattice[0]*u+lattice[1]*v)*Math.PI*6+phase),grain=.5+.5*band;
  let h=.5,r=.5;
  switch(family){
   case "brushed":h=.5+.18*band+.12*(fine-.5);r=.20+.22*grain+.08*fine;break;
   case "ceramic":h=.5+.22*(n-.5)+.10*(fine-.5);r=.12+.17*n+.08*fine;break;
   case "enamel":h=.5+.35*(n-.5)+.12*cell;r=.17+.23*(1-cell);break;
   case "leather":h=.24+.62*cell+.09*fine;r=.50+.30*(1-cell);break;
   case "rubber":h=.5+.22*(fine-.5)+.14*(cell-.5);r=.73+.22*fine;break;
   case "woven":{const wx=Math.cos(u*Math.PI*8+phase),wy=Math.cos(v*Math.PI*8+phase),over=((Math.floor(u*4)+Math.floor(v*4))%2===0)?wx:wy;h=.5+.25*over+.09*(fine-.5);r=.52+.25*(1-over)/2;break;}
  }
  height.push(unit(.5+(h-.5)*depth));roughness.push(byte(.5+(r-.5)*depth));
 }
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const at=(a,b)=>height[wrap(b,size)*size+wrap(a,size)],dx=(at(x+1,y)-at(x-1,y))*2.1,dy=(at(x,y+1)-at(x,y-1))*2.1,len=Math.hypot(dx,dy,1);
  normal.push(byte(.5-.5*dx/len),byte(.5+.5*dy/len),byte(.5+.5/len));
 }
 return {size,normal,roughness,height:height.map(byte),procedural:spec};
}
