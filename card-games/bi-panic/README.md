# BI PANIC! — Digital Edition v1.0-rc.1

**Status:** Digital release candidate, 2026-12-04. Source committed; public deployment, real-device and human playtesting remain unverified. Physical retail edition not approved for manufacture.

## Canonical product
- Product page: `/card-games/bi-panic/`
- Play: `/card-games/bi-panic/play/`
- 4–12 adults, one shared device, 60 unique cards, three private cards per player, four prompt variants per card, Ivory and Noir artwork. No score, winner, mandatory drinking, accounts or server-side game state.
- Authoritative prompt manifest: `play/assets/cards-v1.1-P.js` (editorial revision retained independently of digital release version). Original 120 front images, common back and die are retained. Existing packaging and 3D models remain concept assets.
- Source archive: https://drive.google.com/drive/folders/1xabnmuVDGn4r5lCagBPz0Yn6X-M1fyhT

## Frozen rules
Deal three cards to each player. Each turn roll the D4. Rocket / ME TIME: play one card from your hand yourself. Orchid / YOUR PROBLEM: play one card from your hand and invite another player. Arrows / THE LINEUP: other players privately submit one card or pass; the roller selects a submitted card and invites a recipient; for 7–12 players only the next three clockwise submit. Lips / ALL IN: choose one card from your hand; everyone may answer SPILL only. The recipient chooses STANDARD or BI PANIC and SPILL or DARE when allowed. Discard the selected card, refill its owner's hand, rotate clockwise; reshuffle discards when needed. No submissions means no card spent. End whenever the group wants.
Anyone can pass without penalty or explanation. Contact requires freely given agreement from all participants; impaired individuals must not be asked to engage in contact they cannot consent to. No required orientation disclosure. No official endorsement or named-celebrity objective.

## RC.1 changes
- Validates all 60 unique card IDs and prompt fields on startup and validates saved-game structure, deck conservation, hands and phase data.
- Guards pending die callbacks against game resets; rejects blank names; allows canceling recipient choice and prevents self-targeting in YOUR PROBLEM.
- Adds clear-saved-game control; saved names and progress remain in browser storage. Removes exposed state-mutating debug hooks.
- Adds dialog focus management, keyboard escape/tab handling and prompt toggle pressed states; expands search to BI PANIC variants.
- Aligns product page and in-game version copy; preserves artwork, content, soundtrack and 3D assets.

## Verification
- [x] Inline JavaScript syntax checked.
- [x] Actual game code in simulated DOM: 300 forced-outcome turns (75 each mode), 4/7/12 players, 1,625 saved-state validations, card conservation and three-card hands maintained. Test preceded the accessibility-only follow-up and stale callback ordering correction; those changes passed syntax checks.
- [x] Manifest: 60 cards, 20 per intensity, 240 nonempty prompt variants.
- [ ] Verify hosted deployment and all asset requests.
- [ ] Mobile Safari and Chromium end-to-end smoke test; keyboard and screen-reader acceptance; reduced-motion inspection.
- [ ] Human table playtest; review actual prompt fit, pacing, and refusal flow.
- [ ] Print-prepress, physical proof, packaging and applicable product review before commercial manufacture.

## Scope freeze
Ship shared-device digital first. No multiplayer, cloud accounts, scoring, extra modes, or deck expansion for this release. Preserve older prototypes and proof files. Promote RC.1 to digital v1.0.0 only after deployment and real-browser acceptance. Physical manufacturing remains a separate release gate.
