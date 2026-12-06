# Lab Notes publishing contract

Canonical article content: journal/<slug>/index.html. Manifest: journal/publication.json (slug, category, two display-title lines, motif). The generator derives title, description, date, canonical URL, index cards, RSS, sitemap article entries, Blog/BlogPosting and BreadcrumbList JSON-LD, Open Graph/Twitter metadata, and unique 1200×630 PNG title cards. These are original editorial graphics, not product screenshots. Existing gallery and product pages remain unchanged.

## Publish a note
1. Copy an existing note page to a new stable slug. Edit title, description, canonical URL, H1, date, body, source record and related links; retain studio byline. Keep drafts and archives out of the manifest.
2. Add a manifest entry; the two uppercase display lines must join to the exact uppercase article title. Supported display glyphs: A–Z, digits, spaces, periods, commas, colons, dashes, slashes and ampersands. Manifest order breaks ties on the same date. Review generated previews for readability.
3. Run `node scripts/publish-journal.mjs` and `node scripts/publish-journal.mjs --check`, add the canonical route to tests/site-integrity.mjs, and run `node tests/site-integrity.mjs`. Keep slugs and RSS GUIDs stable. Review content before committing.
4. Verify the live article, feed HTTP response, image and metadata after deployment. Search and social services can cache data; indexing, ranking and enhanced results are not guaranteed.

Dates: article HTML and schema use the documented editorial date only. RSS uses midnight UTC as deterministic date-only normalization, not a verified publication time. No fabricated modification dates or author profiles. The alternate Cloudflare export includes explicitly named public JSON and RSS, shared styles and public editorial directories; it does not broadly allow JSON or developer folders. Hosting changes and live deployment are separate from this update.
