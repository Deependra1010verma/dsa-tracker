# Phase 3B implementation ledger

## 3B.1 · Optional DSA review outcomes

The problem workspace offers three self-reported outcomes alongside the one-click review action. The workspace displays confirmed outcomes with their review timestamps. Ungraded and historical reviews retain their original progress without an invented outcome. Completing either kind of review uses the existing scheduler.

| Acceptance gate | Evidence |
| --- | --- |
| All three outcomes and the ungraded path | API tests read the original occurrence after completion and compare outcome, confidence, revision stage, and the due date computed with the current preset. |
| Exactly one logical completion | Identical concurrent requests receive the same recorded outcome. Competing outcomes cannot replace the accepted result. Tests check review count and projected activity. |
| Interrupted projection | A disposable MongoDB test fails projection after committing schedule, outcome and intent. A retry with the same operation ID drains the intent and leaves one outcome and one activity. |
| Version 1 compatibility and recovery | The restore rehearsal checks a graded record and activity on the original occurrence, rejects duplicate operation IDs in a backup, and proves the restored request can be replayed safely. The sparse legacy fixture restores with its earlier review count and absent outcome field. |
| Browser confirmation and refresh | Chrome checks a 390 px layout, named native control and keyboard submission. A simulated failed save produces no success message. Refresh retains the pending request, retry sends the original operation ID, and another refresh shows the confirmed outcome. |

Verification passed with 31 of 31 tests on a disposable loopback MongoDB replica set and 26 in-memory tests with five Mongo-only cases skipped. The production-build Chrome workflow, lint, TypeScript and whitespace checks passed.

Outcome history is embedded on the problem so it commits atomically with progress. It counts toward existing document and backup limits. Ungraded calls use the existing calendar guard and receive no new outcome or replay receipt. Browser retry storage follows the existing draft scope and can be cleared or evicted. New readers accept legacy version 1 backups. Keep a pre-upgrade artifact if rollback to a Phase 3A backup reader is required. Hosted verification remains a separate release gate.

## 3B.2 · Explainable DSA recommendations

The daily study plan and due lane share a read-only ranking function. The same candidates, evidence, clock and study time zone produce the same order regardless of input order. The existing completion handler still advances the schedule. Brief problem reads include at most two graded recall outcomes, the latest attempt outcome and timestamp, and strict prerequisite references. Full history, notes and attempts remain on their existing records. A confirmed attempt updates the planner immediately. The same evidence is available after refresh. [Ranking functions](../src/utils/studyRecommendations.ts) · [Brief evidence projection](../src/api/studyEvidence.ts)

| Rule | Scoring and behavior |
| --- | --- |
| Review eligibility | Include active items due by the current study day. Exclude future, completed, and already reviewed items. Short sessions choose the best due review and fall back to new practice. Balanced sessions can show one of each. |
| Overdue urgency | Add 3 points per overdue calendar day, capped at 42 points. Ties favor the most overdue, then curriculum topic, section, and problem order, followed by title and the original occurrence ID. |
| Recall and attempt evidence | Add 24 for failed recall and 12 for recall with a hint. An independent grade contributes zero. When the last grade is independent or missing, a more recent unsuccessful or hint-assisted attempt within 30 study days adds 10 or 6 points. Two independent grades on separate days reduce review priority by 10 unless a newer weak attempt qualifies. Those reviews can still come due. |
| Confidence and missing evidence | When graded recall and recent weak attempt signals are absent, explicit “needs practice” or “with hints” confidence contributes 8 or 4 points. An ungraded review and absence of evidence contribute zero. Attempt results and confidence are self-reports. |
| New-practice eligibility | Consider unsolved items with no repeated independent recall signal. Resolve strict prerequisites by URL or by title when a URL is absent. Prefer a unique same-topic match. A required occurrence must be solved or marked for revisit. Missing, ambiguous, or unfinished prerequisites defer the dependent item. Warm-ups and stepping stones remain optional. |
| New-practice ranking | Prefer the selected pattern if it has eligible exercises, then the selected topic or Graphs and DP if it overlaps. Add the applicable positive evidence score and 10 points for the same pattern as a recent failed or hinted recall or attempt in the active curriculum. After score, favor the focus topic with fewer distinct solves in the current and prior six study days, then curriculum order, title and ID. Fall back to other eligible exercises when the selected scope has none. |

### Verification and limits

- The disposable MongoDB regression suite passed all 36 tests. The production build, lint, TypeScript checks and Chrome workflow passed. The browser plan was exercised at 1,280 px and 390 px.
- Fixed-clock Graph and DP fixtures cover the three outcome types, legacy ungraded records, conflicting confidence and attempt results, repeated independent recall, prerequisite resolution, ties under shuffling, time zone boundaries, short-session fallback and input immutability.
- The API checks that brief reads carry the accepted outcome without exposing the receipt history or modifying the next due date. The Chrome workflow verifies that viewing the planner leaves progress alone, completion removes a due item, and a confirmed attempt changes the next recommendation before and after refresh.
- Brief responses contain derived evidence only. This batch adds no persisted recommendation model or backup schema. The practice-pattern choice stays in this browser and is outside the version 1 preference export. Shared preference recovery belongs to 3B.3 after its recovery contract is agreed.
- Pattern matching depends on existing occurrence metadata. A missing or ambiguous prerequisite can defer an otherwise suitable exercise. Scores order exercises within the current study set. They do not certify skill. The optional two-week pilot has no learner results yet. Before proposing interval changes, record daily due and completed counts, the sample count for each graded outcome, and time spent. Keep ungraded reviews separate in the report.
- Phase 3A backup readers can reject outcome-bearing version 1 snapshots. Keep the pre-upgrade artifact when rollback is planned. Larger snapshot recovery and reader compatibility remain part of 3B.4.

