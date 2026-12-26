# INKLITH Lite 0.43.2 — Unified editing controls

First incremental implementation of integrated Procreate-like editing. Independent canvas tools and panels, target-aware paint/erase transitions, Layers alongside creation controls on desktop/tablet, optional pinned existing Layers inspector, repeat-tap actions. Phone retains two-row controls and split sheet. Existing document format and Classic behavior retained. Persistent vector drawing containers, spatial paint masks and layer isolation/swipes remain future work. Release requires existing quality gate and production mirror. Physical acceptance outstanding. Rollback: reviewed forward revert and authorized versioned release.


## Persistent vector drawing layers
Opt-in native SVG containers preserve editable component geometry. Create and name a drawing layer, select its target, draw contours or textured brushes into it, hide/show and lock/unlock. The existing component list remains available. Unmarked artwork is not regrouped. Grouped PSD mode uses existing native group representation; independent export qualification and physical acceptance remain required. Requalification includes correcting the earlier repeat-tap browser test. No version bump for an unreleased candidate.

Requalification correction: New Project can already expose Layers; the desktop smoke scenario now ensures visible Layers before creating drawing containers, instead of blindly toggling it closed. Original functional assertions retained.

Actual defect correction: replace malformed drawing-layer ID matcher with a tested generated-ID predicate; invalid focus reports explicit error. Browser assertions now include status and mounted SVG group checks. No functional gate weakened.
