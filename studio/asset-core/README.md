# INKLITH Asset Core — Acquisition 001
2026-12-01 | Separate asset-development branch; not deployed to Lite or flagship.

## Inventory
629 records: 612 original procedural/curated candidate resources and 17 acquired upstream assets (one anatomical OBJ and 16 MyPaint brush settings).
| Pack | Count | Representation |
|---|---:|---|
| MakeHuman anatomy | 1 | Original full-body base OBJ (19,158 vertices; 18,486 faces) |
| MyPaint | 16 | Upstream raw brush settings preserved as parsed JSON, each with source URL and blob ID |
| Lineweight | 50 | Open arc-length width-multiplier profiles |
| Pressure | 30 | Monotonic sampled pressure-to-width curves |
| Chromatic families | 50 | Five named sRGB roles, curated bases and blended variants |
| Lighting | 12 | Parametric rigs, not environment images |
| Geometry | 150 | Editable standalone SVG shapes in JSON |
| QA | 100 | Deterministic input/expected-output fixtures, not executed tests |
| Print | 20 | Physical-unit SVG calibration sheets |
| Brushes | 100 | 64x64 raw alpha masks and candidate behavior recipes |
| Materials | 60 | 64x64 periodic height, normal RGB, roughness and metallic maps plus base-color parameters |
| Lettering | 40 | SVG construction grids, not fonts or completed glyphs |

## External provenance
- MakeHuman upstream path https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/3dobjs/base.obj ; upstream/destination blob d26635e9326e3cca30778fd7b9c00062b03cce09 verified identical. Explicit CC0 declaration and copyright notices are retained in OBJ; upstream LICENSE.ASSETS.md retained. This is one base mesh, not 35 anatomically finished templates. Mesh cleanup, helper-geometry removal, segmentation, morph targets, rigging, scale and UV verification remain required.
- MyPaint https://github.com/mypaint/mypaint-brushes ; classic raw settings only, no preview images or brush engine code. Upstream public-domain/CC0 brush-settings policy and Licenses.md recorded. Preserve source references; check file-level restrictions before distribution of any further assets. Adapter required.
- Original candidate assets are generated for this project. Artist approval, quality testing and final distribution policy remain pending. No Josh portfolio content or licensed characters included.

## Pending external acquisition
- Blender Studio CC0 human base mesh bundle: https://www.blender.org/download/demo-files/#assets ; v1.4.1 direct link https://mirror.blender.org/demo/asset-bundles/human-base-meshes/human-base-meshes-bundle-v1.4.1.zip (official Blender project reference). Direct archive download was attempted for v1.0.0 and blocked by environment. No Blender bundle copied.
- MakeHuman core morph targets and additional meshes: https://www.makehumancommunity.org/about/license.html ; https://static.makehumancommunity.org/assets/assetpacks.html . Core assets CC0; verify specific additional packs.
- Full MyPaint raw settings collection: https://github.com/mypaint/mypaint-brushes . Only 16 acquired in this iteration.
- Poly Haven CC0 higher-resolution PBR materials and HDRIs: https://polyhaven.com/textures and https://polyhaven.com/hdris/studio . Not downloaded. Current generated material maps and light rigs are not substitutes for scanned PBR maps or HDRIs.
- Khronos glTF sample assets: https://github.com/KhronosGroup/glTF-Sample-Assets . License varies; not downloaded.

## Verification and integration
Two manifest files record repository blob IDs and asset counts. Original pack JSON readback, map/alpha encoded-length checks and ID checks completed for construction, QA, print, brushes, maps and lettering; no visual assessment, benchmark execution, or actual import has occurred. Counts describe records, not unique third-party artworks. Many original assets are deliberately related parameter variants. The original pack format is a proposed shared schema, not the existing Lite import schema. Do not bundle automatically: adapters, independent storage, lazy loading, device limits, quality gates and artist review required. Retain v0.18 staging and current deployment branch unchanged.
