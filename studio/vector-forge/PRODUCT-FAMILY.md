# INKLITH product family — architecture decision 001
Status: adopted product split; engineering scope proposed. 2026-12-01.

INKLITHLite is the existing authenticated browser workbench, on feature/vector-forge-studio, retaining its deployment URL, user accounts, local storage identifiers, reference library, API gateway and quota. It is not a trial or artificially restricted edition. Continue to improve reliability, SVG construction, linework, styles, pixel studies and exports.

INKLITH is the independent flagship professional illustration project. Develop in studio/inklith on feature/inklith-full. It is not deployed and must not deploy the inherited Lite Worker configuration. Native Windows, iPadOS/iOS, Android and a web companion are goals, not available applications. First validate document interchange, renderer/input architecture and local persistence. Tauri/Rust is an architecture candidate, not a final commitment.

Shared identity: exact folded-nib mark, carbon #141417, graphite #29292E, bone #F3EFE8, vermilion #F26C48, violet #8756C9, petrol #32B9AF. INKLITH tagline: From first line to living art. Lite working subline: Create anywhere. Artist first. Technology second. Never market aspirational images as product screenshots.

Shared contract: use open, versioned document interchange; SVG remains a lossless vector exchange route where both support the source features. Lite projects must not be silently overwritten by full-project imports. Unsupported layer types should produce an explicit compatibility report and retain the original full document. Neither app shares private client data automatically. Credentials, storage namespaces, deployment targets, quota and consent policies remain independent unless an explicit authenticated integration is designed. No API secrets or private references in source control.

Release gates: independent build/test/release paths; stable document IDs; lossless local saves; migration tests; transparent exports; input latency benchmark on target device; no regression in Lite. Do not rename or redeploy the existing Worker to provision the flagship.

## Founder decision — December 22, 2026
Supersedes the earlier separate flagship product direction: **INKLITH Lite is the flagship and immediate development priority.** Keep one canonical creative workspace, preserve the historic document foundation without merging its namespace, and qualify browser/desktop/tablet workflows. Eventual native Apple/iPadOS distribution is a later platform decision guided by physical use. No Windows installer work, membership purchase, new Apple codebase or store submission is authorized. Existing Lite publication governance and acceptance gates remain.
