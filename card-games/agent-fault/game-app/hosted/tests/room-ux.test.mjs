import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {normalizePrintedId} from '../shared-ui/room-ux.mjs';
test('physical short numbers normalize only within their own printed family',()=>{
 assert.equal(normalizePrintedId('7','scenario'),'AF-SCN-007');
 assert.equal(normalizePrintedId('024','scenario'),'AF-SCN-024');
 assert.equal(normalizePrintedId('af-inf-036','interference'),'AF-INF-036');
 assert.equal(normalizePrintedId('06','fault'),'AF-FLT-006');
 for(const [v,f] of [['25','scenario'],['37','interference'],['7','fault'],['0','fault'],['AF-INF-005','fault'],['-1','scenario'],['abc','scenario']])assert.equal(normalizePrintedId(v,f),'');
});
test('original dimensional character and chamber asset bytes and animation inventory are preserved',()=>{
 const dir=new URL('../shared-ui/chamber/',import.meta.url);
 const manifest=JSON.parse(fs.readFileSync(new URL('manifest.json',dir),'utf8'));
 assert.equal(manifest.assets.filter(a=>a.name.endsWith('.glb')).length,4);
 for(const a of manifest.assets){
  const b=fs.readFileSync(new URL(a.name,dir));assert.equal(createHash('sha256').update(b).digest('hex'),a.sha256);
  if(a.name.endsWith('.glb')){assert.equal(b.toString('ascii',0,4),'glTF');const json=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));assert.equal(json.meshes.length,a.meshes);assert.deepEqual(json.animations.map(x=>x.name),a.animations)}
 }
});
test('live chamber is public-phase-only; the game engine is not imported into it',()=>{
 const bridge=fs.readFileSync(new URL('../shared-ui/chamber/live-bridge.js',import.meta.url),'utf8');
 assert.match(bridge,/e.source!==parent/);assert.match(bridge,/e.origin!==location.origin/);
 assert.match(bridge,/edition,phase/);assert.doesNotMatch(bridge,/localStorage|\/api\/rooms|fetch\(/);
 const html=fs.readFileSync(new URL('../shared-ui/chamber/index.html',import.meta.url),'utf8');
 assert.match(html,/header,footer,#film,#prompt,article,#bar\{display:none/);
});
