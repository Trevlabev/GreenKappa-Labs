import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {HOME_TABS,homeTabForPanel,primaryDestination,DESTINATIONS,TOOL_GROUPS,PANEL_GROUPS,currentDestination,PAINT_FIELDS,hexToHSV,hsvToHex,QUICK_ACTIONS,DEFAULT_QUICK_ACTIONS,normalizeQuickActions,DIRECTOR_INTENT,directorInputs,BODY_TOOLS,PRODUCTION_INTENTS} from "../experience.mjs";
import {WORKSPACES} from "../workspace-routes.mjs";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
test("experience shell reaches all existing routes and illustration commands",()=>{
 const panels=new Set(PANEL_GROUPS.flatMap(g=>g.items.map(i=>i[1])).concat(DESTINATIONS.map(d=>d.panel)));
 assert.deepEqual([...panels].sort(),Object.values(WORKSPACES).flatMap(w=>w.panels).sort());
 for(const id of WORKSPACES.studio.tools){assert.ok(TOOL_GROUPS.some(g=>g.items.some(i=>i[1]===id)),id);assert.ok(html.includes('id="'+id+'"'),id);}
 assert.equal(currentDestination("color"),"illustrate");assert.equal(currentDestination("materials"),"illustrate");
 assert.ok(DESTINATIONS.some(d=>d.id==="motion"));
 assert.deepEqual(DESTINATIONS.map(d=>d.label),["Gallery","Illustrate","Tattoo","Motion"]);
 assert.deepEqual(HOME_TABS.map(t=>t.id),["projects","director","body","assets"]);
 for(const [panel,tab] of [["project","projects"],["shared","projects"],["ai","director"],["body3d","body"],["placement","body"],["assets","assets"],["styles",null],["layers",null],["export",null]])assert.equal(homeTabForPanel(panel),tab,panel);
 assert.equal(primaryDestination("library","project"),"gallery");assert.equal(primaryDestination("ai","ai"),"illustrate");assert.equal(primaryDestination("body","body3d"),"tattoo");assert.equal(primaryDestination("body","placement"),"tattoo");assert.equal(primaryDestination("production","print"),"tattoo");assert.equal(primaryDestination("production","preflight"),"tattoo");assert.equal(primaryDestination("studio","layers"),"illustrate");assert.equal(primaryDestination("materials","assets"),"gallery");assert.equal(primaryDestination("materials","styles"),"illustrate");assert.equal(primaryDestination("color","color","tattoo"),"tattoo");assert.equal(primaryDestination("color","color","illustrate"),"illustrate");
});
test("candidate is packaged, explicit and reversible",()=>{
 const prepare=readFileSync(new URL("../worker/prepare.mjs",import.meta.url),"utf8");
 for(const f of ["experience.mjs","experience.css"]){assert.ok(html.includes(f));assert.ok(prepare.includes('"'+f+'"'));}
});

test("HSV ink conversion is lossless at RGB8 and handles hue wrap",()=>{
 for(const c of ["#000000","#ffffff","#ff0000","#00ff00","#0000ff","#32b9af","#8756c9","#f26c48","#16151d","#7f7f7f"])assert.equal(hsvToHex(...hexToHSV(c)),c);
 for(let r=0;r<=255;r+=17)for(let g=0;g<=255;g+=17)for(let b=0;b<=255;b+=17){const c="#"+[r,g,b].map(x=>x.toString(16).padStart(2,"0")).join("");assert.equal(hsvToHex(...hexToHSV(c)),c);}
 assert.equal(hsvToHex(360,1,1),"#ff0000");assert.equal(hsvToHex(-120,1,1),"#0000ff");assert.throws(()=>hexToHSV("invalid"));
});
test("quick rail only exposes real supported editing inputs",()=>{
 for(const ids of Object.values(PAINT_FIELDS))for(const id of ids.filter(Boolean))assert.ok(html.includes('id="'+id+'"'),id);
 assert.equal(PAINT_FIELDS.draw[1],null);assert.equal(PAINT_FIELDS["raster-erase"][2],null);
});

test("QuickMenu accepts only known commands and recovers malformed preferences",()=>{
 assert.deepEqual(normalizeQuickActions(null),[...DEFAULT_QUICK_ACTIONS]);
 assert.deepEqual(normalizeQuickActions(["shape","__proto__",null,"undo","fit","save","extra"]),["shape","draw","brush","undo","fit","save"]);
 assert.equal(new Set(QUICK_ACTIONS.map(a=>a.id)).size,QUICK_ACTIONS.length);
 for(const a of QUICK_ACTIONS.filter(a=>a.kind!=="panel"&&a.kind!=="ink"))assert.ok(html.includes('id="'+a.target+'"'),a.target);
 assert.deepEqual(QUICK_ACTIONS.filter(a=>a.kind==="ink").map(a=>a.target).sort(),["fill","pick"],"Ink intents are exact existing canvas events, covered by actual browser gesture tests.");
 assert.ok(html.includes('id="erase-mode"')&&html.includes('id="brush-mode"'));
});

test("Director input summary describes enabled artwork and image reference controls",()=>{
 assert.deepEqual(Object.keys(DIRECTOR_INTENT).sort(),["create","critique","edit","reconstruct"]);
 assert.deepEqual(directorInputs({task:"create"}),{canvas:false,reference:false,portfolio:false});
 assert.deepEqual(directorInputs({task:"edit",reference:true,referenceLoaded:true,portfolio:true}),{canvas:true,reference:true,portfolio:true});
 assert.deepEqual(directorInputs({task:"create",reference:true,referenceLoaded:false,portfolio:true,imageNative:true}),{canvas:false,reference:false,portfolio:false});
 assert.equal(directorInputs({task:"create",canvas:true}).canvas,true);
});

test("Body Studio camera and tattoo commands remain separate",()=>{
 const camera=BODY_TOOLS.camera.map(([,id])=>id),tattoo=BODY_TOOLS.tattoo.map(([,id])=>id);
 assert.ok(camera.includes("native-mode-orbit")&&camera.includes("native-mode-pan"));
 assert.ok(tattoo.includes("native-mode-move")&&tattoo.includes("native-mode-warp"));
 assert.ok(!camera.some(id=>tattoo.includes(id)));
 for(const id of [...camera,...tattoo])assert.ok(html.includes('id="'+id+'"'),id);
});

test("Production intent groups expose existing exporters without promising unavailable formats",()=>{
 assert.deepEqual(PRODUCTION_INTENTS.map(i=>i.id),["share","edit","tattoo","present","archive","animate"]);
 const ids=PRODUCTION_INTENTS.flatMap(i=>i.formats);
 assert.equal(new Set(ids).size,ids.length);
 for(const id of ids)assert.ok(html.includes('id="'+id+'"'),id);
 assert.ok(ids.includes("export-motion")&&ids.includes("export-complete"));
 assert.ok(!ids.includes("export-jpeg"));
});

import {brushLibraryCategory} from "../experience.mjs";
test("brush library categories classify names without inventing assets",()=>{for(const [name,group] of [["Round ink","Inking"],["soft-airbrush-01","Soft paint"],["stipple-01","Tattoo & stipple"],["bristle-02","Painting"],["graphite pencil","Sketching"],["fabric texture","Texture"],["unclassified","Other tips"]])assert.equal(brushLibraryCategory(name),group);});

import {clampInkPanel} from "../experience.mjs";
test("floating ink panel is clamped to viewport",()=>{assert.deepEqual(clampInkPanel(-20,900,320,400,820,1180),{x:8,y:772});assert.deepEqual(clampInkPanel(900,-10,320,400,820,1180),{x:492,y:8});});
