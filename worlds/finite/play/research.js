"use strict";
/* Local-only, structured pilot research records. No automatic evidence from archive. */
const FiniteResearch=(()=>{
 const key="finite-research-v1", conditions=["printed","director","control"], editions=["0.2","earlier-or-unknown"], metrics=["agency","story","ending","pressure"], statuses=["yes","no","unknown"], unitStatuses=["unknown","omitted","resolved","unfinished"], changes=["unknown","none","compressed","expanded","interrupted"], profiles=["unknown","brief","standard","expanded"], familiarity=["unknown","new","some","experienced"];
 const units=["board","tickets","driver","coalition","luggage-choice","conductor-choice","switch","train-epilogue"];
 const finite=(x,min,max)=>typeof x==="number"&&Number.isFinite(x)&&x>=min&&x<=max;
 const whole=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
 const nullable=(x,fn)=>x===null||fn(x);
 const require=(ok,msg)=>{if(!ok)throw Error(msg)};
 function blank(id,archiveId=null){return {version:1,id,archiveId,condition:archiveId?"director":"printed",edition:"0.2",human:false,consent:false,party:4,planned:120,elapsed:null,interruptions:null,clockSeconds:null,closure:"unknown",emergency:"unknown",infoFailure:"unknown",participation:null,workload:null,gmFamiliarity:"unknown",playerFamiliarity:"unknown",rules:"unknown",ratings:[],timing:[]}}
 function normalize(r){
  require(r&&r.version===1&&typeof r.id==="string"&&/^[a-zA-Z0-9-]{1,100}$/.test(r.id),"Invalid record ID/version.");
  require(r.archiveId===null||typeof r.archiveId==="string"&&/^[a-zA-Z0-9-]{1,100}$/.test(r.archiveId),"Invalid archive link.");
  require(r.human===true&&r.consent===true,"Confirm actual human play and permission to retain anonymous observations.");
  require(conditions.includes(r.condition)&&editions.includes(r.edition)&&(!r.archiveId||r.condition==="director"),"Invalid condition or edition.");
  require(whole(r.party,1,12)&&whole(r.planned,30,720)&&nullable(r.elapsed,x=>finite(x,0,1440))&&nullable(r.interruptions,x=>finite(x,0,1440))&&nullable(r.clockSeconds,x=>finite(x,0,86400)),"Invalid session duration or party.");
  require(r.interruptions===null||r.elapsed===null||r.interruptions<=r.elapsed,"Interruptions cannot exceed elapsed wall time.");
  require([r.closure,r.emergency,r.infoFailure].every(x=>statuses.includes(x))&&nullable(r.participation,x=>whole(x,0,r.party))&&nullable(r.workload,x=>whole(x,1,5)),"Invalid session observations.");
  require(familiarity.includes(r.gmFamiliarity)&&familiarity.includes(r.playerFamiliarity)&&["unknown","fallback-d6","established-system"].includes(r.rules),"Invalid context.");
  require(Array.isArray(r.ratings)&&r.ratings.length<=r.party,"Too many participant responses.");
  const ratings=r.ratings.map(x=>{require(x&&metrics.every(m=>nullable(x[m],v=>whole(v,1,5))),"Ratings must be 1–5 or blank.");return Object.fromEntries(metrics.map(m=>[m,x[m]]))}).filter(x=>metrics.some(m=>x[m]!==null));
  require(Array.isArray(r.timing)&&r.timing.length<=units.length,"Invalid timing rows.");
  const seen=new Set(),timing=r.timing.map(x=>{require(x&&units.includes(x.unit)&&!seen.has(x.unit)&&unitStatuses.includes(x.status)&&changes.includes(x.change)&&profiles.includes(x.profile)&&nullable(x.planned,v=>finite(v,1,720))&&nullable(x.actual,v=>finite(v,0,1440)),"Invalid or duplicate timing unit.");seen.add(x.unit);require(x.status!=="omitted"||x.actual===null,"Omitted units cannot have actual duration.");return {unit:x.unit,status:x.status,change:x.change,profile:x.profile,planned:x.planned,actual:x.actual}});
  return {version:1,id:r.id,archiveId:r.archiveId,condition:r.condition,edition:r.edition,human:true,consent:true,party:r.party,planned:r.planned,elapsed:r.elapsed,interruptions:r.interruptions,clockSeconds:r.clockSeconds,closure:r.closure,emergency:r.emergency,infoFailure:r.infoFailure,participation:r.participation,workload:r.workload,gmFamiliarity:r.gmFamiliarity,playerFamiliarity:r.playerFamiliarity,rules:r.rules,ratings,timing};
 }
 function read(){const raw=localStorage.getItem(key),rows=raw===null?[]:JSON.parse(raw);require(Array.isArray(rows)&&rows.length<=500,"Invalid local research store.");return rows.map(normalize)}
 function save(r){const v=normalize(r),rows=read();require(!v.archiveId||!rows.some(x=>x.archiveId===v.archiveId&&x.id!==v.id),"This archive already has a research record.");const next=[v,...rows.filter(x=>x.id!==v.id)];require(next.length<=500,"Research store full; export and remove records.");localStorage.setItem(key,JSON.stringify(next));return v}
 function remove(id){localStorage.setItem(key,JSON.stringify(read().filter(x=>x.id!==id)))}
 function exportData(rows){return {type:"finite.research",version:1,adventure:"last-train",records:rows.map(normalize).map(({archiveId,...r})=>({...r,archiveId:null}))}}
 function merge(packet){
  require(packet?.type==="finite.research"&&packet.version===1&&packet.adventure==="last-train"&&Array.isArray(packet.records)&&packet.records.length<=500,"Invalid research dataset.");
  const rows=read(),by=new Map(rows.map(r=>[r.id,r]));let added=0,skipped=0;
  for(const raw of packet.records){const r=normalize({...raw,archiveId:null});if(by.has(r.id)){skipped++;continue}by.set(r.id,r);added++}
  require(by.size<=500,"Research store limit exceeded.");localStorage.setItem(key,JSON.stringify([...by.values()]));return {added,skipped};
 }
 function fromArchive(r,id,current){
  require(r?.state?.adventure?.id==="last-train","Only the FINITE-001 pilot can seed research.");
  const s=r.state,v=blank(id,r.id);v.edition=JSON.stringify(s.adventure)===JSON.stringify(current)?"0.2":"earlier-or-unknown";v.party=Number.isInteger(s.setup?.party)&&s.setup.party>=1&&s.setup.party<=12?s.setup.party:4;v.planned=s.adventure.duration;v.clockSeconds=r.stats.elapsedSeconds;
  v.timing=flatten(s.adventure).filter(x=>units.includes(x.e.id)).map(x=>{const o=s.results[x.e.id],p=selectedProfile(s,x.e);return {unit:x.e.id,status:o?"resolved":s.active===x.e.id?"unfinished":"unknown",change:"unknown",profile:p.id,planned:p.minutes,actual:o&&Number.isFinite(o.seconds)?o.seconds/60:null}});
  return v;
 }
 function mean(values){return {n:values.length,mean:values.length?values.reduce((a,b)=>a+b,0)/values.length:null}}
 function summarize(records){
  const rs=records.map(normalize),n=rs.length;
  const completion={yes:0,no:0,unknown:0};for(const r of rs){if(r.closure==="no"||r.elapsed!==null&&r.elapsed>r.planned)completion.no++;else if(r.closure==="yes"&&r.elapsed!==null)completion.yes++;else completion.unknown++}
  const binary=k=>({yes:rs.filter(r=>r[k]==="yes").length,no:rs.filter(r=>r[k]==="no").length,unknown:rs.filter(r=>r[k]==="unknown").length});
  const ratings=Object.fromEntries(metrics.map(k=>[k,mean(rs.flatMap(r=>r.ratings.map(x=>x[k])).filter(x=>x!==null))]));
  const timing=[];for(const unit of units)for(const profile of profiles.filter(x=>x!=="unknown")){const rows=rs.flatMap(r=>r.timing).filter(x=>x.unit===unit&&x.profile===profile&&x.status==="resolved"&&x.actual!==null&&x.planned!==null);if(rows.length)timing.push({unit,profile,n:rows.length,planned:mean(rows.map(x=>x.planned)).mean,actual:mean(rows.map(x=>x.actual)).mean,overruns:rows.filter(x=>x.actual>x.planned).length})}
  return {n,completion,completionRate:n?completion.yes/n:null,emergency:binary("emergency"),infoFailure:binary("infoFailure"),ratings,workload:mean(rs.map(r=>r.workload).filter(x=>x!==null)),participation:{known:rs.filter(r=>r.participation!==null).length,all:rs.filter(r=>r.participation===r.party).length},responses:rs.reduce((s,r)=>s+r.ratings.length,0),expected:rs.reduce((s,r)=>s+r.party,0),timing,changes:Object.fromEntries(changes.map(c=>[c,rs.flatMap(r=>r.timing).filter(t=>t.change===c).length])),omitted:rs.flatMap(r=>r.timing).filter(t=>t.status==="omitted").length};
 }
 return {key,conditions,editions,metrics,statuses,unitStatuses,changes,profiles,familiarity,units,blank,normalize,read,save,remove,exportData,merge,fromArchive,summarize};
})();
