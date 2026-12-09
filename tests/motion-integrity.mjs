import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const dir='assets/motion/v03/';
const raw=fs.readFileSync(dir+'manifest.js','utf8');
const match=raw.match(/window\.GKL_MOTION_ASSETS\s*=\s*(\[[\s\S]*\])\s*;/);
assert.ok(match,'motion manifest must be a JSON array assignment');
const records=JSON.parse(match[1]);
assert.equal(records.length,11);
assert.equal(new Set(records.map(x=>x.id)).size,11);
const expected=['studio','inklith','happy','alert','fault','tablearc','kappadex','prism','revenant','showcase','inklith-trailer'];
assert.deepEqual(records.map(x=>x.id).sort(),expected.sort());
let total=0;
for(const asset of records){
  assert.match(asset.video,/^[a-z-]+\.mp4$/);
  assert.match(asset.poster,/^[a-z-]+\.webp$/);
  const video=fs.readFileSync(dir+asset.video),poster=fs.readFileSync(dir+asset.poster);
  assert.equal(video.length,asset.size,asset.id+' byte count');
  assert.equal(createHash('sha256').update(video).digest('hex'),asset.sha256,asset.id+' SHA256');
  assert.equal(video.toString('ascii',4,8),'ftyp',asset.id+' MP4 signature');
  assert.equal(poster.toString('ascii',0,4),'RIFF');
  assert.equal(poster.toString('ascii',8,12),'WEBP');
  assert.ok(video.length<25*1024*1024,asset.id+' exceeds publisher size limit');
  total+=video.length;
}
for(const id of ['prism','revenant'])for(const variant of ['art','groups']){
  const b=fs.readFileSync(dir+id+'-'+variant+'.webp');assert.equal(b.toString('ascii',8,12),'WEBP');
}
for(const route of ['index.html','tools/inklith/index.html','work/inklith/index.html','card-games/agent-fault/index.html','tablearc/index.html','tools/kappadex/index.html','media/index.html','media/motion/index.html']){
  const html=fs.readFileSync(route,'utf8');
  for(const asset of ['/assets/motion/v03/manifest.js','/assets/motion/motion-player.js','/assets/motion/motion-player.css'])assert.ok(html.includes(asset),route+' missing '+asset);
}
new Function(fs.readFileSync('assets/motion/motion-player.js','utf8'));
console.log('PASS: motion manifest, 11 exact video SHA-256 hashes, 15 WebP signatures, eight page integrations; '+total+' video bytes.');
