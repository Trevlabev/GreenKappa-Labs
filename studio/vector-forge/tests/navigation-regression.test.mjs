import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {WORKSPACES,routeFor,stageFor,initialTabs} from "../workspace-routes.mjs";
const app=readFileSync(new URL("../app.mjs",import.meta.url),"utf8");
const css=readFileSync(new URL("../studio.css",import.meta.url),"utf8");
test("navigation never uses body routing metadata as hideable inspector panels",()=>{
 assert.match(app,/querySelectorAll\("\.inspector section\[data-panel\]"\)/);
 assert.match(app,/querySelectorAll\("\.workspaces button\[data-workspace\]"\)/);
 assert.match(app,/document\.body\.dataset\.activePanel=tab/);
 assert.match(app,/document\.body\.dataset\.activeWorkspace=w/);
 assert.doesNotMatch(app,/document\.body\.dataset\.(?:panel|workspace)\s*=/);
 assert.doesNotMatch(css,/body\[data-(?:panel|workspace)(?:=|\])/);
});
test("exercise actual setPanel and workspaceChrome through every ordered panel transition",()=>{
 const make=(dataset={})=>({dataset,hidden:false,childNodes:[],textContent:"",classList:{toggle(){},remove(){}},setAttribute(){},replaceChildren(){this.childNodes=[];},append(b){this.childNodes.push(b);}});
 const panels=Object.values(WORKSPACES).flatMap(w=>w.panels),sections=panels.map(panel=>make({panel})),tabs=panels.map(tab=>make({tab})),nav=Object.keys(WORKSPACES).map(workspace=>make({workspace}));
 const body=make(),elements=new Map(),$=id=>{if(!elements.has(id))elements.set(id,make());return elements.get(id);};
 const doc={body,createElement:()=>make(),querySelectorAll(selector){switch(selector){case ".inspector section[data-panel]":return sections;case ".tabs button[data-tab]":return tabs;case ".workspaces button[data-workspace]":return nav;case ".tool-rail button":return [];case "[data-panel]":return [...sections,...(body.dataset.panel?[body]:[])];default:throw Error("Unexpected selector: "+selector);}}};
 const code=app.slice(app.indexOf(" function workspaceChrome("),app.indexOf(' for(const tab of document.querySelectorAll(".tabs button[data-tab]"))'));
 assert.ok(code.includes("function setPanel"));
 const navigation=new Function("document","$","WORKSPACES","routeFor","stageFor","initialTabs",`let state=null,transformDrag=null,rasterStroke=null,sculptDrag=null,activeWorkspace="studio",activeTabs=initialTabs(),reviewKind=null,history=[],future=[],layerIsolation=null,isolationExitCount=0,wholeTransformIds=null,layerPickMode=false,pickCancelCount=0;const panelTitles=Object.fromEntries(Object.values(WORKSPACES).flatMap(w=>w.panels).map(p=>[p,p])),quickActions={},localStorage={setItem(){}};const exitLayerIsolation=(refresh=true)=>{if(refresh!==false)throw Error("Navigation must not rebuild the inspector during isolation exit");if(layerIsolation){layerIsolation=null;isolationExitCount++;}};const cancelLayerPick=()=>{layerPickMode=false;pickCancelCount++;};const syncFittedPrintDesk=()=>{},clearOpacityPreview=()=>{},closeReview=()=>{},compositionButtons=()=>{},nativeLoad=async()=>{},nativeStatus=()=>{},requestAnimationFrame=()=>{};${code};return {select:setPanel,isolate:()=>{layerIsolation={id:"test-layer"};},isolated:()=>!!layerIsolation,exits:()=>isolationExitCount,preparePick:()=>{layerPickMode=true;wholeTransformIds=["test-layer"];},picking:()=>layerPickMode,whole:()=>wholeTransformIds,pickCancels:()=>pickCancelCount};`)(doc,$,WORKSPACES,routeFor,stageFor,initialTabs);
 const {select}=navigation;
 let count=0;
 for(const first of panels)for(const second of panels){select(first);select(second);assert.equal(body.hidden,false,first+" → "+second);assert.deepEqual(sections.filter(e=>!e.hidden).map(e=>e.dataset.panel),[second]);assert.equal(body.dataset.activePanel,second);assert.equal(body.dataset.activeWorkspace,routeFor(second));for(const id of ["project","shared","assets","placement"])assert.equal($(id+"-stage").hidden,stageFor(second)!==id);assert.equal($("native-stage").hidden,second!=="body3d");count++;}
 assert.equal(count,256);
 for(const panel of panels){select("layers");navigation.preparePick();const before=navigation.pickCancels();select(panel);assert.equal(navigation.picking(),false,"cancel picker on "+panel);assert.equal(navigation.pickCancels(),before+1);assert.deepEqual(navigation.whole(),routeFor(panel)==="studio"?["test-layer"]:null,"whole-layer scope on "+panel);}

 // Exercise the newly introduced isolation lifecycle through every real route.
 for(const panel of panels){select("layers");navigation.isolate();const before=navigation.exits();select(panel);const stays=["layers","brush"].includes(panel)&&routeFor(panel)==="studio";assert.equal(navigation.isolated(),stays,"Isolation on route to "+panel);assert.equal(navigation.exits(),before+(stays?0:1));}

});
