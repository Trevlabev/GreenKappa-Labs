// Minimal interchange envelope; content is opaque and not safe to render without validation.
export const FORMAT = "inklith.document";
export const VERSION = 1;
const TYPES = new Set(["vector","raster","procedural","reference"]);
const nonempty = x => typeof x === "string" && x.trim().length > 0;
const clone = x => JSON.parse(JSON.stringify(x));
export function validateDocument(d) {
 if (!d || d.format !== FORMAT || d.version !== VERSION) throw new Error("Unsupported document format/version");
 if (!nonempty(d.id) || !nonempty(d.name)) throw new Error("Document identity required");
 if (!d.canvas || ![d.canvas.width,d.canvas.height].every(x=>Number.isSafeInteger(x)&&x>0)) throw new Error("Invalid canvas dimensions");
 if (!Array.isArray(d.layers)) throw new Error("Layer array required");
 const ids = new Set();
 for (const l of d.layers) {
  if (!l || !nonempty(l.id) || ids.has(l.id) || !nonempty(l.name) || !TYPES.has(l.type)) throw new Error("Invalid or duplicate layer");
  if (typeof l.visible !== "boolean" || typeof l.opacity !== "number" || !Number.isFinite(l.opacity) || l.opacity<0 || l.opacity>1) throw new Error("Invalid layer visibility/opacity");
  if (typeof l.content !== "string") throw new Error("Opaque string content required");
  ids.add(l.id);
 }
 return d;
}
export function createDocument({id,name="Untitled",width=2048,height=2048}) {
 return validateDocument({format:FORMAT,version:VERSION,id,name,canvas:{width,height},layers:[]});
}
export function addLayer(d,layer) {
 validateDocument(d);
 const next=validateDocument({...d,layers:[...d.layers,layer]});
 return clone(next);
}
export function compatibilityReport(d,supported=["vector"]) {
 validateDocument(d);
 const types = new Set(supported);
 const unsupported=d.layers.filter(l=>!types.has(l.type)).map(({id,name,type})=>({id,name,type}));
 return {compatible:unsupported.length===0,unsupported};
}
export function serializeDocument(d){return JSON.stringify(validateDocument(d));}
export function parseDocument(s){return validateDocument(JSON.parse(s));}
