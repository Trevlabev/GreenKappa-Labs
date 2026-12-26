# INKLITHLite 0.37.2 — Advanced optical materials

Release candidate pending unified quality and Cloudflare confirmation.

Materials → Styles → Component materials & effects → Surface material → Advanced optical reflections. Six opt-in profiles: polished metal, brushed metal, glazed ceramic, glass/resin, iridescent film and holographic foil. Existing effects retain the original shading until an artist chooses and applies a profile. Adjustable environment, reflection strength, direction, spectral phase and directional edge reflection. Suggested material properties are explicit and retain base color. Settings serialize with existing effect records and survive relighting.

Glass uses one alpha-preserving fill. Brushed bands and edge reflections are directional gradient illusions, not microscopic fibers or true contour-distance bevels. Spectral colors simulate iridescence and holography, not actual diffraction. The renderer is editable SVG, not physical ray tracing. Existing map details remain optional and skip translucent surfaces. No new assets or AI calls. Tests cover bounds, distinct profiles, normalization, controls and alpha; browser test checks optical application and phase changes. Artistic, real-device and export acceptance remain separate.
