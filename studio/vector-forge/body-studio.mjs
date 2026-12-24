// Procedural body-part meshes; approximate anatomical templates, not scans.
export const BODY_PARTS={
 forearm:{label:"Forearm",length:26,circ:26,profile:[[0,.62,.49],[.08,.66,.52],[.24,.82,.68],[.54,1,.83],[.8,.94,.85],[1,.78,.74]]},
 upperarm:{label:"Upper arm",length:30,circ:34,profile:[[0,.65,.62],[.14,.79,.71],[.42,1,.87],[.72,1.03,.95],[.9,.94,.9],[1,.77,.75]]},
 calf:{label:"Calf",length:36,circ:37,profile:[[0,.48,.46],[.13,.52,.49],[.37,.86,.75],[.63,1.08,.93],[.82,.9,.84],[1,.73,.68]]},
 thigh:{label:"Thigh",length:43,circ:56,profile:[[0,.66,.60],[.18,.78,.7],[.48,.94,.85],[.78,1.05,.96],[1,1.08,1.0]]},
 fullarm:{label:"Full arm",length:56,circ:30,profile:[[0,.49,.45],[.08,.52,.47],[.25,.78,.66],[.42,.83,.77],[.49,.73,.72],[.57,.83,.76],[.74,1.03,.89],[.9,1.06,.94],[1,.91,.83]]},
 fullleg:{label:"Full leg",length:82,circ:46,profile:[[0,.43,.4],[.1,.46,.43],[.25,.83,.71],[.42,.72,.67],[.5,.72,.73],[.62,.88,.82],[.8,1.08,.99],[1,1.18,1.07]]},
 torso:{label:"Torso",length:48,circ:90,profile:[[0,.84,.55],[.17,.76,.50],[.4,.7,.48],[.65,.93,.61],[.84,1.06,.63],[1,.86,.53]]}
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function bodyMesh(part,length,circ,segments=64,rings=64){
 const p=BODY_PARTS[part];if(!Object.hasOwn(BODY_PARTS,part)||!p||!Number.isFinite(length)||!Number.isFinite(circ)||length<5||length>100||circ<5||circ>180||!Number.isInteger(segments)||segments<8||segments>128||!Number.isInteger(rings)||rings<8||rings>128)throw Error("Invalid body template dimensions.");
 const positions=[],uv=[],indices=[],radius=circ/(2*Math.PI);
 function profile(v){let i=p.profile.findIndex(q=>q[0]>=v);if(i<=0)return p.profile[0].slice(1);const a=p.profile[i-1],b=p.profile[i],t=(v-a[0])/(b[0]-a[0]);return [a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];}
 // Normalize reference elliptical cross-section to circumference at mid-length.
 const [a,b]=profile(.5),per=Math.PI*(3*(a+b)-Math.sqrt((3*a+b)*(a+3*b))),factor=2*Math.PI/per;
 for(let j=0;j<=rings;j++){const v=j/rings,[rx,rz]=profile(v);for(let i=0;i<=segments;i++){const u=i/segments,angle=(u-.5)*2*Math.PI,cap=j===0||j===rings?.001:1;positions.push(Math.sin(angle)*rx*radius*factor*cap,(v-.5)*length,Math.cos(angle)*rz*radius*factor*cap);uv.push(u,v);}}
 for(let j=0;j<rings;j++)for(let i=0;i<segments;i++){const a=j*(segments+1)+i,b=a+segments+1;indices.push(a,a+1,b,b,a+1,b+1);}
 return {positions:new Float32Array(positions),uv:new Float32Array(uv),indices:new Uint16Array(indices),extent:Math.max(length,circ/Math.PI*2)};
}
export function placementUV(widthCm,heightCm,length,circ){
 if(![widthCm,heightCm,length,circ].every(v=>Number.isFinite(v)&&v>0))throw Error("Invalid placement size.");
 return [widthCm/circ,heightCm/length];
}

// Area-weighted normals welded across native UV duplicates, preserving anatomical continuity.
export function smoothBodyNormals(mesh){
 const p=mesh.positions,idx=mesh.indices,ids=[],map=new Map(),sums=[];
 for(let i=0;i<p.length;i+=3){const key=[p[i],p[i+1],p[i+2]].map(v=>Math.round(v*1e5)).join(",");if(!map.has(key)){map.set(key,sums.length);sums.push([0,0,0]);}ids.push(map.get(key));}
 for(let i=0;i<idx.length;i+=3){const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3,ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2],n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx];for(let j=0;j<3;j++){const q=sums[ids[idx[i+j]]];for(let k=0;k<3;k++)q[k]+=n[k];}}
 const out=new Float32Array(p.length);for(let i=0;i<ids.length;i++){const n=sums[ids[i]],d=Math.hypot(...n);out.set(d>1e-12?n.map(v=>v/d):[0,0,1],i*3);}return out;
}
// Explicit digital presentation controls only. These do not measure tattoo
// pigment, healing, skin optics, or physical ink retention.
export function bodyAppearanceProfile(input){
 if(!input||typeof input!=="object"||Object.keys(input).length!==4||!/^#[0-9a-f]{6}$/i.test(input.skin||"")||![input.coverage,input.saturation,input.brightness].every(Number.isFinite)||input.coverage<0||input.coverage>100||input.saturation<0||input.saturation>100||input.brightness<65||input.brightness>135)throw Error("Choose a valid display skin color, coverage, saturation and brightness.");
 return {skin:input.skin.toLowerCase(),coverage:input.coverage,saturation:input.saturation,brightness:input.brightness};
}
export function bodyAppearanceOptions(input){
 const p=bodyAppearanceProfile(input);return {skin:[1,3,5].map(i=>parseInt(p.skin.slice(i,i+2),16)/255),opacity:p.coverage/100,inkSaturation:p.saturation/100,inkBrightness:p.brightness/100};
}

export function createBodyViewer(canvas){
 const gl=canvas.getContext("webgl",{alpha:false,antialias:true,preserveDrawingBuffer:true});if(!gl)throw Error("WebGL is unavailable on this browser/device.");
 const vs="attribute vec3 p;attribute vec3 normal;attribute vec2 uv;uniform vec2 camera;uniform vec2 scale;uniform vec2 pan;uniform float depthScale;varying vec2 texUV;varying vec3 nView;vec3 rotateView(vec3 v){float a=camera.x,b=camera.y;vec3 q=vec3(cos(a)*v.x+sin(a)*v.z,v.y,-sin(a)*v.x+cos(a)*v.z);return vec3(q.x,cos(b)*q.y-sin(b)*q.z,sin(b)*q.y+cos(b)*q.z);}void main(){vec3 q=rotateView(p);nView=rotateView(normal);texUV=uv;gl_Position=vec4(q.x*scale.x+pan.x,q.y*scale.y+pan.y,-q.z*depthScale,1.);}";
 const precision=gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT)?.precision>0?"highp":"mediump";
 const fs="precision "+precision+" float;varying vec2 texUV;varying vec3 nView;uniform sampler2D art;uniform vec3 skin;uniform vec2 center;uniform vec2 size;uniform vec2 aspect;uniform float rotation;uniform float opacity;uniform float inkSaturation;uniform float inkBrightness;uniform float hasArt;uniform float atlas;uniform float material;uniform float detail;float hash(vec2 p){vec2 f=fract(p*vec2(.1031,.11369));f+=dot(f,f.yx+19.19);return fract((f.x+f.y)*f.x);}void main(){vec2 d=vec2(fract(texUV.x-center.x+.5)-.5,texUV.y-center.y)*aspect;float c=cos(rotation),s=sin(rotation);d=vec2(c*d.x+s*d.y,-s*d.x+c*d.y);vec2 q=d/(size*aspect)+.5;vec4 ink=texture2D(art,clamp(vec2(q.x,1.-q.y),0.,1.));float inside=step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.);if(atlas>.5){ink=texture2D(art,vec2(texUV.x,1.-texUV.y));inside=1.;}vec3 n=normalize(nView);if(n.z<0.)n=-n;vec3 key=normalize(vec3(-.55,.7,1.));vec3 fill=normalize(vec3(.85,-.25,.65));vec3 rim=normalize(vec3(.65,.65,-.35));float lam=max(0.,dot(n,key)),fil=max(0.,dot(n,fill)),rimLight=pow(1.-max(0.,n.z),2.)*max(0.,dot(n,rim));float spec=pow(max(0.,dot(n,normalize(key+vec3(0.,0.,1.)))),mix(22.,40.,material));float grain=hash(floor(texUV*1800.))-.5;float broad=sin(texUV.x*62.+sin(texUV.y*53.))*sin(texUV.y*77.);vec3 base=mix(skin,vec3(.67,.65,.62),material);base+=detail*(1.-material)*(grain*.022+broad*.012)*vec3(1.,.55,.4);float coverage=ink.a*inside*opacity*hasArt;vec3 pigment=ink.a>.00001?ink.rgb/ink.a:vec3(0.);vec3 inkColor=clamp(mix(vec3(dot(pigment,vec3(.2126,.7152,.0722))),pigment,inkSaturation)*inkBrightness,0.,1.);vec3 color=mix(base,inkColor,coverage);float light=.35+.49*lam+.19*fil+.13*rimLight;vec3 lit=color*light+vec3(.10,.085,.07)*spec*(1.-coverage*.55)*(1.-material*.55);gl_FragColor=vec4(clamp(lit,0.,1.),1.);}";
 function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const msg=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(msg||"Shader compilation failed.");}return s;}
 const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error("Body renderer could not link.");
 gl.useProgram(program);const pb=gl.createBuffer(),nb=gl.createBuffer(),ub=gl.createBuffer(),ib=gl.createBuffer(),tex=gl.createTexture();let count=0,extent=1,hasArt=false,meshKey="",lastReference=null;
 const loc=n=>gl.getUniformLocation(program,n),aLoc=n=>gl.getAttribLocation(program,n);
 gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
 gl.enable(gl.DEPTH_TEST);gl.clearColor(.105,.105,.125,1);
 return {setArtwork(source){gl.bindTexture(gl.TEXTURE_2D,tex);if(source){gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);const w=source.naturalWidth||source.width,h=source.naturalHeight||source.height,pot=n=>Number.isInteger(n)&&n>0&&(n&(n-1))===0;if(pot(w)&&pot(h)){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);}else gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);hasArt=true;}else{gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));hasArt=false;}},
 draw(o){if(gl.isContextLost())throw Error("3D context lost; reopen studio.");const key=o.referenceMesh?"reference:"+(o.referenceMesh.region||"reference")+":"+o.referenceMesh.vertices+":"+o.referenceMesh.faces:[o.part,o.length,o.circ].join("/");if(key!==meshKey||lastReference!==(o.referenceMesh||null)){const m=o.referenceMesh||bodyMesh(o.part,o.length,o.circ);extent=m.extent;count=m.indices.length;
 gl.bindBuffer(gl.ARRAY_BUFFER,pb);gl.bufferData(gl.ARRAY_BUFFER,m.positions,gl.STATIC_DRAW);gl.enableVertexAttribArray(aLoc("p"));gl.vertexAttribPointer(aLoc("p"),3,gl.FLOAT,false,0,0);
 gl.bindBuffer(gl.ARRAY_BUFFER,nb);gl.bufferData(gl.ARRAY_BUFFER,smoothBodyNormals(m),gl.STATIC_DRAW);gl.enableVertexAttribArray(aLoc("normal"));gl.vertexAttribPointer(aLoc("normal"),3,gl.FLOAT,false,0,0);
 gl.bindBuffer(gl.ARRAY_BUFFER,ub);gl.bufferData(gl.ARRAY_BUFFER,m.uv,gl.STATIC_DRAW);gl.enableVertexAttribArray(aLoc("uv"));gl.vertexAttribPointer(aLoc("uv"),2,gl.FLOAT,false,0,0);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.indices,gl.STATIC_DRAW);meshKey=key;lastReference=o.referenceMesh||null;}
 const aspect=canvas.width/canvas.height,scale=1.7*(o.zoom??1)/extent,uv=placementUV(o.width,o.height,o.length,o.circ),rad=Math.PI/180;
 gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.uniform2f(loc("camera"),o.yaw*rad,o.pitch*rad);gl.uniform2f(loc("scale"),scale/Math.max(1,aspect),scale*Math.min(1,aspect));gl.uniform2f(loc("pan"),o.panX??0,o.panY??0);gl.uniform1f(loc("depthScale"),.85/(o.referenceMesh?.depthExtent??extent));gl.uniform1f(loc("material"),o.material==="clay"?1:0);gl.uniform1f(loc("detail"),o.detail??0);gl.uniform3f(loc("skin"),...o.skin);gl.uniform2f(loc("center"),o.around/360+.5,o.vertical/100);gl.uniform2f(loc("size"),...uv);gl.uniform2f(loc("aspect"),o.circ,o.length);gl.uniform1f(loc("rotation"),o.rotation*rad);gl.uniform1f(loc("opacity"),clamp(o.opacity,0,1));gl.uniform1f(loc("inkSaturation"),clamp(o.inkSaturation??1,0,1));gl.uniform1f(loc("inkBrightness"),clamp(o.inkBrightness??1,.65,1.35));gl.uniform1f(loc("hasArt"),hasArt?1:0);gl.uniform1f(loc("atlas"),o.atlas?1:0);gl.uniform1i(loc("art"),0);gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);}
 };
}

