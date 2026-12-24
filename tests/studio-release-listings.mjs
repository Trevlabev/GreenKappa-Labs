// Product-owned release evidence drives studio listings. This test guards
// public/private edition distinctions and consistency of the static directory.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>fs.readFileSync(p,'utf8'),registry=JSON.parse(read('data/products.json')),product=id=>registry.products.find(p=>p.id===id);
const kd=product('kappadex'),ink=product('inklith-lite');
assert.match(kd.status,/Windows Studio Beta 1\.0/);
assert.equal(kd.stageKey,'public-beta');assert.match(kd.editorial.release,/Beta 1\.0/);
assert.equal(kd.route,'https://kappadex.site/');assert.equal(kd.actionUrl,kd.route);
assert.match(kd.limits,/Lite uses a compatible external broadcaster/);
assert.match(ink.editorial?.release??'',/^0\.\d+\.\d+$/);
assert.equal(ink.stageKey,'private-alpha');assert.equal(ink.access,'Authorized sign-in required');
assert.ok(ink.limits.includes(ink.editorial.release));
for(const page of ['index.html','discover/index.html']){
 const html=read(page);
 for(const p of [kd,ink]){
  const cards=[...html.matchAll(new RegExp('<article\\b[^>]*data-product-id="'+p.id+'"[\\s\\S]*?<\\/article>','g'))];assert.ok(cards.length>0,page+' '+p.id);
  for(const [card] of cards){assert.ok(card.includes(p.status)&&card.includes(p.access)&&card.includes(p.description)&&card.includes(p.limits),page+' '+p.id+' registry mismatch');assert.ok(card.includes('href="'+p.actionUrl+'"'));}
 }
 assert.ok(!/1\.0\.0-rc\.2|0\.64\.0|0\.65\.0/.test(html),page+' stale release');
}
assert.ok(read('discover/index.html').includes('<option value="public-beta">Public beta</option>'));
assert.ok(read('discover/index.html').includes('data-product-id="kappadex" data-stage="public-beta"'));
for(const page of ['tools/index.html','tools/inklith/index.html','tools/inklith/lite/index.html','work/inklith/index.html'])assert.ok(read(page).includes(ink.editorial.release),page+' missing live Lite version');
for(const page of ['tools/creator-kappadex/index.html','tools/creator-kappadex/studio/index.html','work/kappadex/index.html'])assert.ok(read(page).includes(kd.editorial.release),page+' missing accepted Windows version');
const af=product('agent-fault');assert.equal(af.launchTargets.classic,'https://agent-fault-classic-cf.grenkappa459.workers.dev/');assert.equal(af.launchTargets.cascade,'https://agent-fault-classic-cf.grenkappa459.workers.dev/cascade/');
console.log('PASS: current studio release listings, registry/card parity, public beta filter, private Lite boundary, unchanged AGENT/FAULT endpoints.');
