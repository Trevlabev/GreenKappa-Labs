// Original bounded SVG cross-section approximation, not a PBR renderer.
// No shader code or upstream assets incorporated.
const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v));
const linear=x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;};
const srgb=x=>{x=clamp(x);return Math.round(255*(x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055));};
const rgb=c=>[1,3,5].map(i=>linear(parseInt(c.slice(i,i+2),16)));
const hex=c=>"#"+c.map(v=>srgb(v).toString(16).padStart(2,"0")).join("");
export function dielectricF0(ior){
 if(!Number.isFinite(ior)||ior<1||ior>3)throw Error("IOR must be within 1–3.");
 return ((ior-1)/(ior+1))**2;
}
export function fresnelApprox(f0,cosine){return clamp(f0)+(1-clamp(f0))*(1-clamp(cosine))**5;}
export function directionalWidth(roughness,anisotropy,angle){
 const r=clamp(roughness,.04,1),a=clamp(anisotropy,0,.9),t=angle*Math.PI/180;
 // A directional artistic width approximation, not anisotropic GGX BRDF integration.
 return clamp(r*Math.sqrt((1+a)**2*Math.cos(t)**2+(1-a*.8)**2*Math.sin(t)**2),.04,1);
}
export function roundedOpticalPaint(s){
 const o=s.optics,rig=s.rig,ior=o.ior??1.5,anisotropy=o.anisotropy??0;
 const angle=(s.lightAngle-s.orientation)*Math.PI/180,dx=Math.cos(angle)*50,dy=Math.sin(angle)*50;
 const axis=[50+dx,50+dy,50-dx,50-dy].map(x=>Number(x.toFixed(4))+"%");
 const base=rgb(s.color),alpha=1-s.translucency,amount=clamp(s.intensity*o.reflection),key=clamp(rig?.key??1,0,2),fill=clamp(rig?.fill??.35),rim=clamp(rig?.rim??.15);
 const elevation=(rig?.elevation??40)*Math.PI/180,lx=Math.cos(elevation),lz=Math.sin(elevation),hl=Math.hypot(lx,1+lz),hx=lx/hl,hz=(1+lz)/hl;
 const rough=directionalWidth(s.roughness,anisotropy,o.direction),width=Math.max(.015,rough*rough),w2=width*width;
 const f0=base.map(v=>(1-s.metallic)*dielectricF0(ior)+s.metallic*v);
 const environment=o.environment==="neon"?[[.47,.74,1],[1,.40,.74]]:o.environment==="horizon"?[[1,.85,.64],[.60,.69,.88]]:[[1,.97,.92],[.70,.79,.94]];
 const temp=clamp(((rig?.temperature??5600)-2500)/7500),warm=[1,.77+.23*temp,.55+.45*temp];
 if(amount===0||key===0&&rim===0)return {axis,stops:[{at:0,color:s.color,alpha:Number(alpha.toFixed(4))},{at:1,color:s.color,alpha:Number(alpha.toFixed(4))}]};
 // Sample a cylindrical normal field across a directional component bounding box.
 // GGX-shaped peak-normalized lobe, Schlick edge response, bounded artistic exposure.
 // Add exact peak coordinate to the regular grid, avoiding undersampling at low roughness.
 const positions=[...Array.from({length:33},(_,i)=>i/32),clamp((1-hx)/2)].sort((a,b)=>a-b).map(x=>Number(x.toFixed(5))).filter((x,i,a)=>!i||x>a[i-1]);
 const stops=positions.map(at=>{
  const nx=1-2*at,nz=Math.sqrt(Math.max(0,1-nx*nx)),nl=Math.max(0,nx*lx+nz*lz),nh=Math.max(0,nx*hx+nz*hz);
  const denom=Math.max(w2,1+(w2-1)*nh*nh),lobe=clamp((w2/denom)**2);
  const edge=(1-nz)**5,light=clamp(key*nl),shadow=1-light,env=environment[nx>=0?0:1];
  const color=base.map((v,i)=>{
   const fresnel=fresnelApprox(f0[i],nz),diffuse=v*(1-amount*s.relief*shadow*.60*(1-fill))*(1-.25*s.metallic*amount);
   const spec=amount*clamp(key)*lobe*(.30+.70*f0[i])*(.7+.3*light)*env[i]*warm[i];
   const reflect=amount*fresnel*(.12+.26*s.metallic)*env[i]*(.2+.8*light);
   const edgeLight=amount*(.35*o.edge+.30*rim)*edge*fresnel*env[i];
   return clamp(diffuse+spec+reflect+edgeLight);
  });
  const a=clamp(alpha+s.translucency*amount*(lobe*.35*clamp(key)+edge*o.edge*.45));
  return {at,color:hex(color),alpha:Number(a.toFixed(4))};
 });
 return {axis,stops};
}
