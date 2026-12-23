# AGENT/FAULT — Release candidate operations

Decision date: 2026-12-04. This is a release freeze, not certification of a retail product.

## Canonical product
- One Cloudflare Worker: Classic and Cascade, each digital or printed-card companion.
- 66 approved cards: 24 Scenario, 36 Interference, 6 Fault.
- Solo and multiplayer, NPCs, private host/player roles, existing soundtrack and narration.
- Preserve established scoring and exclude experimental Clear Bonus. No additional modes or deck changes before acceptance.
- Manual reply is the recovery path for missing, exhausted or failed AI service.

## Release verification
1. From a checkout of the existing Worker deployment branch, run `npm install --no-audit --no-fund && npm run build && npm run cloudflare:check && npm run cloudflare:dry-run` inside `card-games/agent-fault/game-app/hosted`.
2. Confirm the direct-push GitHub Actions workflow succeeded (engine tests, both local Worker smoke runs, Chromium NPC and solo paths).
3. Check https://agent-fault-classic-cf.grenkappa459.workers.dev/release.json and /cascade/release.json. Both must show the intended Git commit, not unknown.
4. Check /api/health and /cascade/api/health, verify the AI configuration, and use the host connectivity check. A configured key does not prove usable credentials.
5. Complete real-device acceptance: Classic and Cascade, digital and physical, host and separate players, QR joins, reconnect, private hands and Fault isolation, manual recovery, and final scoring. Check mobile audio and layout. Only necessary live generation calls should be used.
6. Record actual evidence before promoting a digital final release. Physical print proofs and human playtest balance/comedy validation remain distinct gates.

## Recovery and maintenance
- Deploy branch: feature/agent-fault-cloudflare-multiplayer-20261118. Site: main.
- Normal updates are direct commits with tests, never force pushes or destructive state changes. Revert a defective commit with a new commit; preserve Durable Objects and existing room codes.
- Keep the server-side OPENAI_API_KEY secret private; never place it in static assets or Git.
- Do not raise cost limits without a deliberate decision. Existing daily request limits and estimated cost limits are not billing-provider hard caps.
- Preserve historical branches for reference; do not merge them wholesale.

## 2026-12-23 — Unified responsive, printed-table and System Failure presentation

Baseline: the independently identified live Worker source `9b539f96968de3bb6eebb22580ae4160e4671ebb`. The watched branch remains the only deployment line. No game-rule, scoring, provider, budget, room-storage or account changes.

- Both editions use one packaged UX layer: responsive mode/launch cards, compact host join code and QR, readable illustrated digital hands, explicit selected-card feedback, disabled premature starts, phase/role guidance, a collapsible sound/voice dock, and in-memory draft/caret recovery on same-turn multiplayer snapshots.
- Printed-card tables retain the real physical deck, with no virtual cards or NPC seats. The host enters the public Scenario number, Judge enters their Fault privately, and each contestant enters a short Interference number with exact card-title feedback. The existing engine validates IDs, duplicate cards, roles, awards and private visibility; the public Scenario stays available throughout a round.
- Recovered the four original Blender-exported GLBs from AF-v0.2-SystemFailure.html: three robots, each with 12 expression clips, plus the original 30-clip chamber and three stills. Exact asset hashes and counts are in `hosted/shared-ui/chamber/manifest.json`. The host stage derives Testing/Containment presentation and reaction from public game phases only; no scripted sample dialogue or private cards appear in the stage. It opens for active desktop host rounds, is collapsible in the lobby and optional on small screens; private controllers never load WebGL. No paid inference or new external dependencies.
- Local qualification: 55 hosted and 23 Cascade tests (plus the 3-test repeated unified check); existing comedy/balance audits, exact combined build and Worker syntax/dry-run passed. Wrangler CLI local startup encountered an OS network-interface enumeration error; actual compiled Worker + isolated Miniflare Durable Objects and local static asset adapter passed both existing smoke tests (rooms, QR, WebSockets, privacy, NPCs), both full digital solo rounds, all eight four-viewport browser workflows, and full printed Classic/Cascade rounds with four actual browser/API seats, manually supplied responses and scoring. Same-turn lobby draft/caret recovery exercised with a real second client; 3D stage actually rendered under Chromium and was absent from private phone controllers. No provider calls. Physical devices, real-network human session, authenticated live AI, and physical print/comedian acceptance remain outside this local qualification.
- Reproduce UI acceptance with local Worker and Playwright: `node scripts/browser-ux.mjs`, `node scripts/browser-printed.mjs`, `node scripts/browser-solo.mjs`. Use separate fresh local room stores for large test groups; the existing per-IP creation limit of 10 must not be weakened. Original card-art archive, original scoring and release candidate label remain intact.
