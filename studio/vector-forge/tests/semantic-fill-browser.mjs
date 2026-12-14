import assert from "node:assert/strict";
export async function verifySemanticFill(page){
 const result=await page.evaluate(async()=>{
  const {measureSemanticSources,analyzeSemanticNeighborhood,analyzeSemanticCandidate,measureSemanticFillEvidence}=await import("./transform-tools.mjs");
  const {shapePath}=await import("./precision-geometry.mjs");
  // Same-envelope disjoint triangles, transformed nested rectangles, unsupported gradient and clipped source.
  const markup='<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><defs><linearGradient id="gradient"><stop stop-color="#ffffff"/></linearGradient><clipPath id="clip"><rect width="100" height="100"/></clipPath></defs><path id="vf-a" d="M0 0H16L0 16Z" fill="#aa4444"/><path id="vf-b" d="M16 16H1L16 1Z" fill="#aa4444"/><g transform="translate(80 20) rotate(90)"><rect id="vf-c" width="16" height="16" fill="#aa4444"/><rect id="vf-d" x="4" y="4" width="8" height="8" fill="#aa4444"/></g><rect id="vf-e" width="16" height="16" fill="url(#gradient)"/><rect id="vf-f" width="16" height="16" clip-path="url(#clip)" fill="#aa4444"/><g transform="translate(40 40)" fill-rule="evenodd"><path id="vf-hole" d="M0 0H16V16H0Z M4 4H12V12H4Z" fill="#aa4444"/><rect id="vf-inside-hole" x="5" y="5" width="6" height="6" fill="#aa4444"/><path id="vf-open" d="M0 0L3 3L6 0" fill="#aa4444"/></g></svg>';
  const host=document.createElementNS("http://www.w3.org/2000/svg","svg");host.setAttribute("width","1");host.setAttribute("height","1");host.style.cssText="position:fixed;left:-10000px;top:-10000px;visibility:hidden;pointer-events:none";
  const source=document.importNode(new DOMParser().parseFromString(markup,"image/svg+xml").documentElement,true);host.append(source);document.body.append(host);
  try{
   const before=source.outerHTML,els=[...source.querySelectorAll('[id^="vf-"]')],measured=measureSemanticSources(source,els);
   const inspect=id=>measureSemanticFillEvidence(source,els,analyzeSemanticNeighborhood(measured.records,id),shapePath);
   const first=inspect("vf-a"),second=inspect("vf-c"),hole=inspect("vf-hole");
   const scoped=analyzeSemanticCandidate(measured.records,["vf-a","vf-b"],"vf-a"),scopedFill=measureSemanticFillEvidence(source,els.filter(el=>["vf-a","vf-b"].includes(el.id)),scoped,shapePath);
   const unsupportedScope=analyzeSemanticCandidate(measured.records,["vf-a","vf-e"],"vf-e"),unsupportedFill=measureSemanticFillEvidence(source,els.filter(el=>["vf-a","vf-e"].includes(el.id)),unsupportedScope,shapePath);
   return {first,second,hole,scoped,scopedFill,unsupportedFill,excluded:measured.excluded,unchanged:source.outerHTML===before};
  }finally{host.remove();}
 });
 assert.equal(result.unchanged,true);
 assert.equal(result.scoped.sourceCount,2);assert.deepEqual(result.scoped.neighbors.map(n=>n.id),["vf-b"]);assert.equal(result.scopedFill.length,1);assert.equal(result.scopedFill[0].anchor.shared,0);assert.equal(result.scopedFill[0].neighbor.shared,0);assert.match(result.unsupportedFill[0].reason,/anchor: non-solid/);
 assert.deepEqual(result.excluded,[{id:"vf-f",reason:"clipped-masked-filtered"}]);
 const disjoint=result.first.find(x=>x.id==="vf-b");assert.ok(disjoint.anchor.inside>0&&disjoint.neighbor.inside>0);
 assert.equal(disjoint.anchor.shared,0);assert.equal(disjoint.neighbor.shared,0);
 assert.ok(Number.isFinite(disjoint.boundary.distance));assert.ok(disjoint.boundary.comparisons<=4096);
 const nested=result.second.find(x=>x.id==="vf-d");assert.equal(nested.anchor.coverage,.25);assert.equal(nested.neighbor.coverage,1);assert.ok(Math.abs(nested.boundary.distance-4)<.02);
 assert.match(result.first.find(x=>x.id==="vf-e").reason,/non-solid/);
 const hole=result.hole.find(x=>x.id==="vf-inside-hole");assert.equal(hole.anchor.shared,0);assert.equal(hole.neighbor.shared,0);assert.ok(hole.boundary.distance>0&&hole.boundary.distance<1.5);assert.ok(hole.boundary.anchor.edgeCount>hole.boundary.anchor.samples);
 assert.match(result.hole.find(x=>x.id==="vf-open").reason,/unsupported-source-path/);
 console.log("CI-03A transformed source-fill evidence: disjoint contours, directional containment, unsupported fills and clipped exclusion; SVG unchanged.");
 console.log("CI-03B bounded occupancy edge separation: transformed nesting, compound hole, retained samples and unchanged source verified.");
}
