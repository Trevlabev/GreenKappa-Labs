import {chromium} from "playwright";
import assert from "node:assert/strict";
import {readFile,writeFile} from "node:fs/promises";
const b=await chromium.launch({headless:true});
const fixture=target=>{
 const data=[["vf-a","soi-a"],["vf-b","soi-b"],[target?"vf-new":"vf-old",target?"soi-new":"soi-old"]],registry={version:2,groups:data.map(([id,objectId])=>({id:objectId,parentId:null,kind:"other",name:"Shared label",members:[id]})).concat({id:"soi-changing",parentId:null,kind:"other",name:"Changing object",members:target?["vf-new-c1","vf-new-c2"]:["vf-old-c"]})};
 const a='<path id="vf-a" data-vf-label="Shared label" d="'+(target?'M90 35 C95 55 75 78 53 75 Q32 73 24 48 Q33 22 55 16 Q76 17 90 35Z':'M20 50 Q35 10 60 18 Q90 35 70 68 Q35 85 20 50Z')+'" fill="'+(target?'#527bd5':'#bd553d')+'"/>';
 const c='<circle id="vf-b" data-vf-label="Shared label" cx="'+(target?100:80)+'" cy="60" r="'+(target?17:10)+'" fill="#41a48a"/>';
 const changing=target?'<circle id="vf-new-c1" cx="52" cy="65" r="6" fill="#b58ad5"/><circle id="vf-new-c2" cx="67" cy="68" r="7" fill="#b58ad5"/>':'<ellipse id="vf-old-c" cx="60" cy="65" rx="14" ry="6" fill="#c29ad2"/>';
 const other='<rect id="'+data[2][0]+'" data-vf-label="Shared label" x="8" y="65" width="12" height="12" fill="#eebb66"/>';
 return {version:1,id:target?"vf-target":"vf-source",name:"Correspondence fixture",svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 90" data-vf-logical-groups=\''+JSON.stringify(registry)+'\'>'+(target?c+a:a+c)+changing+other+'</svg>',effects:{}};
};
try{
 const context=await b.newContext({viewport:{width:1366,height:900},acceptDownloads:true}),page=await context.newPage(),at=s=>page.locator(s),errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());await context.route("**/api/**",r=>r.fulfill({json:{}}));
 await page.goto("http://127.0.0.1:8765/index.html?experience=0");await at("#document-status").filter({hasText:"Unified local project ready"}).waitFor({state:"attached"});
 const grab=async(p,s)=>{const d=p.waitForEvent("download",{timeout:45000});await p.locator(s).click();return readFile(await(await d).path());};
 const pkg=async target=>{await at("#import-project").setInputFiles({name:"correspondence.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(fixture(target)))});await at("#stage #"+(target?"vf-new":"vf-old")).waitFor({state:"attached"});await at('.workspaces button[data-workspace="production"]').click();await at('.tabs button[data-tab="export"]').click();await at("#motion-edge").selectOption("750");return grab(page,"#export-motion");};
 const source=await pkg(false),target=await pkg(true),editor=await context.newPage(),el=s=>editor.locator(s);editor.on("pageerror",e=>errors.push(e.message));editor.on("dialog",d=>d.accept());await editor.goto("http://127.0.0.1:8765/motion-assist.html");await el('[data-workspace="transform"]').click();
 await el("#transform-source-file").setInputFiles({name:"source.zip",mimeType:"application/zip",buffer:source});await el("#transform-source-layers input").first().waitFor();
 await el("#transform-target-file").setInputFiles({name:"target.zip",mimeType:"application/zip",buffer:target});await el("#transform-target-layers input").first().waitFor();
 await el("#transform-duration").fill("1");await el("#transform-end").fill("1");
 await el('#transform-source-layers input[value="layer-00001"]').check();
 await el('#transform-target-layers input[value="layer-00002"]').check();
 await el("#transform-arc-y").fill("0");
 await el("#transform-interpolation").selectOption("native-when-compatible");
 await el("#transform-add").click();await el("#transform-status").filter({hasText:"0 native editable path mapping(s)"}).waitFor();
 await el("#transform-mappings button").first().click();
 await el("#transform-interpolation").selectOption("aligned-contour");
 await el("#transform-add").click();await el("#transform-status").filter({hasText:"1 native editable path mapping(s)"}).waitFor();
 assert.match(await el("#transform-mappings button").first().textContent(),/aligned contour/);
 const bytes=await grab(editor,"#transform-save"),plan=JSON.parse(bytes.toString());assert.equal(plan.clips[0].interpolation,"aligned-contour");
 const pixels=()=>el("#transform-canvas").evaluate(c=>c.toDataURL());const first=await pixels();await el("#transform-scrub").fill("500");const mid=await pixels();const nativeFrame=await grab(editor,"#transform-vector-frame");assert.match(nativeFrame.toString(),/ C/);assert.equal((nativeFrame.toString().match(/<path /g)||[]).length,1);
 if(process.env.INKLITH_EVIDENCE_DIR){await writeFile(process.env.INKLITH_EVIDENCE_DIR+"/aligned-contour-midpoint.svg",nativeFrame);await editor.screenshot({path:process.env.INKLITH_EVIDENCE_DIR+"/aligned-contour-actual.png"});}
 await el("#transform-scrub").fill("1000");const last=await pixels();assert.notEqual(first,mid);assert.notEqual(mid,last);
 await el("#transform-open-plan").setInputFiles({name:"aligned.json",mimeType:"application/json",buffer:bytes});await el("#transform-status").filter({hasText:"1 native editable path mapping(s)"}).waitFor();await el("#transform-scrub").fill("500");assert.equal(await pixels(),mid);
 await el("#transform-format").selectOption("gif");await el("#transform-size").selectOption("480");await el("#transform-export").click();await el("#transform-download").waitFor({state:"visible",timeout:60000});const gif=await grab(editor,"#transform-download");assert.equal(gif.subarray(0,3).toString(),"GIF");
 if(process.env.INKLITH_EVIDENCE_DIR)await writeFile(process.env.INKLITH_EVIDENCE_DIR+"/aligned-contour.gif",gif);
 await at("#import-svg").setInputFiles({name:"editable-midpoint.svg",mimeType:"image/svg+xml",buffer:nativeFrame});await at("#stage svg path[data-vf-label^='Matched path']").waitFor({state:"attached"});assert.equal(await at("#stage svg path[data-vf-label^='Matched path']").count(),1);
 assert.deepEqual(errors,[]);console.log("Unequal curved contour alignment: legacy raster fallback, explicit editable native match, saved plan reopens identically, GIF export, native SVG reimport PASS");
}finally{await b.close();}
