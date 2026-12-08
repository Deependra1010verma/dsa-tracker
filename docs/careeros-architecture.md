# CareerOS architecture decision record

Keep the existing modular monolith. React owns editing and navigation, Express owns authorization and write semantics, and MongoDB stores the private workspace. The Vercel function and standalone listener share the same application. No future-module navigation or personal career-profile seeds have been added.

| Capability | Current owner | Extension boundary |
| --- | --- | --- |
| Learning items and paths | Topic and Problem documents | Each learning-path occurrence owns independent progress. Introduce cross-domain relationships only when a second domain needs them. A shared URL is a reference, never the progress key. |
| Knowledge | Shared notebook, problem study fields, StudyMarkdown, SyntaxCodeBlock | Reuse the safe text renderer, draft storage, version preconditions and snapshots. Keep quick notes and structured explanations optional. Extract a shared note service when a second real module needs ownership links. |
| Attempt and mastery evidence | Typed attempt records on a problem | Store observed outcome, start/finish, hints and lesson. A self-reported optimal solution or delayed recall stays a self-report. Existing solved flags and review counts do not establish interview readiness. |
| Activity and review | Problem schedule, activity intent, calendar-aware query projection | Keep source-state and intent atomic. Add a new activity kind only after defining its effects on history, goals and streaks. |
| Goals, privacy and planning | StudyPlan preferences and deterministic recommendation functions | Weekly goal, practice focus, session size and deadline sync in one private study record with optimistic version checks. Future career targets require explicit input and private storage. |
| Persistence and recovery | Mongoose models, authenticated API, backup module | Extend the schema and backup validator together. Add a real historical fixture, round-trip test and rollback test when introducing a field or table. |
| Identity and authorization | Existing single-owner session boundary | Every authenticated user of an instance owns the same workspace. A multi-user release requires owner-scoped queries, indexes, drafts and restore authorization before admitting another principal. |

## Evidence model

An attempt stores the learner's reported outcome, elapsed time, hints and lesson. Review completion advances the schedule and records activity. Confidence is an editable assessment of recall. These are distinct signals. A review without a recorded outcome has unknown recall, and a legacy problem without a logged attempt has unknown attempt history. The current planner uses the due queue, a recent solve window and curriculum order. It can offer one priority for a short session. [Attempt contract](../src/api/attempt.ts) · [Review and activity writes](../src/api/index.ts) · [Study planner](../src/components/StudyPlan.tsx)

## Decisions before the first new domain

| Decision | Direction and trigger |
| --- | --- |
| Domain and item identity | Keep each module's content and progress types. When the first Java lesson needs a cross-domain reference, use a module identifier and stable item ID. Keep curriculum occurrence IDs, source URLs, and content version separate. A Java exercise or rubric revision can retain its item identity while an assessment references the exact content version it used. |
| Content publishing | Author versioned content packs in the repository. Record sources, licensing, prerequisites and review status. A local check should reject invalid references, prerequisite cycles, missing answer keys and inconsistent examples. Publish reviewed material. Pre-generated AI-assisted drafts, if used, follow the same review process. Store editable personal content inside the private workspace. |
| Interaction and assessment | Start with static diagrams, keyboard-operable step-throughs, seeded variants and deterministic checks such as selecting a trace, ordering steps or comparing an expected result. Record the item and version, prompt seed when applicable, outcome, and evidence source such as self-report, deterministic check or human rubric. Make gaps and conflicting evidence visible. Judge code in a learner-controlled environment where needed and treat imported or self-reported test results accordingly. |
| Adaptive practice | Keep ranking as a pure function of explicit inputs, including the current date, study time zone, eligible items, prior evidence, time budget and focus. Apply prerequisite and due-review rules before preferences. Return a reason and use a stable tie-break. Distinguish limited evidence from demonstrated weakness. |
| Privacy and access | Keep the single-owner authenticated workspace for the pilot. Use existing environment and demo boundaries. Before any multi-user release, define ownership, authorization, indexes, restore scope and data deletion. Before optional AI integration, agree to a data-sharing contract with explicit consent for private material. |
| Compatibility and recovery | Preserve existing IDs, history, note versions, archive relationships and default behaviors. Prefer additive fields with readers that handle absence. A persistence change needs legacy fixtures, a tested export and restore path, idempotency and a documented rollback boundary. If older binaries reject newly added backup fields, state that limit explicitly and retain a pre-upgrade recovery artifact. Evaluate an opt-in, non-destructive migration only when a concrete reader or recovery requirement demands it. |

