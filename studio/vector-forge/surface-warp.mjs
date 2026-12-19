// 3x3 piecewise-affine deformation lattice. Coordinates are in local artwork chart space.
export const WARP_GRID=3;
export const identityWarp=()=>Array.from({length:9},(_,i)=>[i%3/2,Math.floor(i/3)/2]);
export const WARP_TRIANGLES=Object.freeze([[0,1,3],[1,4,3],[1,2,4],[2,5,4],[3,4,6],[4,7,6],[4,5,7],[5,8,7]]);
export const WARP_EDGES=Object.freeze([[0,1],[1,2],[3,4],[4,5],[6,7],[7,8],[0,3],[3,6],[1,4],[4,7],[2,5],[5,8]]);
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const perimeter=[0,1,2,5,8,7,6,3];
function intersect(a,b,c,d){const x=cross(a,b,c),y=cross(a,b,d),z=cross(c,d,a),w=cross(c,d,b);if(x*y<0&&z*w<0)return true;const on=(a,b,p)=>Math.abs(cross(a,b,p))<1e-9&&[0,1].every(i=>p[i]>=Math.min(a[i],b[i])-1e-9&&p[i]<=Math.max(a[i],b[i])+1e-9);return on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b);}
export function validateWarp(grid){
 if(!Array.isArray(grid)||grid.length!==9||grid.some(p=>!Array.isArray(p)||p.length!==2||p.some(x=>!Number.isFinite(x)||x<-.35||x>1.35)))throw Error("Invalid warp control lattice");
 if(WARP_TRIANGLES.some(t=>cross(...t.map(i=>grid[i]))<.025))throw Error("Warp would fold or collapse artwork");
 for(let i=0;i<8;i++)for(let j=i+2;j<8;j++){if(i===0&&j===7)continue;if(intersect(grid[perimeter[i]],grid[perimeter[(i+1)%8]],grid[perimeter[j]],grid[perimeter[(j+1)%8]]))throw Error("Warp boundary would overlap");}
 return grid;
}
function moveWarpPointCandidate(grid,index,x,y){validateWarp(grid);if(!Number.isInteger(index)||index<0||index>=9||![x,y].every(Number.isFinite))throw Error("Invalid warp point");const target=[x,y].map(n=>Math.max(-.35,Math.min(1.35,n))),old=grid[index];for(let f=1;f>=1/128;f/=2){const next=grid.map(p=>p.slice());next[index]=old.map((n,i)=>n+(target[i]-n)*f);try{return validateWarp(next);}catch{}}return grid.map(p=>p.slice());}
export function relaxWarp(grid,amount=.5){validateWarp(grid);const base=identityWarp(),f=Math.max(0,Math.min(1,amount));let next=grid.map((p,i)=>p.map((v,j)=>v+(base[i][j]-v)*f));try{return validateWarp(next);}catch{return grid.map(p=>p.slice());}}
export function warpBounds(grid){const points=grid?validateWarp(grid):identityWarp();return [0,1].map(k=>[Math.min(...points.map(p=>p[k])),Math.max(...points.map(p=>p[k]))]);}
export function barycentric(a,b,c,x,y){const d=cross(a,b,c);if(Math.abs(d)<1e-12)return null;const u=cross([x,y],b,c)/d,v=cross(a,[x,y],c)/d,w=1-u-v;return Math.min(u,v,w)>=-1e-8?[u,v,w]:null;}
export function compileWarp(grid){if(!grid)return null;validateWarp(grid);const source=identityWarp();return WARP_TRIANGLES.map(ids=>({dst:ids.map(i=>grid[i]),src:ids.map(i=>source[i])}));}
function interpolate(tri,weights){return [0,1].map(k=>weights[0]*tri[0][k]+weights[1]*tri[1][k]+weights[2]*tri[2][k]);}
export function inverseWarp(compiled,x,y){if(!compiled)return x>=0&&x<=1&&y>=0&&y<=1?[x,y]:null;for(const t of compiled){const b=barycentric(...t.dst,x,y);if(b)return interpolate(t.src,b);}return null;}
export function forwardWarp(compiled,x,y){if(!compiled)return [x,y];for(const t of compiled){const b=barycentric(...t.src,x,y);if(b)return interpolate(t.dst,b);}return null;}
export function warpDistortion(grid){const g=grid?validateWarp(grid):identityWarp(),base=identityWarp();let min=Infinity,max=0;for(const t of WARP_TRIANGLES){const ratio=cross(...t.map(i=>g[i]))/cross(...t.map(i=>base[i]));min=Math.min(min,ratio);max=Math.max(max,ratio);}return {min,max};}
export function reorderTattoo(layers,id,direction){if(![-1,1].includes(direction))throw Error("Invalid layer direction");const i=layers.findIndex(p=>p.id===id),j=i+direction;if(i<0||j<0||j>=layers.length)return layers.slice();const next=layers.slice();[next[i],next[j]]=[next[j],next[i]];return next;}


// Initial registered operation. Caller authorizes placement and owns history.
export const WARP_OPERATION_REGISTRY=Object.freeze({
 "spatial.move-pin":Object.freeze({version:1,input:"warp-grid-3x3",target:"pin-index",parameters:Object.freeze({x:Object.freeze([-.35,1.35]),y:Object.freeze([-.35,1.35])}),preview:"candidate-grid",undo:"restore-source-grid",failure:"reject-invalid-or-protected; clamp-and-backtrack-valid-gesture"})
});
export function proposeWarpOperation(grid,operation,allowedPins){
 if(!operation||typeof operation!=="object"||Array.isArray(operation)||Object.keys(operation).length!==5||!["id","version","pin","x","y"].every(k=>Object.hasOwn(operation,k))||operation.id!=="spatial.move-pin"||operation.version!==1||!Number.isInteger(operation.pin)||operation.pin<0||operation.pin>=9||![operation.x,operation.y].every(Number.isFinite))throw Error("Invalid spatial.move-pin operation");
 if(!Array.isArray(allowedPins)||allowedPins.length>9||allowedPins.some(p=>!Number.isInteger(p)||p<0||p>=9)||!allowedPins.includes(operation.pin))throw Error("Protected warp pin");
 return moveWarpPointCandidate(grid,operation.pin,operation.x,operation.y);
}
export function moveWarpPoint(grid,index,x,y){return proposeWarpOperation(grid,{id:"spatial.move-pin",version:1,pin:index,x,y},[index]);}
