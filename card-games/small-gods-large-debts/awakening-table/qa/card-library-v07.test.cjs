'use strict';
// v0.12-P: exact repository bytes and actual route functions, not WebGL.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{test}=require('node:test'),{createHash}=require('node:crypto');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p));
const sha=b=>createHash('sha256').update(b).digest('hex');
const lib=JSON.parse(read('card-library-v07.json')),assets=JSON.parse(read('assets.json')).assets;
test('v0.12-P verifies 120 model hashes including all 36 legacy assets',()=>{
 const rows=Object.values(assets).flat();assert.equal(rows.length,120);
 assert.equal(new Set(rows.map(r=>r.file)).size,120);
 for(const r of rows){const b=read(r.file);assert.equal(b.length,r.bytes,r.file);assert.equal(sha(b),r.sha256,r.file)}
});
test('v0.12-P anonymous shells contain only identical shared-back images',()=>{
 assert.equal(lib.backs.length,5);
 for(const r of lib.backs){const b=read(r.file),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n).toString('utf8')),bin=28+n;
 const hashes=j.images.map(im=>{const v=j.bufferViews[im.bufferView];return sha(b.subarray(bin+(v.byteOffset||0),bin+(v.byteOffset||0)+v.byteLength))});
 assert.equal(hashes.length,2,r.file);assert.equal(hashes[0],hashes[1],r.file);
 }
});
test('v0.12-P exact model routes and concealed routes for all 68 cards',async()=>{
 const data=b=>'data:text/javascript;base64,'+Buffer.from(b).toString('base64');
 const ref=read('reference-cards.js'),mod=read('card-library-v07.js').toString('utf8').replace("'./reference-cards.js'","'"+data(ref)+"'");
 const r=await import(data(mod)),refs=await import(data(ref));assert.equal(lib.cards.length,68);
 for(const c of lib.cards)assert.equal(r.cardModel(c.id),c.file,c.id);
 for(const c of lib.backs)assert.equal(r.backModel(c.id),c.file,c.id);
 for(let i=0;i<8;i++)assert.equal(r.titanModel(i),r.cardModel('OG'+String(i+1).padStart(2,'0')));
 for(const c of lib.cards.filter(c=>c.family==='miracles'))assert.equal(r.miracleModel(c.id,true),r.backModel('miracles'));
 for(const c of refs.referenceCards.filter(c=>c.family==='Good Boon'||c.family==='Bad Boon')){assert.equal(r.boonModel(c.name,c.family==='Good Boon'),r.cardModel(c.id));assert.equal(r.boonModel(c.name,c.family!=='Good Boon'),null)}
 assert.equal(r.miracleModel(null,true),r.backModel('miracles'));assert.equal(r.cardModel('O01'),null);assert.equal(r.receiptModel(),r.cardModel('C01'));
});
