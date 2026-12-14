# CareerOS · Batch 19A visual learning pilot

13 December 2026 · **Engineering checks passed. Owner review pending.** Four existing objectives have new lessons. No owner attempts, time-on-task measurements, listening judgments or retention results were collected. The other 211 objectives remain outside the pilot. The only teaching correction elsewhere was the requested Git fix.

## Start and study

Run `npm run dev:workspace` in the project directory and sign in. Use the **Local** origin printed by Vite if port 5173 is busy. Keep the hash in each link. If changing from an older running version, stop that launcher first and refresh after startup. The transfer API advances the development contract to version 2.

| Existing lesson | What to follow at 1× | Browser captures |
| --- | --- | --- |
| [Reference copying](http://localhost:5173/#theory/java/java:reference-copy) | 7 cues · 1:07 · Follow the cart and the parameter through two additions, reassignment, return and a new list. | [Desktop](images/sprint-batch-19a/alias-1366.png) · [Mobile](images/sprint-batch-19a/alias-390.png) |
| [Defensive copying](http://localhost:5173/#theory/java/oop:records) | 7 cues · 1:12 · Watch a checkout basket change after payment. Separate the receipt’s slots from its mutable items, then preserve the quantities as values. | [Desktop](images/sprint-batch-19a/snapshot-1366.png) · [Mobile](images/sprint-batch-19a/snapshot-390.png) |
| [Memory visibility](http://localhost:5173/#theory/java/java:memory-model) | 8 cues · 1:18 · Follow the price from a single writer to a reader. Compare the missing edge, two monitors, one monitor and a volatile signal. | [Desktop](images/sprint-batch-19a/publish-1366.png) · [Mobile](images/sprint-batch-19a/publish-390.png) |
| [Atomicity](http://localhost:5173/#theory/java/java:atomicity) | 9 cues · 1:27 · Follow two sales through a lost increment, indivisible updates and a stock audit that must observe a consistent pair. | [Desktop](images/sprint-batch-19a/reserve-1366.png) · [Mobile](images/sprint-batch-19a/reserve-390.png) |

Theory Studio → Java visual path → Concept also reaches all four. Revision, interview, the original written lessons and native practice remain available without submitting a case. A question below each lesson links to its partner. Return via the paired link or browser history. Quick Revision includes a separate recall prompt. Use **Try unseen case** only when you want to test transfer.

![The two list identities and the current Java step](images/sprint-batch-19a/alias-1366.png)

## What changed and why

The shared player already provided a continuous clock, text tracks, keyboard transport and voice cancellation. The index episode showed how a stable entity makes a change traceable. The new [scenes](../src/theory/java/pilot/stories.ts) and [diagrams](../src/theory/java/pilot/Plates.tsx) use the playhead to reconstruct the current Java line, arrows, list contents, signal path or counter values. Seeking backwards recomputes the frame. Reduced motion shows the resolved state of each cue. The diagrams are original SVGs. The examples are Java excerpts with surrounding classes and harness code omitted.

| Experiment | What changes | Boundary of the model |
| --- | --- | --- |
| Cart | Redirect the parameter, switch the caller, call again, append or allocate an independent list. New copies have separate identities. | The simulator retains two handles. Its lines describe reachability, without assuming physical addresses or garbage collection timing. A shallow list copy retains element references. Deep isolation depends on which mutable objects must be copied. |
| Receipt | Apply the same structural edit, nested mutation and attempted accessor clear to four designs. Compare the original assignment with the changed construction code. | A supplier retains its item handle. The immutable design projects just the promised quantity. The illustrated construction path supplies an unmodifiable list. A public constructor accepting arbitrary lists needs its own check or copy. |
| Publication | Choose the publication rule and propose an observed price. The result distinguishes permitted, excluded and guaranteed. | Single writer, default initial values, no other writes, reader sees the single true write. A teaching abstraction of ordering. No CPU cache diagram, fairness claim, eventual visibility promise or predicted frequency of stale reads. |
| Sales | Choose A or B at each split operation, then compare an atomic increment, a monitor, two atomic fields and a shared lock for move and audit. | Two successful sales with stock initially two. Audits sample between steps. A protected move and protected read each form one step. The model omits failures, retries and overselling policies. The earlier guided prediction remains available. |

## Technical review

| Scope | Java 21 authority and claim checked |
| --- | --- |
| Reference values | [JLS §4.3.1](https://docs.oracle.com/javase/specs/jls/se21/html/jls-4.html#jls-4.3.1) and [§15.12.4.5](https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.12.4.5) cover shared object identity and fresh parameter variables initialized from argument values. A write to an object differs from assigning a variable. |
| Defensive boundaries | [JLS §8.10](https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html#jls-8.10), [final variables](https://docs.oracle.com/javase/specs/jls/se21/html/jls-4.html#jls-4.12.4), [List.copyOf](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/List.html#copyOf(java.util.Collection)), [Collections.unmodifiableList](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Collections.html#unmodifiableList(java.util.List)) and [Stream.toList](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/Stream.html#toList()) distinguish fixed component bindings, generated accessors, structural snapshots, views and immutable elements. No assumption that copyOf always allocates. |
| Publication | [JLS §§17.4.4–5](https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html#jls-17.4.5) define synchronization order, happens-before and data races. A matching release and later acquisition or a volatile signal can order prior writes. Different locks alone do not provide that edge. |
| Atomic operations | [JLS §15.14.2](https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.14.2), [JLS §17.1](https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html#jls-17.1) and [AtomicInteger](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/atomic/AtomicInteger.html) distinguish compound increment, monitor exclusion and atomic operations on one variable. A paired invariant also needs a consistent observation boundary. |

The versioned checks use the same subject sources and the Java 21 [Map](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Map.html) and [concurrent collections](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ConcurrentHashMap.html) contracts. The [fixed Java harness](../scripts/JavaPilot.java) ran under Corretto 21.0.13.1. It checks alias and nested mutation, both synchronized publication paths, a deliberately split increment with latch ordering, repaired counters, and an audit forced inside and outside a transfer. The forced trace demonstrates existence. It cannot prove all JMM executions. No test relies on observing a stale read by chance. The app accepts no executable learner source.

**Focused Git correction.** A conflict-free text merge makes no syntax guarantee. The [DevOps verifier](../scripts/verify-devops.ts) creates two separately valid modules whose edits are far apart. Git 2.54.0 merges them with status 0. The combined declarations fail Node syntax checking with status 1. Existing conflict resolution, build, promotion and recovery checks also passed.

## Narration and playback

The film clock drives 31 short English and 31 Romanized Hinglish cues. The longer language determines each slot at approximately two words per second plus a pause, with a seven-second minimum. Cue boundaries separate causal steps. Technical speech substitutions preserve visible code and captions. Changing language, jumping or changing speed cancels the old utterance. A mid-cue resume waits for the next cue. Selecting the chapter from its start and playing replays the full cue.

The zero-cost path uses installed voices on loopback, an available voice selector, local English voices for English and local en-IN for Hinglish. [MDN’s voice locality flag](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService) describes the local-service filter. [SpeechSynthesisUtterance](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisUtterance) exposes rate and speech events. Boundary notifications do not provide reliable word-level seeking. Measured voice starts verify dispatch. Pronunciation, naturalness, clipped endings at different rates and the owner’s preference remain listening questions. Unavailable voices leave silent captions and the current chapter transcript usable. No new paid service, voice files or recurring costs.

The player saves local position per signed-in scope and edition, at whole seconds during playback and the precise paused position on a pause or seek. Speed, language and subtitles use the existing device preferences. Silent playback is available immediately. Position and unsent drafts depend on browser storage. They do not sync between devices or travel in Mongo backups. Experiment controls restart when reopened.

## Assessment and recovery

The four public IDs map to separate versioned editions in [javaPilot.ts](../src/api/theory/javaPilot.ts). Each has a first case and a different optional follow-up, available after seven elapsed days. Changing a key or prompt materially requires a new edition. Visiting, watching, reviewing and running a simulation create no graded attempts.

- The authenticated case response initially contains only a prompt with options and a revision. The API withholds the review until the server accepts a prediction, written explanation, mechanism choice, assistance flag and prior confidence. First submission commits the response and authorizes disclosure. A lost response can be fetched again. A later confidence rating is a separate one-time write.
- The two selected answers are checked separately. The written explanation is preserved for human comparison. Multiple-choice cues can help a learner. Help or prior exposure is self-reported. The UI cannot independently verify unaided work. No automatic mastery, prose grade or retrospective upgrade is awarded.
- Review targets the selected misconception and returns to the relevant experiment. Study Tutor can offer practice for a mismatch on the latest submitted stage. The earlier evidence stays intact. Normal Tutor ranking and the time budget determine whether the suggestion appears.
- Draft slots are browser scoped. The existing expected revision, operation ID and fingerprint checks protect the server state. A concurrent or uncertain save reloads the durable copy. The app can show differing local text beside that copy. A separate submission cannot replace it. A version 5 export declares `java-transfer-v1` when these records exist. Earlier records need no migration.

## Verification ledger

| Layer | Observed result |
| --- | --- |
| Application regression | `npm test` with a temporary loopback replica passed **240/240** in 50.506 s. All 229 baseline tests plus 11 pilot tests, zero failures, cancellations or skips. Updated the two lab count expectations to 29. |
| Structural | `npm run content:check` passed 215 objective routes, prerequisite graph, generated index and manifest, and 10 DSA packs. Chrome verified 215 revision views, 215 interview prompts, 29 Watch/Explore routes and 517 internal link instances. Three routes gained Watch/Explore and atomicity already had it. |
| Technical | `npm run verify:java`, `java --source 21 scripts/JavaPilot.java` and `node --import tsx scripts/verify-devops.ts` passed. Model tests include all six two-worker split schedules, both serialized orders, each storage policy and both price hypotheses. |
| Compilation | `npm run lint`, `npm run typecheck`, `npm run build` (API and web), `npm run theory:build` and `git diff --check` passed. |
| Protected content | `node --import tsx docs/verification/batch-13-artifacts.mjs` scanned 82 web files and 15 Theory Lab files. No pilot prompt, review explanation or remediation string from any of eight cases appeared. Existing 223 protected rubric checks passed. A private import failed the positive control as expected. Vite returned 403 for direct and raw private source requests. |
| Real browser | [Pilot Chrome harness](../tests/java-pilot-browser.mjs) passed all four at 1366×900 light and 390×844 dark touch emulation with reduced motion. Both languages produced local Isha (Premium) start events matching the opening captions on all eight visits. Checked silent playback, play/pause, 0.5× and 2× selection, timeline and ±5 seconds, fullscreen entry/exit, chapter stepping by keyboard, highlighted code, SVG bounds, refresh, revision, interview, linked navigation and all four experiments. Normal frames moved and reduced frames held. Region-scoped axe checks passed on film, experiment, active case and review. |
| Workflows | Synthetic mismatches on desktop and matches on mobile used independent in-memory runs. Confirmed no implicit attempts, unrevealed active responses, local draft reload, interrupted write and retry, feedback, saved confidence and remediation. The optional case opened with a synthetic aged timestamp. The [broader Chrome suite](../tests/theory-workspace-browser.mjs) also passed authenticated recovery, keyboard, speed continuity, fallback and playback controls. No physical phone or manual screen-reader session was used. |
| Durability | [Workspace launcher](../tests/legacy-launcher.mjs) exercised two real disposable launches, cold restart, older client rejection, duplicate launcher refusal, draft recovery after a simulated API build failure and historical navigation. Racing submissions produced one HTTP 200 and one 409. The first response survived restart and appeared in the v5 export. Premature delayed access returned 404. [Mixed-history restore](../tests/legacy-recovery.test.ts) preserved pilot data alongside synthetic historical records at 3,799,999, 3,800,000 and 8,000,000 bytes, including collision rollback and idempotent repeat. |
| Owner learning | **Unmeasured** for all four. Synthetic success does not establish understanding, independent explanation or retention. |

All mutation checks used isolated memory, temporary directories or disposable loopback databases. The original Atlas workspace and independent recovery artifacts were left untouched. The Batch 18 inventory of 1,288 original records is inherited, with no new live count claimed. No push, deployment or new execution service.

## Requirements and completion

The [59-row register](careeros-original-requirements-matrix.md#batch-19a-evidence-and-outstanding-assignments) retains its IDs. TH-01 and MED-01 have four implemented pilots. MED-02 is functionally checked. MED-03 awaits listening. EDU-01 and EDU-02 await owner evidence. TUT-01 has targeted practice checks. TH-06 closes the specific Git defect and keeps 21C.1 regression coverage. Broader Theory Studio completion remains open.

Keep the five other audit findings assigned as recorded in the matrix. They cover the MST and shortest-path error in 22A, missing advanced families in 22B–23C, limited company provenance in 23F, deadline planning in 24B and the unexplained Batch 15 mobile Tutor timeout in 24C. No changes were made to solve those in this pilot.

## Owner acceptance sheet

Use the original workspace only for your own study. For each row, pause before an important change, draw or describe the next state, then try the listed experiment. Open **Try unseen case** without looking up the solution. Predict first and explain the mechanism in your own words before comparing feedback. Mark help or prior exposure honestly. Record confidence again after reviewing. All owner entries below are deliberately blank.

| Objective | Short acceptance exercise | Time, help, exposure and first explanation | Quiet vs narrated, confusing cue, continue? | Day 7+ |
| --- | --- | --- | --- | --- |
| Reference copying | Change the order of reassigning and appending. Trace each binding before a second call. | Pending | Pending | Missing |
| Defensive copying | Compare a structural edit with a nested edit. Defend the receipt contract at both boundaries. | Pending | Pending | Missing |
| Visibility | Draw the edges for two choices of monitor. State the conditions behind your prediction. | Pending | Pending | Missing |
| Atomicity | Build two schedules. Choose a critical section for the audit and defend its boundary. | Pending | Pending | Missing |

Seven days after each initial submission, return to **Try unseen case** for the optional new case. Record the elapsed study time and any assistance separately. A missing follow-up stays missing. Compare the explanation with the mechanism before drawing a retention conclusion.

**Decision before any expansion.** If a spoken cue is confusing, record the language, voice, rate and chapter and retime that cue. If the diagram gives away a prediction or a label is hard to track, revise that transition and check it silently. If the choices cue the answer, evaluate the unprompted explanation separately. Publish the actual owner verdict here before considering 19B. No wider rollout has begun.
