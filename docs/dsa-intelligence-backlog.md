# DSA intelligence backlog

The workspace already records attempts, confidence, recall outcomes, notes and activity. It uses deterministic reasons to rank due reviews and new practice. Existing completion and historical confidence data lack the evidence needed to claim mastery. Keep all new measurements private and separate from existing DSA schedules until changes pass a specific scheduling review.

| Requirement | Smallest useful implementation | Acceptance evidence | Dependency |
| --- | --- | --- | --- |
| Mastery evidence | Show independent solves, hint use, elapsed work, delayed recall and transfer as separate observations per occurrence and concept. | A solved-only history stays insufficient. Misses, assisted successes and independent delayed successes remain distinct. Views explain where every observation came from. | Stable concept labels and the existing attempt and recall identities |
| Mistake analysis | Offer a small editorial taxonomy for invariant, model, edge case, complexity and implementation errors. Let the learner edit labels and view recurrent mistakes. | Manual and suggested labels have visible provenance. A solved status creates no inferred mistake. Restore preserves annotations, dates and problem identity. | Reviewed taxonomy and evidence contract |
| Blind pattern recognition | Present a curated prompt without tags, topic or editorial hints before an explicit answer. Record reasoning separately from the scored pattern choice. | The active API response and UI omit answer metadata. Ambiguous prompts are repaired or accept documented alternatives. | Versioned prompt bank and the existing interview session contract |
| Transfer tests | Pair related occurrences with a different surface story or constraint change. Hold out the transfer variant until the first practice item is recorded. | A near duplicate cannot count as transfer. Fixed variants reproduce independently and the rubric names the changed constraint. | Reviewed relationships and blind pattern bank |
| Confidence calibration | Compare explicit pre-answer confidence with later verified outcomes. Show sample counts and uncertainty. | Missing self-ratings and ungraded outcomes are skipped. Very small samples display insufficient evidence. | Timestamped prediction and objective or mediated evidence |
| DSA interview simulation | Assemble timed mixed prompts with explicit hints, transfer checks and separate design reasoning. Reuse interview session persistence where the second subject needs it. | Verify retries, isolation, timer expiry, seed replay and v5 restore. External coding outcomes and human rubric entries have distinct provenance. | Blind bank, transfer tests, calibration review and the interview recovery contract |

## 3D.1 pilot · Attempt evidence and mistake review

Use 12 existing curriculum occurrences, six each for Graphs and Dynamic Programming. Pick at least two patterns per subject and publish the verified occurrence IDs and pattern rationale before implementation. Keep intentionally distinct occurrences separate. Attach each new observation to its authenticated workspace, original occurrence and attempt ID.

- Show a new attempt’s reported outcome, optional hint use and the existing delayed recall evidence with source labels. Display solved-only and ungraded historical records as insufficient evidence. Missing hint input stays unknown. No suggestion, solved flag or elapsed time can infer mastery or a mistake.
- Start with learner-confirmed labels covering invariants and models, edge cases, complexity and implementation. The pilot expands these into ten explicit categories, including graph traversal, DP state and hint dependency. Let learners confirm, change or clear a label and add an optional note that names the missed assumption or edge case. Suggestions, if used, stay separate from confirmed labels. Show only learner-confirmed labels in recurrence and filtering, with timestamps and a link back to the original attempt.
- Preserve original attempts, solved flags, bookmarks, activity history and review dates. Use the current attempt write and recovery patterns. The same operation ID returns the original result. A stale editor receives a conflict and keeps its draft. Test isolation, validation, duplicate and concurrent edits, network failure, expired sessions and correct recovery after refresh.
- Run an isolated v5 restore with annotated Graph and DP occurrences, two occurrences that share a URL, legacy ungraded history, all 22 Java lessons and active and completed interview records from both Java curricula. Compare exact IDs, labels, timestamps and relationships. Check that a failed or incompatible restore leaves the target untouched.
- Verify the evidence and filters on desktop and mobile. A future study recommendation can reference confirmed evidence with a visible reason, after the annotations are verified. Defer blind recognition, transfer, calibration and any automatic scheduling to their separate acceptance gates.

[Existing DSA evidence and ranking](phase-3b-progress.md)

### 3D.1 checkpoint · Occurrences selected

All twelve are existing Set 1 curriculum occurrences. The table records each catalog key and its standard seed ObjectId. Installed workspaces can have older problem IDs. The pilot resolves the existing authenticated occurrence and preserves that ID. Links shared by another set carry independent evidence.

