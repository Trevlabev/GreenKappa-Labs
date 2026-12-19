# INKLITH — flagship studio

Independent development project; not a released app. See PRODUCT-FAMILY.md.

This initial package implements a minimal versioned document envelope with raster, vector and procedural layer descriptors. It is not a renderer, SVG sanitizer, brush engine or native application. The envelope preserves opaque layer content and reports unsupported layer types without mutating the document. No external dependencies or services.

Run node --test document.test.mjs from this directory.

Next: define asset storage, immutable edit commands, serialization/migration, renderer interface, stylus input and explicit Lite import/export adapter. Test on Windows and iPad before framework lock-in. No production deployment configuration is included. This directory is a separate prototype within the authoritative production branch. The Lite Worker deploys only its prepared runtime and does not include this package.
