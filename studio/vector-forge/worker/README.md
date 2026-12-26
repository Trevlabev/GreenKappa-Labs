# Inklith (formerly Vector Forge) private AI deployment — development alpha

> **Historical production record.** The instructions below describe the original GreenKappa Labs deployment. Do not execute its deploy commands or reuse its credentials from the independent INKLITH repository. The current default Wrangler target is isolated staging, with public URLs disabled and no deploy authorization. See [canonical deployment boundary](../../../DEPLOYMENT.md).

The browser UI and Worker code are committed to the development branch. This document does not establish live deployment or billing.

## Architecture and deployment (v0.5)
Inklith uses its own two-account login, not Cloudflare Zero Trust. The Worker serves all runtime assets and APIs after checking an opaque server-side session. No private artwork or secrets in the public repository. The existing Agent Fault Worker is independent.

- Worker name: vector-forge-private
- Production branch: feature/vector-forge-studio
- Build root: studio/vector-forge/worker
- Build command: node prepare.mjs
- Deploy command: npx wrangler deploy --keep-vars
- Preview builds disabled; workers.dev enabled.
- In the Worker dashboard, set runtime secrets OPENAI_API_KEY, STUDIO_OWNER_PASSWORD, STUDIO_ARTIST_PASSWORD. Passwords must be different, at least 8 characters and no more than 256 characters. Never commit their values. No Zero Trust setup or Access variables are needed. No additional signing secret required. Missing or invalid passwords deny access.
- On sign-in, choose Owner or Artist and enter that account's password. Login attempts are capped at 8 per IP and 100 across the studio per fixed 15-minute window. Shared public networks may hit the cap; abuse may temporarily block valid users. The session is an unpredictable 256-bit token stored only as a hash in the auth Durable Object, sent in a Secure HttpOnly SameSite=Strict host-only cookie. Sessions expire after 12 hours, logout revokes the presented token, and rotating either password invalidates existing sessions. Password verification uses Web Crypto HMAC over fixed-length SHA-256 password digests. No raw passwords or session tokens are persisted in application storage. Rate/session state uses a separate named StudioQuota instance; no extra migration.
- All private asset and API requests are authenticated server-side; sign-in/logout and mutations require same-origin POST. Session responses and assets use no-store. The browser rechecks the session on visibility/pageshow. Local IndexedDB drafts remain on the browser profile after logout, so use trusted devices and export backups. Owner and artist have the same artwork-library permissions; no administrative role distinction beyond account identity.
- Git-connected builds should deploy automatically from the configured branch; verify the actual deployment revision and signed-out/signed-in behavior. If local deployment is necessary, run node prepare.mjs then npx wrangler deploy --keep-vars from the worker directory. The optional graphics vendor bundle is not built by this command. No API key in browser.
- After successful signed-out checks, use AI Director → Check connection. This checks configuration only, not provider billing/model access. Test one small paid request separately. Verify the configured model against account access and review costs. Import the private reference pack only after the access checks and artist consent.

## Implemented requests
- Create: model proposes full self-contained native SVG. The browser's strict existing SVG parser rejects embedded images, scripts, remote resources and unsupported elements/attributes before preview.
- Edit: model proposes typed, allowlisted operations (fill, stroke, gradient, path, move, material, clear material, add path, delete). Optional exact selected-region restriction, checked both server-side and client-side. The optional candidate-refinement button sends a new paid edit request with the previous candidate preview and geometry. The model cannot execute arbitrary JavaScript or arbitrary URLs. Existing unrelated geometry is retained by the operation executor. Candidate preview is separate; explicit Apply is one undoable transaction. A stale candidate is rejected if the canvas changed.
- Critique: model provides commentary without modifying artwork.
- User explicitly submits each request. The current SVG, reduced rendered canvas image, region context, instruction and optional loaded reference image are transmitted to OpenAI. This is not purely local when AI is used. No prompts or artwork are logged by application code; provider retention and account policies still apply. The Responses request specifies store:false; that is not a promise of zero provider retention. Local draft storage remains IndexedDB. Shared project storage and opt-in reference retrieval are implemented; user chat transcript persistence is not.
- Output token caps: 14,000 create, 6,500 edit, 2,500 critique, inclusive of model reasoning where applicable. Input is capped by SVG/prompt/context and JPEG sizes. Each explicitly submitted upstream attempt can incur provider charges, including failures. There is no application daily generation ceiling. No automatic retries or autonomous loops.
- Request scope: SVG 180,000 characters, prompt 8,000, context 16,000, at most two downsampled JPEGs; large artwork may need simplification. Model output may fail schema, refuse, truncate or produce aesthetically weak or invalid geometry. No claim of final artist quality. Model access and deployment must be verified. The endpoint is not a general-purpose API proxy.

## Tests
Run node --test worker.test.mjs from this directory with a current Node version. Test validates proposal contract, limits, structured request and fail-closed authorization without using your key. Real Cloudflare session/route behavior, live OpenAI, browser and iPad testing remain pending.

## v0.4 private shared library

