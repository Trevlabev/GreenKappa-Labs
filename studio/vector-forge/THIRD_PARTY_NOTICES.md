# Third-party notices — initial alpha

The shipped runtime uses native browser APIs and original JavaScript/CSS/SVG. It does not bundle npm libraries, upstream source, public-domain textures, third-party artwork or private materials. The optional browser acceptance test uses Playwright (Apache-2.0 upstream; review installed transitive dependencies and lockfile before redistribution). Proposed production dependencies and licenses must be verified, pinned and recorded before integration. Keep the research repositories and private design assets out of this public repository.

## v0.4 optional local build

Culori 4.0.2 (MIT) and Perfect Freehand 1.2.3 (MIT) are optional browser adapters; Vite 8.4.0 is a developer-only build tool. See build/build-vendor.mjs. Exact acquired versions are checked before building, and package LICENSE files must be copied with generated bundle. No third-party runtime bundle has been built or committed in this environment. Native fallback engines are original implementation. Audit the generated dependency tree and licenses before publishing. Private portfolio material is not redistributable by virtue of this application; it is not included in the repository.
