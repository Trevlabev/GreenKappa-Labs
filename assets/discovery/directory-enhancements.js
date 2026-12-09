/* Progressive discovery enhancement. The existing directory owns the filter predicates. */
(()=>{
'use strict';
const nav=document.querySelector('.gkl-directory-intents'),grid=document.querySelector('[data-directory-grid]'),search=document.getElementById('directory-search'),division=document.getElementById('directory-division'),experience=document.getElementById('directory-experience'),reset=document.getElementById('directory-reset');
if(!nav||!grid||!search||!division||!experience||!reset)return;
const cards=[...grid.querySelectorAll('[data-product-id]')],buttons=[];
for(const [value,label] of [['all','All work'],['play','Play'],['try','Try'],['read','Read'],['watch','Watch'],['overview','In development']]){
 const b=document.createElement('button');b.type='button';b.dataset.experienceChoice=value;const count=value==='all'?cards.length:cards.filter(c=>c.dataset.experience===value).length;
 b.textContent=label+' · '+count;b.setAttribute('aria-pressed','false');
 b.addEventListener('click',()=>{experience.value=value;experience.dispatchEvent(new Event('change',{bubbles:true}));});buttons.push(b);nav.append(b);
}
nav.hidden=false;
function reflect(){
 for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.experienceChoice===experience.value));
 const url=new URL(location.href);
 for(const [key,value] of [['division',division.value],['experience',experience.value],['q',search.value.trim()]]){
 if(value&&value!=='all')url.searchParams.set(key,value);else url.searchParams.delete(key);
 }
 try{history.replaceState(history.state,'',url);}catch{}
}
const initial=new URLSearchParams(location.search).get('q');if(initial){search.value=initial;search.dispatchEvent(new Event('input',{bubbles:true}));}
search.addEventListener('input',reflect);division.addEventListener('change',reflect);experience.addEventListener('change',reflect);reset.addEventListener('click',reflect);reflect();
})();
