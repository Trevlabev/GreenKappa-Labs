# Upstream research phase 2 — PSD and independent SVG rendering (2026-12-02)

Phase 1 release afd014eafd507f3c27a420c4abff07adbffb45fe, Actions 46992136815, passed 349 Lite + 6 flagship tests and Cloudflare confirmed deployment. This phase preserves ag-psd 34.1.0 and existing layer isolation. The UI version is bumped to 0.37.6 because merged-preview validation changes export behavior.

## Resvg archive
Exact acquired revision 9de8ddd9dd62293006d849dd846a3b91ba992f23; independently verified SHA-256, 112 files and ZIP CRC. Snapshot @resvg/resvg-wasm 2.7.0-alpha.2, MPL-2.0. The archive contains usable wasm/index.mjs and index_bg.wasm (2,450,811 bytes), not an LFS pointer. Local Node 22.16.0 execution on six original synthetic 32x32 fixtures succeeded. Compared decoded PNG RGBA to Chromium 144.0.7559.96 canvas RGBA, measuring per-pixel maximum absolute channel difference in premultiplied RGB plus alpha (0–255). No external artwork/fonts/models used.

|Fixture|Max error|Mean error|Pixels >8|Pixels >32|
|---|---:|---:|---:|---:|
|Overlap|1|0.062|0|0|
|Even-odd hole|0|0|0|0|
|Group opacity|0|0|0|0|
|Gradient|1.592|0.399|0|0|
|Clip|60|1.934|61|27|
|Rotated stroke|24|1.200|66|0|

Resvg raw pixels at a blue 50%-alpha sample were [0,0,128,128]; decoded PNG and browser straight-alpha pixels [0,0,255,128]. Raw pixels are premultiplied; direct use as straight-alpha PSD data risks darkening. Clip and rotated antialias behavior differs; do not enforce exact cross-renderer pixel agreement. The local comparison used a PNG decoder and Python Playwright; build/compare-resvg.mjs provides an equivalent developer harness using browser decoding, exact artifact SHA-256, and synthetic fixtures. That new harness is syntax checked but not executed here. This is not a visual-quality or browser-runtime certification. No resvg code or wasm ships. Review Rust dependencies, build reproducibility, source obligations and mobile memory before adoption.

## Existing PSD engine
The earlier readback checked individual layers but skipped merged image data. Now read and validate the merged image as well: exact dimensions, exact alpha, per-channel premultiplied difference <=2 byte levels (white-matte encode/decode rounding). Invisible RGB may differ. New tests reject corrupt merged previews and exercise cropped translucent layer samples with the real packaged library in the existing browser suite. This is same-engine round-trip validation, not independent PSD interoperability certification; independent readers and actual Procreate import remain outstanding. Additional composite readback increases memory by up to one decoded full canvas.

## Reproducible packaging
Freeze ag-psd 34.1.0, base64-js 1.5.1, pako 2.1.0 in a committed npm lock; validate all three SRI before npm ci. Root integrity captured from successful previous CI build, not independently verified against npm registry (sandbox DNS and registry web access unavailable). No candidate upgrade to 34.2.3. No new workflow, branch, paid API or external asset. 
