# INKLITHLite 0.38.5 — registered component extraction

Baseline 0.38.4 (689d2a6c8cf5af12437ddcd19bf1b902a30705b4) already includes rectangular, polygon, connected positive/negative seed, brush, edge-aware flood, morphology and imported PNG mask workflows. Its run 47002895244 passed 374 Lite and 6 flagship tests but failed browser mask-import status polling due to strict CSP blocking waitForFunction's string evaluation. Replaced both waitForFunction uses with locator-based waits, without modifying CSP. Deployment had been skipped.

New: selected committed named region can export a registered binary mask PNG (opaque white selected, opaque black outside) or isolated original source pixels PNG (transparent black outside). Actual first-listed ownership is respected, including overlaps. Full frame at preview grid (<=320 px long edge), no cropping, no upscaling, no occlusion recovery. Preserve selected RGBA in extraction buffer; browser PNG encoding may round partially transparent RGB or clear invisible RGB. Empty ownership rejected. Uses existing local download/share system; no network, no AI requests, no new dependency. Export is not a semantic segmentation model. SAM/VTracer remain research-only. 

Added extraction regression and browser downloads. CI/deployment pending. 
