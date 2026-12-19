// Private research interface; no persistent document schema, storage or network access.
// All exported strings are fixed enum values or trusted build identifiers.
const LEVELS=Object.freeze({OFF:0,ERROR:1,WARN:2,INFO:3,DEBUG:4,TRACE:5,RESEARCH:6});
const OPERATIONS=Object.freeze({
 'application.initialize':'application','auth.check':'auth','network.request':'network',
 'document.save':'document','document.reopen':'document','semantic.grouping':'semantic',
 'semantic.context-review':'semantic','semantic.context-choice':'semantic',
 'geometry.build':'geometry','geometry.validate':'geometry','geometry.export':'geometry','recipe.evaluate':'geometry',
 'asset.match':'asset','reconstruction.propose':'reconstruction','motion.export':'motion',
 'motion.evaluate':'motion','body.project':'body','export.decode':'export','diagnostic.capture':'diagnostic'
});
const CODES=Object.freeze(['OK','INVALID_INPUT','UNSUPPORTED','STALE_REVIEW','CANCELLED','RESOURCE_LIMIT','VALIDATION_FAILED','INTERNAL','AMBIGUOUS','ARTIST_REVIEW','SOURCE_PRESERVED','SOURCE_CHANGED','CAPTURE_EXPIRED']);
const METRICS=Object.freeze(['sourceCount','eligibleCount','protectedCount','degenerateCount','proposalCount','unassignedCount','unsupportedCount','ambiguousCount','alternativeCount','scopeCount','branchCount','chosenBackground','chosenContainer','maskBytes','omittedGroups','validationCount','vertexCount','faceCount','boundaryEdgeCount','nonManifoldEdgeCount','degenerateFaceCount','durationMs','frameCount','byteCount','sourceUnchanged','rejectedCount']);
const STATUSES=Object.freeze(['success','rejected','cancelled','failed','unsupported']);
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
function val(o,k){if(!o||typeof o!=='object')return undefined;const d=Object.getOwnPropertyDescriptor(o,k);return d&&own(d,'value')?d.value:undefined;}
function allowed(o,fields){if(!o||typeof o!=='object'||Array.isArray(o))return false;const keys=Reflect.ownKeys(o);return keys.length<=fields.length&&keys.every(k=>typeof k==='string'&&fields.includes(k)&&own(Object.getOwnPropertyDescriptor(o,k),'value'));}
function enumKey(o,k){return typeof k==='string'&&own(o,k);}
function metrics(o){if(o===undefined)return {};if(!allowed(o,METRICS))return null;const out={};for(const key of METRICS){if(!own(o,key))continue;const x=val(o,key);if(typeof x!=='number'||!Number.isFinite(x)||x<0||x>1e9)return null;out[key]=Math.round(x*1000)/1000;}return out;}
function bounded(x,lo,hi,fallback){return Number.isSafeInteger(x)&&x>=lo&&x<=hi?x:fallback;}
let sessionSequence=0;
function sessionId(){try{const a=new Uint8Array(12);globalThis.crypto.getRandomValues(a);return 'd-'+Array.from(a,x=>x.toString(16).padStart(2,'0')).join('');}catch{return 'd-'+Date.now().toString(36)+'-'+(++sessionSequence).toString(36)+'-'+Math.random().toString(36).slice(2,12);}}
function safeVersion(x){return typeof x==='string'&&/^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(x)?x:null;}
function safeRevision(x){return typeof x==='string'&&/^[0-9a-f]{40}$/.test(x)?x:null;}
const encoder=new TextEncoder();
async function digest(payload){if(!globalThis.crypto?.subtle)throw Error('Independent SHA-256 unavailable');return Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',encoder.encode(JSON.stringify(payload)))),x=>x.toString(16).padStart(2,'0')).join('');}
export function createDiagnosticCore({version,sourceRevision,level='ERROR',capacity=512,maxActive=64,now=()=>performance.now()}={}){
 // Detailed capture requires configure() with a bounded expiry; constructor cannot enable it.
 const sid=sessionId(),cap=bounded(capacity,8,1024,512),activeCap=bounded(maxActive,1,128,64),maxAge=600000;
 let mode=enumKey(LEVELS,level)&&LEVELS[level]<=LEVELS.INFO?level:'ERROR',expiry=null,seq=0,opSeq=0,last=0,overwritten=0,rejected=0,dropped=0,abandoned=0;
 const events=new Array(cap),active=new Map();let head=0,size=0;
 const build=Object.freeze({version:safeVersion(version),sourceRevision:safeRevision(sourceRevision)});
 function clock(){try{let x=now();if(typeof x==='number'&&Number.isFinite(x)&&x>=0)last=Math.max(last,Math.min(x,1e12));}catch{}return last;}
 const safe=(fn,fallback)=>{try{return fn();}catch{dropped++;return fallback;}};
 function expire(t){if(expiry!==null&&t>=expiry){mode='ERROR';expiry=null;}for(const [id,s] of active){if(t-s.start>maxAge){active.delete(id);abandoned++;}}}
 function emit(s,kind,severity,code,m,t){if(!enumKey(LEVELS,severity)||LEVELS[severity]===0||LEVELS[severity]>LEVELS[mode])return;const e={sequence:++seq,session:sid,operation:s.id,trace:s.trace,parent:s.parent,subsystem:s.subsystem,function:s.function,revision:s.revision,kind,severity,code,timeMs:Math.round(t*1000)/1000,metrics:m};if(size===cap){events[head]=e;head=(head+1)%cap;overwritten++;}else{events[(head+size)%cap]=e;size++;}}
 function get(token){return active.get(token);}
 function clear(){events.fill(undefined);active.clear();head=size=0;overwritten=rejected=dropped=abandoned=0;}
 function configure(next,options={}){return safe(()=>{const t=clock();expire(t);if(!enumKey(LEVELS,next)||!allowed(options,['ttlMs'])){rejected++;return false;}const ttl=val(options,'ttlMs');if(LEVELS[next]>LEVELS.INFO&&(!Number.isSafeInteger(ttl)||ttl<1000||ttl>900000)){rejected++;return false;}mode=next;expiry=LEVELS[next]>LEVELS.INFO?t+ttl:null;if(next==='OFF')clear();return true;},false);}
 function begin(operation,options={}){return safe(()=>{const t=clock();expire(t);if(mode==='OFF')return null;if(!enumKey(OPERATIONS,operation)||!allowed(options,['parent','revision'])||active.size>=activeCap){rejected++;return null;}const p=val(options,'parent'),parent=p==null?null:get(p),revision=val(options,'revision')??null;if((p!=null&&!parent)||(revision!==null&&(!Number.isSafeInteger(revision)||revision<0||revision>1e9))){rejected++;return null;}const id=sid+'-o'+(++opSeq),token=Object.freeze({}),s={id,trace:parent?.trace??id,parent:parent?.id??null,subsystem:OPERATIONS[operation],function:operation,revision,start:t};active.set(token,s);emit(s,'begin','TRACE','OK',{},t);return token;},null);}
 function record(token,options={}){return safe(()=>{const t=clock();expire(t);const s=get(token);if(!allowed(options,['kind','severity','code','metrics'])){rejected++;return false;}const kind=val(options,'kind')??'evidence',severity=val(options,'severity')??'DEBUG',code=val(options,'code')??'OK';if(!s||!['evidence','validation','summary'].includes(kind)||!enumKey(LEVELS,severity)||severity==='OFF'||!CODES.includes(code)){rejected++;return false;}const m=metrics(val(options,'metrics'));if(!m){rejected++;return false;}emit(s,kind,severity,code,m,t);return true;},false);}
 function finish(token,options={}){return safe(()=>{const t=clock();expire(t);const s=get(token);if(!s)return false;active.delete(token);if(!allowed(options,['status','code','metrics'])){rejected++;return false;}const status=val(options,'status')??'success',code=val(options,'code')??(status==='success'?'OK':status==='cancelled'?'CANCELLED':'INTERNAL'),m=metrics(val(options,'metrics'));if(!STATUSES.includes(status)||!CODES.includes(code)||!m){rejected++;return false;}const severity=status==='failed'?'ERROR':status==='success'?'INFO':'WARN';emit(s,status,severity,code,{...m,durationMs:Math.round((t-s.start)*1000)/1000},t);return true;},false);}
 function snapshot(){return safe(()=>{const t=clock();expire(t);const copy=[];for(let i=0;i<size;i++){const e=events[(head+i)%cap];copy.push({...e,metrics:{...e.metrics}});}return {manifest:{format:'inklith-diagnostic',version:1,build:{...build},session:sid,captureLevel:mode,detailExpiresAtMs:expiry,capacity:cap,maxActive:activeCap,retained:copy.length,overwritten,rejected,dropped,abandoned,active:active.size,sourceAttachments:false,scope:'local-redacted-metadata',clock:'session-monotonic-ms'},events:copy};},{manifest:{format:'inklith-diagnostic',version:1,captureLevel:'OFF',sourceAttachments:false,failed:true},events:[]});}
 async function exportBundle(){const snap=snapshot(),traces=new Map(),performance=new Map(),validation=[];for(const e of snap.events){let tr=traces.get(e.trace);if(!tr){tr={id:e.trace,operations:new Set(),firstSequence:e.sequence,lastSequence:e.sequence};traces.set(e.trace,tr);}tr.operations.add(e.operation);tr.lastSequence=e.sequence;if(STATUSES.includes(e.kind)){const a=performance.get(e.function)??[];a.push(e.metrics.durationMs);performance.set(e.function,a);}if(e.kind==='validation')validation.push(e.sequence);}
 const payload={...snap,traces:[...traces.values()].map(t=>({...t,operations:[...t.operations]})),performance:[...performance].map(([operation,a])=>{a.sort((x,y)=>x-y);return {operation,count:a.length,medianMs:a[Math.ceil(a.length*.5)-1],p95Ms:a[Math.ceil(a.length*.95)-1],maxMs:a.at(-1)};}),validation:{eventSequences:validation},limitations:['retained-events-only','no-raw-artwork-or-request-content','no-automatic-upload']};return {payload,integrity:{algorithm:'SHA-256',scope:'UTF-8 JSON.stringify(payload)',digest:await digest(payload)}};}
 const enabled=severity=>safe(()=>{expire(clock());return enumKey(LEVELS,severity)&&LEVELS[severity]>0&&LEVELS[severity]<=LEVELS[mode];},false);
 return Object.freeze({configure,enabled,begin,record,finish,snapshot,exportBundle,clear:()=>safe(()=>{clear();return true;},false)});
}
// Verify integrity of bounded serialized text, not trustworthiness or safe disclosure of arbitrary imports.
export async function verifyDiagnosticBundle(text){try{if(typeof text!=='string'||text.length>2_000_000)return false;const bundle=JSON.parse(text);if(!bundle?.payload||bundle.integrity?.algorithm!=='SHA-256'||bundle.integrity?.scope!=='UTF-8 JSON.stringify(payload)'||!(/^[a-f0-9]{64}$/.test(bundle.integrity?.digest??''))||bundle.payload.manifest?.format!=='inklith-diagnostic'||!Array.isArray(bundle.payload.events)||bundle.payload.events.length>1024)return false;return (await digest(bundle.payload))===bundle.integrity.digest;}catch{return false;}}