The v2 migration creates the `StudioLibrary` SQLite Durable Object. Preserve the `LIBRARY` binding and both migrations. The same authenticated origin and session checks protect `/api/library` and `/api/ai/*`. Both authorized studio users may edit reference records and save projects; revisions use expected-version conflict protection. Private library data is never bundled into static assets. Import the separately provided reference pack only after rights/consent review and successful private deployment. Portfolio inclusion is opt-in per AI proposal; retrieved images/notes are transmitted to OpenAI. Paid AI requests have no studio daily allowance; provider billing and rate limits remain. Library storage and Worker requests may be billable according to Cloudflare plan. No live deployment verified. See ../RELEASE_0_4.md.


## Optional image-native generation

Advanced Create can use the OpenAI Image API (`/v1/images/generations`) with `OPENAI_IMAGE_MODEL` (default `gpt-image-2.5-flare`). Existing API secret and authentication are reused. Model access and billing must be enabled in the owner API project. One medium-quality PNG per explicit request, transparent/opaque and square/portrait/landscape. Text only; no source artwork, portfolio or reference images are accepted. Results are returned as bounded PNG data and resized locally to fit the existing embedded raster limits. Image pricing differs from vector requests. No new secret or migration.


## Production deployment guard

The primary deployment path remains Cloudflare Workers Builds, connected to feature/vector-forge-studio. The new GitHub Actions workflow `.github/workflows/inklith-lite-deploy-guard.yml` waits for the exact public Git commit at GET /api/release, then invokes one fallback build only if the expected commit is still the production branch head and not live. It verifies the deployed SHA after the hook. The endpoint returns only the public commit SHA and no-store headers; every existing application and data route remains authenticated. Build preparation derives the revision from git HEAD (or the Cloudflare build SHA if git metadata is unavailable).

One-time credential setup: in Cloudflare Worker Settings > Builds > Deploy Hooks, create a hook named inklith-production-fallback for feature/vector-forge-studio. Copy its URL directly into GitHub repository Actions secret INKLITH_CLOUDFLARE_DEPLOY_HOOK. Never paste the URL into chat, logs, or the repository. No API token or change to Worker runtime secrets is required. The workflow runs only on production pushes, cancels superseded runs, and reports a missing hook secret if primary deployment cannot be verified. Once configured, rerun the failed deployment guard job if necessary. Keep existing Git integration enabled. No schedule is installed on the default branch.


## v0.34.2.4 PSD isolation and compatibility

The default writer uses the pinned ag-psd browser library, packaged locally at build time; no external runtime requests or artwork uploads. It physically removes unrelated renderable nodes from each SVG clone, retains ancestor transforms and definitions, and checks every decoded layer's dimensions, registration, alpha and visible RGB before offering the PSD. Inspect isolated layers and save them as transparent PNGs even if PSD validation fails. Duplicate full composites are rejected. Browser smoke tests exercise four independently colored transparent layers, including partial alpha. Existing native encoder remains for regression tests only. Actual Procreate import remains to be verified.


## v0.34.2.5 individual-component PSD export

Explicit individual mode supports 256 components per file, or an explicit consecutive range for larger projects. Each component is stored only within its alpha bounds, preserving its original artboard registration. The exporter adapts resolution if the cropped pixel budget is exceeded, keeps grouped and compact export limits unchanged, and reconstructs full-artboard previews/PNGs. Group-level masks/opacity/effect boundaries stay intact. Range exports contain only the selected components; do not mistake them for the complete design. Automatic mode keeps its former conservative 32-component threshold. The iPad's Procreate layer limit depends on device/canvas size; use ranges if necessary. Browser checks cover 40 distinct cropped components and the prior four-layer fixture, with an image-resource-aware PSD header check.


## v0.34.2.6 vector generation path validation

Newly generated SVGs are checked against the full command grammar, including repeated coordinate groups, relative commands, compact arc flags and finite numeric coordinates. Harmless typographic minus/plus, full-width commas and whitespace are normalized without inventing geometry. Invalid commands or missing arguments are rejected with component ordinal/name and character position. Existing master paths retain their original strings when already accepted. The Worker applies the same validation to path/add_path revision operations, and Director instructions prioritize explicit complete absolute Bézier command groups. No extra paid request is sent automatically; malformed generated proposals leave the current artwork unchanged. This release does not guarantee exact reference proportions or repair unknown missing geometry.

## v0.34.2.7 — uncapped generation and phone interface
- The shared daily generation counter no longer gates either AI endpoint. The existing StudioQuota Durable Object and migrations remain because authentication depends on them. Old DAILY_REQUEST_LIMIT values are ignored. Provider billing, authentication and login rate limits, per-request boundaries and explicit user approval remain unchanged.
- Phone layouts at 600 CSS pixels and below use a compact header, horizontally scrollable tool rows, larger touch targets and form controls, stacked candidate previews, and workspace-specific inspector heights. The existing wider layout is retained. Device testing is required before declaring phone compatibility.

0.63.0 candidate: Simple Create also exposes image-native generation. Optional designIntent general or tattoo (legacy omission retains tattoo). Reference and current canvas inputs remain explicitly enabled and approved; no automatic fallback or paid retry. General graphic-design prompt direction is not a guarantee of typography fidelity or editable text. See release record.
