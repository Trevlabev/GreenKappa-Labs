# INKLITHLite 0.21 — Anatomical Body Studio 2.0 (staged)
Built on 0.20 sculpt staging; no production promotion. Original procedural Body Studio remains intact.

## Region library
21 selectable views of the bundled MakeHuman base mesh: full body, torso/back, head and neck, head, neck, bilateral full arms/upper arms/forearms/hands and full legs/thighs/lower legs/feet. Original native UV pairs and triangles are preserved. Joint-helper group centers define approximate cut planes; helper faces do not render. The submeshes are recentered for viewing, not rewrapped, capped, retopologized or individually acquired. Region boundaries require visual review. GPU cache includes region identity so symmetric regions with identical counts are not confused.

## Tattoo placement
Native atlas taps are constrained to triangles in the selected region. Surface-placement mode projects model triangles using the renderer's orthographic camera and interpolates the nearest hit's UV coordinates. Orbit drag remains available with surface-placement mode off. Skin color, scale (atlas units), rotation and opacity are editable. Up to 12 independent decals share the original full UV atlas. Region switching does not relocate existing tattoos. Select an existing tattoo to return to its associated region, hide it or remove it. Local PNG/JPEG/WebP import and current artwork capture; native atlas and preview PNG export. Portable local anatomy-layout JSON v1 retains region, skin, placement metadata and PNG assets; separate from procedural layouts and ordinary project documents.

## Limitations
Native UV placement is not physical sizing or seamless surface projection. A decal can cross UV islands or bleed onto unrelated surfaces. Region hit testing constrains the center only. A single base mesh, no body morphology, skeletal deformation, physical centimetre calibration, cross-seam reconstruction, skin texture, or sealed cut edges. No claim of clinical accuracy. No integration with flagship UI or live deployment.

## Validation
Isolated execution of committed geometry module against original OBJ: 21/21 view checks passed; all 26,756 triangles accounted for; native UV coordinate pairs preserved. Synthetic overlapping-triangle picking check selected frontmost surface. Mocked canvas compositing cleared once, painted in order, skipped hidden decal. Layout validator rejected invalid region, duplicate IDs and invalid coordinates. Isolated syntax parse passed app/anatomy/renderer modules. 467 unique HTML IDs, no missing direct ID references. Five new Node regression cases committed; full CI and browser/device/WebGL behavior not independently verified.
