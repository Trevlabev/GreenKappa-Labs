# Upstream technology foundation — phase 1

Date: 2026-12-02. Baseline advanced from v0.37.4 to v0.37.5 (commit 881f6927804c318632ed0cb60ad9fbca4b08656f, successful release 46991231726) during audit. Preserve the newer material-recipe functionality. This is a build and research milestone, not a new editing release.

## Verified research
28 source archives were recorded (32,884 files, 1,233,587,485 compressed bytes). Three retrieved archives independently matched recorded SHA-256, file count and ZIP CRC: Paper.js, SVGPathData and ag-psd. Remaining 25 are manifest-only. No research archives or artwork are included in runtime.

Paper.js 0.17.0 (MIT): investigate PathItem.Boolean.js, PathItem.Offset.js, Curve.js, PathFitter.js, PathFlattener.js and Path.StrokeProfile.js. The archived dist/paper-core.js and dist/paper-full.js are symlink entries, not built standalone bundles; gulp/jsdoc submodule is absent. Acquire a reviewed browser build or reproduce upstream build.

SVGPathData 9.0.0 (MIT): package declares Node >=24.14.0 while release CI uses Node 22. No declared runtime dependencies. Locally transpiled 11 reviewed non-test TypeScript modules with TypeScript 5.8.3 to ES2022 and executed a small parser experiment under Node 22.16.0, not a certified supported build. Native validator matched 23/23 product-policy fixtures, raw upstream 16/23. Raw parser accepted an initial L, initial Z, empty input, non-finite coordinates and excessive coordinate magnitude; rejected two safe typographical inputs normalized by INKLITH. These are policy differences, not necessarily defects in upstream. Retain native ingress validation and evaluate upstream geometry after normalization. New developer comparison harness and regression fixtures preserve these checks.

## PSD correction
ag-psd 34.1.0 is ALREADY in the production build; 34.2.3 is an upgrade candidate. Existing adapter verifies dimensions, names, offsets, RGB tolerance and exact alpha on readback. Keep isolation logic and verify upgrades separately. Root license excludes images/brushes and attributes CMYK coefficients to Apache-2.0 pdf.js. Source tag 34.1.0 has exact base64-js 1.5.1 and pako 2.1.0 dependencies; its lockfile root version is stale but the transitive versions and SRI values were inspected. Build adds dependency checks and copies notices; records root SRI for review. Local registry DNS unavailable, so packaging requires CI; full lock not yet frozen. No Procreate import or upgraded PSD implementation tested.

## Next gates
Capture and independently review root npm integrity, freeze lock and use npm ci; compare layered PSD offsets, alpha and composite via independent renderer, then Procreate acceptance. Evaluate Paper.js curves, Boolean operations and offset robustness using a reviewed browser build. Review VTracer and Three.js modules and licenses. Retain original SVG master and isolated optional rendering adapters. No new branches or workflows.
