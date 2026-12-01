# Vector Forge private AI deployment — development alpha

The browser UI and Worker code are committed to the development branch. This does NOT provision Cloudflare Access, create an API key, deploy a Worker, or establish billing.

## Architecture
Serve the eight frontend files and the same-origin /api/ai/* endpoints from the same authenticated Cloudflare Worker. The static GitHub Pages route cannot host server secrets. Do NOT set a key in JavaScript, browser storage, URL, GitHub files or a public GitHub Actions log. Both artists sign in individually via Access; the server uses one owner-managed OpenAI project key. Only the eight frontend assets are copied to the Worker public directory. No private portfolio or protocol files are in the repository.

## Setup (owner action)
1. Verify your Cloudflare account has Workers and a zone for the intended private hostname, e.g. vector-forge.greenkappalabs.art. Create an Access self-hosted application for the exact hostname, an allow policy for ONLY the two authorized email addresses, and email OTP or an identity provider. Copy its application Audience (AUD) and team issuer URL. The Worker independently verifies the signed Access JWT, issuer, audience, expiry and allowed email. All routes fail closed if configuration is missing. No default workers.dev route or preview URL is configured.
2. In a local checkout of the development branch, cd into studio/vector-forge/worker. Copy wrangler.toml to wrangler.local.toml. Edit ACCESS_ISSUER, ACCESS_AUD and STUDIO_EMAILS in the local file; do not commit it. Set a model your OpenAI project can actually access (default gpt-6.2-sol). Choose the shared DAILY_REQUEST_LIMIT (default 20 paid attempts per UTC day, 1–100 allowed). This is an atomic global request-count allowance, not an absolute dollar spending cap. Review account billing and set project budget alerts/limits supported by your account. 
3. Run:
   node prepare.mjs
   npx wrangler login
   npx wrangler deploy --config wrangler.local.toml
   npx wrangler secret put OPENAI_API_KEY --config wrangler.local.toml
   Enter the existing project key into the interactive secret prompt only, not chat or source. Prefer a separate restricted project key for this studio. Do not pass the key on the command line. 
4. Optionally set VF_ART_DIRECTION as an encrypted Worker secret with artist-approved distilled guidance (max 16,000 characters used). This is not a retrieval index or an automatic copy of the ChatGPT project; only submit private material with the artist's authorization. The base prompt is generic construction-first tattoo direction. 
5. Associate the Worker with the intended hostname only after the Access application is active; test from a signed-out browser and both allowlisted users. The Worker additionally authenticates every asset and API request. Confirm unauthorized requests return 401 or the Access login. On the authorized studio, open AI Director → Check connection. Create a small test proposal, inspect token usage and quota, then test revision scope, undo, discard and iOS export. Verify daily quota exhaustion with a small test limit before use. For direct Pages testing the manual editor works, but the AI endpoint is intentionally unavailable.
6. If deploying updates, regenerate public assets and deploy using the same local config, preserving the Access policy, secrets and durable-object binding. Do not set vars in dashboard if a subsequent deploy would overwrite them; use the local uncommitted config. Review deployment before merging to main.

## Implemented requests
- Create: model proposes full self-contained native SVG. The browser's strict existing SVG parser rejects embedded images, scripts, remote resources and unsupported elements/attributes before preview.
- Edit: model proposes typed, allowlisted operations (fill, stroke, gradient, path, move, material, clear material, add path, delete). Optional exact selected-region restriction, checked both server-side and client-side. The optional candidate-refinement button sends a new paid edit request with the previous candidate preview and geometry. The model cannot execute arbitrary JavaScript or arbitrary URLs. Existing unrelated geometry is retained by the operation executor. Candidate preview is separate; explicit Apply is one undoable transaction. A stale candidate is rejected if the canvas changed.
- Critique: model provides commentary without modifying artwork.
- User explicitly submits each request. The current SVG, reduced rendered canvas image, region context, instruction and optional loaded reference image are transmitted to OpenAI. This is not purely local when AI is used. No prompts or artwork are logged by application code; provider retention and account policies still apply. The Responses request specifies store:false; that is not a promise of zero provider retention. Local draft storage remains IndexedDB. No shared project storage, user chat transcript persistence or private portfolio retrieval is implemented.
- Output token caps: 14,000 create, 6,500 edit, 2,500 critique, inclusive of model reasoning where applicable. Input is capped by SVG/prompt/context and JPEG sizes. Every upstream attempt reserves one quota slot, including failures. No automatic retries or autonomous loops.
- Request scope: SVG 180,000 characters, prompt 8,000, context 16,000, at most two downsampled JPEGs; large artwork may need simplification. Model output may fail schema, refuse, truncate or produce aesthetically weak or invalid geometry. No claim of final artist quality. Model access and deployment must be verified. The endpoint is not a general-purpose API proxy.

## Tests
Run node --test worker.test.mjs from this directory with a current Node version. Test validates proposal contract, limits, structured request and fail-closed authorization without using your key. Real Cloudflare/Access, quota concurrency, live OpenAI, browser and iPad testing remain pending. 

## v0.4 private shared library

The v2 migration creates the `StudioLibrary` SQLite Durable Object. Preserve the `LIBRARY` binding and both migrations. The same authenticated origin and allowlist protect `/api/library` and `/api/ai/*`. Both authorized studio users may edit reference records and save projects; revisions use expected-version conflict protection. Private library data is never bundled into static assets. Import the separately provided reference pack only after rights/consent review and successful private deployment. Portfolio inclusion is opt-in per AI proposal; retrieved images/notes are transmitted to OpenAI. The existing quota still applies to paid AI requests. Library storage and Worker requests may be billable according to Cloudflare plan. No live deployment verified. See ../RELEASE_0_4.md.
