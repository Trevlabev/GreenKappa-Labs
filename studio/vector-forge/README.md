# Vector Forge Studio — v0.1 development alpha

A standalone, touch-first SVG workbench for original artistic development, consistent with the construction-first principles of Vector Forge. The included three-signal sample is an original **simplified geometry exercise**, not a production tattoo or a reproduction of an artist portfolio.

## Privacy and publishing boundary

The GreenKappa Labs repository and GitHub Pages site are public. This branch contains public-safe application code and an original sample only. No artist portfolio, private governing documents, credentials, API keys, client data, or shared design library are included. No public navigation link was added. `noindex` is a request to search engines, **not authentication**. On the deployed site, anyone with the path could load the app. Local files are processed in the browser; projects are stored per origin/device in IndexedDB. The app has no upload, network sync, AI service, sign-in, or backend. Browser storage can be deleted/evicted; export JSON backups. Do not upload private references to this public repository. A truly restricted shared studio needs a separately authenticated origin/backend or an access proxy that enforces authorization for all routes/assets/APIs. No API credentials in frontend code.

## Start and review

Open via a local web server or a reviewed static hosting deployment. ES modules require HTTP(S), not file://. The intended route is `/studio/vector-forge/`. This branch is deliberately not merged to production pending browser/device acceptance and the privacy decision.

- iPad/iPhone: select regions by tapping, use Move to drag, Nodes to drag endpoints and Bézier handles, Draw for touch/pressure-capable pointers. Material preview is paused during Move/Nodes. The geometry editor also accepts explicit path data and parent-coordinate shifts. Nodes supports absolute M/L/C/Q/Z only; other valid paths can be edited as text. Finger pressure is simulated; Pencil pressure is used only when available through Pointer Events. Zoom is via slider; pan via native scrolling in Select mode.
- Import plain SVG with self-contained paths, groups, gradients, patterns, masks and clip paths. The strict import profile rejects CSS stylesheets/style attributes, text elements, foreign content, use elements, filters, images, remote resources, unsupported attributes and unresolved references. Convert text/strokes/effects to paths in an external editor when necessary; source raster files are temporary tracing references, not auto-vectorized.
- Select individual regions, set fills/strokes, blend gradients, duplicate, reorder within a group, draw closed variable-width filled contours, undo/redo. The SVG sample is not optimized for final tattoo application.
- Materials are **procedural visual prototypes**, not physical sewing instructions: curved-look satin patterns, staggered fill, stitched contour, die-cut border and dark metal. One effect per selected region; select an outer silhouette for perimeter treatments. They regenerate from base geometry and remain separate from the editable source in project JSON. Existing linework and artistic colors remain independent. Current satin/tatami marks have fixed region orientation rather than full curvature-driven directional fields; border shadows are layered approximations.
- Save or restore local projects; export JSON for cross-device transfer and reversible editing. Export SVG for native vectors; white or transparent PNG for Procreate (1500/3000/4500 long edge). iOS Share last export supports Web Share where available, otherwise prepares a download. Larger exports may exceed mobile canvas memory; choose smaller resolution. A reference photo is never included in exports or saves.
- Background and grayscale are preview aids, not healed tattoo or pigment predictions. Review actual tattoo scale and placement with the artist.

## Tests

From this directory run `node --test tests/core.test.mjs`. The browser suite lives in tests; run `npm install`, `npx playwright install chromium webkit`, then `npm run smoke` from tests. It uses local Chromium tablet and WebKit phone device profiles, tests color, material effects, undo/redo, nodes, movement, IndexedDB, exports and rejection of script-containing SVG, and produces screenshot artifacts. Real iPad and iPhone testing is still required. Dependencies are only for tests, not runtime. The browser suite has not been executed by the authoring environment. Pure helper logic and JS syntax/HTML ID linkage were checked during construction.

## Planned integration gates

1. Test actual mobile Safari and Pencil behavior; confirm import/export and persistence.
2. Pin and audit acquired permissive dependencies; integrate VTracer WebAssembly in a worker for raster vectorization; use Paper.js/Bézier.js/Perfect Freehand for advanced geometry and smoothing; DOMPurify plus stricter SVG policy for broader input compatibility; Culori for OKLCH ramps.
3. Add form-directed embroidery fields, reusable material modules, true silhouette offsets/Boolean union, layering and Procreate PSD export.
4. Add separate authenticated storage, artist-authorized reference retrieval and optional server-side conversational vector design. No API key in source or frontend storage.
5. Test quality against actual approved artwork, not just synthetic samples; secure artist approval.

This is a standalone static alpha, not a complete AI illustrator, raster tracer, collaboration service or professional tattoo-design certification.
