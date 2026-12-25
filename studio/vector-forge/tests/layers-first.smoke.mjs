import {chromium} from "playwright";import assert from "node:assert/strict";
const b=await chromium.launch({headless:true,...(process.env.INKLITH_TEST_CHROMIUM?{executablePath:process.env.INKLITH_TEST_CHROMIUM}:{}),args:["--no-sandbox"]});
try{for(const [width,height] of [[1366,900],[1180,820],[390,844]]){
 const p=await b.newPage({viewport:{width,height},hasTouch:width<1200});await p.route("**/api/**",r=>r.fulfill({json:{}}));await p.goto("http://127.0.0.1:8765/index.html?experience=1");const $=s=>p.locator(s);await $("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});await $("#experience-layers").click();await $("#object-list .object-row").first().waitFor({state:"visible"});
 const geometry=await p.evaluate(()=>{const rect=s=>document.querySelector(s).getBoundingClientRect().toJSON(),row=rect("#object-list .object-row"),panel=rect("#panel-scroll"),add=rect("#experience-layer-create"),search=rect("#layer-search");return {row,panel,add,search,first:row.bottom<=panel.bottom&&row.top>=panel.top};});
 console.log(width,height,JSON.stringify(geometry));if(process.env.INKLITH_EVIDENCE_DIR&&!geometry.first)await p.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/layers-first-before-"+width+"x"+height+".png"});assert.ok(geometry.first,"First real layer must be visible without scrolling");assert.ok(geometry.row.top>=geometry.add.top&&geometry.row.top>=geometry.search.top);
 if(process.env.INKLITH_EVIDENCE_DIR)await p.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/layers-first-"+width+"x"+height+".png"});
 await p.close();
}}finally{await b.close();}
