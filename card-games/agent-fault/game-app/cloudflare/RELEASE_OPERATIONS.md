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
