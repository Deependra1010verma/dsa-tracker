# Batch 51 · Hosted performance and release

## Live baseline · 28 December 2026 IST

[CareerOS](https://dsa-deependra.vercel.app/) matched GitHub Production deployment 8882633301 (Vercel success, 27 December 14:30 UTC) on master at [d71d4b4](https://github.com/Deependra1010verma/dsa-tracker/commit/d71d4b48fa72ec71fc48fc818619abb6d7d23f2d). The live document SHA-256 matched the pre-50 build, including index-BdfOqZm7.js and index-DY0fUj72.css. Both 50 and 51 remain in the working tree. The private dashboard, environment settings, logs, database region and authenticated production performance were unavailable. No production login, database probe or release.

Five fresh Chrome contexts and five immediate reloads via `node tests/hosted-public-51.mjs /tmp/public.json`. Cold means a fresh browser context. It does not force a CDN miss or cold function. [Sanitized observations](verification/51/public.json). All tables show milliseconds p50 / nearest-rank p95 (maximum with five observations).

| Live, signed out | Cold | Warm |
|---|---:|---:|
| Sign-in button |528 / 899|360 / 392|
| DNS |27 / 215|0 / 0|
| TLS |48 / 63|0 / 0|
| HTML TTFB |150 / 346|32 / 47|
| JS |96 / 180|42 / 52|
| Blocking CSS |98 / 180|49 / 53|
| Session request start |276 / 569|95 / 108|
| Session request duration |251 / 316|257 / 273|

HTTP/2, 200 HTML (1,005 transfer bytes cold). The CDN hit on HTML, JS and CSS with max-age=0 and must-revalidate. JS and CSS were already Brotli compressed (70,484 and 29,516 transfer bytes, 213,482 and 135,823 decoded). Warm revalidation cost 300 bytes each plus the round trip. A separate public fetch of Workspace-BG3yzQxJ.js confirmed the same policy, Brotli and HIT. One no-store session check per load, after entry JS. No duplicate API calls observed. The guest path does not query Mongo.

Vite static output on Vercel calls same-origin /api/* rewritten to api/index.ts (Node/Express). The status response showed bom1 → iad1 on every run, Mumbai ingress and Northern Virginia execution per [response headers](https://vercel.com/docs/headers/response-headers) and [regions](https://vercel.com/docs/regions). Railway has a separate start path. Verify the Mongo primary location and compare function-to-database round trips and end-to-end p95 from India before considering Mumbai execution. Moving only the function could multiply long-distance database trips.

## Prepared changes

- Vercel starts one transient no-store session request during HTML parsing. The guest function avoids the full server import without cookies. Cookies retain normal signature, expiration and revocation checks. No auth, grade or draft enters a public cache.
- Vercel handles compression. All 162 hashed files matched the one-year immutable rule under @vercel/routing-utils 6.6.6. HTML retains default revalidation. Missing assets bypass the SPA fallback. A new document selects the new hashes. Reload an old tab after saving if its previous deployment's chunks are gone.
- Warm instances share connection and initialization promises. The single-connection pool can serialize I/O. Its cap remains unchanged without production connection headroom evidence. Startup reuses projected topics and skips redundant upserts. Intact hosted seeds use indexed distinct keys before falling back to archive and legacy reconciliation. Today still replays the journal and uses tutor history for recommendations. Measure private query and replay durations before truncating or changing evidence semantics.
- Route entry overlaps Practice metadata and Finder data with imports. Lesson intent warms selected public renderers when network preferences allow. Session-scoped reads, progress invalidation, continuation writes and server checks remain intact. Practice revalidates personal status on each visit. Hosted execution stays disabled. The editor opened without worker access.

## Throttled comparison

[Synthetic observations](verification/51/synthetic.json). Five clean Chrome contexts per build and profile. Both clients used the same current Preview handler with a synthetic loopback replica over HTTP/2, a 245 ms API delay and Brotli. Desktop used 50 ms CDP latency and 20 Mbps. Mobile used 390 px, 120 ms, 5 Mbps and 4× CPU slowdown. CDP latency and server delay overlap. Batch 50 models revalidation with 304 responses. This comparison isolates frontend and header changes. It cannot estimate a hosted function cold start, real database costs or mobile device performance.

| Time to visible DOM | Desktop 50 | Desktop 51 | Mobile 50 | Mobile 51 |
|---|---:|---:|---:|---:|
|Cold sign-in page|457 / 465|335 / 348|764 / 765|500 / 511|
|Warm sign-in page|384 / 387|323 / 325|529 / 543|394 / 399|
|Signed-in reload to Today|763 / 765|646 / 649|963 / 972|712 / 722|
|Signed status duration|254 / 255|253 / 253|250 / 252|250 / 251|
|Learn|89 / 99|90 / 99|232 / 235|235 / 239|
|Java syllabus|19 / 20|18 / 18|63 / 65|63 / 66|
|Java lesson|68 / 75|74 / 76|170 / 171|165 / 171|
|Practice list|371 / 391|345 / 350|571 / 572|448 / 452|
|Filter HashMap|10 / 13|11 / 14|36 / 38|38 / 40|
|Question click|8 / 10|5 / 7|24 / 26|25 / 27|
|Search to Koko result|366 / 381|302 / 307|519 / 522|354 / 365|
|Repeat Learn|13 / 15|12 / 13|30 / 31|33 / 47|
|Repeat Java|9 / 10|6 / 9|31 / 31|30 / 32|
|Repeat lesson|5 / 7|6 / 8|20 / 22|21 / 22|
|Repeat Practice|277 / 279|274 / 278|285 / 286|285 / 287|
|Repeat filter|10 / 12|8 / 12|32 / 33|31 / 36|
|Repeat question click|4 / 6|5 / 6|16 / 16|17 / 17|
|Repeat search|17 / 17|17 / 19|45 / 47|45 / 46|

Routes were driven by hash, question details by button click, search by keyboard. Visible lesson content can precede progress. Rapid route changes cancel obsolete progress reads. One status per document and one catalog and discovery request each across two visits. Warm JS/CSS transfer fell from 600 revalidation bytes to zero. Practice still waits for live personal status, exceeding the 100 ms target. First search and editor also depend on network trips. The 51 editor and logout checks ran once per profile. No cross-origin worker calls or public API caching observed.

Reproduce with a disposable Mongo replica, synthetic TLS test.key and test.crt in a temporary directory, and an external installation of @vercel/routing-utils. Run after npm run vercel-build.

```sh
DSA_TEST_MONGO_PORT=37186 node --import tsx tests/hosted-51.mjs "$TEMP_DIR" "$TEMP_DIR/node_modules/@vercel/routing-utils" "$BATCH50_WEB_DIR"
```

Omit the final argument for 51 only. Validation included 925 regression tests and a focused rerun of 12 deployment tests, lint, typecheck, Vercel and ordinary production builds and bundle checks.

## Deployment procedure · owner approval required

1. Review the entire Batch 50 + 51 diff, including untracked source and tests. Create a release branch off master with both batches. Exclude credentials, generated dist and temporary fixtures. Run npm ci on a clean checkout with Node 22.12+ and follow [release gates](production-deployment.md). Confirm the Vercel GitHub connection, Production Branch master and system environment variables in the dashboard.
2. After approval push the release branch to Deependra1010verma/dsa-tracker and open a PR. Preview must have an isolated PREVIEW_MONGODB_URI, login pair and signing material. Verify CI and Preview. Repo root build `npm run vercel-build` emits dist/web and the api/index.ts function. No new environment variables, migrations or region changes.
3. With release approval merge the reviewed SHA into master for the connected [Vercel Git deployment](https://vercel.com/docs/git/vercel-for-github). Confirm Ready and the production alias on that exact merge SHA. If needed restore the prior deployment through Vercel and revert the release through review. Do not restore or reset learner data.

After release check alias and asset fingerprints, HTML revalidation, Brotli, immutable lazy chunks, 404 for missing assets and private no-store APIs. Repeat the public timing script from India. On isolated Preview verify login, restore, Learn → Java → lesson, question filtering, search, bookmarks, draft recovery, editor without worker traffic, logout and rejection of the old session. Check Vercel logs for cold imports, database latency, errors and connection pressure. Use only an authorized synthetic session for any signed production replay.

## Batch 51 files

- api/index.ts, src/api/index.ts, src/Workspace.tsx, src/theory/Course.tsx, src/utils/splitView.tsx, src/utils/storageUtils.ts
- package.json, vercel.json, vite.config.ts
- tests/deployment.test.ts, tests/hosted-public-51.mjs, tests/hosted-51.mjs
- docs/daily-startup.md, docs/performance-51.md, docs/verification/51/public.json, docs/verification/51/synthetic.json
