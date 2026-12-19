# Browser-first delivery contract — 2026-12-01

Owner requirement: Josh uses Vector Forge entirely from the browser, primarily iPad/iPhone. Desktop development tools are not end-user prerequisites. The manual editor must remain usable without an AI connection; paid AI requests require authenticated server access. No API key in frontend, browser storage, URL, or public repository.

## Runtime boundaries

- Target current iPadOS/iOS Safari first, landscape and portrait, touch and Apple Pencil where Pointer Events support pressure. Do not require hover, right click, hardware keyboard, local CLI, Python, native applications, or desktop extension. Keep touch controls, scroll/pan, zoom, undo and explicit approval accessible. Physical-device acceptance remains mandatory.
- Browser: native SVG editor, scoped operations, pointer input, local project persistence, reference decoding, deterministic material synthesis, preview, JSON/SVG/PNG export. Keep editable SVG and material state separate. Preserve original geometry on material changes. Prefer asynchronous processing; workerize expensive tracing where supported. Provide file input and explicit download/share fallback for iOS. PSD is an optional layered export, not a prerequisite.
- Server: authenticated same-origin AI requests, server-only key, signed Access checks, quotas, optional private portfolio retrieval and shared storage later. Never ship Josh's private portfolio/governing files in public frontend or static assets. A browser-only user may use a server; no local server on their device.
- Development: npm/Vite/Node, Python, upstream source, native renderers and large material collections are engineering resources, not device installations. Deploy prebuilt browser-compatible static assets, not node_modules, Python environments, or entire upstream repositories.
- Load heavyweight tracing/3D/material/PSD modules on demand, keep core editing available on slow connections; do not promise offline AI. Set memory/export bounds and test low-memory devices, interrupted requests and local storage eviction. Keep original projects exportable as JSON backups.

## Acquisition evidence and dependency candidates

Engineering handoff and material library inspected 2026-12-01. Lockfile direct dependency versions listed below are acquisition evidence, not approved release dependencies. Supplied npm audit reported zero vulnerabilities at acquisition time; re-audit selected package tree and license files at integration. No raw manifests with local paths, private data, or material archive committed.

| Candidate | Version acquired | Runtime decision |
|---|---|---|
| paper | 0.17.0 | Evaluate browser bundle for advanced geometry |
| bezier-js | 6.1.4 | Evaluate browser curve operations |
| perfect-freehand | 1.2.3 | Evaluate pressure and contour smoothing |
| polygon-clipping | 0.15.7 | Evaluate silhouette booleans |
| svg-path-properties | 2.2.0 | Evaluate path sampling; check browser entry and build Node requirements |
| culori | 4.0.2 | Evaluate perceptual palettes |
| dompurify | 3.5.0 | Evaluate defense in depth, retain strict SVG policy |
| dexie | 4.4.7 | Optional IndexedDB abstraction |
| fflate | 0.8.3 | Optional project bundle export |
| ag-psd | 34.2.3 | Lazy-loaded browser PSD export subject to acceptance |
| three | 0.187.0 | Optional lazy-loaded spatial reference module |
| @visioncortex/vtracer | 1.0.0 | Acquired Node package is not established browser runtime; select and verify upstream browser WASM build |
| @resvg/resvg-js | 2.6.2 | Native Node renderer; offline QA, not shipped to iPad |
| svgo | 4.1.0 | Build/offline optimization; preserve semantic IDs |
| vite | 8.4.0 | Development/build only; verify Node engine |
| lucide | 1.85.0 | Do not bundle until exact package/entry/license reviewed |

Material handoff: 30 sets, 60 JPEG maps (30 normal, 30 roughness). Every file SHA-256 and byte count matched supplied manifest, and image decode verification passed. Metadata includes 27 Diffuse and 28 Displacement 1k JPEG alternatives; earlier script requested diff/disp instead of actual keys. Existing maps suffice for initial material analysis. Acquire missing relevant maps selectively; no blanket upload. These maps are research/optional preview resources, not embedded raster payloads in pure vector masters. CairoSVG import failed on Windows; browser rendering/resvg are alternative QA paths.

## Acceptance gates

1. Real Safari on iPad and iPhone: touch select/drag/node edits, pressure capability, responsive panels, import, preview, undo, export/share, local persistence.
2. Browser-only advanced vectorization: bounded raster input, progress/cancellation, worker failure recovery, native editable output, meaningful region grouping.
3. Authenticated live AI: signed-out rejection, authorized requests, quota, preview/apply/discard, stale request rejection, no exposed key; verify actual selected API model and billing.
4. Test on approved artist artwork, compare material treatment and source fidelity, verify PNG in Procreate; PSD layer preservation only when validated.
5. No production merge/deployment until privacy and acceptance gates are resolved.

Current state: requirements and acquisition audit only. Existing v0.2 source remains development alpha; no new dependencies bundled, browser device tests or live AI calls performed by this document.
