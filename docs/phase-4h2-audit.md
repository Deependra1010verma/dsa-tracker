# Phase 4H.2 · Independent indexing episode audit

**Technical release gate — PASS for one further local database episode.** Four medium and two low findings were corrected. The fixed tree returns the intended results, and the corrected assessment and playback passed local verification. Educational effectiveness remains open. There were no learner sessions in this audit.

## Evidence captured before corrections

The starting checkout was clean at `d5301893eb79bec09c8dad2c3c19c495350c6711`. A fresh run against a disposable MongoDB replica passed 141/141. The baseline signed-in desktop and mobile workflows also passed. Those tests checked the result rows and assistance flows but did not catch the following issues. Locations refer to the baseline and name the relevant symbol so the findings survive line shifts.

| Severity | Location and reproduction | Expected, observed and impact | Correction and regression required |
| --- | --- | --- | --- |
| Medium | `src/theory/recall/Revision.tsx:448`, Dispatch transfer, first response. Read the line about payload storage, then read question one. `src/api/theory/recommend.ts:31` names the inferred concept. | The question should require combining two facts. The setup literally supplies “stored in the table”, then asks where to fetch the payload. A miss is described as table-page locality, although the check measures payload location. An undisclosed server key alone cannot establish independent transfer. | Present the unchanged case facts through a column projection and index definition. Narrow the recommendation. Keep the same case, accepted answers, first response and exposure history. Verify withholding and the visible prompt independently. |
| Medium | `src/theory/indexes/recallContent.ts:9` and `src/api/theory/indexFeedback.ts:38`. Submit I0, leaf, right, no for diagram recall. | The fixture calls the starting page I0. The first check accepts only root, prompting unnecessary revision for a correct page identification. | Accept the exact fixture ID as an alias on the server. Verify both valid terms, a wrong page, replay, and resulting recommendation. |
| Medium | `src/theory/indexes/IndexEpisode.tsx:204` and `tree.ts:144`. Compare table and index results for [33,84), then inspect the last leaf. | Table results arrive in physical order but appear sorted for free. The last leaf contributes 73 and stops at excluded 84, yet the caption reports only a key “beyond” the bound. Index-only tracing also hides whether a real engine might fetch heap visibility information even for order_id. These details matter when comparing the two counters. | Show the contribution and exact stopping reason together. Explain uncounted sorting and visibility when comparing results. Test the actual SQL against an independent engine and inspect the rendered state. |
| Medium | `IndexEpisode.tsx:466`, narration scope, and `SceneNarration.tsx`, caption rendering. Play the prediction cue at separator 50 and submit L2 while the voice is still speaking. | Resolving the checkpoint changes the text on the same frame. The active utterance keeps the prompt while the caption switches to the root explanation. | Include cue identity in cancellation. Reproduce with the controlled speech engine and test both languages plus a late end callback. |
| Low | `src/theory/indexes/tree.ts:45` and `IndexEpisode.tsx:333`. Inspect L2 and try to locate 65 within T0. | The map promises row locators but supplies just the page. T0 has three rows. The existing locator assertion only tests membership. | Show and verify a page and a one-based slot for each unique fixture row. |
| Low | `src/theory/indexes/story.ts:25`. Select [33,84), open L1 and read the range transcript. | Both languages start the scan at the first qualifying position. The counter actually inspects 12 and 25 before matching 33. The table cue also suggests that the index is absent when forcing the sequential path. | Align the two scripts with the linear page scan and explicit plan selection. Verify the caption against an exact inspection trail. |
| Improvement | `IndexEpisode.tsx`, controls, page map and timeline. On a 390×844 screen compare the range predicate, map and predictions. | SQL and page map stay legible individually but require scrolling. The same transition has a next action, a transport action and a timeline marker. Both checkpoint answers are discoverable on the diagram and through free navigation. | Keep guided exploration and protected recall distinct. Observe where learners lose the predicate before consolidating controls or designing another interaction. |

[Original mobile page inspector](images/phase-4h2/locators-before-mobile.png)

## Database findings after correction

The original sorted-key oracle passed. A second oracle inserted ten independently transcribed orders into SQLite 3.54.0 and executed the **actual displayed SELECT** for 24 point probes and 2,304 range probes. Bounds included signed 32-bit extremes, both separators, gaps on each side, coincident and reversed endpoints, and all four combinations of inclusion. Both simulated plans agreed with the SQL rows and ordering in all 2,328 cases. SQLite verified these integer predicates only. No PostgreSQL runtime or physical plan was measured.

