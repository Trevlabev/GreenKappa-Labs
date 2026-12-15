// Executable DOM-contract regression checks; no browser dependency.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const js=fs.readFileSync('script.js','utf8');
function node(props={}) {
 const handlers={};return Object.assign({hidden:false,value:'',textContent:'',dataset:{},options:[],addEventListener(name,fn){(handlers[name]??=[]).push(fn)},emit(name,event={}){for(const f of handlers[name]||[])f(event)},focus(){this.focused=true},querySelector(){return null},querySelectorAll(){return []},matches(){return false}},props);
}
function run(map={},lists={},href='https://greenkappalabs.art/discover/') {
 const document={querySelector:s=>map[s]||null,querySelectorAll:s=>lists[s]||[],addEventListener(){},documentElement:{},hidden:false};
 const window={addEventListener(){},innerWidth:390,scrollY:0};
 vm.runInNewContext(js,{document,window,location:new URL(href),URL,URLSearchParams,Date,Array,console,setInterval,clearInterval},{timeout:2000});
}
{
 const cards=[node({dataset:{division:'interactive',experience:'try',stage:'public-preview',search:'tablearc lite persistent campaign'}}),node({dataset:{division:'games',experience:'play',stage:'public-prototype',search:'agent fault ai party game'}}),node({dataset:{division:'tools',experience:'try',stage:'private-alpha',search:'inklith lite illustration'}})];
 const directory=node({querySelectorAll:s=>s==='[data-product-id]'?cards:[]});
 const filter=node({hidden:true}),search=node(),division=node({value:'all',options:['all','interactive','games','tools'].map(value=>({value}))}),experience=node({value:'all',options:['all','play','try'].map(value=>({value}))}),stage=node({value:'all',options:['all','public-preview','public-prototype','private-alpha'].map(value=>({value}))}),count=node(),empty=node({hidden:true}),reset=node(),year=node();
 run({'[data-directory-grid]':directory,'.gkl-directory-filters':filter,'#directory-search':search,'#directory-division':division,'#directory-experience':experience,'#directory-stage':stage,'#directory-count':count,'#directory-empty':empty,'#directory-reset':reset,'#year':year});
 assert.equal(filter.hidden,false);assert.equal(count.textContent,'3 of 3 entries');assert.ok(year.textContent,'initialization continues beyond directory');
 search.value='lite';search.emit('input');assert.deepEqual(cards.map(c=>c.hidden),[false,true,false]);
 division.value='tools';division.emit('change');assert.equal(count.textContent,'1 of 3 entries');
 experience.value='play';experience.emit('change');assert.equal(empty.hidden,false);
 reset.emit('click');assert.equal(count.textContent,'3 of 3 entries');assert.equal(empty.hidden,true);assert.equal(search.focused,true);
 stage.value='private-alpha';stage.emit('change');assert.deepEqual(cards.map(c=>c.hidden),[true,true,false]);
 division.value='games';division.emit('change');assert.equal(empty.hidden,false);
 reset.emit('click');assert.equal(stage.value,'all');assert.equal(count.textContent,'3 of 3 entries');
}
{
 const source=node(),status=node({hidden:true,matches:s=>s==='.gkl-native-video-status'});
 const video=node({networkState:0,error:null,querySelector:s=>s==='source'?source:null,closest:s=>s==='.gkl-video-shell'?{nextElementSibling:status}:null});
 run({}, {'video.gkl-studio-native-video':[video]},'https://greenkappalabs.art/');
 source.emit('error');assert.equal(status.hidden,false);
 video.emit('loadedmetadata');assert.equal(status.hidden,true);
 video.emit('error');assert.equal(status.hidden,false);
}
console.log('PASS: directory initialization, search, combined filters, empty state, reset, native media error and recovery.');
