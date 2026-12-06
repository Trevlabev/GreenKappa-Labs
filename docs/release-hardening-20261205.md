# Release hardening — 2026-12-05

Baseline: ef153e0ce1d2801b076ddaae7befd50d4ed3fce8. Native intro asset is tracked in assets/greenkappa-studio-intro.mp4. Preserve gallery artwork, controls, selected projects and access rules. Fixed single-element selector in directory filtering and native media no-source fallback. Executable DOM-contract checks run as part of the existing site integrity gate; they do not replace real-browser or physical iPhone testing.

## Public acceptance checklist
1. Open https://greenkappalabs.art/ and inspect the opening gallery at 390×844, 820×1180 and desktop. Verify original artwork, compact numbered controls, swipe, and category selection.
2. Confirm the 31-second native video starts, plays with sound, seeks and pauses when a focused category is selected. Verify direct MP4 URL and Media page playback. If not, inspect delivery status, Content-Type video/mp4 and byte-range response.
3. Open /discover/ and verify search, discipline + experience combinations, empty state and reset.
4. Verify four selected working projects, game launch URLs and restricted-access disclosures. Test mobile navigation and keyboard focus. Do not claim physical-device acceptance until tested.
5. Compare served HTML's script version with the release commit. A successful source integrity check is not deployment confirmation.

## Next evidence collection
Capture genuine browser/device footage for TableArc Lite, INKLITH Lite, AGENT/FAULT and KappaDex Live. Retain source masters and publish web derivatives only after feature behavior and access are confirmed. No placeholder screenshots, public credentials, or private campaign/artist data.

Rollback: revert this commit if necessary; no force pushes or asset deletion.
