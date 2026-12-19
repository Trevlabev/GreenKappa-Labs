# Vector Forge v0.4 — seven-priority development release

2026-12-01. Source implementation on feature/vector-forge-studio; not deployed or production-certified. Browser-first: all Josh-facing operations remain in Safari, with no local software installation.

| Priority | v0.4 source | Limits / next verification |
|---|---|---|
| 1. Bézier reconstruction | Optional closed-ring simplification and bounded cubic corner fitting in local tracing worker; polygon mode remains available | Not VTracer or a global shared-edge spline fit; smoothing may produce small gaps/overlaps; inspect before approving |
| 2. Expressive geometry | Pressure-sample smoothing; native bulge/stretch/lean of absolute editable path anchors and handles; optional Perfect Freehand bundle; typed AI deform operation | Not a general mesh warp; only supported M/L/C/Q/Z paths, bounded segment count; physical Pencil testing pending |
| 3. Private artistic context | Authenticated reference records, stable-ID import, tagged retrieval of up to 2 relevant images and 4 guidance excerpts; opt-in AI context, returned source names | Owner/artist must approve and import private reference pack after private deployment; no archive or protocol content in public repo; relevance is keyword-based not semantic embeddings |
| 4. Form-directed embroidery | Region-specific curved stitch fields influenced by sampled local boundary normals, clipping, dark/light thread marks; perimeter stitches sampled along actual shape length | First 16 eligible satin regions use advanced fields; bounded fallback patterns; not textile simulation or verified healed tattoo performance; complex multi-contour geometry needs review |
| 5. Perceptual color | Gamut-bounded OKLCH five-stop ramps, chroma and hue controls, typed AI ramp operation; Culori adapter when pinned browser bundle is built | Native fallback verified; Culori bundle not built in this environment (npm/GitHub raw DNS unavailable); no calibrated pigment model |
| 6. Layered PSD | Native browser encoder, raster layers in SVG paint order, group-aware splitting, pixel recomposition guard, share/download | Up to 8 registered groups, long edge capped at 1500 px and total raster memory budget; not every SVG element necessarily its own layer; Procreate acceptance required |
| 7. Authenticated shared projects | Private SQLite Durable Object library with project revisions, optimistic conflict checks, history/copy, reference records and separate local drafts | Max 40 projects, last 8 versions, 120 reference records. Both approved users may edit/remove references. No realtime coediting, no automatic conflict merging. Live Cloudflare setup and acceptance pending |

## Developer-only optional npm bundle

On the machine that acquired the libraries, from the checked-out studio directory:
```powershell
node build/build-vendor.mjs "$env:USERPROFILE\VectorForge-Research\packages"
node --test tests/core.test.mjs tests/trace.test.mjs tests/advanced.test.mjs worker/worker.test.mjs worker/library.test.mjs
node worker/prepare.mjs
```

The build entry uses exact acquired versions Culori 4.0.2, Perfect Freehand 1.2.3 and Vite 8.4.0. Verify licenses, installed dependency integrity and Node compatibility before build. Only the generated self-hosted browser bundle and its notices are copied to the Worker asset directory; do not upload node_modules. The optional build is ignored by git. If missing, the editor uses the native implementations. No package install is required on Josh's device.

## Private portfolio import

After authenticated hosting is verified, open Shared → Import private reference pack. Review rights/consent before importing. The separately delivered local JSON includes 84 archived images and four selected governing-document excerpts. Upload is explicit, stable-ID, and resumable by re-import. This is private project data, not a public repository asset. When the user elects to include relevant private portfolio references, selected images and notes are transmitted to OpenAI with the request; names of selected records appear in AI usage information. Retrieval currently uses tagged keyword matching, not a trained style model. No model training or implicit portfolio upload occurs.

## Shared project behavior

Save current project creates a shared revision; a stale expected revision is rejected. Opening a historical revision as a copy gets a new ID. If the browser reloads or opens a local draft with an existing shared ID, reopen the latest shared project before updating. Local IndexedDB remains independent, and local JSON backups remain recommended. No claim of live cloud synchronization. A new deployment requires the LIBRARY Durable Object binding and migration v2.

## Validation evidence

23/23 geometry, trace, advanced engine, PSD, shared-library and typed-operation suites passed against committed source in a JavaScript isolate (mock storage and Request/Response for library tests). The structural assertion harness ignores object-key order. A 2×1 two-layer PSD fixture produced by committed encoder was independently opened in ImageMagick: composite and both transparent layer pixel values matched. JS syntax and static DOM ID references checked. This is not a browser/device acceptance run. Expanded Playwright suite and full Worker crypto/quota tests remain unexecuted here; package build, browser rendering, actual iPad/Procreate compatibility, live API calls, real Durable Object concurrency and deployment remain unverified. No paid AI calls, private data publication, or production merge occurred.
