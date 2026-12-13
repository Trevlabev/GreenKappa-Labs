"use strict";
const FiniteStudio=(()=>{
 const keys={library:"finite-library-v1",archive:"finite-session-archive-v1",active:"finite-director-v2",launch:"finite-launch-v1",player:"finite-player-v1"};
 const copy=x=>JSON.parse(JSON.stringify(x));
 function read(k,fallback){const raw=localStorage.getItem(k);return raw===null?fallback:JSON.parse(raw)}
 function write(k,v){localStorage.setItem(k,JSON.stringify(v))}
 function parse(raw){if(raw.length>2*1024*1024)throw Error("File exceeds 2 MB.");return JSON.parse(raw,(k,v)=>{if(["__proto__","constructor","prototype","apiKey","accessToken","providerSettings"].includes(k))throw Error("Disallowed field: "+k);return v})}
 function id(){return typeof crypto!=="undefined"&&crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+"-"+Math.random().toString(36).slice(2)}
 function library(){return read(keys.library,[])}
 function add(a){validate(a);if(a.source?.conversion==="draft")throw Error("Review this TableArc draft in Architect first.");const items=library();const record={key:id(),added:new Date().toISOString(),adventure:copy(a)};items.push(record);write(keys.library,items);return record}
 function remove(key){write(keys.library,library().filter(x=>x.key!==key))}
 function all(){return [{key:"midnight",adventure:sample,builtin:true},{key:"last-train",adventure:lastTrain,builtin:true},...library()]}
 function active(){const s=read(keys.active,null);if(s&&!s.sessionId){s.sessionId=id();write(keys.active,s)}return s}
 function hasWork(s){return !!(s&&(s.elapsed||s.started!==null||s.active||s.closed||s.notes||s.log?.length||Object.keys(s.results||{}).length||s.setup||s.production?.party?.length||Object.keys(s.production?.media||{}).length||s.production?.dice?.length||s.worldClock?.value||s.narrativeLedger?.length||Object.keys(s.narrativeDiscoveries||{}).length||Object.values(s.methodConfirmed||{}).some(Boolean)))}
 function archive(s,now=Date.now()){if(!hasWork(s))return null;const snapshot=copy(s);settle(snapshot,now);snapshot.sessionId=s.sessionId||id();const entry={id:snapshot.sessionId,savedAt:new Date(now).toISOString(),state:snapshot,stats:report(snapshot,now)};const list=read(keys.archive,[]).filter(x=>x.id!==entry.id);list.unshift(entry);write(keys.archive,list);s.sessionId=snapshot.sessionId;return entry}
 function history(){return read(keys.archive,[])}
 function deleteRecord(key){write(keys.archive,history().filter(x=>x.id!==key))}
 function launch(a,setup){validate(a);if(a.source?.conversion==="draft")throw Error("Review the converted draft first.");const payload={id:id(),adventure:copy(a),setup:copy(setup)};write(keys.launch,payload);return payload.id}
 function takeLaunch(token){const p=read(keys.launch,null);return p&&p.id===token?p:null}
 function clearLaunch(){localStorage.removeItem(keys.launch)}
 function publicScene(x){return {title:x.s.title,location:x.s.location,narration:x.s.readAloud}}
 function publish(x){write(keys.player,{...publicScene(x),updatedAt:new Date().toISOString()})}
 function publishPacket(packet){write(keys.player,{...packet,updatedAt:new Date().toISOString()})}
 function clearPlayer(){localStorage.removeItem(keys.player)}
 function player(){return read(keys.player,null)}
 function download(name,data){const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 return {keys,copy,parse,id,library,add,remove,all,active,hasWork,archive,history,deleteRecord,launch,takeLaunch,clearLaunch,publicScene,publish,publishPacket,clearPlayer,player,download};
})();