## 3B.4 · Bounded browser and direct database recovery

Recovery preceded 3B.3 because durable private settings would add data that users need to export, restore and roll back safely. This batch keeps the existing browser budget and supplies a direct operator command for bigger MongoDB workspaces. It adds no hosted services or paid dependencies.

| Rehearsal | Result |
| --- | --- |
| 3,799,999 and 3,800,000-byte snapshots | Exported, previewed, and restored through the local Vercel-handler API into separate disposable databases. Re-export matched the records exactly. |
| 8,000,000-byte snapshot | Browser export returned 413 with recovery guidance. The direct CLI exported and restored the file. All five re-exported tables compared equal, including IDs, references, notes, attempts, recall outcomes, schedules and activity. |
| Corrupted or incomplete inputs | Version 2 checksum failures, unsupported versions, incomplete JSON and incorrect schemas fail before apply. Legacy version 1 keeps structural validation. |
| Forced failure and repeated restore | An injected unique index rejected the late notes insert. All five destination collections retained zero records. Retry succeeded. The original token was stale after commit, and a fresh preview and apply added zero duplicates. |
| Legacy and rollback compatibility | Sparse legacy version 1 restored to a separate database. The current reader accepts historical version 1 files with recall outcomes. A new Phase 3A-compatible download refuses a lossy downgrade. |

All 37 tests passed with a disposable MongoDB replica set. The built Chrome workflow passed download, checksum verification, malformed and oversized file handling, rollback incompatibility feedback and confirmed restore. Lint, TypeScript, the production build and whitespace checks passed.

The browser keeps its 3.8 MB application cap. The direct command enforces 32 MB, with 8 MB verified. Hosted Preview testing and provider recovery are still release gates. Version 1 artifacts lack an integrity checksum, and Phase 3A readers can still reject outcome-bearing snapshots. The new reader and explicit downgrade guard make that boundary visible. [Limits and formats](data-reliability.md) · [Operator checklist](production-deployment.md)

## 3B.3 · Private study preference sync

Weekly goal, practice focus, session size and interview date now use an authenticated workspace record. First-time workspaces use the existing defaults until the owner chooses settings. Theme, practice pattern, cadence, timers and drafts stay local. Study-zone and schedule policy remain separate work.

| Behavior | Implementation and evidence |
| --- | --- |
| Legacy adoption | A workspace with no saved settings can automatically adopt eligible workspace-scoped browser settings. Older browser-wide values require explicit adoption. When synced settings already exist, they stay active until the owner chooses to import the differing local values. Keeping synced settings remembers that choice in the current browser and workspace. |
| Concurrency and retries | MongoDB changes the record only when its current version matches the submitted version. An identical request against the same accepted values receives the current version. A stale divergent request receives a conflict. Explicitly applying a pending edit to the latest record only reapplies the edited fields. |
| Browser recovery | The planner keeps using confirmed values while a save is pending. A workspace-scoped local draft retains the intended change and base version for retry. A fresh read can confirm a save whose response was lost. Sign-in restores the pending edit after session expiry. The planner refreshes on focus, visibility change, backup restore and every 30 seconds in a visible tab. |
| Authentication and isolation | Existing signed workspace sessions and origin checks protect the endpoint. Each configured workspace database has its own singleton. The demo uses isolated, temporary memory. Local function tests checked a production fixture across cold starts and confirmed Preview received an empty preference store. |
| Backup and rollback | Version 3 includes zero or one preference record in its checksum and restores it in the same transaction as learning records. Legacy v1/v2 files contain no durable settings and leave the destination record alone. Older-format export fails if it would omit synced settings. Importing v3 into a workspace with divergent settings reports a conflict. |

The in-memory workspace and disposable MongoDB tests exercise defaults, invalid values, simultaneous saves, duplicate requests, stale saves, older formats, and exact restore. The exact-size browser and direct-database rehearsals now compare six tables with synced preferences present. Chrome exercises explicit legacy import, different values in two browser profiles, mobile layout, stale-write recovery, a failed save, reload, session expiry, and v3 backup confirmation.

All 38 tests passed against disposable MongoDB. The built Chrome workflow, lint, TypeScript, and whitespace checks passed.

This remains a single-owner workspace. Sync is periodic and on focus. Browser-local pending edits can be lost if storage is cleared and are outside the server backup. Legacy file device settings can enter the existing adoption flow on the browser that restored them. The direct recovery command handles durable records and leaves device-local settings to the browser. Hosted release verification remains separate. [Recovery and compatibility guide](data-reliability.md)

