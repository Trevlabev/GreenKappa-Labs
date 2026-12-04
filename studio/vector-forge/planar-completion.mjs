// Artist-guided planar amodal geometry: four ordered supporting edge guides.
// No image inference, texture hallucination, network, or automatic application to master artwork.
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const round=n=>Number(n.toFixed(6));
export function completePlanarQuad(guides,width,height){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0||width>4096||height>4096||!Array.isArray(guides)||guides.length!==4)throw Error("Expected four edge guides and bounded artboard.");
 const valid=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>=0&&p[0]<=width&&p[1]>=0&&p[1]<=height;
 const lines=guides.map(g=>{if(!Array.isArray(g)||g.length!==2||!g.every(valid))throw Error("Invalid edge guide.");const v=sub(g[1],g[0]),len=Math.hypot(...v);if(len<4)throw Error("Edge guide is too short.");return {a:g[0],v:v.map(x=>x/len)};});
 const vertices=lines.map((l,i)=>{const prev=lines[(i+3)%4],den=cross(prev.v,l.v);if(Math.abs(den)<.08)throw Error("Adjacent guides are nearly parallel.");const t=cross(sub(l.a,prev.a),l.v)/den,p=prev.a.map((x,j)=>x+t*prev.v[j]);if(!valid(p))throw Error("Extrapolated corner leaves artboard.");return p.map(round);});
 const turns=vertices.map((p,i)=>cross(sub(vertices[(i+1)%4],p),sub(vertices[(i+2)%4],vertices[(i+1)%4])));
 if(turns.some(t=>Math.abs(t)<4)||!turns.every(t=>Math.sign(t)===Math.sign(turns[0])))throw Error("Guides must form a convex, nondegenerate quadrilateral in boundary order.");
 const area=Math.abs(vertices.reduce((sum,p,i)=>sum+cross(p,vertices[(i+1)%4]),0))/2;
 if(area<16||area>width*height*.95)throw Error("Quadrilateral outside area budget.");
 // Each guide must actually lie on its reconstructed finite edge, within rounding tolerance.
 for(let i=0;i<4;i++){const a=vertices[i],v=sub(vertices[(i+1)%4],a),den=v[0]**2+v[1]**2;for(const p of guides[i]){const q=sub(p,a),t=(q[0]*v[0]+q[1]*v[1])/den;if(t<-.02||t>1.02)throw Error("Guide extends outside reconstructed edge.");}}
 return {vertices,area,d:"M"+vertices.map(p=>p.join(" ")).join("L")+"Z"};
}
export function compareCompletion(truth,visible,candidate){
 if(!truth?.length||truth.length!==visible?.length||truth.length!==candidate?.length)throw Error("Mismatched completion masks.");
 let total=0,shown=0,hidden=0,hiddenRecovered=0,visibleRetained=0,intersection=0,union=0,falsePositive=0,candidateCount=0;
 for(let i=0;i<truth.length;i++){const a=!!truth[i],v=!!visible[i],b=!!candidate[i];if(v&&!a)throw Error("Visible mask is outside ground truth.");total+=+a;shown+=+v;hidden+=+(a&&!v);hiddenRecovered+=+(a&&!v&&b);visibleRetained+=+(v&&b);intersection+=+(a&&b);union+=+(a||b);falsePositive+=+(!a&&b);candidateCount+=+b;}
 return {total,shown,hidden,hiddenRecovered,hiddenRecall:hidden?hiddenRecovered/hidden:null,visibleRecall:shown?visibleRetained/shown:null,iou:union?intersection/union:0,falsePositive,candidateCount};
}

export function readPlanarGuides(text){
 if(typeof text!=="string"||text.length>1000)throw Error("Enter at most four coordinate lines.");
 const lines=text.trim().split(/\r?\n/).filter(l=>l.trim());
 if(lines.length>4)throw Error("Use four edge guides, one per line.");
 return lines.map(l=>{const fields=l.trim().split(/[\s,]+/);if(fields.length!==4||fields.some(v=>!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(v)))throw Error("Each line needs x1 y1 x2 y2 (percentages).");const n=fields.map(Number);if(n.some(v=>!Number.isFinite(v)||v<0||v>100))throw Error("Guide coordinates must be 0–100%.");return [[n[0],n[1]],[n[2],n[3]]];});
}
export function planarArtboardPath(guides,vb){
 if(!Array.isArray(vb)||vb.length!==4||!vb.every(Number.isFinite)||vb[2]<=0||vb[3]<=0||Math.max(...vb.map(Math.abs))>1e6)throw Error("Unsupported artboard bounds.");
 // Normalize to a 400-unit square so guide input is independent of artboard scale.
 const q=completePlanarQuad(guides.map(g=>g.map(p=>p.map(v=>v*4))),400,400);
 const vertices=q.vertices.map(([x,y])=>[round(vb[0]+x*vb[2]/400),round(vb[1]+y*vb[3]/400)]);
 return {vertices,d:"M"+vertices.map(p=>p.join(" ")).join("L")+"Z",area:q.area*vb[2]*vb[3]/160000};
}
