import fs from 'node:fs';import assert from 'node:assert/strict';
const registry=JSON.parse(fs.readFileSync('data/products.json','utf8'));
for(const p of registry.products.filter(p=>p.editorial?.exhibit)){const [route,id]=(p.editorial.localEvidence||p.editorial.exhibit).split('#'),html=fs.readFileSync(route.slice(1)+'index.html','utf8');assert.ok(html.includes('id="'+id+'"'));assert.ok(html.includes('/assets/exhibits/editorial.js'));}
const dossiers=registry.products.find(p=>p.id==='worlds').editorial.library;
assert.equal(dossiers.length,9);for(const w of dossiers){assert.ok(fs.existsSync(w.cover.slice(1)));const html=fs.readFileSync(w.route.slice(1)+'index.html','utf8');assert.ok(html.includes('href="https://greenkappalabs.art'+w.route+'"'));assert.ok(html.includes('Preview, not a public rulebook.'));assert.ok(fs.readFileSync('sitemap.xml','utf8').includes('https://greenkappalabs.art'+w.route));}
new Function(fs.readFileSync('assets/exhibits/editorial.js','utf8'));
console.log('PASS: content registry, nine dossier routes and source art, exhibit script syntax.');
