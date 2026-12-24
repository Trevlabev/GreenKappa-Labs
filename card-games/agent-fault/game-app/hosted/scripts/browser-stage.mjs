import { chromium } from 'playwright';
import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
const browser=await chromium.launch({...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const p=await browser.newPage({viewport:{width:960,height:600}});const errors=[];p.on('pageerror',x=>errors.push(x.message));
 const base=process.argv[2]||'http://127.0.0.1:8787';assert.match(base,/^http:\/\/127\.0\.0\.1:\d+$/);await p.goto(base+'/shared-media/chamber/index.html');
 await p.waitForFunction(()=>typeof frameAt==='function'&&document.querySelector('canvas').dataset.cue,{},{timeout:40000});
 await p.waitForTimeout(4100);
 const snapshot=()=>p.locator('canvas').evaluate(c=>({data:c.toDataURL(),room:c.dataset.room,frame:c.dataset.frame,clips:c.dataset.nativeAnimationCount}));
 const a=await snapshot();if(process.env.AF_EVIDENCE)await p.screenshot({path:process.env.AF_EVIDENCE+'/classic-a.png'});await p.waitForTimeout(1500);const b=await snapshot();if(process.env.AF_EVIDENCE)await p.screenshot({path:process.env.AF_EVIDENCE+'/classic-b.png'});
 assert(a.data!==b.data,'actual stage pixels froze after introduction');
 assert.equal(a.room,'testing');assert.equal(a.clips,'2');
 await p.evaluate(()=>window.postMessage({type:'af-chamber-phase',edition:'cascade',phase:'cascade',progress:3},location.origin));
 await p.waitForFunction(()=>document.querySelector('canvas').dataset.room==='containment');await p.waitForTimeout(2000);
 const c=await snapshot();if(process.env.AF_EVIDENCE)await p.screenshot({path:process.env.AF_EVIDENCE+'/cascade-a.png'});await p.waitForTimeout(1500);const d=await snapshot();if(process.env.AF_EVIDENCE)await p.screenshot({path:process.env.AF_EVIDENCE+'/cascade-b.png'});
 assert(c.data!==d.data);assert.equal(c.clips,'30');assert(c.data!==b.data);
 await p.emulateMedia({reducedMotion:'reduce'});await p.waitForTimeout(500);const e=await snapshot();await p.waitForTimeout(500);assert((await snapshot()).data===e.data);assert.deepEqual(errors,[]);console.log('PASS actual continuous room pixels, distinct native environments, reduced motion');
}finally{await browser.close()}
