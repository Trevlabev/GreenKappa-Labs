# INKLITH Lite 0.40.8

- Fix the SVG Director proposal rejection `Unsupported attribute: role` by dropping a finite set of unnamespaced, non-rendering accessibility metadata during SVG parsing.
- Preserve title, desc, editable geometry and INKLITH semantic labels. Existing strict checks for elements, namespaces, event handlers, styles, URLs and path syntax remain unchanged.
- Director prompt requests plain SVG without these accessibility attributes.
- Browser regression fixture covers the actual Create and Reconstruct proposal paths with role and aria metadata.
- No paid retry or live provider request performed for this fix.
