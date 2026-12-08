/* Voice Studio browser regression tests. Run: node tests/voice-studio-smoke.cjs */
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{
  const pathname=new URL(req.url,'http://localhost').pathname;
  const file=path.join(root,pathname.endsWith('/')?pathname+'index.html':pathname);
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}
  res.setHeader('Content-Type',file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.png')?'image/png':'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});
async function ready(page){await page.waitForFunction(()=>document.getElementById('status').textContent==='Ready'&&!document.getElementById('split').disabled);}
async function saved(page){await page.waitForFunction(()=>!saving&&!settingsTimer);const detail=await page.evaluate(()=>({status:document.getElementById('storage').textContent,storageOK,saving,revision,projectId,takes:takes.length}));assert(detail.storageOK,'Project save failed: '+JSON.stringify(detail));}
async function checkLayout(page){assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'horizontal page overflow');}
async function run(browserType,name,base){
  const browser=await browserType.launch(name==='chromium'?{headless:true,args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']}:{headless:true});
  const context=await browser.newContext({viewport:{width:1366,height:900},acceptDownloads:true});
  if(name==='chromium')await context.grantPermissions(['microphone'],{origin:base});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',d=>d.accept());
  try{
    await page.goto(base+'/tools/voice-studio/');await ready(page);await saved(page);await checkLayout(page);
    await page.locator('#script').fill('First sentence.\n\nSecond segment.');await page.locator('#segmentSize').selectOption('0');await page.locator('#split').click();
    await page.waitForFunction(()=>document.getElementById('readingText').textContent==='First sentence.');
    // Real browser Web Audio recording path on Chromium's synthetic microphone.
    if(name==='chromium'){
      await page.locator('#record').click();await page.waitForFunction(()=>document.getElementById('status').textContent==='Recording');
      await page.waitForTimeout(1250);await page.locator('#stop').click();await ready(page);
      await page.waitForFunction(()=>document.getElementById('count').textContent==='1 takes');
      assert(await page.evaluate(()=>takes[0].raw.size>44&&takes[0].master?.size>44),'capture/master failed');
      await page.getByRole('button',{name:'Use this take',exact:true}).click();
    }else{
      // WebKit uses actual browser offline processing with a deterministic test fixture.
      await page.evaluate(async()=>{const a=Float32Array.from({length:48000},(_,i)=>.1*Math.sin(2*Math.PI*1000*i/48000));const m=await master(a,48000,'balanced',false);const t={id:uid(),segmentId:chosen,base:'TEST_S001_T01',raw:wav(a,48000,24),master:wav(m,48000,24),sr:48000,depth:24,duration:1,peak:.1,preset:'balanced'};addTake(t);accepted[chosen]=t.id;persist();render();});
    }
    await page.locator('#next').click();
    await page.evaluate(()=>{const a=Float32Array.from({length:48000},(_,i)=>.1*Math.sin(2*Math.PI*1000*i/48000));const t={id:uid(),segmentId:chosen,base:'TEST_S002_T01',raw:wav(a,48000,24),master:wav(a,48000,24),sr:48000,depth:24,duration:1,peak:.1,preset:'balanced'};addTake(t);accepted[chosen]=t.id;persist();render();});
    await page.waitForFunction(()=>!document.getElementById('fullMaster').disabled);
    const math=await page.evaluate(async()=>{const a=await assemble('master'),info=await pcmInfo(a),rows=await timeline();return {frames:info.frames,last:rows.at(-1).endSeconds,rate:info.sr};});
    assert.equal(math.frames,Math.round(math.last*math.rate),'timeline/export mismatch');
    const exportWait=page.waitForEvent('download');await page.locator('#fullMaster').click();const download=await exportWait;const output=fs.readFileSync(await download.path());assert.equal(output.toString('ascii',0,4),'RIFF');assert.equal(output.readUInt32LE(24),48000);
    await ready(page);await page.locator('#moveEarlier').click();await page.waitForFunction(()=>segments[0].text==='Second segment.');
    await page.getByRole('button',{name:'Edit / remaster',exact:true}).first().click();await page.locator('.editor canvas').waitFor();await page.locator('.editor select').selectOption('cut');await page.locator('.editor canvas').scrollIntoViewIfNeeded();const box=await page.locator('.editor canvas').boundingBox();
    await page.mouse.move(box.x+box.width*.35,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width*.45,box.y+box.height/2,{steps:5});await page.mouse.up();assert((await page.locator('.editor textarea').inputValue()).includes('-'),'waveform drag did not add cut');await page.getByRole('button',{name:'Close',exact:true}).click();
    await saved(page);const backupWait=page.waitForEvent('download');await page.locator('#backupProject').click();const backup=await backupWait;const backupPath=await backup.path();assert.equal(fs.readFileSync(backupPath).readUInt32LE(0),0x04034b50);
    await ready(page);await page.reload();await ready(page);await page.waitForFunction(()=>takes.length===2&&segments[0].text==='Second segment.');
    await page.locator('#backupInput').setInputFiles(backupPath);await page.waitForFunction(()=>projectTitle.endsWith('(restored)')&&!busy);await saved(page);assert.equal(await page.evaluate(()=>takes.length),2);
    await page.setViewportSize({width:390,height:844});await checkLayout(page);await page.locator('#focusMode').click();assert(await page.locator('#takesPanel').isHidden());await page.locator('#studioMode').click();assert(await page.locator('#takesPanel').isVisible());
    // Explicit text-file import: filename order, CRLF, source metadata, preserved paragraphs, append and duplicate rejection.
    await page.locator('#scriptFormat').selectOption('auto');await page.locator('#scriptDestination').selectOption('replace');
    await page.locator('#scriptFiles').setInputFiles([{name:'02-ending.txt',mimeType:'text/plain',buffer:Buffer.from('Last part.\n---\nFinal line.')},{name:'01-intro.txt',mimeType:'text/plain',buffer:Buffer.from('\uFEFF=== SEGMENT INTRO | Introduction ===\r\nFirst paragraph.\r\n\r\nSecond paragraph.\r\n=== SEGMENT CORE | Core argument ===\r\nMain text.')}]);
    await page.waitForFunction(()=>!busy&&segments.length===4&&segments[0].code==='INTRO');
    assert.deepEqual(await page.evaluate(()=>segments.map(s=>[s.code,s.source,s.text])),[['INTRO','01-intro.txt','First paragraph.\n\nSecond paragraph.'],['CORE','01-intro.txt','Main text.'],['S003','02-ending.txt','Last part.'],['S004','02-ending.txt','Final line.']]);
    assert.equal(await page.evaluate(()=>takes.length),2,'replacing script deleted existing takes');
    assert.match(await page.locator('#filename').textContent(),/_INTRO_T01_RAW\.wav/);
    assert.equal(await page.evaluate(()=>parseScriptText(document.getElementById('script').value,'auto',1).segments.length),4);
    await page.locator('#scriptDestination').selectOption('append');
    await page.locator('#scriptFiles').setInputFiles({name:'03-duplicate.txt',mimeType:'text/plain',buffer:Buffer.from('=== SEGMENT INTRO ===\nDuplicate.')});
    await page.waitForFunction(()=>!busy&&document.getElementById('importStatus').textContent.includes('Duplicate segment ID'));
    assert.equal(await page.evaluate(()=>segments.length),4);
    await page.locator('#scriptFiles').setInputFiles({name:'04-extra.txt',mimeType:'text/plain',buffer:Buffer.from('=== SEGMENT BONUS | Extra ===\nBonus passage.')});
    await page.waitForFunction(()=>!busy&&segments.length===5&&segments[4].code==='BONUS');
    await saved(page);await page.reload();await ready(page);
    await page.waitForFunction(()=>segments.length===5&&segments[0].title==='Introduction'&&segments[4].code==='BONUS');
    const tone=await page.evaluate(()=>{const a=Float32Array.from({length:48000},(_,i)=>.1*Math.sin(2*Math.PI*1000*i/48000));return loudnessMetrics(a,48000);});assert(Math.abs(tone.lufs+23.0)<.15);assert(Math.abs(tone.samplePeak+20)<.01);
    assert.deepEqual(errors,[],'browser page errors');console.log(name+' PASS: real browser startup, storage, script, audio export, waveform editing, ZIP recovery, mobile layout, loudness fixture');
  }catch(e){console.error(name+' diagnostics:',await page.evaluate(()=>({status:document.getElementById('status')?.textContent,storage:document.getElementById('storage')?.textContent,message:document.getElementById('message')?.textContent})).catch(()=>({})),errors);throw e;}finally{await browser.close();}
}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;try{await run(chromium,'chromium',base);await run(webkit,'webkit',base);}finally{server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
