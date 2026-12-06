import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const read=p=>fs.readFileSync(p,'utf8'),r=JSON.parse(read('data/products.json')),g=JSON.parse(read('data/connections.json')),ids=new Set(g.nodes.map(n=>n.id)),themes=new Set(g.themes.map(t=>t.id));
assert.equal(ids.size,g.nodes.length);assert.equal(themes.size,g.themes.length);
for(const n of g.nodes){const p=r.products.find(p=>p.id===n.id);assert.ok(p&&p.visibility==='listed',n.id);assert.equal(n.route,p.route);assert.equal(n.status,p.status);assert.ok(n.themes.every(t=>themes.has(t)))}
for(const e of g.edges){assert.ok(ids.has(e.from)&&ids.has(e.to)&&e.from!==e.to&&themes.has(e.theme));assert.ok(g.nodes.find(n=>n.id===e.from).themes.includes(e.theme));assert.ok(g.nodes.find(n=>n.id===e.to).themes.includes(e.theme));}
const page=read('discover/connections/index.html');assert.deepEqual(JSON.parse(page.match(/<script type="application\/json" id="studio-map-data">([\s\S]*?)<\/script>/)[1]),g);
for(const n of g.nodes){assert.ok(page.includes('data-map-node="'+n.id+'"'));assert.ok(page.includes('data-map-list="'+n.id+'"'))}
new vm.Script(read('discover/connections/map.js'));
const journal=read('journal/index.html');for(const path of ["/journal/a-portfolio-not-an-inventory/","/journal/the-state-beneath-the-story/","/journal/failure-as-a-game-mechanic/","/journal/local-knowledge-before-live-ai/","/journal/release-evidence-not-release-claims/"]){assert.ok(journal.includes('href="'+path+'"'));assert.ok(read(path.slice(1)+'index.html').includes('Source record'));}
assert.ok(read('journal/archive/moving-house/index.html').includes('name="robots" content="noindex,follow"'));
console.log('PASS: editorial source notes, listed-project-only atlas, graph integrity, embedded registry snapshot and map script syntax.');