The reference content, visualizations, scoring, planner, review and recovery paths must work on a credential-free demo and in a private workspace with all AI providers disabled. Any future premium AI feature is an optional adapter for authoring, feedback or coaching. Use explicit opt-in and a deterministic or manual completion path for every core workflow. Store private assessment data separately from published content packs.

## What to share

| Boundary | Reuse or extract when needed |
| --- | --- |
| Workspace, auth and editing | Reuse session and environment checks, safe Markdown, code preview, version preconditions, scoped drafts and confirmed-save states. Extract a note service when a second module has a concrete note ownership and linking requirement. [Notebook renderer](../src/components/StudyMarkdown.tsx) · [Draft storage](../src/utils/drafts.ts) |
| Evidence and review | Reuse the attempt identity and replay approach, activity write guarantees, date handling and review schedule helpers. Share small evidence and scheduling contracts once Java and DSA both use them. Keep Java rubric details and DSA problem status in their own modules. [Persistence contracts](data-reliability.md) |
| Assignment views and assessment | Reuse a lesson reader, step-through controls and an assessment result view across content packs. Start with the response types needed by the pilot. Keep exercise validators and rubrics with their content. |
| Planner, search and recovery | Consume narrow module-provided candidate and search results with stable references. Extend backup validation and round-trip fixtures alongside any private record type. Keep backup merging independent of recommendation and assessment rules. [Backup codec and restore checks](../src/api/backup.ts) |

## Phase 3B implementation backlog

The implemented sequence is **3B.1 → 3B.2 → 3B.4 → 3B.3 → 3B.5 → 3B.6 → 3B.7 → 3B.8 → 3B.9 → 3B.10 → 3B.11 → 3B.12 → 3B.13**. Recovery preceded durable preference sync and the Java pilot so new private records had an exact restore path. The hosted release gate runs separately when authorized. Each batch starts from the prior acceptance evidence.