## 3B.5 · Java Collections learning pilot

- One progressive path covers collection contracts, operation costs, order, range lookup, FIFO retries, immutable keys and overloaded removal. Two worked traces expose their state through keyboard controls and live text. The content pack records its version, MIT license, Java 21 requirement and source references. [Authoring and verification rules](content-authoring.md)
- Five objective exercises, including a frequency exercise with three seeded variants, accompany an ungraded interview response with three follow-ups and a separately saved self-assessment. The server records each response and the scoring rule's evidence type. Past seeds reopen the exact exercise.
- Assessment evidence can set or bring forward review, and the review points back to the triggering attempt. Objective misses and self-assessment suggest one day, and correct answers suggest three. Recall sets one, three or seven 24-hour intervals by outcome. The overview shows due Java review separately and uses the existing synchronized session size to guide practice. Browsing generates no learning evidence.
- Workspace notes can link to the immutable lesson reference. Version 4 includes attempts, schedules, recall and linked notes in exact recovery. Versions 1–3 remain readable and downgrade exports reject any lesson data or links. The browser and direct recovery limits are unchanged. [Recovery rules](data-reliability.md)

**Verification.** All seven Java outputs matched on Corretto 21.0.13.1. The 42-test disposable MongoDB suite covered concurrent objective and recall submissions, stale evidence rejection, exact database records, linked-note retry, cold starts, Preview isolation and legacy backup versions. Exact browser and CLI restores preserved Java and DSA records below and at 3.8 MB and in an 8 MB snapshot. Existing restore fault injection rolled back the transaction. The desktop and 390 px mobile Chrome workflows included keyboard tracing, Chrome accessibility-tree assertions, axe scans of the trace, notes and review, correct and incorrect feedback, session-expiry recovery, retry after a lost or failed response, linked notes, review after reload and backup preview. The production build emitted an 8.87 kB gzip Java lesson chunk, loaded when the path opens. Lint, TypeScript and the production build passed.

**Limitations.** The pilot supports a single published lesson version and at most 200 attempts and 200 reviews. When full, it preserves existing evidence and rejects new entries visibly. Browser drafts depend on local storage. Real-device and manual screen-reader checks remain open. Live Vercel verification remains in the authorized release gate.

## 3B.6 · Java equality and hash-key lab

- Three stages move from reference versus logical equality and inherited versus overridden behavior, through equality and hash contracts and HashMap/HashSet collisions, to mutable keys, shallow immutability, and safe record keys. Two reference and collision diagrams, a prediction-first comparison of mutable keys and immutable record keys, and a short interview recap reinforce the concepts.
- Seven exercise IDs cover identity output, hash-contract repair, three seeded invoice-collision variants, a broken customer cache with a verified fix, multi-tenant key selection, an ungraded interview answer, and a separate rubric. The interview follow-ups cover normalization changes, shallow immutability, and diagnosing collisions versus races.
- `java-equality@1` uses the existing authenticated attempt, note and recall flows. Each lesson owns its review anchor and schedule, and review suggestions link to the right lesson. Existing Collections v1 content, seeds and scoring remain available. Backup v4 adds no fields or mandatory configuration. It now accepts both registered lesson identities and rejects duplicates, unknown versions, and cross-lesson review links. Versions 1–3 and Collections-only v4 backups remain readable. The 3B.5 reader rejects v4 files with equality records or linked notes, so keep the matching application release for recovery. [Architecture](careeros-architecture.md) · [Content and sources](content-authoring.md)

**Verification.** Corretto JDK 21.0.13.1 compiled and ran six new fixtures and seven existing fixtures with all 13 expected outputs. The trace test checked the documented routing assumptions and matched the two Java cache traces. All 46 tests passed with disposable MongoDB. Recovery rehearsals restored distinct lesson records, anchors, outcomes, note links, and existing DSA data into an empty database below and at 3.8 MB by browser API, and at 8 MB by CLI. The 8 MB replay and rollback checks also passed. Desktop light and emulated 390 px mobile dark Chrome covered both trace modes, keyboard and focus, accessible names, axe, draft retry, assessment evidence after reload, replay of a saved seed, linked notes, and recall from a due suggestion. Lint, TypeScript and the production build passed.

**Limitations.** The hash trace models two fixed runs with a single entry. It does not simulate resizing, tree bins, or concurrency. The mutable-key miss is an OpenJDK 21 observation for the fixture inputs. Lesson histories retain the 200-attempt and 200-review caps per lesson. The native macOS browser exposed the experiment controls, but the VoiceOver test could not verify spoken output through the available controls. The original VoiceOver setting was restored. A physical mobile device and the hosted release gate remain open.

**Next content batch · 3B.7 Java ordering and comparators.** Add one lab on sorting versus ordered collections, tie-breaking, and comparator equality in TreeMap and TreeSet. Build on key identity with a prediction-first tie trace, one verified broken/fixed schedule-key example, three replayable comparator variants, and exact backup preservation for all three lesson identities. Keep the open physical-device and manual screen-reader checks visible in the acceptance gate.
