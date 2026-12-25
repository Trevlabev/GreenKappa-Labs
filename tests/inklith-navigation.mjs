import assert from 'node:assert/strict';
import fs from 'node:fs';
const routes={
 inklith:'https://inklith.ink/',
 'inklith-lite':'https://inklith.ink/#inklith-lite',
 'inklith-motion':'https://inklith.ink/#artwork-studies'
};
const registry=JSON.parse(fs.readFileSync('data/products.json','utf8'));
for(const [id,route] of Object.entries(routes)){
 const product=registry.products.find(p=>p.id===id);
 assert.equal(product.route,route,id);
 assert.equal(product.actionUrl,id==='inklith-lite'?'https://vector-forge-private.grenkappa459.workers.dev/':route,id);
}
const graph=JSON.parse(fs.readFileSync('data/connections.json','utf8'));
const graphHtml=fs.readFileSync('discover/connections/index.html','utf8');
assert.deepEqual(JSON.parse(graphHtml.match(/<script type="application\/json" id="studio-map-data">([\s\S]*?)<\/script>/)[1]),graph);
assert.equal(graph.nodes.find(n=>n.id==='inklith-lite').route,routes['inklith-lite']);
const changedPages=["index.html","tools/index.html","work/index.html","work/inklith/index.html","discover/index.html","discover/connections/index.html","journal/local-knowledge-before-live-ai/index.html","journal/a-portfolio-not-an-inventory/index.html","journal/release-evidence-not-release-claims/index.html","media/motion/index.html","media/trailers/index.html","studio/index.html","tools/kappa-motion/overview/index.html"];
let links=0;
for(const path of changedPages){
 const markup=fs.readFileSync(path,'utf8');
 assert.ok(!/href=["'](?:https:\/\/greenkappalabs\.art)?\/?tools\/inklith\//i.test(markup),path);
 for(const m of markup.matchAll(/href="(https:\/\/inklith\.ink\/[^"]*)"/g)){
  assert.ok(['https://inklith.ink/','https://inklith.ink/#inklith-lite','https://inklith.ink/#family','https://inklith.ink/#gx-inklith','https://inklith.ink/#artwork-studies'].includes(m[1]),path+' '+m[1]);links++;
 }
}
assert.ok(links>=40);
assert.equal(registry.products.find(p=>p.id==='inklith-lite').editorial.release,'0.113.0');
console.log('PASS: '+links+' canonical INKLITH navigation links, public registry, map snapshot and private launch preservation.');
