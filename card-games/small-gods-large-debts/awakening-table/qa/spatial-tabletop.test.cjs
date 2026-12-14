'use strict';
// v0.9-P spatial presentation: actual projection/seat logic, mocked DOM and source contracts.
// This suite does not render WebGL or certify visual/device quality.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{test}=require('node:test');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const html=read('play.html'),table=read('tabletop-v09.js'),assets=JSON.parse(read('assets.json')).assets;
const core=html.match(/<script type="module">([\s\S]*?)<\/script>/)[1].split("setup();import('./cards3d.js")[0];
const seatPlan=new Function(table.slice(table.indexOf('export function seatPlan('),table.indexOf('function seat(id)')).replace('export function','function')+'\nreturn seatPlan;')();
function el(){return{children:[],classList:{add(){},remove(){},contains(){return false}},setAttribute(k,v){this[k]=v},addEventListener(k,f){this['on'+k]=f},append(...a){this.children.push(...a)},replaceChildren(...a){this.children=a},focus(){},textContent:'',value:'',disabled:false}}
function fixture(count=6){
 const els={},events=[],snapshots=[],doc={getElementById:id=>els[id]??(els[id]=el()),createElement:el};
 const view={sync:x=>snapshots.push(x)};for(const n of ['played','draw','worship','victory','exchange','discard','settlement','covenant','roll'])view[n]=(...a)=>events.push([n,...a]);
 const win={setTimeout(){},SGLDCards:{sync(){}},SGLDTable:view};
 const api=new Function('document','window','Math',core+'\nreturn {set:x=>{s=x;modalOpen=false},projectTableState,notify,draw,beginTurn,finish,render,miracles};')(doc,win,Math);
 const players=['Veshka','Ravel','Gilt','Riff','Nulve','Tally'].slice(0,count).map((name,id)=>({id,name,profile:id?'Creditor':'Human',dev:id===0?9:6,glory:id-2,hand:[api.miracles[id]],used:0,turnPower:false}));
 const s={players,titans:[{id:7,name:'PRIVATE_TITAN',awake:false},{id:0,name:'The Gap That Hungers',awake:true},{id:6,name:'OTHER_PRIVATE_TITAN',awake:false}],deck:api.miracles.slice(count),discard:[],loans:[],turn:0,first:0,round:1,maxRounds:count<=4?5:4,completed:0,events:[],over:false,busy:false,invoked:false,awakened:false,usedMove:false,performed:false,selected:0,discount:1,surcharge:0,phase:'titan',asked:new Set()};
 api.set(s);return {api,s,els,events,snapshots};
}
for(const count of [3,4,5,6])test(count+' distinct seats, inside tabletop footprint, separated by at least 3 units',()=>{
 const seats=seatPlan(count);assert.equal(seats.length,count);assert.deepEqual(seats[0],{x:-6.4,z:5});
 assert.equal(new Set(seats.map(a=>a.x+'|'+a.z)).size,count);
 for(let i=0;i<count;i++){assert.ok(Math.abs(seats[i].x)<9&&Math.abs(seats[i].z)<6);for(let j=i+1;j<count;j++)assert.ok(Math.hypot(seats[i].x-seats[j].x,seats[i].z-seats[j].z)>=3)}
});
test('projection exposes only local hand, counts for rivals, and no sealed Titan ID/name',()=>{
 const {api,s}=fixture();const p=api.projectTableState(s);assert.equal(p.players.length,6);assert.equal(p.players[1].handCount,1);assert.equal(p.players[1].hand,undefined);assert.equal(p.players[1].profile,undefined);assert.deepEqual(p.titans[0],{awake:false});assert.deepEqual(p.titans[2],{awake:false});assert.deepEqual(p.titans[1],{awake:true,id:0,name:'The Gap That Hungers'});assert.deepEqual(p.hand,[{id:'M01',name:api.miracles[0].name,cost:2}]);const json=JSON.stringify(p);for(const card of s.players.slice(1).flatMap(x=>x.hand))assert.ok(!json.includes(card.name));assert.ok(!json.includes('PRIVATE_TITAN'));assert.equal(p.drawCount,12);assert.equal(p.discardCount,0);assert.equal(p.deck,undefined);assert.equal(p.events,undefined);
});
test('projection is detached from engine state and preserves signed Glory, loan due and effective cost',()=>{
 const {api,s}=fixture(3);s.loans=[{borrower:0,lender:1,due:2}];const p=api.projectTableState(s);assert.equal(p.players[0].glory,-2);assert.equal(p.loans[0].due,2);p.players[0].dev=0;p.hand[0].name='changed';p.loans[0].due=99;p.titans[1].name='changed';assert.equal(s.players[0].dev,9);assert.equal(s.players[0].hand[0].name,api.miracles[0].name);assert.equal(s.loans[0].due,2);assert.equal(s.titans[1].name,'The Gap That Hungers');
});
test('render sends only filtered state; actual hidden performance event sends no card payload',()=>{
 const {api,s,events,snapshots}=fixture(3);api.render();assert.equal(snapshots.length,1);assert.equal(snapshots[0].players[1].hand,undefined);api.notify('played','Ravel',s.players[1].hand[0],true,4,1);assert.deepEqual(events[0],['played','Ravel',null,true,4,1]);api.notify('played','Veshka',s.players[0].hand[0],false,3,1);assert.equal(events[1][2].id,'M01');
});
test('actual draw reports count and actor only, no card identity',()=>{
 const {api,s,events}=fixture(3);const before=s.players[1].hand.length;api.draw(s.players[1],2);assert.equal(s.players[1].hand.length,before+2);assert.deepEqual(events,[['draw','Ravel',2]]);
});
test('Worship animation uses actual post-cap gain rather than nominal +3',()=>{
 const {api,s,events}=fixture(3);api.beginTurn();assert.equal(s.players[0].dev,10);assert.deepEqual(events[0],['worship','Veshka',1]);assert.deepEqual(events[1],['draw','Veshka',1]);
});
test('Final Reckoning emits computed winner after state settlement, with no extra Move',()=>{
 const {api,s,events,snapshots}=fixture(3);s.players[1].glory=7;s.players[1].dev=2;s.loans=[{borrower:1,lender:0,due:3}];api.finish();assert.equal(s.over,true);assert.equal(s.loans.length,0);assert.equal(s.players[1].glory,6);assert.deepEqual(events.find(e=>e[0]==='settlement'),['settlement','Ravel','Veshka',2,1]);assert.deepEqual(events.find(e=>e[0]==='victory'),['victory','Ravel',false]);assert.equal(snapshots[snapshots.length-1].over,true);
});
test('no hidden-face draw, rival or Titan URL is specific to secret identity; fail-closed mesh masking',()=>{
 assert.match(table,/t\.awake\?T\(t\.id\):backModel\('titans'\)/);assert.match(table,/p\.handCount/);assert.match(table,/backModel\('miracles'\).*mode:'hidden'/);assert.match(table,/hidden\?backModel\('miracles'\):exact\?M\(card\.id\):null/);assert.match(table,/frontMeshes\.forEach\(o=>\{o\.visible=false\}\)/);assert.match(table,/Concealed model front could not be isolated/);assert.match(table,/hidden\?null:card/);assert.ok(!table.includes('p.hand.map'));
});
test('actual model manifest paths, common backs, and labeled proxies, no source GLB alteration',()=>{
 assert.ok(table.includes(assets.ledger[0].file));assert.ok(table.includes(assets.die[0].file));assert.equal(assets.deities.filter(x=>x.id!=='EIGHT').length,8);assert.equal(assets.titans.length,8);assert.equal(assets.seals.length,8);assert.equal(assets.miracles.length,9);assert.match(table,/exact\?M\(c\.id\):null/);assert.match(table,/PROXY/);assert.match(table,/MODEL UNAVAILABLE/);
});
test('spatial actions forward only to existing legal controls and no separate rule engine',()=>{
 assert.match(table,/latest\?\.ready/);assert.match(table,/if\(target&&!target\.disabled\)target\.click\(\)/);assert.match(table,/t\.awake\?'Invoke':'Awaken'/);assert.match(table,/pointercancel/);assert.match(table,/spatial-actions/);assert.ok(!table.includes('Math.random('));assert.ok(!table.includes('function playCard('));
});
test('natural D8 and Keth result stay separate; repeated roll events queued, no random dice in renderer',()=>{
 assert.match(table,/FACE_.*_TEXTURED/);assert.match(table,/setFromUnitVectors\(normal,V\(0,1,0\)\)/);assert.match(table,/rollQueue\.push\(value\)/);assert.match(table,/latest\.resolvedRoll!==result/);assert.match(table,/next\.resolvedRoll!==next\.roll/);assert.match(html,/notify\('roll',p\.name,t\.name,roll\)/);
});
test('desktop auto-opening, mobile opt-in, and fallback remain present',()=>{
 assert.match(html,/matchMedia\('\(min-width: 800px\)'\)/);assert.match(html,/aria-controls="tabletop-host"/);assert.match(html,/Spatial 3D could not load\. The game remains playable below/);assert.match(table,/webglcontextlost/);assert.match(table,/if\(!visible\|\|contextLost\|\|document\.hidden/);
});
