# INKLITH Lite 0.50.1 — Atomic project-save recovery

Maintenance release candidate. Explicitly abort the existing IndexedDB transaction on synchronous request-construction failure; preserve the original error and prior canonical document, draft pointer and named index. No document, storage or artwork schema change. Existing save/copy behavior remains intact.

Canonical qualification 49058267212 at f190940737f23e935e4c59b07ce8e6769cc9e6cf passed: 551/551 Lite Node tests, 6/6 flagship tests, real Chromium IndexedDB fault injection (both synchronous legacy-write failures preserve all records; subsequent retry succeeds), packaged Worker build, browser workflows, independent PSD decode and retained render audits. Optional WebKit skipped; authenticated runtime, physical devices and actual Procreate acceptance unverified.

Release intent: existing canonical quality and production mirror, then destination qualification/provider verification. Previous provider-confirmed production: 0.50.0, canonical e6624ed25e31acd6f8ef8e066f76a67eef54837d, mirror 5006a2211a2d12fa70ce5e31ae7758325116b956, destination run 49055590302. Direct HTTP probe returned 403. No actual production data-loss incident asserted. Rollback: reviewed forward revert and requalification through existing mirror. No paid requests, new dependencies, migrations or infrastructure changes.