| Occurrence key | Standard seed ObjectId | Practice rationale |
| --- | --- | --- |
| `graph:number-of-islands` | `c2c3d94b66a1e052f7c97e29` | Grid traversal and marking connected components |
| `graph:course-schedule` | `5504cf8ac5ba8f79d9c1b6e1` | Directed cycle detection |
| `graph:course-schedule-ii` | `2f73588bdac37af7fa2411a3` | Topological ordering with prerequisite direction |
| `graph:redundant-connection` | `d3b6f82bbda5920bed10b800` | Disjoint-set cycle detection |
| `graph:network-delay-time` | `5f8177e66ae39e919e829331` | Dijkstra relaxation and unreachable nodes |
| `graph:rotting-oranges` | `85977de48ae49dba518157dc` | Multi-source layers and unreachable cells |
| `dynamic-programming:house-robber` | `40fb0e4c3838203d2e1bdf5e` | Linear take-or-skip state |
| `dynamic-programming:coin-change` | `27a1670929de3ea7f7fcb559` | Unbounded minimum cost and unreachable amounts |
| `dynamic-programming:partition-equal-subset-sum` | `6ace02b373d69b590b85a8e4` | 0/1 knapsack and safe update order |
| `dynamic-programming:edit-distance` | `4535f4719ab1cf86f2dbdaac` | Two-prefix state, transitions and empty-prefix bases |
| `dynamic-programming:unique-paths-ii` | `9613cf748be37c6036b32fd9` | Grid obstacles and blocked starting states |
| `dynamic-programming:best-time-to-buy-and-sell-stock-with-cooldown` | `0117ed12f2a3b686e6a85038` | State-machine DP with cooldown |

### Implementation checkpoints

