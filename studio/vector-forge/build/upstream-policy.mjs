import {readFile} from "node:fs/promises";
export async function readUpstreamRegistry(){return JSON.parse(await readFile(new URL("./upstream-registry.json",import.meta.url),"utf8"));}
export function validateUpstreamRegistry(r){
 if(r.schemaVersion!==1||!Array.isArray(r.candidates)||r.candidates.length!==28)throw Error("Invalid research registry.");
 const repos=new Set();for(const c of r.candidates){if(!/^[\w.-]+\/[\w.-]+$/.test(c.repository)||repos.has(c.repository)||!/^[a-f0-9]{40}$/.test(c.commit)||c.approvedForRuntime!==false)throw Error("Invalid or unapproved candidate: "+c.repository);repos.add(c.repository);if(c.archiveIntegrity==="sha256-and-zip-verified"&&!/^[A-F0-9]{64}$/.test(c.verifiedArchiveSha256))throw Error("Missing verified hash: "+c.repository);}
 if(r.existingRuntime?.length!==1||r.existingRuntime[0].package!=="ag-psd"||r.existingRuntime[0].version!=="34.1.0"||!/^sha512-[A-Za-z0-9+/]{86}==$/.test(r.existingRuntime[0].rootIntegrity||""))throw Error("Unexpected PSD runtime pin.");
 return r;
}
export function verifyPSDLock(lock,pin){
 if(!lock||![2,3].includes(lock.lockfileVersion)||!lock.packages)throw Error("Missing package lock.");
 const expected=[{package:pin.package,version:pin.version,integrity:pin.rootIntegrity},...pin.dependencies],keys=Object.keys(lock.packages).filter(k=>k!=="");
 if(keys.length!==expected.length||expected.some(p=>!keys.includes("node_modules/"+p.package)))throw Error("Unexpected PSD dependency graph.");
 for(const p of expected){const n=lock.packages["node_modules/"+p.package];if(n.version!==p.version||typeof n.integrity!=="string"||!/^sha512-[A-Za-z0-9+/]{86}==$/.test(n.integrity)||n.integrity!==p.integrity||n.resolved!=="https://registry.npmjs.org/"+p.package+"/-/"+p.package+"-"+p.version+".tgz")throw Error("PSD dependency lock mismatch: "+p.package);}
 const direct=lock.packages["node_modules/"+pin.package].dependencies||{};if(Object.keys(direct).length!==pin.dependencies.length||pin.dependencies.some(p=>direct[p.package]!==p.version))throw Error("Unexpected PSD direct dependencies.");
 return expected.map(p=>({package:p.package,version:p.version,integrity:lock.packages["node_modules/"+p.package].integrity,integrityPinned:!!p.integrity}));
}
