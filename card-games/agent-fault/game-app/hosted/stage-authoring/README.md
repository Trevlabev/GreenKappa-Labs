# Original dimensional stage authoring
The runtime uses the existing original Aperture, chamber and three robot GLBs; no mesh bytes have been replaced. Each show has its own native environment. All rendering is decorative: gameplay stays in Classic/Cascade engines, and the bridge accepts only public cues.

Reproduce the existing checked-in browser bundle: `npm ci --no-audit --no-fund` then `node build.mjs` in this directory. Three 0.188.0 and esbuild 0.25.12 are pinned. No new production dependency or paid inference is introduced.

Qualification: use the unified Worker build and play both host/TV experiences; use stage-timeline.test.mjs for duplicate cues, phase mapping and paused/reduced clock behavior. Run scripts/browser-stage.mjs against the locally built unified app to exercise real WebGL pixels, two native rooms, sustained motion and reduced motion.