For each of the nine presets a separate handwritten trail checks the precise sequence of inspected entries on every page. For order 73 the root inspects 50 and 73, and L3 inspects only 73. For [33,84), L1 inspects 12, 25, 33, 42. L2 inspects 50, 60, 65. L3 inspects 73 and 84. The first separator inspection brings the total to ten across four logical page visits. The six returned keys exclude 84. Every leaf link, interval separator and one-based table slot resolves against the table fixture. Checking the cache box preserves the path and counts. [Oracle and invariant tests](../tests/theory-indexes.test.ts) · [Last leaf at the exclusive bound](images/phase-4h2/excluded-bound-desktop.png)

| Question for the learner | Verified interpretation |
| --- | --- |
| Does separator equality return a row? | It chooses the right-hand interval in this fixture. The leaf decides whether the key exists. PostgreSQL documents internal downlinks, leaf tuples and linked pages. The exact two-separator layout and linear scan belong to the episode. [B-tree structure](https://www.postgresql.org/docs/17/btree.html#BTREE-STRUCTURE) |
| Does an index visit count as a table visit or disk read? | The counters include only pages opened by the illustrated path. Page and slot identify a table row. PostgreSQL index-only access can still require a visibility check in the heap. Cache residency, device reads and real page sizes are outside these counters. [Page layout](https://www.postgresql.org/docs/17/storage-page-layout.html) · [Visibility map](https://www.postgresql.org/docs/17/indexes-index-only-scans.html) · [EXPLAIN and buffers](https://www.postgresql.org/docs/17/using-explain.html) |
| Does the presence of the index settle which plan costs less? | The selected path is forced. Selectivity, row placement, visibility, costs and ordering affect a planner's decision. A compatible B-tree can supply sorted output. Maintaining an index also requires storage and work on writes. [Indexes and ordering](https://www.postgresql.org/docs/17/indexes-ordering.html) · [Maintenance](https://www.postgresql.org/docs/17/indexes-intro.html) |

## Learning experience

| Episode | What worked in the signed-in rehearsal | Where the experience loses momentum |
| --- | --- | --- |
| The Last Ticket | Two callers and one seat give the learner an immediate stake. Reversing two reads makes the conflict visible. | By the field card and written invitation question, the animated consequence has given way to reading. |
| The Journey of a Click | Pressing Enter causes a message to travel. Switching to a warm cache removes stages from the same journey. | On a phone, the packet diagram and expanding handshake transcript compete for vertical space. |
| Why is this object still reachable? | The request frame disappears while the service-to-buffer path stays visible. Changing the owner answers the mystery. | Alias, cycle and registry terminology arrive close together. Inspecting the object is more informative than repeatedly pressing forward. |
| Finding One in a Million | The stable SQL and physical page map make it possible to compare routes and reverse a step. The support order gives the first lookup a purpose. | After T0 already contains order 73, T1–T3 repeat the same action before the payoff. The chosen **full scan** deliberately continues. A million rows are the story setting; the actual comparison has ten. Three ways to advance and nine presets make the opening feel like a simulator control panel. |

The indexing episode is strongest as an inspectable lab. Its gold active page, ordered visit ledger and persistent SQL are easy to connect on desktop. It has less narrative continuity than the train or the travelling request. At mobile width the query and action sit above the map. At the map, the user can see the keys or scroll back to check the predicate. Dark episode colors also persist inside the light workspace. Color changes are brief and the ledger supplies a text trail. This review did not measure animation frame rate. [Desktop interaction](images/phase-4h2/linked-range-desktop.png) · [Mobile inspector after correction](images/phase-4h2/cached-leaf-mobile.png)

**Guidance and feedback.** Both checkpoint cues ask for a prediction. The displayed intervals, link labels and free timeline navigation make these guided reading checks. Protected diagram recall separately tests routing, leaf verification, sibling direction and a miss. The English response and seven self-review items remain ungraded. The corrected dispatch case requires relating a timestamp-only index to a payload projection; the second check tests write maintenance. It offers an explanation for each short answer. An accurate plan justification, which also depends on selectivity and row placement, requires reviewing the learner's prose. Historical dispatch submissions came from a more strongly cued prompt. They are unsuitable for estimating improvement across the wording change.

**Prioritized experience backlog**

1. Observe a first-time learner using both plans for order 73 and explaining why the chosen full scan keeps going. After a delay, ask for a new page route without the map. Record where the explanation breaks down.
2. Test one phone prototype that keeps the predicate visible with the active leaf. Ask learners to predict the stop at 84 and compare how often they scroll back to recover the bound.
3. Trial a single primary next action and an immediate two-path result comparison. Keep keyboard stepping, reversible navigation and an explicit skip. Compare route explanations and whether learners voluntarily try a second scenario.
4. Run physical-device touch, screen-reader and human English/Hinglish listening sessions. Check announcement order, navigation to feedback and pronunciation. Browser emulation and voice callbacks provide engineering evidence only.

## Authentication, evidence and recovery

The feedback route loads the saved attempt before evaluating a response. Anonymous requests to read feedback or write an answer returned 401. Before exposure the authenticated response was empty, and a replay score request was refused. Guided answer text is public teaching material. The instructor's reference for the separate revision activity is delivered only after first submission or explicit reveal. A scan for the **24 complete, unique protected reference paragraphs** across all three visual-recall packs found zero matches in the 29 web and 15 standalone text assets. This check included JavaScript escape decoding. Both authored narration languages were reviewed separately; they describe the guided query and do not supply the dispatch case key.

Simultaneous duplicate writes returned the same record. Conflicting revisions could not replace first evidence. Replaying with wrong answers returned practice feedback while the first submission remained intact. Bookmark reset preserved visual exposure. Supplied labels, a requested hint and an unassisted in-app answer retained distinct provenance. Missing evidence led to optional study or an unfinished draft. Recommendations also preserved all seeded problem status, last/next revision and revision-count fields in a direct MongoDB comparison. [Authenticated integration checks](../tests/api.test.ts) · [Server feedback and conditional writes](../src/api/theory/progress.ts)

Ownership here means **one private workspace per database**. Two browser contexts signed into that same workspace resumed a saved draft. The deployment tests rejected a Production-scoped test cookie in an isolated Preview fixture. The design would require a different ownership model before offering multiple unrelated accounts within one database. A person controlling a client, the source or a backup can consult answers elsewhere. The application records submissions and in-task assistance, which are insufficient to certify unaided knowledge. The scorer now recognizes the pictured I0 as a valid root answer even when reading an earlier submission. Original answers, timestamps, assistance and eligibility stay intact.

The v5 rehearsal restored exact mixed histories at 3,799,999, 3,800,000 and 8,000,000 bytes. It tested all four theory records, DSA occurrences and attempt evidence, notes, preferences, 22 Java lesson identities and both interview curricula. The manifest still lists 51 Collections and 60 Core Java interview questions. Sparse legacy and unmarked backups retained their compatibility paths. The browser-sized restore rejected unknown editions before insertion. The oversized case rejected truncation and checksum corruption. A forced late unique-index failure left every destination collection empty. A subsequent successful import restored the original records and a repeat added zero. [Recovery rehearsal](../tests/deployment.test.ts) · [Curriculum manifest](curriculum-manifest.md)

## Verification and measurements

| Check | Result |
| --- | --- |
| Full regressions with MongoDB 8.2.6 on loopback | Clean baseline 141/141. Final 144/144, zero failed, skipped or cancelled. Three additional unit tests plus stronger existing browser and API assertions. |
| Desktop and mobile | Signed-in Chrome, 1360×900/light and 390×844/dark with touch and reduced motion. Catalog filtering, all four episodes, keyboard entry, autoplay checkpoints, reverse stepping, repeat play, transcript, cache, assisted diagram and protected transfer passed. No uncaught page errors. Regional axe checks returned no violations in the inspected episode and map states. |
| Save and resume | Cross-context bookmark, drafts, stale conflicts, offline recovery, lost receipt, session expiry, reauthentication, retry and replay passed. Temporary browser records used in-memory storage. Persistence and transactions used the separate replica test. |
| Audio | The controlled speech test first failed with the old prompt still active after submission. The corrected cue scope stopped playback, ignored a late callback and then spoke the right explanation in both languages. Shared native voice-start and caption callbacks also passed. |
| Build checks | Content manifest and two challenge packs, lint with warnings denied, both TypeScript projects, API and production web build, standalone production build and diff whitespace check passed. |

Five fresh Chrome 158.0.8127.108 contexts used the local production web build on the Mac, 2× CPU slowdown, disabled browser cache, 50 ms simulated latency and 256 KiB/s each way. Each run opened the catalog directly after login and selected the indexing episode first. Timings include a two-animation-frame paint check. Saves used the isolated in-memory HTTP service, verified the actual T0 bookmark receipt, then reset only that test bookmark. This measures client and local request overhead; hosted MongoDB latency remains unmeasured.

| Measure | 4H.1 reference | 4H.2 |
| --- | ---: | ---: |
| Entry JS / authenticated workspace JS, gzip bytes (level 9) | 67,825 / 50,313 | 67,825 / 50,316 |
| Catalog dedicated JS + CSS, gzip bytes | 7,424 | 7,426 |
| Index dedicated JS + CSS, gzip bytes | 6,778 | 6,900 |
| Catalog ready, median | 421.7 ms | 427.2 ms |
| Index ready, median | 358.8 ms | 363.0 ms |
| First page change, median | 66.0 ms | 62.9 ms |
| Confirm index bookmark, median | No index-only measurement | 128.4 ms including a 61.3 ms request |

The initial CSS files measured 23,797 bytes (entry) and 439 bytes (workspace). Shared studio assets load according to the path taken; dedicated chunk figures are not totals for a cold application. The previous timing run visited other episodes first. A 122-byte increase in dedicated indexing assets and differences of a few milliseconds supply no evidence of a meaningful navigation regression. [Reproducible local benchmark](../scripts/benchmark-index-episode.mjs)

### Reproduce locally

Use Node 24, Python 3 with SQLite, installed Chrome, a disposable MongoDB replica bound to 127.0.0.1 and an installed axe script. The following assumes the shell variables `DISPOSABLE_MONGO_PORT` and `LOCAL_AXE_SCRIPT` point to those local fixtures. Build before running the browser workflows.

```sh
node --import tsx --test tests/theory-indexes.test.ts
DSA_TEST_MONGO_PORT="${DISPOSABLE_MONGO_PORT:?supply disposable loopback port}" npm test
npm run content:check
npm run lint
npm run typecheck
npm run build
npm run theory:build
node scripts/benchmark-index-episode.mjs
DSA_AXE_PATH="${LOCAL_AXE_SCRIPT:?supply local axe script}" node tests/theory-workspace-browser.mjs
DSA_AXE_PATH="$LOCAL_AXE_SCRIPT" node tests/theory-narration-browser.mjs
git diff --check
```

Set `THEORY_INDEX_SCREENSHOTS` to a temporary directory to recapture the audit screens. The compare-and-restore suite creates fresh database names. Browser scripts ignore the developer's database credentials.

## Next bounded Codex prompt

> Implement Phase 4H.3 locally. Teach one PostgreSQL 17 mystery: why can two ordinary SELECTs of one order within the same transaction return different committed values? Pin and report the exact 17.x version. Create two independent connections to a disposable database, seed value A, start the reader at an explicit isolation level, wait for its first SELECT to return A, have the writer update to B and acknowledge COMMIT, then perform the reader's second SELECT. Reset the disposable fixture between runs. Assert A→B under Read Committed and A→A under Repeatable Read, and B in a fresh transaction after each run. Sequence on statement completion, with bounded timeouts and cleanup. Drive the visualization from that trace. Include a prediction before the second read, protected recall and one unfamiliar transfer case. Reuse Theory Studio authentication, evidence provenance, save/retry, reset and backup v5. Test both levels, desktop/mobile, withholding, rollback, cold resume and the lazy payload. If the named engine is unavailable, report the verification blocker. Keep the episode separate from the app's MongoDB and the DSA backlog. Work locally with disposable data and leave deployment to the owner. [PostgreSQL 17 isolation](https://www.postgresql.org/docs/17/transaction-iso.html)

The earlier roadmap reserved “4H.2” for isolation. The supplied audit brief used that number for independent review, so the proposed implementation is 4H.3. Phase 3D.3 extension feasibility, broader Graph/DP mastery and transfer coverage, confidence calibration, DSA interview simulation, verified judge integration and optional local C++ execution retain their separate gates. [DSA Intelligence backlog](dsa-intelligence-backlog.md)