// UV layout coordinates: circumferential center in degrees, vertical center from bottom in percent.
export function placementBounds(p,length,circ){
 const fields=[p.width,p.aspect,p.around,p.vertical,p.rotation,p.opacity,length,circ];if(!fields.every(Number.isFinite)||p.width<.5||p.width>180||p.aspect<.001||p.aspect>1000||p.around< -180||p.around>180||p.vertical<0||p.vertical>100||Math.abs(p.rotation)>180||p.opacity<0||p.opacity>1||length<5||length>100||circ<5||circ>180)throw Error("Invalid placement dimensions.");
 const height=p.width/p.aspect;if(height>1000)throw Error("Artwork aspect ratio too extreme.");
 const a=p.rotation*Math.PI/180,w=Math.abs(Math.cos(a))*p.width+Math.abs(Math.sin(a))*height,h=Math.abs(Math.sin(a))*p.width+Math.abs(Math.cos(a))*height;
 return {u:p.around/360+.5,v:1-p.vertical/100,w:p.width/circ,h:height/length,rotatedWidth:w/circ,rotatedHeight:h/length,clipped:h/length/2>Math.min(p.vertical/100,1-p.vertical/100),wraps:w>circ};
}
export function drawPlacementAtlas(canvas,placements,length,circ){
 if(placements.length>12)throw Error("Maximum 12 placements.");
 const ctx=canvas.getContext("2d");if(!ctx)throw Error("Texture atlas unavailable.");
 const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);
 for(const p of placements){if(p.visible===false)continue;const b=placementBounds(p,length,circ);
  // Width and height expressed in nominal centimetres. Draw in a physical coordinate system.
  // Reject very large circumferential extents rather than repeat the same image around the seam.
  if(b.wraps)continue;
  ctx.save();ctx.scale(w/circ,h/length);ctx.globalAlpha=p.opacity;
  for(const wrap of [-1,0,1]){ctx.save();ctx.translate((b.u+wrap)*circ,b.v*length);ctx.rotate(-p.rotation*Math.PI/180);ctx.drawImage(p.image,-p.width/2,-p.width/p.aspect/2,p.width,p.width/p.aspect);ctx.restore();}
  ctx.restore();
 }
}
export function validateLayout(data){
 if(!data||data.format!=="inklith.body-layout"||data.version!==1||!Object.hasOwn(BODY_PARTS,data.part)||!/^#[a-f0-9]{6}$/i.test(data.skin||"")||!Number.isFinite(data.length)||data.length<5||data.length>100||!Number.isFinite(data.circ)||data.circ<5||data.circ>180||!Array.isArray(data.placements)||data.placements.length>12)throw Error("Unsupported or invalid body layout.");
 const ids=new Set();let bytes=0;
 for(const p of data.placements){if(!p||typeof p.id!=="string"||p.id.length>100||ids.has(p.id)||typeof p.name!=="string"||p.name.length>100||typeof p.visible!=="boolean"||typeof p.image!=="string"||!/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(p.image)||p.image.length>2500000)throw Error("Invalid placement asset.");ids.add(p.id);bytes+=p.image.length;placementBounds(p,data.length,data.circ);}
 if(bytes>16000000)throw Error("Layout exceeds asset size budget.");return data;
}