| Batch and dependencies | Scope | Measurable acceptance criteria |
| --- | --- | --- |
| **3B.1 · Record a DSA review outcome.** Builds directly on Phase 3A. | Add an optional self-reported outcome to the existing complete-review flow and show it in the problem's review history. Use three choices, recalled independently, recalled with a hint, and could not recall. Keep the existing one-click completion. Keep scheduling and ranking rules as they are. | All three choices persist and display after reload. Omitted outcomes remain ungraded and preserve current next-due dates. A failed or replayed projection, including a lost response retried with the same operation identity, yields exactly one review, one chosen outcome and one activity. Concurrent submissions cannot replace the accepted outcome. A legacy backup restores and a new backup round-trips the outcome with the original occurrence ID. |
| **3B.2 · Explain adaptive DSA practice.** Requires 3B.1. | Add one deterministic ranking policy for due review and new practice. Use explicit outcomes, prerequisites and user-selected weak patterns. Include Graph and DP fixtures. Leave scheduled dates alone until evidence supports any interval change. | Fixed clock, time zone and input fixtures produce the same ordering and reasons after input shuffling. Cover overdue, sparse or ungraded history, unavailable prerequisites, ties, and a short session. A balanced session still offers new practice when an eligible item exists. A two-week optional personal pilot reports recall outcomes, sample counts and queue burden before any proposal to change intervals. |
| **3B.3 · Sync private study preferences.** Requires Phase 3A plus a recovery format agreed with 3B.4 before any new durable record ships. | Start with goal, focus, deadline and session size. Keep theme, active timers and draft text device-local. Handle shared cadence and study-zone semantics in their own change because they affect schedules and history. | Two browser profiles see the same saved preferences. Initial import from eligible local settings runs once with an explicit choice where values differ. A stale save produces a conflict, and offline edits stay locally recoverable. Tests verify isolation from demo and another environment, a legacy fallback and a restore round trip. |
| **3B.4 · Set recovery and growth limits.** Requires Phase 3A. Gates 3B.3 and 3B.5 as described above. | Measure a representative enlarged fixture, define a supported payload budget, and select bounded app transfer or a verified separate recovery path for larger workspaces. Keep divergent records in a read-only conflict report. Defer selective reconciliation until it can preview exact effects. | A fixture below the 3.8 MB limit restores with exact IDs and relationships. A fixture above the limit follows a documented and rehearsed recovery path on disposable storage. A failed or interrupted restore leaves the target untouched or resumable under an explicit commit protocol. Verify old-format reads and recover every newly persisted record type before release. |
| **3B.5 · Pilot one Java learning path.** Requires 3B.2 for shared study suggestions and 3B.3–3B.4 before persisting pilot records. | Ship one small Java collections lesson from prerequisite through practice. Use a keyboard-operable worked trace, one seeded exercise and a rubric or deterministic check. Link a notebook entry and a follow-up review through the smallest item reference required by both modules. | At least one complete lesson ships with reviewed sources, two worked cases and three reproducible variants. The same seed and version generate the same prompt and score. An incorrect response gets a rule-based explanation. Finish the lesson and review without AI credentials. Reload and restore its evidence, run a keyboard and screen-reader check on the changed flow, and run existing DSA compatibility tests. |

### 3B.1 decision and implementation

An optional outcome belongs to the original problem occurrence. The review endpoint saves its operation ID and timestamp with the outcome, schedule and existing pending activity intent. An exact retry can acknowledge that saved outcome and repair the activity projection. A competing submission with a stale review anchor receives a conflict. The workspace presents a separate optional input and a history of recorded outcomes. The one-click action and existing schedule still work. The current backup reader accepts legacy records that omit the field and round-trips the new records. Exports to the Phase 3A format refuse datasets containing recall outcomes. [Review endpoint](../src/api/index.ts) · [Implementation and verification ledger](phase-3b-progress.md)

### 3B.2 decision and implementation

The DSA planner ranks due items and eligible new exercises from bounded evidence summaries. It shares the due order with the revision lane and makes the reason visible on the daily plan. The rules treat an ungraded completion as unknown, lower the priority of repeatedly independent recall, and keep overdue work eligible. The planner consumes the existing schedule without modifying progress. [Scoring and verification](phase-3b-progress.md)

### 3B.3 decision and implementation

The authenticated workspace stores a single versioned study preference record. Compare-and-set protects concurrent changes and local drafts carry their observed version. Existing server settings take precedence over older browser settings until the owner chooses to adopt them. Browser-wide legacy keys require a choice even in an empty workspace because they contain no workspace identity. Version 3 includes the durable record in the checksummed snapshot and exact restore. Versions 1 and 2 remain readable. [Migration, conflict and restore evidence](phase-3b-progress.md)

### Phase 3B.5 shipped design

Java Collections is a lazy-loaded path inside the existing authenticated workspace. The overview reads a narrow review summary. Lesson content, exercise definitions and seed mappings are source-controlled. Private evidence is stored under `java-collections@1`, the same reference used for optional notebook links. Notes retain existing authoring, version history and draft recovery. The synchronized short-session preference provides a one-exercise starting point. DSA recommendations and schedules keep their existing domain rules. [Content contract](content-authoring.md)

The pilot uses one bounded Mongo document per installed lesson version. A submission UUID and optimistic version check make the attempt or review and its scheduling change one atomic write. A lost confirmation can be retried with the same UUID and input. An accepted attempt stores answer, seed, timestamp and evidence kind. The current review date points to its originating attempt. Reviewing saves the explicit recall outcome. Lesson visits do not create evidence. [Data reliability](data-reliability.md) · [Verification ledger](phase-3b-progress.md)

