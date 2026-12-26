// Independent portable recovery assertion. A deliberate whole-project copy
// must preserve every layout/image byte while rebinding only an exact source
// receipt to the new project identity. Stale or foreign receipts stay intact.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
export function assertPortableAnatomyCopy(before,after){
 assert.notEqual(after.artwork.id,before.artwork.id,"Portable restore creates a distinct project");
 assert.equal(after.artwork.svg,before.artwork.svg,"Artwork source must be exact");
 const expected=structuredClone(before.anatomy),revision=createHash("sha256").update(JSON.stringify({svg:before.artwork.svg,effects:before.artwork.effects})).digest("hex");
 for(const p of expected?.placements??[]){if(p.sourceArtwork?.projectId===before.artwork.id&&p.sourceArtwork?.revision===revision){assert.match(p.sourceArtwork.snapshotSHA256,/^[a-f0-9]{64}$/);p.sourceArtwork.projectId=after.artwork.id;}}
 assert.deepEqual(after.anatomy,expected,"Anatomy layout, source revision, and image must remain exact; only matching receipt project IDs rebind");return expected;
}
