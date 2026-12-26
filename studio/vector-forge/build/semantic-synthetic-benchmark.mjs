// Synthetic benchmark uses the existing SOI engine. This is not the private corpus runner.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
export const fixtureBytes=readFileSync(new URL("./semantic-synthetic-v1.json",import.meta.url));
export const fixtureSHA256=createHash("sha256").update(fixtureBytes).digest("hex");
export const engineSHA256=createHash("sha256").update(readFileSync(new URL("../transform-tools.mjs",import.meta.url))).digest("hex");
export const manifest=JSON.parse(fixtureBytes);
const key=(a,b)=>a<b?a+":"+b:b+":"+a;
const pairs=groups=>new Set(groups.flatMap(g=>g.flatMap((a,i)=>g.slice(i+1).map(b=>key(a,b)))));
const groupKey=g=>[...g].sort((a,b)=>a-b).join(",");
export function validatePartition(groups,universe){
 assert.ok(Array.isArray(groups)&&groups.every(g=>Array.isArray(g)&&g.length>0));
 assert.deepEqual(groups.flat().sort((a,b)=>a-b),[...universe].sort((a,b)=>a-b));
 return groups;
}
export function scorePartition(predicted,truth){
 const p=pairs(predicted),t=pairs(truth),tp=[...p].filter(x=>t.has(x)).length,fp=p.size-tp,fn=t.size-tp;
 return {tp,fp,fn};
}
export function metrics({tp,fp,fn}){
 return {tp,fp,fn,precision:tp+fp?tp/(tp+fp):null,recall:tp+fn?tp/(tp+fn):null,f1:2*tp+fp+fn?2*tp/(2*tp+fp+fn):null};
}
const project=(groups,universe)=>groups.map(g=>g.filter(x=>universe.has(x))).filter(g=>g.length);
export function evaluateCase(fixture,result,method){
 const universe=fixture.shapes.map((_,i)=>i),truth=validatePartition(fixture.truth,universe);
 const output=result.outputs[method],excluded=result.excluded.map(e=>Number(e.id.slice(3))),eligible=result.records.filter(r=>r.owner===null&&r.bounds.width>0&&r.bounds.height>0).map(r=>Number(r.id.slice(3)));
 const measured=result.records.map(r=>Number(r.id.slice(3)));
 validatePartition([...measured.map(x=>[x]),...excluded.map(x=>[x])],universe);
 assert.equal(output.eligibleCount,eligible.length);
 const proposed=output.proposals.map(g=>g.members.map(id=>Number(id.slice(3))));
 const assigned=new Set(proposed.flat()),allowed=new Set(eligible);
 assert.ok([...assigned].every(i=>allowed.has(i)));
 const predicted=validatePartition([...proposed,...universe.filter(i=>!assigned.has(i)).map(i=>[i])],universe);
 const truthSet=new Set(truth.map(groupKey)),predictedSet=new Set(proposed.map(groupKey)),predictedPairs=pairs(predicted),truthPairs=pairs(truth);
 for(const [a,b] of fixture.critical)assert.ok(!truthPairs.has(key(a,b)),"critical pairs must be different oracle objects");
 return {all:scorePartition(predicted,truth),supported:scorePartition(project(predicted,allowed),project(truth,allowed)),shapes:universe.length,measured:measured.length,eligible:eligible.length,excluded:excluded.length,protected:output.protectedCount,degenerate:output.degenerateCount,assigned:assigned.size,proposedGroups:proposed.length,truthGroups:truth.filter(g=>g.length>1).length,exactGroups:proposed.filter(g=>truthSet.has(groupKey(g))).length,criticalFalsePairs:fixture.critical.filter(([a,b])=>predictedPairs.has(key(a,b))).length,criticalPairs:fixture.critical.length,ambiguous:output.proposals.filter(g=>g.ambiguous).length,omittedGroups:output.omittedGroups,annotatedNestedSubtrees:(fixture.subtrees||[]).length,exactNestedMemberSets:(fixture.subtrees||[]).filter(g=>predictedSet.has(groupKey(g))).length,hierarchyEdges:null};
}
export function aggregate(rows){
 const sum=k=>rows.reduce((n,r)=>n+r[k],0),counts=k=>metrics(Object.fromEntries(["tp","fp","fn"].map(f=>[f,rows.reduce((n,r)=>n+r[k][f],0)])));
 return {cases:rows.length,all:counts("all"),supported:counts("supported"),...Object.fromEntries(["shapes","measured","eligible","excluded","protected","degenerate","assigned","proposedGroups","truthGroups","exactGroups","criticalFalsePairs","criticalPairs","ambiguous","omittedGroups","annotatedNestedSubtrees","exactNestedMemberSets"].map(k=>[k,sum(k)])),hierarchyEdges:null};
}
export function syntheticSVG(fixture){
 // Authored fixture data only. No external assets or user SVG accepted by this runner.
 const shapes=fixture.shapes.map(([type,x,y,w,h,fill="#aa4444",transform="",status=""],i)=>{
  const geometry=type==="line"?`x1="${x}" y1="${y}" x2="${x+w}" y2="${y+h}"`:status==="clipped-masked-filtered"?`x="${x}" y="${y}" width="${w}" height="${h}" clip-path="url(#clip)"`:`x="${x}" y="${y}" width="${w}" height="${h}"`;
  return `<${type} id="vf-${i}" ${geometry} fill="${fill}" ${transform?'transform="'+transform+'"':""} ${status==="hidden"?'display="none"':status==="generated"?'data-vf-owner="vf-0"':""}/>`;
 }).join("");
 return '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240" viewBox="-10 -10 100 100"><defs><clipPath id="clip"><rect x="0" y="0" width="100" height="100"/></clipPath></defs>'+shapes+'</svg>';
}
