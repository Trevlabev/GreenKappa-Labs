# INKLITHLite 0.39.6 — candidate evidence

v0.39.5 unified workflow #174 passed 402 Lite + six flagship tests; Cloudflare reported deployment version 406ec358-784a-439c-814d-4b6c21d5feb1. Direct HTTP probe returned 403. No authenticated paid image-generation test was run.

Candidate review now offers an original provider PNG download (before any local raster downsampling), a materialized candidate SVG for vector artwork, and an explicit local JSON audit export for an initial generation. Raw PNG is held as a bounded in-memory Blob only while the candidate/gallery remains available; not automatically persisted or transmitted. JSON records the actual submitted directed brief, approved plan, engine, model, quality, role names (not input image data), output/stored dimensions, observed request+import elapsed time and successful request count for initial generation. It contains private artistic direction; do not distribute unintentionally. Ratings remain null until manually evaluated. Refined vector candidates invalidate the initial record rather than attributing stale metadata. Save original PNG and JSON before Apply/Discard; local SVG raster layer remains subject to existing embedded-size limit.

Browser regression exercises denied input permission, approved canvas JPEG, high-quality request field, exact mock provider PNG bytes, audit JSON, unchanged original and a subsequent independent image request. Mock provider only; no paid calls. Real artistic quality, image model access, and reference preservation remain unknown.

## Manual acceptance

Use the same original source, approved plan and brief. Export source separately, compare independently generated vector vs reference-guided medium vs optional high candidate. Review at intended tattoo scale, score the eight criteria 0–4, document deviations and failure modes. Candidate record is not a quality score. No further general reconstruction expansion until real evidence justifies it.
