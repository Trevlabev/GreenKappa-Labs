import './inklith-navigation.mjs';
import './studio-release-listings.mjs';
import './content-integrity.mjs';
import './motion-integrity.mjs';
import fs from 'node:fs';
import './studio-interactions.mjs';
import './arcana-studio-guide.mjs';
import './studio-editorial.mjs';
import './journal-publication.mjs';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import path from 'node:path';
const root=process.cwd(),domain='https://greenkappalabs.art',issues=[];
// Exact public-source product evidence; fail on altered derivatives.
for(const [file,sha] of [["assets/kappadex/evidence/pc-storage-preview.webp","b01a80e7df4a17ee647a2e1e5887e4e9b516d388"],["assets/kappadex/evidence/holding-preview.webp","d588a23aced2753b49755cbc112f88968d6bbb2d"],["assets/kappadex/evidence/holding-preview.webm","3ff57986d2564550f2fc29af1c9b976752f305a7"]]){
 const bytes=fs.readFileSync(file),actual=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
 if(actual!==sha)throw Error('Product evidence blob mismatch: '+file);
}
console.log('PASS: three exact KappaDex product-site evidence blobs');
const routes=['index.html','tablearc/index.html','tablearc/lite/index.html','tablearc-red/index.html','card-games/index.html','card-games/small-gods-large-debts/index.html','card-games/agent-fault/index.html','card-games/bi-panic/index.html','card-games/bi-panic/play/index.html','card-games/playtest/index.html','worlds/index.html','worlds/awentities/index.html','worlds/finite/index.html','worlds/sourcebooks/index.html','worlds/adventures/index.html','tools/index.html','tools/inklith/index.html','media/index.html','live/index.html','media/motion/index.html','interactive/index.html','media/recursive-nature-of-reality/index.html','media/horror-of-bureaucracy/index.html','journal/index.html','discover/connections/index.html','journal/a-portfolio-not-an-inventory/index.html','journal/the-state-beneath-the-story/index.html','journal/failure-as-a-game-mechanic/index.html','journal/local-knowledge-before-live-ai/index.html','journal/release-evidence-not-release-claims/index.html','work/index.html','legal-tech/index.html','discover/index.html','work/agent-fault/index.html','work/tablearc/index.html','work/inklith/index.html','privacy.html','studio/index.html','studio/characters/index.html','tools/creator-kappadex/index.html','tools/monomith/index.html','media/films/index.html','media/trailers/index.html','worlds/finite/method/index.html','card-games/small-gods-large-debts/reliquary/index.html','card-games/agent-fault/system-failure/index.html','work/kappadex/index.html','work/monomith/index.html','tools/inklith/flagship/index.html','tools/inklith/lite/index.html','tools/inklith/motion/index.html','tools/creator-kappadex/studio/index.html','tools/creator-kappadex/lite/index.html','tools/creator-kappadex/link/index.html','tools/lorepress/index.html','tools/kappa-motion/overview/index.html','tools/voice-studio/overview/index.html','tablearc/voice-director/index.html','work/lorepress/index.html'];
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>{if(['.git','node_modules'].includes(e.name))return [];let full=path.join(dir,e.name);return e.isDirectory()?walk(full):[path.relative(root,full).split(path.sep).join('/')];})}
// Independently served app roots, not documents hosted at the main GitHub Pages origin.
const appMounts=[
  ['card-games/agent-fault/game-app/local/static/','card-games/agent-fault/game-app/local/'],
  ['card-games/agent-fault/game-app/api-edition/static/','card-games/agent-fault/game-app/api-edition/'],
  ['card-games/agent-fault/game-app/hosted/public/','card-games/agent-fault/game-app/hosted/public/'],
  ['card-games/agent-fault/game-app/cascade/public/','card-games/agent-fault/game-app/cascade/public/']
];
const appShells=new Map([
  ['card-games/agent-fault/game-app/local/static/index.html','card-games/agent-fault/game-app/local/static/app.js'],
  ['card-games/agent-fault/game-app/api-edition/static/index.html','card-games/agent-fault/game-app/api-edition/static/app.js'],
  ['card-games/agent-fault/game-app/hosted/public/index.html','card-games/agent-fault/game-app/hosted/public/static/app.js'],
  ['card-games/agent-fault/game-app/cascade/public/index.html','card-games/agent-fault/game-app/cascade/public/static/cascade.js'],
  ['card-games/agent-fault/game-app/cascade/public/demo.html','card-games/agent-fault/game-app/cascade/public/static/cascade-demo.js'],
  ['card-games/agent-fault/game-app/cascade/public/CASCADE_OFFLINE_PREVIEW.html','card-games/agent-fault/game-app/cascade/public/static/cascade-demo-offline.js'],
  ['card-games/agent-fault/live-preview/index.html','card-games/agent-fault/live-preview/index.html']
]);
// Ignore HTML-shaped strings inside embedded code, while still validating actual script/link tags.
function markupOnly(s){return s.replace(/(<script\b[^>]*>)[\s\S]*?(<\/script\s*>)/gi,'$1$2').replace(/(<style\b[^>]*>)[\s\S]*?(<\/style\s*>)/gi,'$1$2')}
const all=walk(root),fileSet=new Set(all),html=new Map(all.filter(p=>p.endsWith('.html')&&!p.startsWith('tools/kappadex/standalone/public/')).map(p=>[p,markupOnly(fs.readFileSync(p,'utf8'))]));
const ids=new Map([...html].map(([p,s])=>[p,new Set([...s.matchAll(/(?<![\w-])id=["']([^"']+)["']/g)].map(m=>m[1]))]));
const redirects=new Set(['finite','sourcebooks','adventures','oldest-house','supergiant','cosmic-wheel','metaphor','warframe','records-house','dead-air','ballots','silent-auction']);
const fail=(p,m)=>issues.push(p+': '+m);
function local(from,url){if(!url||url.startsWith('#')||/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(url))return null;let u=url.split(/[?#]/)[0];if(!u)u='/';try{u=decodeURIComponent(u)}catch{fail(from,'bad URL escaping: '+url);return null}if(u.includes('\\')){fail(from,'invalid URL: '+url);return null}const mount=appMounts.find(([prefix])=>from.startsWith(prefix))?.[1]||'';let x=u.startsWith('/')?path.posix.normalize(path.posix.join(mount,u.slice(1))):path.posix.normalize(path.posix.join(path.posix.dirname(from),u));if(x.startsWith('../')){fail(from,'path escapes repository: '+url);return null}if(x==='.'||x==='./')x='';x=x.replace(/^\.\//,'');let file=!x?'index.html':(u.endsWith('/')?x.replace(/\/$/,'')+'/index.html':fileSet.has(x)?x:fileSet.has(x+'/index.html')?x+'/index.html':x);return {file,hash:url.includes('#')?url.split('#').slice(1).join('#'):''};}
let checked=0;
for(const [p,s] of html){const values=[...s.matchAll(/(?<![\w-])id=["']([^"']+)["']/g)].map(m=>m[1]);if(values.length!==new Set(values).size)fail(p,'duplicate ids');if(appShells.has(p)){const source=appShells.get(p);if(!/<div\b[^>]*(?<![\w-])id=["']app["'][^>]*>/i.test(s))fail(p,'app shell missing #app mount');if(!fileSet.has(source)||!/<h1\b/i.test(fs.readFileSync(source,'utf8')))fail(p,'SPA source missing client-rendered h1')}else if((s.match(/<h1\b/gi)||[]).length!==1)fail(p,'expected exactly one h1');if(!/<html\b[^>]*\blang=/i.test(s))fail(p,'missing document language');for(const m of s.matchAll(/<img\b[^>]*>/gi))if(!/\balt=["'][^"']*["']/.test(m[0]))fail(p,'image without alt');for(const tag of s.matchAll(/<(?:a|link|script|img|source|video|audio|iframe)\b[^>]*>/gi)){for(const a of tag[0].matchAll(/\b(href|src|srcset|poster)=["']([^"']*)["']/gi)){const urls=a[1].toLowerCase()==='srcset'?a[2].split(',').map(v=>v.trim().split(/\s+/)[0]):[a[2]];for(const u of urls){if(u.startsWith('#')){if(u.length>1&&!ids.get(p).has(u.slice(1)))fail(p,'missing local anchor '+u);continue}const dest=local(p,u);if(!dest)continue;checked++;if(!fileSet.has(dest.file)){fail(p,'missing '+u+' -> '+dest.file);continue}if(dest.hash&&dest.file.endsWith('.html')){let hash=dest.hash;try{hash=decodeURIComponent(hash)}catch{}if(!ids.get(dest.file)?.has(hash)&&!(dest.file==='worlds/index.html'&&redirects.has(hash)))fail(p,'missing cross-page anchor '+u)}}}}}
for(const p of all.filter(x=>x.endsWith('.css'))){const s=fs.readFileSync(p,'utf8');for(const m of s.matchAll(/url\(\s*["']?([^\)"']+)["']?\s*\)/gi)){const dest=local(p,m[1].trim());if(dest&&!fileSet.has(dest.file))fail(p,'missing CSS asset '+m[1])}}
// The legacy route is a redirect, not an indexed studio product page.
const retired=fs.readFileSync('tools/kappadex/index.html','utf8');
if(!retired.includes('content="0;url=https://kappadex.site/"')||!retired.includes('name="robots" content="noindex,follow"'))fail('tools/kappadex/index.html','missing compatibility redirect');
if(!fs.readFileSync('_redirects','utf8').includes('/tools/kappadex/* https://kappadex.site/ 301'))fail('_redirects','missing legacy subtree redirect');
for(const [file,markup] of html){if(file!=='tools/kappadex/index.html'&&/href=["'](?:https:\/\/greenkappalabs\.art)?\/?tools\/kappadex(?:\/|["'#?])/i.test(markup))fail(file,'stale KappaDex website link');}
for(const [file,markup] of html){if(!file.startsWith('tools/inklith/')&&/href=["'](?:https:\/\/greenkappalabs\.art)?\/?tools\/inklith\//i.test(markup))fail(file,'stale INKLITH product navigation');}
const sitemap=fs.readFileSync('sitemap.xml','utf8'),urls=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
for(const p of routes){const s=html.get(p);if(!s){fail(p,'public page absent');continue}if(!/<meta\b[^>]*name=["']description["']/i.test(s))fail(p,'missing description');if(!/<main\b/i.test(s))fail(p,'missing main');if(!/<a\b[^>]*class=["'][^"']*skip/i.test(s))fail(p,'missing skip link');const actual=s.match(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i)?.[1];const expected=domain+'/'+(p==='index.html'?'':p==='privacy.html'?p:p.replace(/index\.html$/,''));if(p==='worlds/awentities/index.html'){if(actual!=='https://awentities.online/'||!s.includes('content="0;url=https://awentities.online/"')||!s.includes('name="robots" content="noindex"')||!s.includes('href="https://awentities.online/"'))fail(p,'retired page must permanently direct visitors to official AWEntities landing');if(urls.includes(expected))fail('sitemap.xml','retired AWEntities route is indexed')}else{if(actual!==expected)fail(p,'canonical '+actual+' expected '+expected);if(!urls.includes(expected))fail('sitemap.xml','missing '+expected)}}
if(urls.some(url=>url.includes('/tools/kappadex')))fail('sitemap.xml','retired KappaDex page is indexed');
for(const url of urls){if(!url.startsWith(domain+'/'))fail('sitemap.xml','other domain '+url);else {const dest=local('index.html',url.slice(domain.length));if(dest&&!fileSet.has(dest.file))fail('sitemap.xml','nonexistent page '+url)}}
// AGENT/FAULT artwork release gate: exact card-specific images, never generic placeholders.
{
 const base='card-games/agent-fault/assets', manifestFile=base+'/manifest.json';
 if(!fileSet.has(manifestFile)) fail(manifestFile,'approved 66-card manifest missing');
 else {
  let manifest;
  try {manifest=JSON.parse(fs.readFileSync(manifestFile,'utf8'))}
  catch(e){fail(manifestFile,'invalid JSON: '+e.message)}
  if(manifest){
   const cards=manifest.cards||{}, ids=Object.keys(cards);
   if(ids.length!==66)fail(manifestFile,'expected 66 unique card IDs, found '+ids.length);
   for(const [kind,count] of [['Scenario',24],['Interference',36],['Fault',6]]){
    const actual=Object.values(cards).filter(c=>c.category===kind).length;
    if(actual!==count)fail(manifestFile,kind+' inventory mismatch '+actual+' / '+count);
   }
   const originals=new Set(ids.map(id=>id+'.webp'));
   const actualFronts=all.filter(p=>p.startsWith(base+'/fronts/')&&p.endsWith('.webp'));
   if(actualFronts.length!==66)fail(base+'/fronts','expected 66 actual front image files');
   for(const id of ids){
    const file=base+'/fronts/'+id+'.webp';
    if(!fileSet.has(file)){fail(file,'card-specific front image missing');continue}
    const bytes=fs.readFileSync(file);
    if(bytes.length<100||bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP')fail(file,'invalid WebP file');
   }
   for(const name of ['scenario','interference','fault']){
    const file=base+'/backs/'+name+'.webp';
    if(!fileSet.has(file)){fail(file,'approved category back missing');continue}
    const bytes=fs.readFileSync(file);
    if(bytes.length<100||bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP')fail(file,'invalid WebP back');
   }
  }
 }
}

// Curated Games and Media: keep product films on the individual game pages.
{
 const games=html.get('card-games/index.html')||'',media=html.get('media/index.html')||'';
 const expected=['small-gods','agent-fault','bi-panic'];
 const actual=[...games.matchAll(/<article\b[^>]*\bdata-game="([^"]+)"/g)].map(m=>m[1]);
 if(actual.join(',')!==expected.join(','))fail('card-games/index.html','expected the three selected games once, in editorial order');
 if(/class="[^"]*\b(?:cg-gallery|cg-marquee|gx-exhibit|gkl-curated-focus)\b/.test(games)||/<video\b/i.test(games))fail('card-games/index.html','repeated gallery, film or technical exhibit on collection page');
 if(/Games, in motion\.|class="[^"]*gkl-editorial-card[^"]*"[^>]*>[\s\S]{0,250}href="\/card-games\//i.test(media))fail('media/index.html','duplicate game showcase');
 if(!games.includes('sgld-20261120/eight-deities.webp')||/six (?:asymmetric )?gods/i.test(games))fail('card-games/index.html','outdated deity roster artwork or copy');
 if(!games.includes('18+ · Local pass-and-play prototype'))fail('card-games/index.html','missing adult/local availability disclosure');
 for(const file of ['card-games/agent-fault/index.html','card-games/small-gods-large-debts/index.html'])if(!(html.get(file)||'').includes('id="showcase"'))fail(file,'product film destination missing');
}

// Media editorial landing: preserve the original essays and native studio player without duplicated promotions.
{
 const media=html.get('media/index.html')||'';
 const features=[...media.matchAll(/data-media-feature="([^"]+)"/g)].map(m=>m[1]);
 if(features.join(',')!=='recursive-reality,bureaucracy,studio-film,motion')fail('media/index.html','media feature hierarchy mismatch');
 if((media.match(/href="\/journal\/"/g)||[]).length!==1)fail('media/index.html','duplicated Lab Notes navigation');
 if((media.match(/<video\b/g)||[]).length!==1)fail('media/index.html','expected one native studio player');
 for(const url of ['/media/recursive-nature-of-reality/','/media/horror-of-bureaucracy/','/media/motion/','/media/motion/#production-method'])if(!media.includes('href="'+url+'"'))fail('media/index.html','missing media destination '+url);
 if(!media.includes('src="/assets/motion/v03/showcase.webp"'))fail('media/index.html','original motion artwork missing');
}

// Curated division landing pages retain public scope and product destinations.
{
 const interactive=html.get('interactive/index.html')||'',tools=html.get('tools/index.html')||'',worlds=html.get('worlds/index.html')||'',live=html.get('live/index.html')||'';
 const featureIds=s=>[...s.matchAll(/data-division-feature="([^"]+)"/g)].map(m=>m[1]).join(',');
 if(featureIds(interactive)!=='tablearc,tablearc-red'||interactive.includes('tablearc-lite-candidate.grenkappa459.workers.dev'))fail('interactive/index.html','interactive family hierarchy or direct experimental runtime');
 if(featureIds(tools)!=='inklith,kappadex,voice-studio')fail('tools/index.html','creative tool hierarchy mismatch');
 if((tools.match(/<section hidden data-unlisted/g)||[]).length!==2)fail('tools/index.html','unlisted tools exposure changed');
 if(worlds.includes('FLAGSHIP ORIGINAL COLLECTION')||!worlds.includes('id="finite-feature"')||!worlds.includes('PUBLICATION & RIGHTS'))fail('worlds/index.html','Worlds classification or rights notice mismatch');
 if(live.includes('Hark is going live.')||!live.includes('Previously announced')||!live.includes('Broadcast unverified'))fail('live/index.html','stale live programming label');
}

// Distinct editorial and library landing pages retain catalog entries and access boundaries.
{
 const work=html.get('work/index.html')||'',explore=html.get('discover/index.html')||'',journal=html.get('journal/index.html')||'';
 if([...work.matchAll(/data-work-feature="([^"]+)"/g)].map(m=>m[1]).join(',')!=='inklith,agent-fault,tablearc')fail('work/index.html','case study hierarchy mismatch');
 if((work.match(/<article hidden data-unlisted/g)||[]).length!==4||work.includes('tablearc-lite-candidate.grenkappa459.workers.dev')||work.includes('vector-forge-private.grenkappa459.workers.dev'))fail('work/index.html','work access scope changed');
 if((explore.match(/data-product-id="/g)||[]).length!==20||!explore.includes('name="directory-layout" value="gallery" checked')||!explore.includes('name="directory-layout" value="list"'))fail('discover/index.html','directory inventory or layout selector missing');
 if((journal.match(/data-note-type="/g)||[]).length!==5)fail('journal/index.html','editorial note inventory mismatch');
 for(const [page,count] of [['worlds/sourcebooks/index.html',5],['worlds/adventures/index.html',4]]){const s=html.get(page)||'';if(!s.includes('gkl-library-world-library')||!s.includes('PUBLICATION & RIGHTS')||(s.match(/<article id="/g)||[]).length!==count)fail(page,'library inventory or rights notice mismatch');}
}

// Homepage hero carousel — keep ordered slide labels and tab controls synchronized.
{
 const home=html.get('index.html')||'';
 const slides=[...home.matchAll(/<article\b[^>]*\bdata-showcase-slide\b[^>]*\baria-label="(\d+) of (\d+): ([^"]+)"/g)];
 const tabs=[...home.matchAll(/<button\b[^>]*\bdata-showcase-tab="(\d+)"[^>]*\baria-label="([^"]+)"[^>]*>/g)];
 if(slides.length!==11||tabs.length!==slides.length)fail('index.html','expected 11 synchronized portfolio slides and controls');
 slides.forEach((m,i)=>{if(Number(m[1])!==i+1||Number(m[2])!==slides.length)fail('index.html','incorrect hero slide number '+m[0]);});
 tabs.forEach((m,i)=>{if(Number(m[1])!==i)fail('index.html','incorrect hero tab index '+m[1]);});
 if(!slides.some(s=>s[3]==='AWEntities: IRREGULAR')||!home.includes('data-product-id="awentities"')||home.includes('id="home-awentities-title"')||!home.includes('href="https://awentities.online/"'))fail('index.html','AWEntities standard project card and gallery entry and showcase route required');
 if(slides[0]?.[3]!=='TableArc'||slides.some(s=>/TableArc Lite|INKLITH Lite|No Such Room|Flowglass|FilingProof|CourtFlow/i.test(s[3])))fail('index.html','gallery should preserve approved art without duplicate Lite or unlisted slides');
 if(fs.readFileSync('script.js','utf8').includes('gkl-showcase-thumb'))fail('script.js','gallery must retain compact controls');
 const expectedCategories=['all','interactive','games','worlds','tools','media'];
 for(const category of expectedCategories.slice(1))if(!home.includes('data-focused-catalog="'+category+'" hidden'))fail('index.html','missing focused catalog '+category);
 if(!home.includes('data-portfolio-overview><section class="gkl-studio-film"'))fail('index.html','studio film must be overview-only');
 const categoryTabs=[...home.matchAll(/data-portfolio-category="([^"]+)"/g)].map(m=>m[1]);
 if(categoryTabs.join(',')!==expectedCategories.join(','))fail('index.html','missing or misordered category tabs');
 for(const category of expectedCategories.slice(1))if(!home.includes('data-category="'+category+'"'))fail('index.html','empty gallery category '+category);
 for(const page of ['index.html','media/index.html']){const content=html.get(page)||'';if(!/<video\b[^>]*\bcontrols\b[^>]*\bplaysinline\b[^>]*>[\s\S]*?<source src="\/assets\/greenkappa-studio-intro\.mp4" type="video\/mp4">/.test(content))fail(page,'native studio video markup missing');if(!content.includes('https://www.youtube.com/watch?v=JGyx11ttAOQ'))fail(page,'studio film fallback link missing');}
 if(!fileSet.has('assets/greenkappa-studio-intro.mp4'))fail('assets/greenkappa-studio-intro.mp4','native video asset missing');
 if(!home.includes('class="gkl-studio-native-video"')||home.indexOf('class="gkl-studio-film"')<home.indexOf('class="gkl-showcase-footnote"'))fail('index.html','studio film missing or not below gallery');
 for(const [page,id] of [['media/recursive-nature-of-reality/index.html','b68idzgaCng'],['media/horror-of-bureaucracy/index.html','_JQugnsHGEg']])if(!(html.get(page)||'').includes('data-video-id="'+id+'"'))fail(page,'verified essay player missing');
 const kd=slides.findIndex(m=>m[3].startsWith('KappaDex Live'));
 if(kd!==6||!slides[kd-1]?.[3].includes('Universe Sourcebooks')||!tabs[kd]?.[2].includes('KappaDex Live'))fail('index.html','KappaDex must follow Universe Sourcebooks');
 const kdSlide=home.match(/<article\b[^>]*gkl-portfolio-kappadex[^>]*>[\s\S]*?<\/article>/);
 if(!kdSlide||!kdSlide[0].includes('href="https://kappadex.site/"')||!kdSlide[0].includes('kappadex-live-logo.webp')||!kdSlide[0].includes('broadcast-showcase.svg'))fail('index.html','KappaDex gallery link or hero assets missing');
}

// BI PANIC! release gate — preserve every actual source card image and prompt variant.
{
 const game='card-games/bi-panic/play/index.html',base='card-games/bi-panic/play/assets/';
 if(!fileSet.has(game))fail(game,'hosted 60-card game missing');
 else{
  const source=fs.readFileSync(game,'utf8');
  // The revised deck is a separate, versioned script referenced by the game.
  // Parse only its JSON assignment; never execute authored prompt data.
  const deck=base+'cards-v1.1-P.js';
  const deckRefs=[...source.matchAll(/<script\b[^>]*\bsrc=["']assets\/cards-v1\.1-P\.js(?:\?[^"']*)?["'][^>]*>/gi)];
  if(deckRefs.length!==1)fail(game,'expected exactly one revised card-data script reference');
  let match=null;
  if(!fileSet.has(deck))fail(deck,'60-card game data file missing');
  else match=fs.readFileSync(deck,'utf8').match(/window\.BI_PANIC_CARDS\s*=\s*(\[[\s\S]*\])\s*;\s*$/);
  if(!match)fail(game,'60-card game data missing or invalid JSON assignment');
  else{
   try {
    const cards=JSON.parse(match[1]),ids=new Set(cards.map(x=>x.id));
    if(cards.length!==60||ids.size!==60)fail(game,'expected 60 unique authored cards');
    for(const level of ['PINK','PURPLE','BLUE'])if(cards.filter(x=>x.level===level).length!==20)fail(game,'expected 20 '+level+' cards');
    for(const card of cards)for(const key of ['spill','bi_panic_spill','dare','bi_panic_dare'])if(typeof card[key]!=='string'||!card[key].trim())fail(game,card.id+' missing '+key);
   }catch(e){fail(game,'invalid card data: '+e.message)}
  }
  const context=vm.createContext({window:{BP_IMAGES:{ivory:{},noir:{},back:'',die:''}}});
  for(const file of ['back.js','die.js',...['ivory','noir'].flatMap(theme=>Array.from({length:6},(_,i)=>theme+'-0'+(i+1)+'.js'))]){
   const asset=base+file;
   if(!fileSet.has(asset)){fail(asset,'game art bundle missing');continue}
   if(!source.includes('src="assets/'+file+'"'))fail(game,'missing asset reference '+file);
   try{vm.runInContext(fs.readFileSync(asset,'utf8'),context,{timeout:3000})}
   catch(e){fail(asset,'asset script invalid: '+e.message)}
  }
  const art=context.window.BP_IMAGES;
  for(const theme of ['ivory','noir']){
   const entries=Object.entries(art[theme]);
   if(entries.length!==60)fail(base,'expected 60 '+theme+' card images; found '+entries.length);
   for(const [id,uri] of entries)if(!/^data:image\/(?:png|webp);base64,[A-Za-z0-9+/]+=*$/.test(uri))fail(base,theme+'/'+id+' invalid image data');
  }
  for(const kind of ['back','die'])if(!String(art[kind]).startsWith('data:image/'))fail(base,'original '+kind+' image missing');
 }
}

// Public studio registry: valid records, local routes and canonical AGENT/FAULT links.
{
  try {
    const registry=JSON.parse(fs.readFileSync('data/products.json','utf8'));
    const ids=new Set();
    for(const p of registry.products){
      if(!p.id||ids.has(p.id))fail('data/products.json','missing or duplicate product ID '+p.id);
      ids.add(p.id);
      if(!p.name||!p.status||!p.description||!p.limits||!p.access||!Array.isArray(p.aliases))fail('data/products.json','incomplete product '+p.id);
      if(!Object.hasOwn(registry.studio.divisions,p.division))fail('data/products.json','invalid division '+p.id);
      const dest=local('index.html',p.route);
      if(p.id==='kappadex'){
        if(p.route!=='https://kappadex.site/'||p.actionUrl!==p.route||p.editorial?.exhibit)fail('data/products.json','KappaDex must use its dedicated site only');
      }else if(['inklith','inklith-lite','inklith-motion'].includes(p.id)){
        const routes={inklith:'https://inklith.ink/','inklith-lite':'https://inklith.ink/#inklith-lite','inklith-motion':'https://inklith.ink/#artwork-studies'};
        if(p.route!==routes[p.id]||(p.id!=='inklith-lite'&&p.actionUrl!==p.route))fail('data/products.json','INKLITH must use dedicated product navigation '+p.id);
      }else if(p.id==='agent-fault'){
        if(p.route!=='https://agentfault.site/')fail('data/products.json','AGENT/FAULT must use dedicated website navigation');
      }else if(p.id==='small-gods'){
        if(p.route!=='https://sgld.online/'||p.actionUrl!==p.route)fail('data/products.json','SG,LD must use dedicated website navigation');
      }else if(p.id==='awentities'){
        if(p.route!=='https://awentities.online/'||p.actionUrl!==p.route||p.launchTargets?.browser!=='https://awentities.online/play.html')fail('data/products.json','AWEntities must use dedicated official game website navigation');
      }else if(!dest||!fileSet.has(dest.file))fail('data/products.json','missing public route '+p.route);
    }
    const directory=html.get('discover/index.html')||'';
    for(const p of registry.products){
      if(!p.type||!p.stageKey||!p.experience||!p.actionLabel||!p.actionUrl)fail('data/products.json','missing discovery metadata '+p.id);
      if(p.visibility==='unlisted'?directory.includes('data-product-id="'+p.id+'"'):!directory.includes('data-product-id="'+p.id+'"'))fail('discover/index.html','visibility mismatch '+p.id);
      const target=local('index.html',p.actionUrl);
      if(target&&!fileSet.has(target.file))fail('data/products.json','missing action destination '+p.actionUrl);
    }
    const directoryIds=[...directory.matchAll(/data-product-id="([^"]+)"/g)].map(m=>m[1]);
    for(const m of directory.matchAll(/<article\b[^>]*data-product-id="([^"]+)"[^>]*>/g)){const p=registry.products.find(p=>p.id===m[1]);if(!p||!m[0].includes('data-stage="'+p.stageKey+'"'))fail('discover/index.html','stage mismatch '+m[1]);}
    if(!directory.includes('id="directory-stage"'))fail('discover/index.html','missing stage filter');
    if(directoryIds.length!==registry.products.filter(p=>p.visibility!=='unlisted').length||new Set(directoryIds).size!==directoryIds.length)fail('discover/index.html','directory and registry inventory mismatch');
    const featured=registry.products.filter(p=>p.featuredRank).sort((a,b)=>a.featuredRank-b.featuredRank).map(p=>p.id);
    const home=html.get('index.html')||'';
    const experience=home.match(/<section class="gkl-experience"[\s\S]*?<\/section>/)?.[0]||'';
    const actual=[...experience.matchAll(/data-product-id="([^"]+)"/g)].map(m=>m[1]);
    if(featured.join(',')!==actual.join(','))fail('index.html','curated working projects order mismatch');
    for(const p of ["playground/index.html","playground/not-to-scale/index.html","card-games/not-to-scale/index.html","flowglass/index.html","filingproof/index.html","courtflow/index.html","tools/handoff-atlas/index.html","work/courtflow/index.html","work/flowglass/index.html","tools/lorelock/index.html","tools/kappabench/index.html"]){
      const page=html.get(p)||'';
      if(!page.includes('name="robots" content="noindex,follow"'))fail(p,'unlisted route missing noindex');
      if(urls.includes(domain+'/'+p.replace(/index\.html$/,'')))fail('sitemap.xml','unlisted route indexed '+p);
    }
    const af=registry.products.find(p=>p.id==='agent-fault');
    for(const target of Object.values(af.launchTargets)){
      for(const page of ['index.html','card-games/index.html','card-games/agent-fault/index.html']){
        if(!(html.get(page)||'').includes(target))fail(page,'canonical AGENT/FAULT launch URL missing');
      }
    }
    if(!(html.get('index.html')||'').includes('property="og:image" content="https://greenkappalabs.art/assets/greenkappa-logo.png"'))fail('index.html','studio sharing logo missing');
  }catch(e){fail('data/products.json','invalid registry: '+e.message);}
}

// Parent portfolio navigation must use dedicated product websites. Existing product-specific pages, embedded media and demos stay intact.
const localProductNavigation=p=>/^\/(?:tools\/(?:creator-kappadex|kappadex)|work\/(?:agent-fault|kappadex))(?:\/|$)/i.test(p)||(/^\/card-games\/(?:agent-fault|small-gods-large-debts)(?:\/|$)/i.test(p)&&(!/\.[a-z0-9]+$/i.test(p)||/\.html$/i.test(p)));
for(const [file,markup] of html){
  if(/^(?:card-games\/(?:agent-fault|small-gods-large-debts)\/|tools\/(?:creator-kappadex|kappadex)\/|work\/(?:agent-fault|kappadex)\/)/.test(file))continue;
  for(const m of markup.matchAll(/<a\b[^>]*\bhref=["']([^"']+)["']/gi)){
    let u;try{u=new URL(m[1],domain+'/'+file);}catch{continue;}
    if(u.origin===domain&&localProductNavigation(u.pathname))fail(file,'legacy parent-site product navigation '+m[1]);
  }
}
for(const [file,url] of [['index.html','https://sgld.online/'],['card-games/index.html','https://sgld.online/'],['discover/index.html','https://sgld.online/'],['index.html','https://agentfault.site/'],['card-games/index.html','https://agentfault.site/'],['discover/index.html','https://agentfault.site/'],['tools/index.html','https://kappadex.site/'],['discover/index.html','https://kappadex.site/']])if(!(html.get(file)||'').includes(url))fail(file,'dedicated website destination missing '+url);
console.log('CHECK: standalone product navigation; existing source pages and dependencies preserved');
if((html.get('index.html')||'').includes('id="featured-productions"'))fail('index.html','redundant featured portfolio grid restored');
if(issues.length){console.error('SITE INTEGRITY FAILURES: '+issues.length);for(const x of issues)console.error(' - '+x);process.exitCode=1}else console.log('PASS: '+html.size+' HTML documents, '+checked+' local resources, '+all.filter(x=>x.endsWith('.css')).length+' CSS files, '+routes.length+' canonical routes and sitemap coverage.');

// Native, original demonstration fixtures. Validation against the pinned product models was separately executed in the authoring session; these regression checks protect the shipped inputs.
{
 const m=JSON.parse(fs.readFileSync('assets/gkl-evolution/samples/threshold-monomith.json','utf8')),l=JSON.parse(fs.readFileSync('assets/gkl-evolution/samples/threshold-lorepress.json','utf8'));
 const ids=new Set(m.blocks.map(b=>b.id));
 if(m.version!==1||m.title!=='The Lantern at the Threshold'||m.shots.length!==4||m.cues.length!==1||m.shots.reduce((n,s)=>n+s.duration,0)!==16||[...m.shots,...m.cues].some(s=>s.links.some(id=>!ids.has(id)))||m.shots.some(s=>s.image))throw Error('MONOMITH sample drift');
 const ps=new Set(l.book.pages.map(p=>p.id));
 if(l.schema!=='lorepress.spf.project.v1'||l.theme!=='mythic-atlas'||l.book.title!==m.title||ps.size!==2||Object.keys(l.assets).length||l.book.approved_player_exports.length||l.book.pages.flatMap(p=>p.layout==='columns'?p.columns.flat():p.blocks).some(b=>b.type==='xref'&&!ps.has(b.target)))throw Error('LorePress sample drift');
 for(const [page,file] of [['tools/monomith/index.html','assets/gkl-evolution/samples/threshold-monomith.json'],['tools/lorepress/index.html','assets/gkl-evolution/samples/threshold-lorepress.json']])if(!fs.readFileSync(page,'utf8').includes('href="/'+file+'" download='))throw Error('Missing native sample download '+page);
 console.log('PASS: original native product sample contracts, references and download links');
}

// Existing public media, exact source blobs and intended placements.
{
 const m=JSON.parse(fs.readFileSync('assets/gkl-evolution/public-media.json','utf8'));
 if(m.schema!=='greenkappa.website-media.v1'||m.assets.length!==19||new Set(m.assets.map(a=>a.id)).size!==m.assets.length)throw Error('Media inventory mismatch');
 for(const a of m.assets){const bytes=fs.readFileSync(a.path),sha=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');if(sha!==a.blob||bytes.length!==a.bytes)throw Error('Media drift '+a.path);for(const page of a.placements){if(!fs.readFileSync(page,'utf8').includes('/'+a.path))throw Error('Missing media placement '+page+' '+a.id);}}
 console.log('PASS: curated public media inventory and exact source bytes');
}
