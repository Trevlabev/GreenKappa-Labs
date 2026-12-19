# INKLITH 0.35.0 — consolidated foundation

Status: release candidate until the unified release workflow confirms the exact live commit. This record does not claim a deployment.

Authoritative source: feature/vector-forge-studio. Lite lives in studio/vector-forge, flagship foundation in studio/inklith, common assets in studio/asset-core. No new long-lived branches. Flagship is a prototype, not a deployed application.

## Recovered features
- Explicit Rebuild mode and candidate rebuild recovered from feature/inklith-reconstruction-mode with current SVG validation, selected-region protection, review-before-apply and 300-second server / 330-second browser deadlines.
- Three-state phone workspace, contextual tools, prompt-first Director, anatomy navigation, unrestricted daily application requests, existing Simple and Advanced Director modes.
- Flagship document envelope and asset interface from staging/inklith-full-asset-core-001, retained without deploying a second Worker.
- Existing Asset Core source files preserved; 12 original JSON asset files matched the asset branch by blob hash.

## One authoritative release workflow
The INKLITH unified release workflow runs full Node and primary browser regressions, prepares the private Worker assets, validates the flagship foundation, then verifies production or invokes the configured branch-specific Cloudflare hook once. Optional WebKit diagnostic is available in manual runs. Superseded releases are not marked as verified. Cloudflare native push builds remain an independent mechanism until dashboard settings are reconciled; GitHub cannot prevent an independent Cloudflare build. Set the production hook as repository-level Actions secret INKLITH_CLOUDFLARE_DEPLOY_HOOK. Never store the URL in source.

## Recovery references
Preserve these original branch heads until live acceptance and explicit cleanup. Historic Actions logs remain intact; removing redundant workflow files prevents future duplicate runs on this branch, not past history.

- assets/inklith-core-001: 981b6029785ac200ef1598bf6ddd52d9e26e3322
- feature/inklith-full: 25eb025bef9279cfcb6ec50b217df89b439bc245
- feature/inklith-lite-identity-kit: a74720bba9bd8ae8c8e37491cceb72a269de2218
- feature/inklith-reconstruction-mode: c5b457433cec4dd9c1a866327dcae74d8d3c55a1
- feature/vector-forge-studio: 9cbefae7304776b56aa018d15b46c3bdc81b0059
- staging/inklith-full-asset-core-001: 403a1a6509633d535ee9dd2ada3187807527f691
- staging/inklith-lite-016: 297b93ab375b839546a6d675a90259492d60028c
- staging/inklith-lite-017: fe63e449f3476d5f3b5a8616ba36515108c81ac3
- staging/inklith-lite-018: cdd86f9a086fade46b2f15d1cf27dc10658ba3e8
- staging/inklith-lite-019-assets: d3a4036d16f5843f53d3afe983b47386dd6c39d0
- staging/inklith-lite-020-sculpt: 3b795f69e28008975eb9640321fee75b6edb9660
- staging/inklith-lite-021-anatomy: cb92fbc0bca4aae80bfdf3ce4bd91a61acc24099

## Acceptance
Verify Node suite, browser workflows and release probe. Then manually evaluate real iOS Safari/Android and provider generation without automatic paid retries. Archive and remove redundant branches only after comparing recovered content; do not touch unrelated GreenKappa projects.
