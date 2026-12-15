# CareerOS · Batch 27 · Private growth and interoperability

15 December 2026 · Packet 28B · OPS-01/02/03/04/07 · [Standing rules](CAREEROS-DEVELOPMENT-RULES.md)

## Checkpoint A · Before changes

Local master, HEAD, origin/HEAD and origin/master agreed at d757875. Previous tips were c54558a, a4532fe, d530189 and a7b0c3b. Clean index, 24 tracked modifications (+1,069/−334), 16 untracked entries including the two image directories. This matches the [28A handoff](sprint-batch-26-career-center.md). No live remote or hosting inference.

A one-event synthetic application used 371 UTF-8 bytes. A journal containing that record, a project artifact, cited résumé, approved claim, availability, confirmed block, Tutor start and 500-byte notes reached 1,841,310 bytes at 2,500 events. The next valid note failed at 1,842,048 bytes. With 760-byte notes 2,000 events used 1,990,230 bytes and 2,100 failed at 2,090,030. At 2,500 the historical values alone cost 1,538,159 bytes on every Career read. Studio's earlier tests also demonstrate both sublimits. These independent ceilings justify a bounded second edition and loading longer change histories on demand. Retain the existing document and transaction model.


## Checkpoint B · Storage and recovery

The existing append-only journal can opt into edition 2 once at 80% of any shared or project budget in MongoDB. Mission shows usage, compatibility costs and the need to keep the earlier private backup. The learner checks consent and confirms. No automatic upgrade. The event uses the existing revision, operation ID and retry path. Replay validates the original prefix against its own limits. Existing IDs, history, exposure, schedules and receipts remain intact. The upgrade consumes one event. The v5 marker is `career-capacity-v2`. Protocol 12 carries dynamic limits and on-demand history. Above 100 journal entries, application changes use revision-bound pages of 25. Stale pages require refresh.

| Scope | Original | Expanded |
| --- | ---: | ---: |
| Whole journal, events / UTF-8 bytes | 2,500 / 2,000,000 | 5,000 / 4,000,000 |
| Studio within that budget, saves / bytes | 1,400 / 1,200,000 | 2,800 / 2,400,000 |
| Compact v5 in browser / direct MongoDB | 3,800,000 / 32,000,000 bytes | unchanged |

A restore into an existing workspace now checks that the combined records can still be exported with the chosen transfer method. The browser rejects invalid UTF-8. The first expanded rollback fixture exceeded the journal limit before reaching its intended transfer check. It now measures the encoded bytes and asserts both bounds. All nine initial focused checks passed, including late rollback and repeated restore. Release measurements follow.


## Checkpoint C · Release measurements

Chrome 158.0.8127.109, loopback MongoDB. Sizes are bytes. Times are single local observations in milliseconds, in desktop / tablet / phone order. The browser fixtures include a synthetic seeded curriculum. The earlier byte-only fixtures omit it.

| Events | Journal | Spare bytes / events | Career response | Read ms | v5 file | Preview ms |
| ---: | ---: | ---: | ---: | --- | ---: | --- |
| 1 | 371 | 1,999,629 / 2,499 | 36,292 | 30 / 23 / 40 | 1,006,206 | 123 / 139 / 169 |
| 2,500 | 1,858,754 | 141,246 / 0 | 156,973 | 58 / 53 / 60 | 2,865,369 | 254 / 237 / 242 |
| 4,012 after restart | 3,900,700 | 99,300 / 988 | 228,612 | 101 / 109 / 109 | 4,907,336 | HTTP 413, direct preview passed |

Reload to the full journal control took 810 / 803 / 812 ms. Discovery remained 155,899 bytes throughout, with reads of 7–13 ms. Search for the synthetic private contact returned zero matches. Home and discovery omitted the marked private text. Sessionless history and backup returned 401. Storage remains private to the authenticated single-owner workspace. No external processing or automatic publication.

**Recovery results.** The expanded integration fixture was 3,901,562 bytes. A late unique-index collision left all tables empty. Successful transactional apply took 58.8 ms. Test process resident memory sampled after recovery was 460,668,928 bytes, including prior boundary tests in that process. Stale confirmation failed, a fresh repeat added zero and re-export matched. The separate 4,907,336-byte direct CLI file had owner-only permissions. A wrong token failed. Apply restored 996 records in 398 ms including process startup. Export, previews, rejected token, restore, repeat and matching re-export took 3,628 ms. Above 32 MB the CLI refused export. An isolated copy of the independent snapshot script with a temporary HOME and loopback configuration restored **36,119,772 BSON bytes across 11 collections**, each checksum identical. Login sessions were excluded.

