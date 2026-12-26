# INKLITH artistic benchmark corpus — baseline 0.39.3

Ten original, hand-authored SVG studies, each with named complete components and explicit paint order. This is a controlled engineering corpus, not a professional tattoo portfolio, AI generation result, or proof of hidden geometry inference. The occlusion case has known full geometry deliberately constructed as ground truth.

The existing quality workflow runs 40 cases (source, optical, 3-band and 8-band continuous) at 400 px. It records SVG byte count, construction time, silhouette/alpha drift, source path/stroke/fill-rule/alpha preservation, repeat determinism, interior color response, group count, overlaps and independent layer recomposition. Layer comparisons allow a three-byte premultiplied color/alpha tolerance; >0.5% discrepant pixels fail the gate. The separate existing 48-case primitive benchmark remains unchanged. No additional paid calls, runtime packages or editor behavior changes.

## Artistic review (manual, deliberately not a CI score)

Rate each candidate independently from 0 (unusable) to 4 (excellent) for silhouette readability, contour hierarchy, intentional highlights, dimensional coherence, contrast hierarchy, color harmony, negative space, and editability. Record notes and reviewer identity; do not average away critical defects. Compare against source, never infer aesthetic improvement from color delta alone. For tattoo readiness require artist judgment, physical-size review, and independent PSD import on a real iPad. Record failed and untested checks separately.

## Next phases

1. Inspect actual contact sheet and regressions; establish artist-reviewed baseline.
2. Recover exact VTracer research results; evaluate segmentation and hidden-object reconstruction against the known complete card/palm geometry.
3. Evaluate curve-normal shading and explicit dimensional plane construction against the same corpus, retaining simple and optical presets.
4. Establish authenticated live acceptance, real WebKit and independent PSD decoding / physical Procreate import before claiming professional readiness.

No private portfolio, secrets, or research archives enter the runtime package. This corpus belongs to build-only research; no version bump because no user-facing behavior changes.