### Phase 3B.6 companion lab

The equality and hash-key lab adds `java-equality@1` beside `java-collections@1`. A two-entry content registry resolves exercise IDs and seeds against the parent lesson in both the assessment and restore paths. The existing compare-and-set write, scoped drafts, immutable note link, and recall schedule remain per lesson. A v4 snapshot can contain both records while preserving the previous Collections-only representation. Restore into a release that recognizes every included lesson. [Content contract](content-authoring.md) · [Verification ledger](phase-3b-progress.md)

### Phase 3B.7 companion lab

`java-ordering@1` adds another content pack to the existing registry. The comparator playground models a stable list sort with explicit key directions and a null policy. Generated Java expressions run against the same fixture in CI. The pack reuses lesson-scoped attempts, note links, review anchors and v4 snapshots without adding a data field. All three lesson identities round-trip together. Readers must recognize every lesson present in a snapshot. [Content authoring](content-authoring.md) · [Verification ledger](phase-3b-progress.md)

### Phase 3B.8 companion lab

`java-generics@1` adds prediction-first type checking, with verified positive and negative Java fixtures. It retains the current lesson-scoped record and recovery model. Browser classification comes from a finite content fixture. A development-only JDK verifier checks errors, warnings, outputs and exceptions for the full matrix. The application does not compile learner-provided code. [Content and verification](content-authoring.md)

### Phase 3B.9 collection usage pack

`java-views@1` and `java-iteration@1` register independent content, seeds and recall evidence. They reuse one prediction/reveal control with the generics lab, the Java 21 fixture runner, and the existing v4 backup model. The stored field layout remains compatible with prior snapshots. Restore requires a release that knows each lesson present in the file. [Coverage and restore evidence](phase-3b-progress.md)

### Phase 3B.10 streams and collectors pack

`java-streams@1` and `java-collectors@1` add two content packs with independent identity, seeds and recall context. Their playgrounds use bounded inputs and the shared prediction control. The JVM verifies every generated result outside the application. The existing attempt, note, schedule and v4 contracts apply to both. [Content and verification](content-authoring.md)

### Phase 3B.11 parallel reductions and custom collectors pack