**Compatibility.** The d757875 reader accepted a synthetic 2,000-event edition 1 file and refused the same prefix with the expansion marker. The new reader rejected a recomputed checksum with a stripped marker, a downgrade, altered consent, a duplicate expansion and an over-budget prefix. Both sides of all four storage limits in each edition and both transfer byte limits were tested at −1, exact and +1. No original data or independent recovery artifact was opened for testing.

## Checkpoint D · Verification and owner review

- `npm test` with the temporary replica passed **392/392** in 56.928 seconds. All 383 baseline and nine new tests ran. Zero skipped, cancelled, failed or todo. Strict lint, both TypeScript projects, content checks, API compilation, both production builds and the protected-module control passed. Scans of 90 workspace and 15 theory files withheld 223 rubric values and long sentences, eight pilot, 69 mixed and 22 engineering cases.
- [Growth browser harness](../tests/growth-browser.mjs) passed at 1366×900 and 820×900 light, 390×844 dark touch emulation with reduced motion. Keyboard confirmation, exact retry after a dropped expansion response, stale second login, offline application draft, browser restart, API cold start and history pagination passed. Nine scoped axe and overflow checks passed. The first paging assertion counted one linked application change as a separate record. The fixture now verifies exactly 2,494 changes and the final range 2,476–2,494. Light-theme history controls failed contrast after changing state. Fully opaque controls with dashed disabled borders passed the unchanged checks.
- `tests/legacy-launcher.mjs` with `LEGACY_BROWSER=1` passed two starts and shutdowns, mismatch handling, compiler failure, 503 recovery, retained draft and historical navigation. Existing desktop and mobile Mission, phone Studio and Center A–K, and `tests/workflows.mjs` passed. These include interrupted edits, backup download, malformed UTF-8, oversized and corrupt files, preview and confirmed restoration.

| Synthetic captures | Desktop | Tablet | Phone |
| --- | --- | --- | --- |
| limits | [1366 px](images/sprint-batch-27/limits-1366.png) | [820 px](images/sprint-batch-27/limits-820.png) | [390 px](images/sprint-batch-27/limits-390.png) |
| history | [1366 px](images/sprint-batch-27/history-1366.png) | [820 px](images/sprint-batch-27/history-820.png) | [390 px](images/sprint-batch-27/history-390.png) |
| expanded | [1366 px](images/sprint-batch-27/expanded-1366.png) | [820 px](images/sprint-batch-27/expanded-820.png) | [390 px](images/sprint-batch-27/expanded-390.png) |

**Owner checks still open.** Start with `npm run dev:workspace`. Open [Mission control](http://localhost:5173/#career/mission) at the printed port. Verify that used and remaining capacity, the compatibility warning and the return path are clear. Rehearse expansion and recovery on a disposable copy only. Keep both backups. For large MongoDB workspaces use the [direct commands](production-deployment.md) with explicit destination selection and a fresh preview token. Above the direct limit use the [independent snapshot and verification procedure](data-reliability.md). An earlier snapshot can recover only the state it contained. Neither export nor archiving increases a full edition 2 budget. Further growth requires new measurement and a compatible release.

The [matrix](careeros-original-requirements-matrix.md) has **23 implemented, 29 partial, one missing, five external blocks and one excluded**. OPS-07 advances to verified functionally. The 37 overlapping owner checks include this recovery walkthrough. **EXT-03** alone is missing, the consent-dependent local MV3 selection path. The [remaining packet and ID ledger](careeros-remaining-completion-roadmap.md) groups shared work and identifies **25A** as the next independent implementation. Physical devices, native screen readers, broader workload and hosted performance remain unverified. Keep the 19A hold and the unresolved Batch 15 mobile Tutor timeout.

Final inspection found unchanged branch, HEAD and local refs, clean index, 29 modified tracked files and 24 untracked entries including pending prior work. No prior path disappeared. All mutations used disposable memory or loopback stores. The temporary replica stopped cleanly. No commit, push or deployment.

