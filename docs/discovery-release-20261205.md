# Discovery release — 2026-12-05

Canonical data: data/products.json. Project directory includes every registered product and published essay; home experience section is a curated subset. When metadata changes, update directory markup and curated home entries in the same commit; integrity checks verify inventory, local routes and required metadata. No new backend or dependencies.

The gallery is manual by default; users can start rotation explicitly. Existing detailed focused catalogs and all launch routes remain. The studio introduction stays in the All overview. The native MP4 is not included unless separately uploaded.

Five technical case studies are limited to existing documented architecture and publicly linked evidence. They do not claim new performance metrics or test outcomes. Additional genuine captures, video demonstrations, accessibility testing, transparent logo and assistant infrastructure migration remain separate tasks.

Verification: run node tests/site-integrity.mjs and existing browser/visual workflow. Confirm production independently: retrieve https://greenkappalabs.art/discover/ and the homepage; check the new section and script version. A passing CI workflow alone is not proof of deployment. Rollback by reverting the release commit, not rewriting main.
