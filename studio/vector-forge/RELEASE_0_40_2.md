# INKLITHLite 0.40.2 — interchange and touch refinement (staging)

Preserve compositing-dependent SVG groups when exporting component PSDs: group filter, CSS style/class, isolation and blend attributes now prevent unsafe subdivision. Non-paint definitions and hidden nodes are not standalone layers. Effects depending on the backdrop can still require grouped or exact-appearance export. The runtime still verifies its existing ag-psd round trip; the new quality gate also decodes real files with psd-tools 1.10.13 (MIT; QA-only) and independently recomposes using Pillow, with registered layer positions, Unicode names, exact layer alpha and bounded pixel tolerances. This is not physical Procreate certification.

Body Studio: allow two-finger orbit/pan camera input on touch screens regardless of viewport width (not only phones); ignore cancellation/lost capture from a different pointer; legacy body orbit refuses competing pointer; refresh WebGL buffers when reference mesh identity changes, even if counts match. No change to model geometry or measurement units. Physical iPad acceptance remains pending.

Test artifacts: isolated colors, overlapping glass, masked/opacity groups, 64 separate components, references and independent reports. Import PSDs into Procreate, inspect exact names/count/order, toggle each layer, confirm transparent exterior, compare references, test export/reopen. The 64-layer case depends on device canvas/layer limits. Record model/iPadOS/Procreate version, success/failure and screenshot. Do not modify original art. 

Production remains on original v0.40.1 deployment. Quality workflow does not deploy. This version number identifies a staging source candidate, not a released build.
