import assert from "node:assert/strict";

// Actual application import / duplicate / history / persistence. Original synthetic artwork.
export async function verifyIndependentCopy(page){
 const fixture='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 100"><defs><linearGradient id="base"><stop offset="0" stop-color="#ff0000"/><stop offset="1" stop-color="#0000ff"/></linearGradient><linearGradient id="gradient" href="#base"/><mask id="mask" maskUnits="userSpaceOnUse" x="0" y="0" width="120" height="100"><rect id="mask-child" width="100" height="90" fill="#ffffff"/></mask><clipPath id="clip"><rect id="clip-child" width="80" height="80"/></clipPath></defs><rect data-vf-label="Copy fixture" x="0" y="0" width="80" height="80" fill="url(#gradient)" mask="url(#mask)" clip-path="url(#clip)"/><rect data-vf-label="Brush / Copy fixture" x="15" y="10" width="80" height="80" fill="url(#gradient)" mask="url(#mask)" clip-path="url(#clip)"/><rect data-vf-label="Unrelated fixture" x="95" y="5" width="20" height="20" fill="url(#gradient)"/></svg>';
 page.once("dialog",d=>d.accept());
 await page.locator("#import-svg").setInputFiles({name:"independent-copy.svg",mimeType:"image/svg+xml",buffer:Buffer.from(fixture)});
 const byLabel=name=>page.locator('#stage svg [data-vf-label="'+name+'"]');
 await byLabel("Copy fixture").waitFor({state:"attached"});
 const snapshot=()=>page.locator("#stage svg").evaluate(svg=>{
  const get=id=>[...svg.querySelectorAll("[id]")].find(el=>el.id===id);
  const info=el=>{const attrs=Object.fromEntries(["fill","mask","clip-path","transform","x","y","width","height"].map(k=>[k,el.getAttribute(k)]));const refs={};for(const k of ["fill","mask","clip-path"]){const id=attrs[k]?.match(/^url\(#([^)]+)\)$/)?.[1],dep=id&&get(id);if(dep)refs[k]={id,childIds:[...dep.querySelectorAll("[id]")].map(n=>n.id),href:dep.getAttribute("href"),xml:new XMLSerializer().serializeToString(dep)};}return {id:el.id,attrs,refs};};
  const shapes=[...svg.children].filter(el=>el.hasAttribute("data-vf-label"));
  return {ids:[...svg.querySelectorAll("[id]")].map(n=>n.id),order:shapes.map(el=>el.id),items:Object.fromEntries(shapes.map(el=>[el.getAttribute("data-vf-label"),info(el)]))};
 });
 const baseline=await snapshot(),originalNames=["Copy fixture","Brush / Copy fixture","Unrelated fixture"];
 for(const name of originalNames.slice(0,2)){
  const before=await snapshot(),original=before.items[name];assert.ok(original);
  await page.evaluate(id=>{const r=document.getElementById("regions");r.value=id;r.dispatchEvent(new Event("change",{bubbles:true}));document.getElementById("duplicate").click();},original.id);
  await byLabel(name+" copy").waitFor({state:"attached"});
  const after=await snapshot(),copy=after.items[name+" copy"];
  assert.notEqual(copy.id,original.id);assert.equal(after.ids.length,new Set(after.ids).size,"all source and definition IDs remain unique");
  assert.equal(after.order.indexOf(copy.id),after.order.indexOf(original.id)+1,"copy is the adjacent paint sibling");
  for(const k of ["fill","mask","clip-path"]){assert.ok(copy.refs[k]);assert.notEqual(copy.refs[k].id,original.refs[k].id,k+" copied independently");assert.ok(copy.refs[k].childIds.every(id=>!original.refs[k].childIds.includes(id)));}
  assert.notEqual(copy.refs.fill.href,original.refs.fill.href,"transitive gradient base is independent");assert.ok(after.ids.includes(copy.refs.fill.href.slice(1)));
  for(const old of originalNames)assert.deepEqual(after.items[old],baseline.items[old],"original resource and geometry preserved: "+old);
  await page.evaluate(()=>document.getElementById("undo").click());
  assert.equal(await byLabel(name+" copy").count(),0);assert.deepEqual(await snapshot(),before,"one undo removes the complete copy and cloned definitions");
  await page.evaluate(()=>document.getElementById("redo").click());
  assert.deepEqual(await snapshot(),after,"redo restores exact copied IDs and references");
 }
 const saved=await snapshot();
 await page.locator("#save-state").filter({hasText:"Unified local draft saved"}).waitFor({state:"attached"});
 await page.reload();await byLabel("Brush / Copy fixture copy").waitFor({state:"attached"});
 assert.deepEqual(await snapshot(),saved,"save/reopen retains both independent resource graphs");
 console.log("CI-01B independent component copy: gradient chain, clip, nested mask IDs, original geometry, undo/redo and local reopen verified.");
}
