// Sequential layer-local pixel pickup. Each dab reads the previous composite
// before applying any of its writes. Touched cells only, no full-layer backing.
// Clone shares this native tile sampler but uses an immutable per-stroke source
// and exact fixed offset with source-over, never its own preview pixels.
export const SMUDGE_MAX_RADIUS=96;
export function createSparseCloneStroke(width,height,makeCanvas,{offsetX,offsetY,hardness=.85}={}){
 if(![offsetX,offsetY,hardness].every(Number.isFinite))throw Error("Choose a valid clone source.");
 return createSparseSmudgeStroke(width,height,makeCanvas,{clone:{sx:Math.round(offsetX),sy:Math.round(offsetY),hardness:Math.max(0,Math.min(.99,hardness))}});
}
export function createSparseSmudgeStroke(width,height,makeCanvas,{tileSize=256,clone=null}={}){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width*height>12_000_000||tileSize!==256)throw Error("Invalid "+(clone?"clone":"smudge")+" registration");
 const cells=new Map(),pending=[],last=new Map(),changed=new Set(),results=new Set();let budget=0,disposed=false;
 function cell(x,y){const col=Math.floor(x/tileSize),row=Math.floor(y/tileSize),key=col+" "+row;let t=cells.get(key);if(!t){const ox=col*tileSize,oy=row*tileSize;t={key,x:ox,y:oy,w:Math.min(tileSize,width-ox),h:Math.min(tileSize,height-oy),canvas:null,data:null};cells.set(key,t);}return t;}
 function addBox(x0,y0,x1,y1){for(let y=Math.max(0,Math.floor(y0/tileSize));y<=Math.min(Math.ceil(height/tileSize)-1,Math.floor(y1/tileSize));y++)for(let x=Math.max(0,Math.floor(x0/tileSize));x<=Math.min(Math.ceil(width/tileSize)-1,Math.floor(x1/tileSize));x++)cell(x*tileSize,y*tileSize);}
 function stamp(_image,d,_tilt=false,branch=0){
  if(disposed||![d.x,d.y,d.diameter,d.alpha].every(Number.isFinite))throw Error("Invalid "+(clone?"clone":"smudge")+" dab");
  const prev=last.get(branch);last.set(branch,d);if((!prev&&!clone)||d.alpha<=0)return;
  const radius=Math.max(1,d.diameter/2);if(radius>SMUDGE_MAX_RADIUS)throw Error((clone?"Clone":"Smudge")+" supports up to 192 native pixels per dab. Reduce brush size.");
  const dx=clone?clone.sx:Math.round(d.x-prev.x),dy=clone?clone.sy:Math.round(d.y-prev.y);if(!dx&&!dy)return;
  const shift=Math.hypot(dx,dy),scale=clone?1:Math.min(1,radius/shift),sx=Math.round(dx*scale),sy=Math.round(dy*scale);
  const x0=Math.max(0,Math.floor(d.x-radius)),x1=Math.min(width-1,Math.ceil(d.x+radius)),y0=Math.max(0,Math.floor(d.y-radius)),y1=Math.min(height-1,Math.ceil(d.y+radius));if(x1<x0||y1<y0)return;
  budget+=(x1-x0+1)*(y1-y0+1);if(budget>12_000_000)throw Error((clone?"Clone":"Smudge")+" stroke work budget reached. Lift the pen and use a shorter stroke.");
  addBox(x0,y0,x1,y1);addBox(x0-sx,y0-sy,x1-sx,y1-sy);pending.push({d,radius,sx,sy,x0,x1,y0,y1});
 }
 const zero=[0,0,0,0];
 function composeInternal(source,opacity,alphaLock,selection){
  const ensure=t=>{if(!t.canvas){t.canvas=makeCanvas(t.w,t.h);const c=t.canvas.getContext("2d",{willReadFrequently:true});source(c,t);t.data=c.getImageData(0,0,t.w,t.h);if(clone)t.original=new Uint8ClampedArray(t.data.data);}return t;};
  function at(x,y){if(x<0||y<0||x>=width||y>=height)return null;const t=ensure(cell(x,y));return [t,((y-t.y)*t.w+x-t.x)*4];}
  for(const {d,radius,sx,sy,x0,x1,y0,y1} of pending){
   // Pixels are accumulated before application, avoiding scan direction feedback.
   const writes=[];
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const dist=Math.hypot(x+.5-d.x,y+.5-d.y)/radius;if(dist>=1)continue;
    const weight=clone?Math.max(0,Math.min(1,(1-dist)/(1-clone.hardness))):1-dist*dist;
    const f=Math.min(1,Math.max(0,d.alpha*opacity*weight*(selection?selection[y*width+x]/255:1)));if(f<=0)continue;
    if(!clone&&selection&&x-sx>=0&&x-sx<width&&y-sy>=0&&y-sy<height&&!selection[(y-sy)*width+x-sx])continue;
    const [t,j]=at(x,y),p=at(x-sx,y-sy),old=t.data.data,src=p?(clone?p[0].original:p[0].data.data):zero,k=p?p[1]:0,a=old[j+3]/255,b=src[k+3]/255;
    if(alphaLock&&(!a||!b))continue;
    if(clone&&!b)continue;
    const coverage=clone?b*f:f;
    const outA=alphaLock?a:clone?coverage+a*(1-coverage):a*(1-f)+b*f;
    const rgb=[0,1,2].map(i=>alphaLock?old[j+i]*(1-coverage)+src[k+i]*coverage:outA?(old[j+i]*a*(1-coverage)+src[k+i]*b*f)/outA:0);
    const rgba=Uint8ClampedArray.from([...rgb,outA*255]);if(rgba.some((v,i)=>v!==old[j+i]))writes.push([t,j,rgba]);
   }
   for(const [t,j,rgba] of writes){t.data.data.set(rgba,j);changed.add(t.key);results.add(t.key);}
  }
  pending.length=0;const updates=[];for(const key of changed){const t=cells.get(key);t.canvas.getContext("2d").putImageData(t.data,0,0);updates.push(t);}changed.clear();return updates;
 }
 function composeTiled(originals,opacity=1,_erase=false,alphaLock=false,selection=null){return composeInternal((ctx,t)=>{const im=originals.get(t.key);if(im)ctx.drawImage(im,0,0,t.w,t.h);},opacity,alphaLock,selection);}
 function compose(ctx,original,opacity=1,_erase=false,alphaLock=false,selection=null){const updates=composeInternal((c,t)=>c.drawImage(original,t.x,t.y,t.w,t.h,0,0,t.w,t.h),opacity,alphaLock,selection);for(const t of updates){ctx.clearRect(t.x,t.y,t.w,t.h);ctx.drawImage(t.canvas,t.x,t.y);}}
 function dispose(){disposed=true;pending.length=0;last.clear();for(const t of cells.values())if(t.canvas)t.canvas.width=t.canvas.height=1;cells.clear();changed.clear();results.clear();}
 return {stamp,compose,composeTiled,dispose,touchedTiles:()=>[...cells.values()],tileResults:()=>[...results].map(k=>cells.get(k))};
}