`java-parallel@1` and `java-custom-collectors@1` reuse the existing lesson-scoped records, note links, deterministic grading and review anchors. Their playgrounds share a finite partition model. The JVM verifier compares defined results and checks observed behavior separately from API contracts. The v4 format is unchanged and a reader must recognize both new references to restore their evidence and notes. [Content and fixtures](content-authoring.md#parallel-reductions-and-custom-collectors)

### Phase 3B.12 collection internals and concurrent handoffs

`java-internals@1` and `java-concurrent-collections@1` add finite implementations of capacity, bucket, traversal and coordinated handoff models to the existing prediction and persistence paths. JDK-only fixtures check pinned internal layouts or require specific synchronization events. Production requires neither Java nor module access for these lessons. The v4 reader rejects unknown lesson references in evidence or notebook links before comparison or writes. [Content and verification](phase-3b-progress.md#3b12--collection-internals-and-concurrent-handoffs)

### Phase 3B.13 integrated Collections interview

The shared boundary is a versioned bank, selection settings, stable question IDs, an assessment document and a safe session view. Java-specific question curation and coverage rules live in the bank. The workspace reuses learning exercise grading for exact outputs and choices, draft namespaces for pending work, and lesson practice and review for follow-up. Original lesson attempts and DSA records retain their schemas and schedules. Core Java adopts the same contract with a second bank. Keep subject-specific selection and evaluation rules explicit. [Authoring and verification](content-authoring.md#java-collections-interview-capstone)

Each assessment is a single MongoDB document. An idempotent session ID protects creation. A revision and operation ID protect each confirmed answer and completion, and retain enough history to acknowledge a repeated write even after a newer edit. The server measures the deadline and freezes elapsed time at completion or the time limit. It computes result evidence once and exposes explanations through the completed view. A topic suggestion reads a miss in the latest completed session and links to existing lesson flows. The v5 backup validator recomputes selection and grades, validates replay links and preserves transactional compare-and-apply. [Recovery contract](data-reliability.md) · [Capstone evidence](phase-3b-progress.md#3b13--integrated-java-collections-interview-capstone)

## Recommended next expansion

**3D.3 Local LeetCode extension feasibility.** Prove one explicit client-observed source with fixture-first, least-privilege pairing and manual fallback. [Exact next acceptance criteria](dsa-intelligence-backlog.md#next-batch--3d3-local-leetcode-extension-feasibility)

### Phase 3C.1 standard content packs

The lightweight catalog keeps navigation and identity validation independent of lesson content. A typed descriptor defines stages, named fixtures, optional diagrams and traces, exercise variants, source metadata and prerequisite references. The existing registry adapts it to the same learning, note and review APIs used by Collections. One prediction component renders labeled scenarios and reveals verified outputs. The DSA overview has a single narrow dates request and the active Java screen loads only its own evidence. This keeps ordinary course expansion independent of workspace hooks and routes.

Validation checks the authored graph, identities and evidence shapes. The JDK runner discovers linked standard fixtures and checks them outside the browser, while review against authoritative sources remains separate. Parameterized test fixtures drive browser practice, retry, recall and exact restore for each installed standard lesson. The Collections bank stays immutable. Version 5 keeps the existing table structure and adds no storage fields for Core Java. [Template and release workflow](content-authoring.md#standard-lesson-workflow) · [Curriculum manifest](curriculum-manifest.md)

### Phase 3C.2 five-lesson pack

Five descriptors reused the same storage, learning view and workflow test runner. Optional related-lesson links connect functional interfaces to existing Collections material. The standard JDK runner can compile one reference during authoring and all installed references for release. Version 5 retains its shape. Restoring new evidence requires recognition of the five new content identities. [3C.2 validation and scalability](phase-3b-progress.md#3c2--core-java-api-design)

### Phase 3C.3 runtime and concurrency

Three ordinary descriptors cover JVM execution, shared-state ordering and executor ownership. They reuse the versioned catalog, trace renderer, objective and ungraded evidence, notebook links, summaries and recall. JDK 21 executes controlled interleavings during authoring. The shared runner optionally checks named bytecode instructions with `javap`. Neither Java nor an execution service is required at runtime. Backup v5 retains its record shape. Restore needs a reader that supports the new identities. [Coverage and measurements](phase-3b-progress.md#3c3--java-runtime-and-concurrency)

### Phase 3C.4 integrated Core Java interview

The versioned `content` reference selects a bank on the server. Both assessments share the existing start, revision, timer, scorer and replay paths. Histories, recent-question exclusions and unfinished browser starts are scoped to their curriculum. Existing Collections clients can continue to omit the content parameter. Session IDs are unique across the workspace, and exact replays require a parent in the same bank. Backup v5 validates the question plan, evidence and replay chain through the registered bank, with no migration or schema bump. Neither bank runs Java in the browser. [Capstone verification](phase-3b-progress.md#3c4--integrated-core-java-interview-capstone)

### Phase 3D.1 DSA attempt evidence

A catalog adapter limits activation to twelve existing Graphs and DP occurrences. The reusable attempt contract stores a learner report and bounded, versioned mistake edits on the original attempt. The problem document remains the atomic unit. A filtered append and expected revision handle concurrent edits, and the original operation ID supports retries. The authenticated overview exposes a small aggregate only when opened. A correction affects the current mistake projection and keeps the prior edit available for recovery. Valued practice evidence is independent of solved state and the revision scheduler. The v5 backup feature marker makes the backward-reader boundary explicit. [Pilot and rollout gates](dsa-intelligence-backlog.md#3d1-requirements-and-rollout-decision)

The versioned attempt extension keeps learner reports, CareerOS activity and future external observations in the same problem document. A kind and producer identify each observation's provenance. The source is assigned at the authenticated ingress boundary. The v5 feature markers let the reader reject incompatible snapshots before writes. [Ingestion and Manifest V3 design](dsa-evidence-ingestion.md)

### Phase 3D.2 mastery, blind recognition and transfer

Two existing occurrences carry small versioned challenge transcripts and keep their original attempt relationships. The server projects hints and feedback only after committed state transitions. The objective checks and deterministic mastery rules use their own evidence class. Existing workspace activity, manual evidence, provider observations and revision schedules retain their contracts. [Mastery and recovery design](dsa-mastery-and-transfer.md)

## Open Phase 3A limitations and resolution milestones

| Open limitation | Milestone and resolution gate |
| --- | --- |
| Hosted routing, connection settings, function limits and infrastructure backup recovery remain unverified. | Before Production promotion, run the authorized Preview smoke and complete the provider recovery rehearsal. Match the checks in the [deployment runbook](production-deployment.md). Local Phase 3B work can proceed independently. |
| Embedded history grows with use. Self-reported recall and completion do not yet establish a skill level. | 3B.1 preserves provenance, 3B.2 measures outcomes, and 3B.4 measures representative history growth. Consider splitting append-only history only once measured document or transfer cost warrants it. |
| Preset interruption can leave mixed dates. Device time zones can group old activity differently, and analytics use at most 5,000 recent events per set. | Before shared schedules or cross-domain analytics, persist an explicit study-zone policy for new events, preserve existing historical keys, define a convergent or explicit partial preset update, and test a history beyond the current window with a visible coverage label. |
| Browser drafts can be evicted, only five earlier versions are kept, and full-form conflicts can need manual edits. | Before promising portable editing or collaborative features, define retention and test recoverable conflicts. Keep the known limits visible during 3B.3. |
| Deep problem text search depends on loaded detail, and editorial practice labels depend on available metadata. | After the Java pilot, add a small cross-notebook search using persisted sources. Evaluate pattern metadata coverage in 3B.2 without equating sparse tags with weakness. |
| Per-instance throttling and revocation by signing key are operational limits. Virtual-device and axe checks leave real-device and assistive-technology gaps. | Review session and rate-limit policy before shared accounts or broader hosted access. The lesson has browser keyboard and accessibility-tree coverage. Exercise it with a physical mobile device and a screen reader before the next content expansion. |

## Later CareerOS backlog

1. Expand from the Java pilot to Spring Boot, full-stack development and CS fundamentals. A practical lab ships with its fixture, expected result and a local or manual assessment path. Add a second domain only after the first path verifies content revisions, assessment provenance and restore.
2. Add LLD and HLD with worked examples and explicit trade-off rubrics. Reuse accessible diagrams and step-through controls from the pilot. Use seeded constraints for scenario variations.
3. Add technical and behavioural mock interviews. Use curated prompt pools and versioned rubrics, record the assessor and evidence, and queue targeted retries. Human rubric or self-assessment remains available throughout.
4. Add private career planning when multiple modules have usable evidence. Let the owner set goals and time budgets, link demonstrated competencies to artifacts, and inspect the reasons behind a cross-domain study plan.

For each batch, update the repository handoff with affected contracts, fixture names, commands and results, compatibility decisions, deferred risks and the next entry point. Reuse Phase 3A evidence for unchanged surfaces. Run targeted checks plus the regressions for any shared behavior the batch touches.

## Phase 4A theory studio

The Last Ticket is a local, independently built DBMS preview. It reuses the prediction UI and verifies the statement trace with disposable SQLite connections. The workspace, its authenticated schemas and its written learning paths stay on the verified 3D.2 baseline. The local studio now includes a formative evaluation and a networking episode. Both episodes use the same stepping controls. [Theory architecture and curriculum map](theory-learning-architecture.md) · [Research and delivery gates](phase-4-progress.md)
