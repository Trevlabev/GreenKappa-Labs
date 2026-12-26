# INKLITH Lite 0.43.6 — Temporary layer isolation

Isolate a visible native vector drawing layer from its contextual menu. Other paint siblings are hidden in the mounted canvas only; definitions and saved artwork remain intact. A persistent banner and Escape allow exit even with Layers closed. Inspection mode blocks canvas editing and clears on layer/tool/workspace/source changes. Browser regression checks temporary visibility, nonmutation, restoration and target switching. Not edit-through-solo or raster isolation. Physical testing remains outstanding. Main-only qualified release.

Qualification correction: extracted navigation regression harness now supplies the isolation dependency and explicitly tests exit/preservation for every destination. Existing 256 transition assertions retained; added browser Escape exit assertion.
