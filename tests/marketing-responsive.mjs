import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {chromium} from 'playwright';

// Focused, opt-in responsive acceptance test for the eight marketing pages
// using the shared division breadcrumb/secondary navigation. No app state is
// touched. Browser screenshots are retained as GitHub Actions artifacts.
const origin='http://127.0.0.1:8765';
const routes=[
  ['/worlds/','worlds-overview'],
  ['/worlds/sourcebooks/','worlds-sourcebooks'],
  ['/worlds/adventures/','worlds-adventures'],
  ['/card-games/','games-overview'],
  ['/card-games/not-to-scale/','games-no-such-room'],
  ['/card-games/small-gods-large-debts/','games-small-gods'],
  ['/card-games/playtest/','games-playtesting'],
  ['/tools/','tools-overview']
];
const widths=[320,390,768,1280];
const output=path.resolve('artifacts/marketing-responsive');
fs.mkdirSync(output,{recursive:true});
// GitHub ubuntu-24.04 includes Google Chrome; avoid a large browser download.
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
const reports=[],errors=[];
try{
  for(const width of widths){
    const context=await browser.newContext({
      viewport:{width,height:width<=390?844:900},
      deviceScaleFactor:1,
      isMobile:width<=390,
      hasTouch:width<=390,
      reducedMotion:'reduce'
    });
    const page=await context.newPage();
    page.setDefaultTimeout(8000);
    for(const [route,slug] of routes){
      const currentErrors=[];
      const onError=err=>currentErrors.push(err.message);
      page.on('pageerror',onError);
      const response=await page.goto(origin+route,{waitUntil:'domcontentloaded',timeout:15000});
      await page.evaluate(()=>document.fonts?.ready||Promise.resolve());
      if(route==='/card-games/'){
        const cards=page.locator('.cg-catalog-card');
        const ids=await cards.evaluateAll(nodes=>nodes.map(n=>n.dataset.game));
        if(ids.join(',')!=='small-gods,agent-fault,bi-panic'||await page.locator('.cg-catalog-card:visible').count()!==3){
          errors.push(route+' @ '+width+'px: curated game order or visibility mismatch');
        }
        if(!await cards.last().getByText('18+ · Local pass-and-play prototype',{exact:true}).isVisible()){
          errors.push(route+' @ '+width+'px: adult/local availability missing');
        }
        // Collection artwork should be full-size, not compressed into three equal thumbnails.
        const layout=await cards.evaluateAll(nodes=>nodes.map(n=>{
          const art=n.querySelector('.cg-catalog-art').getBoundingClientRect();
          const card=n.getBoundingClientRect();
          return {artWidth:art.width,cardWidth:card.width,left:card.left,right:card.right};
        }));
        if(layout.some(x=>x.artWidth/x.cardWidth<(width>820?.55:.97)||x.left<-1||x.right>width+1)){
          errors.push(route+' @ '+width+'px: art-led composition is compressed or overflowing');
        }
        if(await page.locator('main video,.cg-gallery,.cg-marquee,.gx-exhibit').count()){
          errors.push(route+' @ '+width+'px: duplicated showcase or technical exhibit');
        }
      }
      if(route==='/card-games/not-to-scale/'){
        const art=page.locator('.nsr-art-study-figure img');
        if(await art.count()!==1){
          errors.push(route+' @ '+width+'px: approved promo artwork absent');
        }else{
          await art.scrollIntoViewIfNeeded({timeout:6000});
          await art.evaluate(img=>img.decode().catch(()=>{}));
          const asset=await art.evaluate(img=>({complete:img.complete,naturalWidth:img.naturalWidth}));
          if(!asset.complete||asset.naturalWidth<=0){
            errors.push(route+' @ '+width+'px: approved promo artwork failed to load');
          }
          await page.evaluate(()=>window.scrollTo(0,0));
        }
        if(!await page.locator('a[href="/playground/not-to-scale/"]').count()){
          errors.push(route+' @ '+width+'px: simplified browser demo link missing');
        }
      }
      // Wait for above-the-fold images so captured hero art is representative,
      // not a blank placeholder produced by premature screenshot timing.
      if(width===390||width===1280){
        await page.evaluate(async()=>{
          const imgs=[...document.images].filter(img=>{
            const b=img.getBoundingClientRect();
            return b.width>24&&b.height>24&&b.bottom>0&&b.top<innerHeight+100;
          });
          await Promise.all(imgs.map(img=>Promise.race([
            img.decode().catch(()=>{}),
            new Promise(resolve=>setTimeout(resolve,6000))
          ])));
        });
      }
      const info=await page.evaluate(()=>{
        const bar=document.querySelector('.gkl-studio-context,.gkl-context-nav,.wn-navigation');
        const trail=bar?.querySelector('nav[aria-label="Breadcrumb"]');
        const links=bar?.querySelector('.gkl-division-nav,.gkl-context-links,.wn-tabs');
        const header=document.querySelector('.site-header');
        const hero=bar?.nextElementSibling;
        const activeTrail=trail?.querySelectorAll('[aria-current="page"]').length||0;
        const activeSection=links?.querySelectorAll('[aria-current="page"]').length||0;
        const barRect=bar?.getBoundingClientRect();
        const linksRect=links?.getBoundingClientRect();
        const heroRect=hero?.getBoundingClientRect();
        const h1=document.querySelector('h1');
        const h1Rect=h1?.getBoundingClientRect();
        const interactive=links?.querySelector('a');
        const interactiveRect=interactive?.getBoundingClientRect();
        const hit=interactiveRect?document.elementFromPoint(interactiveRect.left+interactiveRect.width/2,interactiveRect.top+interactiveRect.height/2):null;
        const firstLinkAccessible=!!interactive&&(hit===interactive||interactive.contains(hit));
        if(links)links.scrollLeft=links.scrollWidth;
        const last=links?.lastElementChild?.getBoundingClientRect();
        // Restore the initial scroll position before capturing screenshots.
        if(links)links.scrollLeft=0;
        return {
          title:document.title,
          viewport:innerWidth,
          scrollWidth:document.documentElement.scrollWidth,
          bodyScrollWidth:document.body.scrollWidth,
          h1Count:document.querySelectorAll('h1').length,
          activeTrail,activeSection,
          breadcrumb:!!trail,
          secondaryNav:!!links,
          barTop:barRect?.top??null,
          barBottom:barRect?.bottom??null,
          heroTop:heroRect?.top??null,
          headerBottom:header?.getBoundingClientRect().bottom??null,
          heroPresent:!!hero,
          h1Right:h1Rect?.right??null,
          linksClientWidth:links?.clientWidth??null,
          linksScrollWidth:links?.scrollWidth??null,
          firstLinkAccessible,
          lastLinkReachable:!!last&&!!linksRect&&last.left>=linksRect.left-4&&last.right<=linksRect.right+4,
          navColor:bar?getComputedStyle(bar).backgroundColor:null,
          horizontalOverflow:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-innerWidth
        };
      });
      reports.push({route,width,...info,errors:currentErrors});
      const key=route+' @ '+width+'px';
      if(!response||response.status()>=400)errors.push(key+': HTTP '+response?.status());
      if(info.h1Count!==1)errors.push(key+': H1 count '+info.h1Count);
      if(!info.breadcrumb||!info.secondaryNav)errors.push(key+': contextual navigation missing');
      if(info.activeTrail!==1||info.activeSection!==1)errors.push(key+': active navigation state invalid');
      if(info.horizontalOverflow>8)errors.push(key+': page overflow by '+info.horizontalOverflow+'px');
      if(info.barBottom!==null&&info.heroTop!==null&&info.heroTop<info.barBottom-2)errors.push(key+': hero overlaps breadcrumb bar');
      if(info.h1Right!==null&&info.h1Right>width+8)errors.push(key+': hero title clipped beyond viewport');
      if(!info.lastLinkReachable)errors.push(key+': last secondary navigation item unreachable');
      if(!info.firstLinkAccessible)errors.push(key+': first section link tap target covered');
      if(currentErrors.length)errors.push(key+': runtime errors '+currentErrors.slice(0,2).join(' / '));
      if(width===390||width===1280){
        await page.screenshot({path:path.join(output,slug+'-'+width+'.png'),fullPage:false,animations:'disabled'});
      }
      page.off('pageerror',onError);
      console.log('CHECK',width,route,'overflow',info.horizontalOverflow,'links',info.linksClientWidth+'/'+info.linksScrollWidth);
    }
    // Editorial foundation: exercise each new actual route at the existing four widths.
    for(const route of ["/studio/","/studio/characters/","/tools/creator-kappadex/","/tools/monomith/","/media/films/","/media/trailers/","/worlds/finite/method/","/card-games/small-gods-large-debts/reliquary/","/card-games/agent-fault/system-failure/","/work/kappadex/","/work/monomith/","/tools/inklith/flagship/","/tools/inklith/lite/","/tools/inklith/motion/","/tools/creator-kappadex/studio/","/tools/creator-kappadex/lite/","/tools/creator-kappadex/link/","/tools/lorepress/","/tools/kappa-motion/overview/","/tools/voice-studio/overview/","/tablearc/voice-director/","/tools/lorelock/","/tools/kappabench/","/work/lorepress/"]){
      const findings=[],onError=err=>findings.push(err.message);
      page.on('pageerror',onError);
      const response=await page.goto(origin+route,{waitUntil:'domcontentloaded',timeout:15000});
      const info=await page.evaluate(()=>({
        h1:document.querySelectorAll('h1').length,
        main:!!document.querySelector('main#main'),
        skip:!!document.querySelector('a[href="#main"].ge-skip'),
        canonical:document.querySelector('link[rel="canonical"]')?.href,
        css:getComputedStyle(document.body).backgroundColor,
        overflow:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-innerWidth,
        primary:document.querySelectorAll('nav[aria-label="Primary navigation"] a').length,
        links:document.querySelectorAll('main a[href]').length
      }));
      const key=route+' @ '+width+'px';
      if(!response||response.status()>=400)errors.push(key+': HTTP '+response?.status());
      if(info.h1!==1||!info.main||!info.skip||info.primary!==8||!info.links)errors.push(key+': invalid editorial structure');
      if(info.canonical!=='https://greenkappalabs.art'+route)errors.push(key+': canonical mismatch');
      if(info.css!=='rgb(11, 23, 19)'||info.overflow>1)errors.push(key+': stylesheet missing or horizontal overflow '+info.overflow);
      await page.keyboard.press('Tab');
      if(await page.evaluate(()=>document.activeElement?.getAttribute('href'))!=='#main')errors.push(key+': skip link not first keyboard target');
      if(route==='/media/trailers/'){const clips=page.locator('#product-film-library video');if(await clips.count()!==3||await clips.evaluateAll(v=>v.some(x=>x.autoplay||!x.controls)))errors.push(key+': trailer controls or inventory');if(await page.locator('#product-film-library track').count()!==1)errors.push(key+': captions missing');}
      if(route==='/media/films/'&&await page.locator('#motion-production-film video[controls]').count()!==1)errors.push(key+': production film missing');
      if(route==='/tools/creator-kappadex/'){
        const shot=page.locator('#kd-interface-evidence img');
        await shot.scrollIntoViewIfNeeded();
        await shot.evaluate(img=>img.decode());
        if(await shot.evaluate(img=>img.naturalWidth!==640||img.naturalHeight!==506))errors.push(key+': interface capture dimensions');
        const clip=page.locator('#kd-holding-evidence video');
        await clip.evaluate(v=>{v.preload='metadata';v.load()});
        await page.waitForFunction(()=>document.querySelector('#kd-holding-evidence video').readyState>=1,{timeout:8000});
        if(await clip.evaluate(v=>!Number.isFinite(v.duration)||v.duration<7||v.duration>9))errors.push(key+': holding clip duration');
      }
      if(route==='/tools/monomith/'||route==='/tools/lorepress/'){
        const sample=page.locator(route.includes('monomith')?'#monomith-demo a[download]':'#lorepress-demo a[download]');
        if(await sample.count()!==1)errors.push(key+': missing native sample download');
        else { const href=await sample.getAttribute('href'); const result=await page.request.get(origin+href); if(!result.ok())errors.push(key+': native sample fetch failed'); else {const doc=await result.json();if(route.includes('monomith')?doc.version!==1||doc.shots.length!==4:doc.schema!=='lorepress.spf.project.v1'||doc.book.pages.length!==2)errors.push(key+': sample contract');}}
      }
      if(route==='/worlds/finite/method/'){
        const out=page.locator('#flexibility');
        if((await out.textContent())!=='15 minutes of flexibility')errors.push(key+': default calculator result');
        await page.locator('#remaining').fill('20');
        if((await out.textContent())!=='-30 minutes of flexibility')errors.push(key+': negative calculator result');
        await page.locator('#remaining').fill('');
        if(!(await out.textContent()).includes('between 0 and 480'))errors.push(key+': invalid calculator input');
      }
      if(findings.length)errors.push(key+': runtime errors '+findings.join(' / '));
      reports.push({route,width,...info,errors:findings});
      page.off('pageerror',onError);
      console.log('CHECK editorial',width,route,'overflow',info.overflow);
    }
    // Preserve the original curated homepage; the redundant editorial card grid is removed.
    await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
    if(await page.locator('#featured-productions').count()!==0||await page.locator('.gkl-experience [data-product-id]').count()!==4)errors.push('homepage @ '+width+': duplicated or missing curated portfolio');
    if(await page.evaluate(()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-innerWidth)>8)errors.push('homepage @ '+width+': overflow');
    for(const [route,id,count] of [['/media/','media-catalog',4]]){
      await page.goto(origin+route,{waitUntil:'domcontentloaded'});
      const grid=page.locator('#'+id+' .ge-feature-card');
      if(await grid.count()!==count)errors.push(route+' @ '+width+': editorial card count');
      if(await page.evaluate(()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-innerWidth)>8)errors.push(route+' @ '+width+': editorial overflow');
      if(await grid.evaluateAll(cards=>cards.some(c=>c.scrollWidth>c.clientWidth+2)))errors.push(route+' @ '+width+': card overflow');
    }
    // Exercise the actual portfolio directory and its four intersecting filters.
    await page.goto(origin+'/discover/?stage=private-alpha',{waitUntil:'domcontentloaded'});
    const cards=page.locator('[data-directory-grid] [data-product-id]:visible');
    if(await cards.count()!==2)errors.push('directory @ '+width+': stage deep link');
    await page.locator('#directory-division').selectOption('games');
    if(!await page.locator('#directory-empty').isVisible())errors.push('directory @ '+width+': intersected filters');
    await page.locator('#directory-reset').click();
    if(await cards.count()!==19||await page.locator('#directory-stage').inputValue()!=='all')errors.push('directory @ '+width+': reset');
    await page.locator('#directory-stage').selectOption('published');
    if(await cards.count()!==2)errors.push('directory @ '+width+': published stage');
    const overflow=await page.evaluate(()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-innerWidth);
    if(overflow>8)errors.push('directory @ '+width+': overflow '+overflow);
    console.log('CHECK directory',width,'stage filters and reset');
    await context.close();
  }
}finally{
  fs.writeFileSync(path.join(output,'measurements.json'),JSON.stringify({measurements:reports,findings:errors},null,2));
  await browser.close();
}
if(errors.length){
  for(const error of errors)console.error('FAIL',error);
  process.exitCode=1;
}else{
  console.log('PASS: 8 existing marketing pages and 24 editorial pages and the portfolio directory at 320, 390, 768 and 1280px; contextual navigation, editorial structure, keyboard access and calculator checks.');
}

await import('./motion-responsive.mjs');
