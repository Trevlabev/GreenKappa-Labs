# INKLITH Lite 0.43.4 — Layer interaction engine, first increment

- Repeat tap on an active vector layer, desktop context menu or horizontal left touch/pen swipe reveals actions; vertical scrolling remains available.
- Contextual whole-layer drag grip and move up/down (arrow keys) reorder contiguous eligible native drawing/raster siblings, rejecting locked and legacy/baked boundaries.
- Group opacity now previews on mounted canvas, restores on cancellation and commits one undoable revision on change.
- Existing source format, component controls and release infrastructure retained.

Regression: deterministic swipe and reorder index tests, desktop browser opacity and order transactions, context actions and synthetic swipe. Physical device and actual drag acceptance remain separate; secondary selection, duplication/delete, isolation and full thumbnails deferred. Release through main-only qualified mirror. Rollback by reviewed forward revert and release marker.
