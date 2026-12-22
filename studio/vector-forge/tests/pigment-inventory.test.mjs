import test from 'node:test';
import assert from 'node:assert/strict';
import {readPigmentCatalog,mergePigmentCatalog,rankPigments,comparePigmentPair} from '../pigment-inventory.mjs';
const ink=(brand,name,hex,owned)=>({brand,name,hex,...(owned===undefined?{}:{owned})});
test('catalog import validates independently and preserves ownership on refresh',()=>{
 const initial=readPigmentCatalog({version:1,inks:[ink('Fixture','Forest','#123456',true),ink('Fixture','Red','#ff0000',false)]});
 const refreshed=mergePigmentCatalog(initial,readPigmentCatalog({version:1,inks:[ink('fixture','forest','#244668'),ink('Fixture','Gold','#ffe000')]}));
 assert.equal(refreshed.length,3);
 assert.equal(refreshed.find(x=>x.name==='forest').owned,true);
 assert.equal(initial[0].hex,'#123456');
 assert.throws(()=>readPigmentCatalog({version:1,inks:[ink('Fixture','Red','javascript:bad')]}),/hex/);
 assert.throws(()=>readPigmentCatalog({version:1,inks:[ink('A','B','#000000'),ink('a','b','#ffffff')]}),/duplicate/i);
});
test('palette comparisons prioritize only available pigments and keep digital mix separate',()=>{
 const rows=readPigmentCatalog({version:1,inks:[ink('Fixture','Unavailable','#123456',false),ink('Fixture','Near','#143555',true),ink('Fixture','Far','#ffffff',true)]});
 const matches=rankPigments(['#123456'],rows);
 assert.equal(matches[0].matches[0].name,'Near');
 assert.equal(rankPigments(['#123456'],rows,{ownedOnly:false})[0].matches[0].name,'Unavailable');
 assert.equal(rankPigments(['#123456'],[])[0].matches.length,0);
 assert.equal(comparePigmentPair('#123456','#ffffff',0),'#123456');
 assert.equal(comparePigmentPair('#123456','#ffffff',1),'#ffffff');
 assert.equal(comparePigmentPair('#000000','#ffffff',.5),'#bcbcbc');
});
test('experimental comparison suggests only owned pairs and reports digital distance',async()=>{
 const {suggestPigmentPair}=await import('../pigment-inventory.mjs');
 const rows=readPigmentCatalog({version:1,inks:[ink('Fixture','Dark','#000000',true),ink('Fixture','Light','#ffffff',true),ink('Fixture','Unavailable','#bcbcbc',false)]});
 const result=suggestPigmentPair('#bcbcbc',rows);
 assert.equal(result.hex,'#bcbcbc');assert.equal(result.fraction,.5);assert.equal(result.distance,0);assert.ok(result.a.owned&&result.b.owned);
 assert.equal(suggestPigmentPair('#bcbcbc',rows.slice(0,1)),null);
});
