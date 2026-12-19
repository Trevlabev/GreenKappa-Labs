# INKLITHLite 0.13 — Production, placement and object editing
2026-12-01. Source implementation on the existing Lite branch; no flagship or Worker secret changes.

## New functions
- Production → Print: long-edge millimeters for the entire artboard, A4/Letter PDF, overlap, matching overlap marks, page numbers, 50 mm calibration bar, horizontal mirroring, full color, extracted linework (current Linework mode/settings, source alpha only), dark region, grayscale and four-tone maps. Source document is unchanged. PDF artwork is JPEG-encoded raster at approximately 300 ppi up to a 4500 px long edge. Check scale after printing; automatic linework must be artist-reviewed. Edge content can clip if it reaches the source artboard; leave working margins. No optimized seam placement or physical printer calibration profile yet.
- Production → Preflight: sampled 512-long-edge alpha coverage, dark/mid/light distribution, high-contrast adjacency, enclosed transparent run measurements, explicit numeric stroke-width estimate using minimum singular scale of the local-to-root transform. Counts are scanline runs, not unique defects. Filled outlines, inherited strokes, non-scaling strokes and actual healed tattoo properties are not measured. Artist-selected thresholds are not medical standards.
- Transparent PNG reference maps: dark regions, grayscale, four tones, and RGB-distance color-family isolation. These are visual references, not pigment recipes.
- Production → Placement: local photo, independently captured artwork, X/Y, rotation, scale and opacity, PNG export, clear. Photo is in memory only, not included in project storage or AI calls. Flat composition; no anatomical wrapping or skin simulation.
- Studio → Layers: visibility toggle, clear display overrides, checkbox batch selection, same-parent translation, grouping adjacent siblings, ungrouping plain unreferenced groups. Baked material-owned shapes are excluded from batch geometry transformations. Undoable changes use existing SVG document format. No locking or full raster layer compositing yet.
- Studio → Geometry: local-center rotate and horizontal/vertical flip.
- Studio → Color: replace explicit exact hex fill, stroke, gradient stops. No automatic perceptual palette harmonization.

## Validation
Executed isolated helper checks for physical sizing, tile coverage/overlap, transparent map, metrics, PDF offsets/calibration, multi-page cross-reference offsets, sampled gaps and RGB mask. Added Node test suite in tests/production.test.mjs; full test runner and browser interaction not executed in this environment. Static JavaScript syntax and HTML ID/reference checks passed. Deployment is via existing GitHub-connected pipeline; actual Cloudflare deployment is not independently confirmed.

## Remaining
Advanced Boolean paths, analytic offsets, stroke expansion, lock/mask/blend layers, persistent editable material stacks, 3D/anatomical warping and sleeve planning, brush engine expansion, higher-resolution PSD, offline/sync, client workflow, session mode and AI Director 2.0 remain future work.