- [x] Verified the twelve catalog references and documented their pattern rationale.
- [x] Implemented single-document attempt append and versioned mistake corrections. The targeted disposable-MongoDB suite exercised all twelve occurrences, duplicate and stale operations, non-pilot exclusion and unchanged scheduling.
- [x] Rehearsed exact v5 restore of annotated occurrences, a same-URL occurrence, legacy attempts and the existing Java and interview records. The 8 MB CLI rehearsal also injected a late failure and checked rollback.
- [x] Completed browser, performance and full regression gates. [Measured evidence](phase-3b-progress.md#3d1--dsa-attempt-evidence-and-learner-confirmed-mistakes)
- [x] Verified versioned learner and workspace ingress, reserved external provenance, quick logging and full v5 recovery. [Follow-up evidence](phase-3b-progress.md#3d1-follow-up--versioned-ingestion-and-external-practice)

### 3D.1 requirements and rollout decision

| Requirement | Status | Evidence and boundary |
| --- | --- | --- |
| Attempt evidence | Implemented for the pilot | Five reported outcomes, timer duration or an untimed Quick log, unknown or explicit hint count, pattern name and recognition, implementation difficulty, edge-case handling, confidence and optional reflection. Historical logs retain their original values and stay outside the new evidence counts. |
| Mistake intelligence | Implemented for the pilot | Ten learner-confirmed labels, optional note, append-only edit and dismissal history, authenticated occurrence and attempt linkage, optimistic revisions and idempotency. Only each attempt's latest confirmed labels contribute to filters and recurrence. |
| Practice guidance | Implemented for the pilot | A problem summary and on-demand overview count observed reports. Two distinct confirmed attempts with the same label can produce a follow-up. The reason names the label and a concrete retry action. |
| Mastery evidence | Implemented for two anchors | Spaced learner reports, delayed recall and objective recognition and transfer drive a bounded assessment. Learner execution and confidence calibration remain separate. |
| Blind recognition and transfer | Implemented for two anchors | Each pack has three seeds with pinned prompts, delayed reveal and one opportunity for fresh transfer evidence. Later seeds offer practice. |
| Confidence calibration and DSA interviewing | Missing | The pilot records optional post-attempt confidence. Pre-answer ratings, verified comparisons and DSA interview sessions remain separate work. |
| Manifest V3 capture and judge adapters | Planned | Versioned provenance and atomic deduplication are available. Ship pairing, an opt-in outbox, occurrence choice and one permitted adapter only after policy review. Verify revoked access, duplicate events, ambiguous mapping and offline retry. |
| Optional local C++ lab | Planned | Reuse the versioned run evidence contract. First verify safe local execution boundaries, user consent, deterministic fixtures and local-only source retention. |

Keep the pilot scoped to twelve occurrences. Before curriculum-wide activation, check usefulness across more patterns, test document sizes with long attempt histories, and review physical mobile accessibility. Judges and local execution are future producers. Historical and new learner reports establish only what the learner reported. [Ingestion and extension design](dsa-evidence-ingestion.md)

## 3D.2 · Evidence, blind pattern recognition and transfer

Use two reviewed anchors from the pilot, one Graph and one DP pattern. Target topological ordering and 0/1 knapsack. Author one versioned blind pattern prompt and one held-out changed-constraint exercise per anchor. Keep the learning occurrences and proposed variants separate from curriculum rows.

1. Define an evidence view showing independent attempts, assistance, delayed recall, blind pattern choice and transfer with explicit provenance. Show sample counts and insufficient evidence until each applicable observation exists. Preserve old ungraded history and keep schedules independent.
2. Withhold tags, answer metadata and editorial hints from active blind responses. Reveal clear reasoning after an explicit answer. Score reviewed fixed choices or traces. Keep written reasoning ungraded and allow documented valid alternatives.
3. Require the first attempt before offering the transfer exercise. Change a constraint that affects the design, document what successful transfer demonstrates, and replay the same content version and seed.
4. Verify both subjects, retries and conflicts, blind payloads, expiry, mobile and keyboard use, and transactional v5 restoration of old and new evidence. Keep broad activation, calibration and full DSA interview simulation outside this batch.


The two anchors cover the planned experiment. Keep curriculum-wide activation gated on editorial review of new patterns, learner usability feedback, coverage of genuinely different hold-outs and audits of provenance and history growth at scale. [Mastery rules and session contract](dsa-mastery-and-transfer.md)

## Next batch · 3D.3 local LeetCode extension feasibility

Build a small unpacked Manifest V3 prototype on disposable data. Limit the purpose to mapping a user-chosen LeetCode problem to a CareerOS occurrence and submitting an explicit `problem-selected` observation. Keep all recorded evidence at the client-observed level.

1. Recheck LeetCode's published terms and Chrome extension policies before any real-site test. LeetCode's current terms explicitly prohibit scraping and related automated collection. Start with synthetic fixture tabs and user-pasted links. Treat user-invoked active-tab URL access as a separate feasibility gate. Keep manual selection when permission or policy is uncertain. [LeetCode terms](https://leetcode.com/terms/) · [Chrome Web Store policies](https://developer.chrome.com/docs/webstore/program-policies/policies)
2. Ship an action popup and a small local outbox. Test optional `activeTab` through an explicit gesture, with only a configured localhost CareerOS origin for the pairing and write flow. Restrict capture to a sanitized problem URL and the user's confirmed choice. Keep DOM extraction, network interception, site cookies, submission verdicts, code collection, background monitoring and all-sites access outside this pilot. [Chrome activeTab](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab)
3. Use a short-lived single-use pairing challenge and a revocable evidence-only credential. Bind it to the local workspace and installation. Require explicit choice between duplicate curriculum occurrences, reject unmatched URLs and show the event's data before submission. Test wrong origins, expired or revoked credentials, repeated outbox delivery, and a source claim forged through the ordinary workspace routes.
4. Verify fixture-based capture, a full local typed observation round trip and safe fallback to the three-action Quick log when origin, permissions, identity or policy prevent capture. No verdict inference from opening a page or a provider URL. Keep the release unpublished and record which policies were reviewed before extending beyond fixtures.

Confidence calibration, a timed DSA interview bank, provider-verified verdict integration and optional local C++ execution remain distinct backlog items. The feasibility batch has no dependency on any of them.

The Phase 4A theory initiative temporarily defers the 3D.3 pilot. Resume from the acceptance criteria above when the DSA track reopens. [Phase 4 status](phase-4-progress.md)

## Sprint Batch 08 · Reviewed expansion

Four additional Set 1 occurrences join the original twelve. Hosted installations retain their actual stored IDs. [Coverage and remaining gates](sprint-batch-08.md)

| Catalog key | Standard seed ObjectId |
| --- | --- |
| `arrays:longest-substring-without-repeating-characters` | `678287a759568c329ece8b27` |
| `binary-search:koko-eating-bananas` | `c62ba4e330af9e18e283c4d4` |
| `trees:binary-tree-level-order-traversal` | `54014e49dec578077b3d9782` |
| `greedy:non-overlapping-intervals` | `4b4a447c5a10f8c1cc6c3a14` |
