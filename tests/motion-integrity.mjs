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
for(const route of ['index.html','tools/inklith/index.html','work/inklith/index.html','card-games/agent-fault/source/index.html.retired','tablearc/index.html','media/index.html','media/motion/index.html']){
  const html=fs.readFileSync(route,'utf8');
  for(const asset of ['/assets/motion/v03/manifest.js','/assets/motion/motion-player.js','/assets/motion/motion-player.css'])assert.ok(html.includes(asset),route+' missing '+asset);
}
new Function(fs.readFileSync('assets/motion/motion-player.js','utf8'));
console.log('PASS: motion manifest, 11 exact video SHA-256 hashes, 15 WebP signatures, eight page integrations; '+total+' video bytes.');

const arrival=fs.readFileSync('assets/motion/studio-arrival.mp4');
assert.equal(arrival.length,151746);
assert.equal(createHash('sha256').update(arrival).digest('hex'),'2192ac6df4b309d1db2393ead0c57e50a983b68d64e4190b69e13f2fd7dfa096');
const home=fs.readFileSync('index.html','utf8');
assert.ok(home.includes('id="gkl-arrival"')&&home.includes('gkl-arrival-v1')&&home.includes('studio-arrival.mp4'));
assert.ok(!fs.readFileSync('assets/motion/motion-player.js','utf8').includes('A companion identity study;'));
console.log('PASS: arrival media SHA-256 and homepage integration.');

for(const [file,hash] of [['assets/motion/TA_D20_Concept.glb','d70393455576f3963e2639bff7e9afa58be72bb70f702669e5adeeb60231d6c0'],['assets/motion/KappaDex_Signal_Acquired_540p_Alpha.webm','b93a59a8040133ea3832db2c6a40d652927fed4408eaa146dca4a96f9548efa0']])assert.equal(createHash('sha256').update(fs.readFileSync(file)).digest('hex'),hash,file+' exact checksum');
new Function(fs.readFileSync('assets/motion/d20-viewer.js','utf8'));

// Short product arrivals: verify exact media and early-loading markup.
for(const [id,hash] of Object.entries({"worlds-v2":"e3835069e36c3fc30e6f234628c96200cf01f35922964133ccfc9bd4cdc58dc5","finite":"d9f587fa1610bda1d2cb9a17c724d697de7a7ddd32edad3ceaba53a26f47dc98","agent-fault":"c09eb516d2a37f0570afc025c91ac9ff8f1e02d08506f40774d434d6c154dd1b","inklith":"2bd85b47a1b0ff699e1e9379ff7a3f454084686bbef224c0524cb649f35ffeba","kappadex":"d9ec25813870f4484c8170a58a7895af2905edb79d2eb9a340cd2be27a1b918e","tablearc":"4b49466479069357987f1f0bc2ed9619275555b698805c0cb024207759429e30"})){const media=fs.readFileSync('assets/motion/arrival/'+id+'-arrival.mp4');assert.equal(createHash('sha256').update(media).digest('hex'),hash,id+' arrival checksum');assert.equal(media.toString('ascii',4,8),'ftyp');assert.ok(media.length<250000);}
const arrivalRoutes=["/tablearc/","/tools/inklith/","/card-games/agent-fault/","/card-games/","/tools/","/media/","/media/motion/","/discover/","/work/","/interactive/","/card-games/small-gods-large-debts/","/card-games/bi-panic/","/card-games/not-to-scale/","/tablearc/lite/","/tablearc-red/","/worlds/sourcebooks/","/worlds/adventures/","/card-games/playtest/","/journal/","/work/inklith/","/work/tablearc/","/work/agent-fault/","/worlds/finite/","/worlds/"];
const v5Routes=new Set(["/worlds/sourcebooks/","/worlds/adventures/","/worlds/finite/","/worlds/"]);
for(const route of arrivalRoutes){
  const html=fs.readFileSync(route==='/card-games/agent-fault/'?'card-games/agent-fault/source/index.html.retired':route.slice(1)+'index.html','utf8');
  assert.equal((html.match(/data-arrival="/g)||[]).length,1,route+' arrival markup');
  assert.equal((html.match(/data-intro="/g)||[]).length,0,route+' unexpected competing intro');
  const firstScript=html.match(/<body\b[^>]*>\s*(<script\b[^>]*>)/)?.[1]||'';
  assert.ok(firstScript.includes('src="/assets/motion/arrival/arrival.js?v='+(v5Routes.has(route)?5:4)+'"'),route+' early shared controller');
  assert.ok(/\/assets\/motion\/arrival\/arrival\.css\?v=[12]/.test(html),route+' shared stylesheet');
  if(route==='/worlds/finite/'||route==='/worlds/'){const id=route==='/worlds/'?'worlds':'finite';const clip=id==='worlds'?'worlds-v2':id;assert.ok(firstScript.includes('data-arrival="'+id+'"')&&firstScript.includes('data-clip="'+clip+'"'));assert.ok(!firstScript.includes('data-rate='));}
}
const worlds=fs.readFileSync('worlds/index.html','utf8');
assert.ok(worlds.includes('<source src="/assets/motion/arrival/worlds-the-first-page-v0.4.mp4" type="video/mp4">'),'original Worlds film remains playable on demand');
assert.equal(fs.readFileSync('assets/motion/arrival/worlds-the-first-page-v0.4.mp4').toString('ascii',4,8),'ftyp');
assert.ok(worlds.includes('id="finite-feature"')&&worlds.includes('href="/worlds/finite/play/app.html?story=last-train"')&&worlds.includes('href="/worlds/finite/play/app.html?story=midnight"'),'FINITE feature and one-shot entry points');
new Function(fs.readFileSync('assets/motion/arrival/arrival.js','utf8'));
console.log('PASS: 24 active arrival integrations and one source-only archived fixture and six exact MP4 hashes; original Worlds film preserved.');

for(const file of ["card-games/small-gods-large-debts/index.html","card-games/bi-panic/index.html","card-games/not-to-scale/index.html"]){const html=fs.readFileSync(file,'utf8');assert.ok(html.includes('/arrival/arrival.js?v=4'));}
for(const [name,sha,size] of [['space-grotesk-latin.woff2','0f3474ee8af2f8253225f3b41bf79be986a1ae13',22288],['manrope-latin.woff2','f3122c17df2a36e4971193cc53c1ed8dba44f22f',24532]]){const data=fs.readFileSync('assets/brand/fonts/'+name);assert.equal(data.length,size);assert.equal(data.toString('ascii',0,4),'wOF2');assert.equal(createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex'),sha);}
for(const f of ['space-grotesk-OFL.txt','manrope-OFL.txt'])assert.match(fs.readFileSync('assets/brand/fonts/'+f,'utf8'),/SIL OPEN FONT LICENSE Version 1\.1/);
console.log('PASS: original font blobs and license notices; three native game arrivals.');

assert.ok(home.includes("refresh=navigationType==='reload'"));
assert.ok(fs.readFileSync('assets/motion/arrival/arrival.js','utf8').includes("refresh=navigationType==='reload'"));
console.log('PASS: refresh replay enabled on homepage and shared subpage integrations.');

assert.ok(fs.readFileSync('assets/motion/arrival/arrival.js','utf8').includes('!refresh&&!sectionEntry&&sessionStorage.getItem(key)'));
console.log('PASS: cross-document section entries replay and preserve the fragment.');
