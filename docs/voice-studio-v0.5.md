# Voice Studio v0.5 — release notes and acceptance protocol
Date: 2026-12-08
Canonical source: tools/voice-studio/index.html
Application: https://greenkappalabs.art/tools/voice-studio/
Prior stable source reference: a6256ccdc9233e6ceeeafc226c171330f8cf9d91 (v0.4)
v0.5 application commit: 24cef2ae61e670d09d6635babc1b6ebc239be

## Implemented
- Studio workspace and mobile recording focus; responsive layout and sticky transport.
- Sequential narration arrangement with selected and alternate take lanes and segment reordering.
- Pointer-based crop-boundary and internal-cut selection, retaining numeric inputs.
- Playback pre-roll for replacement-tail recording; 0/1/2/3/5 s, with no recording during playback.
- Twelve takes per page; matching-format PCM concatenation without decoding; bounded ZIP checksum reads and archive directory checks.
- Browser storage estimate and explicit persistent-storage request.
- Existing local project snapshots, WAV, editing decisions, ZIP and handoff exports retained.

## Verification
Synthetic tests executed against source: syntax, stubbed startup, PCM assembly byte equality, five-frame timeline agreement, chunked CRC across a >1 MiB input, ZIP round trip and corrupt directory rejection. A three-second 1 kHz mono sine at 0.1 peak amplitude (48 kHz) yielded -23.0036065 LUFS estimated and -20.0 dBTP estimated; local FFmpeg ebur128=peak=true reference yielded -23.0 LUFS and -20.0 dBFS true peak. This is one reference fixture, not BS.1770 conformance certification.

Browser regression suite: tests/voice-studio-smoke.cjs; GitHub Actions .github/workflows/voice-studio.yml.
Local setup (Node 22): npm install --no-save --ignore-scripts --no-package-lock playwright@1.51.1
npx playwright install --with-deps chromium webkit
node tests/voice-studio-smoke.cjs

## Manual acceptance gates
1. Open the live HTTPS page; verify version 0.5 and no console errors. Test 1366x900 desktop and actual iPhone Safari.
2. With permission denied, confirm an intelligible error and an unlocked UI. Allow access, choose a physical microphone, record a spoken segment, pause/resume, stop and listen to both WAV versions. Verify no clipping or truncation.
3. With headphones, arm a punch-in at a nonzero offset; confirm audible pre-roll, no pre-roll leakage into replacement recording, preserved original and correct replacement join. Timing is browser-scheduled, not sample-accurate.
4. Drag crop boundaries and internal cuts using mouse and touch, preview and remaster; verify original RAW is unchanged.
5. Record two segments, accept both, reorder, export master and check timeline duration, gap and manifest. Verify project save/reload and ZIP restore as independent project.
6. Test 30–60 minute chapter-based workflow on target devices, monitor storage usage and memory, and verify exports. Split projects or use individual files if archive/assembly exceeds 512 MiB.
7. Validate loudness against additional published reference vectors, multiple sample rates, noise, silence and inter-sample peaks; true peak is currently cubic-interpolation estimation.

## Known limits
No general-purpose simultaneous multitrack mixing, no certified true-peak or LUFS conformance, no sample-accurate pre-roll punch-and-roll, no guaranteed background recording, and no automatic cloud synchronization. Browser storage is not a backup. Physical mic, actual iOS Safari, long-session stress tests and public deployment remain separate gates. The UI timeline uses compressed clip widths and estimated durations for unfinished segments.

## Rollback
Export a project ZIP before changing versions. If an application regression occurs, restore only tools/voice-studio/index.html from a6256ccdc9233e6ceeeafc226c171330f8cf9d91 into a new commit; do not force-push or revert unrelated studio changes. v0.5 retains the v3 project storage schema and v1 backup archive schema. New pre-roll preferences may be ignored by older versions. Confirm public version and capture/export again after rollback. Do not clear browser storage during rollback.
