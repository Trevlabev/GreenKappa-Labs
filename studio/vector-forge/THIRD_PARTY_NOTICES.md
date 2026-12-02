# INKLITH third-party notices

The original editing runtime uses native browser JavaScript/CSS/SVG. The existing production PSD adapter self-hosts ag-psd 34.1.0 (source tag commit a74425db6584cc07b1cc135e370916cb4eccfb32). The build includes the package license, base64-js and pako licenses, and Apache-2.0 text for the pdf.js CMYK coefficient attribution recorded in ag-psd's license. The ag-psd license explicitly excludes its repository images and brushes. No third-party fixture assets are shipped.

The PSD build now uses a committed npm lock with exact versions and SRI for all three packages and installs via npm ci. The ag-psd root SRI was captured from the successful existing production build (trust-on-first-use); independent registry verification remains outstanding. Resvg 2.7.0-alpha.2 was evaluated locally only and is not distributed. Its MPL-2.0 and transitive source/notice obligations must be cleared before runtime adoption.

Optional local graphics build: Culori 4.0.2 (MIT), Perfect Freehand 1.2.3 (MIT), and developer-only Vite 8.4.0. See build/build-vendor.mjs. Playwright is test-only. The Asset Core has its own asset license records. No newly acquired upstream snapshot is approved. See build/upstream-registry.json for candidate provenance and review gates. Keep research archives and private artwork out of the runtime.

## Precision geometry
Paper.js 0.17.0 approved published core, MIT with Closure Library Matrix Apache-2.0 attribution. Locked observed CI integrity. No upstream example artwork; see RELEASE_0_38_0.md.
