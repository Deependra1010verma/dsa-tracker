# Phase 4 progress and learning-quality gates

## 4A · The Last Ticket

**Status on 7 December 2026.** Local technical feasibility verified for one DBMS episode. Educational effectiveness awaits learner testing. Phase 3D.2 is the stable workspace baseline. Phase 3D.3 is temporarily deferred and retains its acceptance criteria. Confidence calibration, DSA interview simulation, browser provenance and optional local C++ execution remain on the DSA track. [DSA backlog](dsa-intelligence-backlog.md) · [Product research](theory-learning-research.md) · [Architecture and cost model](theory-learning-architecture.md)

**Try it.** From the repository root, use the existing dependencies and run the following command. Open `http://127.0.0.1:4176/`. Stop the server with Ctrl+C. The separate studio opens directly at the departure board or the last scene visited on that origin.

```sh
npm run theory:dev
```

Both requests read seat 14A while it is open. Predict what both callers will hear, step through their updates and switch the first writer. Compare the database owner and both receipts with the conditional claim. Read the field card, then explain the last-invitation case before revealing its rubric. The preview supports manual seek, replay, optional play and Hinglish frame explanations. It makes zero API writes. Authenticated revision, narrated playback, notebook indexing and cross-device resume are design proposals.

| Desktop introduction | Desktop conditional claim | Mobile conditional claim |
| --- | --- | --- |
| [Departure board](images/phase-4a/departure-desktop.png) | [Trace with B writing first](images/phase-4a/repair-desktop.png) | [390 px layout and Hinglish cue](images/phase-4a/repair-mobile.png) |

## Reproduction and evidence

| Check | Result |
| --- | --- |
| Deterministic model vs database | Four fixtures use independent writers and a third committed-state reader in disposable SQLite 3.54.0 files. Every read and write frame matched the model for both writer orders in each mode. The race issued two confirmations. The repair issued one confirmation and one sold-out response. The fifth test checked bookmark validation. |
| Automated regressions | 107 passed, zero failed or skipped, with a disposable MongoDB 8.2.6 replica for the existing integration and v5 rollback checks. This includes the previous 102 tests and the five studio tests. Existing content covers 22 Java lessons and 111 interview questions. |
| Build and isolation | Content checks, lint, TypeScript, workspace production build and independent studio build passed. All nine workspace JS/CSS asset SHA-256 hashes matched the pre-4A build. Zero additional workspace entry bytes. Studio build sizes were 65.76 kB JS, 2.48 kB CSS and 0.34 kB HTML gzip, including its own copy of React. |
| Browser behavior | Chrome at 1360 × 900 and touch-emulated 390 × 844. Both passed correct/incorrect prediction paths across the pair, keyboard entry, pause, replay, frame selection, reversed order, offline interaction, recall draft after refresh and reflow. Mobile used reduced motion. The browser denied storage in a separate context and the learner could still type and see the recovery limit. Only local GET requests occurred. axe reported zero violations on departure, the final repair frame and recall on both layouts. The development entry rendered and navigated. The existing workspace browser suite passed settings, planner, session-expiry recovery, Java practice, recall and backup. The separate 3D.2 desktop/mobile suite passed Quick Log, retry, conflict, session loss, linked follow-up and both pattern challenges. |
| Navigation and motion | Five fresh desktop contexts on loopback, cache disabled, 2× CPU slowdown, 50 ms latency, 256 KiB/s. Median navigation start to two animation frames after load was 468.8 ms. Programmatic chapter activation to two frames was 32.8 ms, and a single step was 31.8 ms. Median of five per-run p95 frame intervals was 16.7 ms for a 45-interval sample during and after a read transition. These are lab timings, with no field telemetry. |

Local reproduction uses Node 22.12+ and the existing lockfile. The database fixture also needs Python 3 linked to SQLite 3.35+ for RETURNING. Chrome supplies the browser checks. Set `THEORY_SCREENSHOTS` to a destination directory to capture images and `DSA_AXE_PATH` to an installed axe browser script for the optional scans. Mongo integration uses a disposable replica set and the existing `DSA_TEST_MONGO_PORT` convention. [Test configuration](../README.md)

```sh
npm run content:check
npm run lint
npm run typecheck
npm run build
npm run theory:build
node --import tsx --test tests/theory-episode.test.ts
node tests/theory-browser.mjs
```

**Residual risk.** The trace pins statement order and omits physical scheduler timing, lock waits, payment side effects and duplicate request delivery. The two writers exercise the SQL’s effects under that allowed schedule. Browser verification covers Chrome emulation, and no human recall, bilingual comprehension, screen-reader or physical mobile results have been collected. Generalizing this renderer before a second case would lock in untested authoring assumptions.

## Acceptance gates for expansion

The numerical thresholds are proposed feasibility decisions. Record counts, denominators, time distributions, misconceptions, exposure to the rubric and missing follow-ups. A small formative pilot cannot establish a population-level learning advantage.

| Dimension | Method and decision rule |
| --- | --- |
| Technical accuracy | Link every changing value to a model operation and a primary source. Validate all named scenarios in both orders, including a failed match. One incorrect invariant or a published success before commit blocks release. |
| Time to understanding | Observe 6–8 engineers with basic SQL. Without prompting, at least 5 of the first 6 should identify the stale decision and describe moving the availability predicate into the write within 5 minutes. Record any prerequisites that required help. |
| Engagement and agency | Offer stop, replay and an optional new case with equal prominence. Ask why the learner chose it. Gate on at least 5/6 reporting control over pace and relevance to work. Treat voluntary replay as descriptive evidence. |
| Immediate recall | Hide the diagram and rubric. Ask for the bug, atomic predicate and commit/response rule. Require 5/6 to supply all three unaided. Record partial responses and alternative correct solutions. |
| Delayed recall and interview explanation | Recontact after 7 ± 2 days. Ask a fresh spoken prompt before showing a card. Target 4/6 learners explaining all three elements in 90 seconds, including the zero-row case, without a hint. Report attrition separately. Obtain consent before recording any audio. |
| Transfer | Present a fresh constrained coupon-redemption case with an ambiguous client timeout. Require 4/6 to preserve the single-resource invariant and distinguish duplicate delivery from a lost update. Record ungraded prose and have a reviewer mark the rubric. |
| Accessibility and mobile | All actions keyboard accessible with visible focus. No mandatory audio, autoplay, color-only states or pointer gestures. Semantic descriptions convey all values at reduced motion. Require zero serious/critical automated violations and a completed VoiceOver + physical phone task before authenticated rollout. Cover 320 CSS px and 200% zoom with controls reachable. [WCAG 2.2 criteria](https://www.w3.org/WAI/WCAG22/quickref/) |
| Latency, motion and size | Under the documented browser profile target median cold ready ≤1.5 s, scene/step ≤100 ms and p95 frame gap ≤34 ms. Inspect for action-blocking long tasks on a physical phone. Keep isolated HTML+CSS+JS ≤85 kB gzip; on eventual integration budget ≤15 kB incremental gzip per standard episode, measured separately from the React shell. |
| Preservation and maintainability | Keep stable versioned fixture IDs and written access. No authenticated rollout until legacy reads, exact restore, retry and ownership tests pass for any durable additions. A second two-order case should use the same controls and prediction component. Log authoring/review time by activity and require a second author to replay the fixture from the guide. |

The first six are a usability sample. Before attributing improvement to the medium, run a separate comparison with equally complete written material, comparable reader experience, randomized assignment or counterbalanced scenarios and a blinded rubric scorer. A participant who previously saw the solution cannot contribute to an unaided first-exposure measure. Use aggregate local research notes with consent and voluntary follow-up.

## Bounded implementation prompts

| Batch and dependency | Prompt for the next Codex session | Acceptance and estimate |
| --- | --- | --- |
| **4B · Formative evaluation kit** | Implemented locally for one episode. Synthetic verification and the real-session protocol are recorded below. | Learner sessions and seven-day recall are pending. [Moderator guide](theory-evaluation.md) |
| **4C · Second episode and reusable scenes** | The Journey of a Click. The local trace and shared controls are implemented. | [Verification and remaining learner gates](#4c--the-journey-of-a-click) |
| **4D · Authenticated discovery and progress recovery** depends on 4C and the human accessibility gate | Add an opt-in catalog and version-aware resume for the two episodes. | [Bounded 4D plan](#4d--authenticated-discovery-and-progress-recovery). Estimate 2–4 days. |
| **4E · Optional narration pilot** depends on stable cue IDs and learner demand | “Add one reviewed audio track with timed English captions and optional reviewed Hinglish cues for one episode. Preserve manual, silent and reduced-motion playback.” | Confirm voice rights, pronunciation, seek, pause, caption sync within 250 ms on the tested devices, audio failure fallback and on-demand loading. Estimate 1–3 days plus bilingual review. |

Stop after these gates to decide whether to produce a small DBMS/backend pack. Defer hundreds of concepts, automated video production and runtime tutoring until content cost and learning value have been measured.

## 4B · Formative evaluation and experience quality

The local evaluation opens at `http://127.0.0.1:4176/?evaluation`. Choose an interactive or written session, an assessment order and an exposure status. The browser keeps the study start, optional self-reported readiness, completion, draft and submitted responses, stage-specific help and answer exposure, effort, enjoyment, specific friction and willingness to continue. The follow-up opens 168 hours after immediate submission. Each session supports JSON export and explicit local deletion. The evaluation follows the field card boundary in both formats. The ordinary practice invitation and its answer stay outside the study. [Protocol, moderator script and scoring](theory-evaluation.md)

### Desktop and mobile review

These are inspection findings and hypotheses for observation.

| Area | Finding and decision |
| --- | --- |
| Opening and hierarchy | Two passengers and one seat pose a concrete question immediately. Repeated studio and episode labels contribute less once the reader reaches SQL. Keep the opening setting and observe whether participants can name the conflict before stepping. |
| Mechanism and continuity | A fixed seat row and receipt labels make the comparison legible on desktop. The motion shows direction but is easy to miss. The current statement, receipt and owner carry the full meaning at reduced motion. A large static ticket under those values on narrow layouts shifts the experience toward a conventional page with a diagram. It delayed the next action. The final-frame continuation now sits with the trace controls, before that map. |
| Pace and cognitive effort | Hand control and a named stop after both reads let learners slow down. The same five labels are useful on replay. Future lessons should avoid repeating identical steps unless the comparison changes a meaningful model input. Observe whether the two similar reads are distinct to learners. |
| Wrong predictions | Correctness alone leaves a learner guessing which assumption failed. Feedback now points to the seat-ID-only predicate and the overwrite before inviting them to inspect the receipts. |
| Resume and stopping | The scene and frame resume locally. The field card is a natural stop. In an evaluation, the transition from that card ends learning and opens unaided questions. In ordinary learning it leads to the optional recall practice. Intention to continue and actual voluntary choice are different outcomes. |

### Verification and cost

- 109 automated tests passed with zero failures or skips against a disposable MongoDB replica. The two new unit tests pin prompt order, disjoint immediate and delayed transfers, and the exact 168-hour boundary. The existing snapshot and rollback checks ran.
- The existing theory workflow passed desktop and mobile. The synthetic study completed in Chrome at 1360 px and 320 px with reduced motion on the narrower viewport. It exercised both formats, answer withholding, prompt replay, refresh recovery, the delayed unlock, download contents and deletion. axe reported zero violations on the inspected study screens. Content validation, lint, TypeScript, the production workspace build and the isolated theory build passed. All nine workspace asset hashes matched 4A.
- Five cold runs per build under the Phase 4A desktop profile measured 468.9 → 468.6 ms to ready, 32.2 → 32.9 ms to open the trace and 33.2 → 33.3 ms to step. Median p95 frame gap was 16.7 ms for both. The standard theory preview adds 0.93 kB gzip from 68.58 to 69.51 kB using rounded Vite results. Evaluation adds 5.12 kB JS and 0.55 kB CSS gzip on demand. The workspace bundle has zero added bytes.
- Run `node tests/theory-evaluation-browser.mjs` after the theory build. `DSA_AXE_PATH` enables automated accessibility checks. `THEORY_BASELINE_DIR` lets the existing theory browser test benchmark a saved prior build.

Technology verification uses synthetic responses only. Confirm perceived enjoyment, independent understanding and recall with consenting learners. The publication and accessibility gates from 4A still apply.

### Phase 4C selection

| Candidate | What it tests | Scope pressure |
| --- | --- | --- |
| Deadlock | Two actors and a wait-for cycle fit a deterministic trace. | Too close to the first episode’s concurrency shape to exercise broader scene composition. |
| JVM memory and garbage collection | An object graph requires marks and reachability. | Scheduler and collector details can blur the specification boundary. Familiar Core Java content already covers foundations. |
| Database indexing | An index traversal introduces navigation through a tree and explicit costs. | Real page layout, selectivity and planner behavior need a narrow, qualified model and careful fixture verification. |
| DNS and HTTP request lifecycle | One request moves between named components, across two different operation sequences. Warm and cold DNS paths expose why a stage can disappear. | Keep name lookup and request routing distinct. Pin the HTTP and security assumptions. Exclude actual network integrations from the local model. |

**Provisional selection.** One DNS-and-HTTP episode that follows a customer’s first request to an example service and compares cold resolution with a valid cached answer. Use original scenarios and verify the simplified state model with primary specifications at implementation time. The Phase 4A HTTP retry-after-commit idea remains a Backend or Distributed Systems follow-up. [Curriculum architecture](theory-learning-architecture.md#curriculum-graph)

**Work that can proceed.** Draft a concise storyboard, fixture with both paths, concept prerequisites and falsifiable outcome. Reuse the chapter navigation, player controls, prediction component, captions, plain-text state descriptions and field card after showing that both episodes use them. Keep the coach map, SQL rendering and booking receipts specific to the existing episode.

**Decisions that need learner evidence.** Tune scene length, narration, checkpoint frequency and the stop point after reviewing observed confusion and seven-day recall. The learner results determine which comprehension issue to address first and whether further rollout is warranted.

**Acceptance.** Reproduce cold and cache-hit paths deterministically. Show what was resolved and how the HTTP exchange proceeds, with simplified assumptions and explicit error boundaries. Include one prediction and a fresh transfer prompt outside the model’s exact example. Verify seek, play, resume, reduced motion, desktop/mobile, content fixtures and a measured ≤15 kB gzip incremental payload over the shared shell. Both episodes must remain individually accessible and reproducible. Keep all work isolated and local.

This selection led to the episode shipped below.

## 4C · The Journey of a Click

Run `npm run theory:dev` and open `http://127.0.0.1:4176/?episode=journey`. The header switches between the two episodes. Follow a cold lookup, compare an OS cache hit, or stop on an authoritative NXDOMAIN. Successful runs continue through TCP, TLS, HTTP and rendered output. An optional five-question exercise includes an unfamiliar certificate mismatch and an English interview explanation. [Storyboard and primary references](the-journey-of-a-click.md)

Both episodes share transport buttons, seek markers, bounded playback, pause in a hidden tab, and the existing prediction component. The booking simulator and networking model keep independent stable identities and visualization logic. Networking frame captions, active-component labels and the ordered message list carry the same information as the moving markers. The mobile controls sit above the changing diagram and message list so a learner can step repeatedly in one place. The app follows the device’s reduced-motion setting. Bookmarks are local and the recall draft survives refresh in the same tab. An offline loaded episode keeps running, while a cold offline start still requires cached assets.

| Desktop | Mobile |
| --- | --- |
| [Opening](images/phase-4c/opening-desktop.png) · [Root referral](images/phase-4c/cold-root-desktop.png) · [TLS flights](images/phase-4c/tls-desktop.png) | [Opening](images/phase-4c/opening-mobile.png) · [Cache hit](images/phase-4c/cache-mobile.png) · [TLS flights](images/phase-4c/tls-mobile.png) · [NXDOMAIN](images/phase-4c/nxdomain-mobile.png) |

The verified paths are scripted examples for HTTPS over TCP, with a separate explanation of QUIC, reused connections, HTTP caches and TLS resumption. The scene plays back deterministic messages generated locally. It illustrates neither timings nor a bit-level packet trace. Real engagement, interview quality and seven-day recall are pending. Use the formative sessions to decide how long each scene should hold, which cue learners miss, where the two checkpoints belong and whether narration would help. Physical-device and screen-reader tasks remain open. Phase 3D.3, calibration, the DSA interview simulator and optional local C++ execution remain tracked in the DSA backlog.

### Browser and performance evidence

- 113 automated tests passed with zero failures or skips against a disposable MongoDB replica. Existing exact restore and rollback checks ran. Four new deterministic fixtures cover the cold sequence and referrals, cache-hit equivalence from TCP onward, NXDOMAIN termination, and bookmark and prompt replay.
- The development URL rendered and ran the first frame. Chrome passed the built networking workflow at 1360 and touch-emulated 390 CSS px. The recall view also fit at 320 px. Both paths covered keyboard entry, prediction reveal, scenario switching, playback, reverse step, offline interaction, resume and recall draft recovery. The mobile run checked that packet animation is absent at reduced motion. axe reported zero violations on inspected screens. Last Ticket and both 4B evaluation formats passed their desktop and mobile checks, including the synthetic seven-day follow-up.
- The theory entry grew by 0.34 kB gzip, from 69.51 to 69.85 kB using Vite's rounded output. Journey's separate JavaScript and CSS add 8.59 kB gzip on demand. The workspace production build had the same nine asset SHA-256 hashes as the previous verified baseline.
- Five cold desktop contexts per build used cache disabled, 2× CPU slowdown, 50 ms network latency and 256 KiB/s bandwidth. On the existing Last Ticket path, Phase 4B → 4C medians were 458.2 → 468.6 ms to ready, 29.4 → 33.5 ms to open the trace, and 33.3 → 33.3 ms to step. Its median p95 frame gap stayed at 16.8 ms. The new episode measured 766.9 ms to ready including its lazy assets, 33.3 ms to open the trace and 33.6 ms to step. Ready and interaction timings use two browser animation frames after rendering. These are local lab samples.
- Content validation, lint, TypeScript and the workspace and studio production builds passed. Run `node tests/theory-network-browser.mjs` after the studio build. Optional `DSA_AXE_PATH` enables the axe scans. Set `THEORY_SCREENSHOTS` for a capture directory.

### 4D · Authenticated discovery and progress recovery

1. Add one opt-in workspace entry and a lazy two-episode catalog. Both authored episodes stay available at their existing local URLs. Preserve the study’s format assignment, exposure boundaries and 168-hour follow-up.
2. Record the explicit **Resume from here** bookmark for a signed-in workspace through the existing authenticated and version-aware persistence pattern. Key it to the episode version and validate its scenario and frame. Inspect the existing learning contract before adding a small durable record. Route opaque workspace scopes into local drafts. A new playback session and a saved attempt are different actions.
3. Provide accessible recovery across refresh and a second browser context. Make writes idempotent, prevent stale overwrites and verify auth, conflict, session expiry and sanitized invalid inputs. Keep progress separate from DSA state and evidence. Any proposed durable recall receives its own explicit consent and assessment design after the learner gate.
4. Extend v5 compatibility coverage only where the new durable shape requires it. Rehearse exact backup/restore with both episode versions alongside the existing DSA, Java, interviews, notes, preferences and evidence. Keep pre-4D backups readable and document any older-reader loss boundary explicitly.
5. Gate authenticated rollout on the existing screen-reader and physical-device tasks. Verify desktop/mobile against both episodes, no extra workspace loading until requested, and per-episode payload within 15 kB gzip over the shared shell. Budget 2–4 engineering days, subject to the recovery contract.

**Bounded Codex prompt.** “Implement Phase 4D as an opt-in two-episode catalog with authenticated, versioned resume. Preserve the local 4B evaluation and all workspace data. Reuse current workspace auth, draft scopes and recovery patterns. Verify isolation, conflicts, expired sessions, cross-device resume and any backup extension on disposable storage. Measure workspace entry and lazy assets. Keep learner-evidence and narration decisions behind the existing gates. Work locally.”

## 4D · Authenticated Theory Studio

The signed-in workspace has an opt-in Theory Studio catalog. Its two illustrated covers lead to the existing deterministic players. Subject filters, prerequisites, related concepts, written Java links, explicit completion and a Continue Learning card help the learner choose a session. The catalog uses the existing light and dark theme. The player is lazy-loaded separately and retains its own scoped scene colors. Use the local workspace hash `#theory` or its sidebar. [Progress and backup contract](theory-progress-recovery.md)

[Desktop light catalog](images/phase-4d/catalog-desktop.png) · [Desktop Last Ticket practice](images/phase-4d/ticket-desktop.png) · [Mobile dark catalog](images/phase-4d/catalog-mobile-dark.png) · [Mobile networking trace](images/phase-4d/network-mobile-dark.png)

Existing Java and DSA evidence, notes, preferences, interviews, local episode bookmarks and evaluation research retain their own workflows. Phase 3D.3, confidence calibration, DSA interview simulation and optional local C++ execution remain in the [DSA backlog](dsa-intelligence-backlog.md).

### Verification and performance

- All 114 automated tests passed with zero failures or skips on a disposable MongoDB replica. This includes signed-session authorization, previous-session cookies on isolated cold starts, separate database bindings, duplicate writes, stale revisions, invalid editions, rollback on a late theory-table failure, legacy v4 and v5 reads, and exact restoration of both theory records below, at and above the 3.8 MB browser limit.
- Integrated Chrome tests at 1360 px in light mode and touch-emulated 390 px in dark mode covered lazy loading, keyboard selection, cross-browser resume, reduced motion, stale comparison, bookmark reset, a lost response, offline draft and session-expiry recovery. axe reported zero violations in the captured catalog and player regions. Existing workspace, DSA pilot, ten Core Java lessons, both Java interviews and standalone 4A–4C browser tests passed. The 4B test checked both formats and the exact seven-day unlock.
- Content validation, lint, TypeScript and both builds passed. On gzip level 9 the workspace login entry changed from 67,823 to 67,824 bytes and authenticated workspace JS from 49,971 to 50,263 bytes. The catalog JS and CSS total 5,644 bytes. Shared studio and prediction assets total 3,867 bytes. Ticket adds 5,292 bytes and Journey adds 8,868 bytes with its CSS, on demand. Standalone entry JS/CSS/HTML changed from 69.85 to 70.53 kB gzip using rounded Vite figures. Standalone Journey changed from 8.59 to 8.82 kB gzip and evaluation remained 5.67 kB.
- Five fresh Chrome contexts per build used 2× CPU throttling, 50 ms latency and 256 KiB/s bandwidth. Median sign-in navigation to Study overview was 2,905 ms in 4C and 2,892 ms in 4D. New median catalog opening was 429 ms, catalog to Journey ready 366 ms and save to confirmed feedback 124 ms including a 61 ms PUT on the temporary API. The 4C standalone Journey ready time was 767 ms. In 4D it was 770 ms on the same fixture profile. There was no 4C authenticated episode or save for a direct comparison. These are local timings and exclude deployment latency.
- Human learner outcomes, real-device accessibility and field performance are pending. Public rollout remains gated on those accessibility checks. Demo progress expires on server restart. Durable resume assumes the same authenticated workspace. Devices that lose browser storage can still recover confirmed server revisions.

### 4E · Optional narration and scene transitions

**Scope.** One optional track for one selected episode. Keep the English technical terms from the captions. Author short English and Hinglish candidate scripts tied to stable scene IDs. Use an opt-in recording or local speech only after confirming the narration actually helps users follow the trace. Provide captions, a readable transcript, play/pause, seek and 0.75–1.5× playback. Preserve pause at predictions, explicit replay and the reduced-motion equivalent. A transition should clarify causal order, such as a request leaving one actor and its answer reaching the next. Keep the existing static text for every visual state.

| Option | Practical use and constraint |
| --- | --- |
| Browser speech synthesis | Try available on-device voices only. Verify pronunciation and local availability on the chosen devices. Voice quality, event timing and offline use depend on the installed voices. Use scene boundaries as sync points. [MDN localService](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService) |
| Local/offline speech generation | Let an author compare English and Hinglish voices locally with the real terms. Verify the model and redistribution permissions before bundling output. A recorded asset reduces device variability. Preserve a silent path when voices or assets are unavailable. |
| Human or pre-generated audio | A reviewed recording and WebVTT provide reproducible timings. Use optional on-demand assets. At 48 kb/s, three minutes cost about 1.08 MB per language before captions, and two versions cost about 2.16 MB for one episode. Publish only the pilot track. [WebVTT](https://developer.mozilla.org/en-US/docs/Web/API/WebVTT_API) · [Playback speed](https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/playbackRate) |

Proceed with cue inventory, transcript drafts and an offline voice comparison. Wait for observed confusion and learner preference before choosing which episode, language, voice and scene transitions to publish. Use seven-day follow-up before claiming the presentation changes retention. Remaining gates include physical-device and screen-reader sessions and timing verification on the actual target devices.

**Acceptance.** Silent playback, captions, transcript, keyboard controls and reduced-motion mode each remain usable. It is possible to pause, seek, change rate, hide the tab and resume without unsolicited narration. Missing audio falls back to the scene text. Show measured cue sync within 250 ms for recorded playback on the tested devices, no media requests before opt-in and a measured byte budget. Review English terms and Hinglish pronunciation with a bilingual reviewer. Keep workspace progress and backups independent of audio settings.

**Next Codex prompt.** “Prepare Phase 4E with one episode’s versioned cue inventory, English and Hinglish drafts, and an offline voice comparison. Review learner observations before selecting a track. If evidence supports the pilot, ship optional synchronized captions and audio with pause, seek, speed, transcript and silent fallback. Measure asset size and sync. Keep the existing learning and recovery paths intact and work locally.”

## 4E · Local narration pilot

The Phase 4D live-demo retry passed before changing the player. The local demo reported temporary demo mode, signed in, opened Theory Studio and loaded both lazy episode players. The retry used the demo API’s loopback-served build on port 62551. [4D contract](theory-progress-recovery.md)

Open `http://127.0.0.1:4176/?episode=journey` for the standalone preview. Open Narration and captions, choose English or Hinglish, then play the current scene. Close the panel to compare silent playback. Each voice uses the installed browser speech engine. Only loopback origins offer the audio pilot. The visual trace remains available under the existing workspace and local evaluation flows. [Scripts, voice options and cost model](theory-narration.md)

[English captions on desktop](images/phase-4e/english-desktop.png) · [Hinglish captions on mobile](images/phase-4e/hinglish-mobile.png) · [Signed-in light theme at the TCP checkpoint](images/phase-4e/light-tcp-desktop.png)

- The opening cues establish the mystery, the network diagram highlights participants and the light workspace theme carries through the episode. Narration pauses visual autoplay, follows explicit scene changes and stops independently of the main timeline. The visual player pauses before the DNS and TCP predictions. The narration and transcript omit answer explanations at those checkpoints and omit recall answers.
- 116 automated tests passed with zero failures and skips against a disposable MongoDB replica, including the existing theory recovery and backup rehearsal. Two new fixture tests cover the bilingual cue inventory and neutral checkpoint and recall behavior. Content validation, lint, TypeScript and both production builds passed.
- Chrome fixtures verified play, pause, resume, speed and language changes, rapid stepping, stale callbacks, missing voices, speech errors, missing lazy module, silent fallback, transcript and recall withholding, and refresh without autoplay. Final browser regressions passed the standalone booking and networking episodes, both seven-day evaluation formats, and authenticated sign-out, session-expiry and progress recovery. Desktop and emulated mobile used the same caption contract. Packet motion remained absent under reduced motion. axe reported zero violations on the inspected integrated light-theme networking scene. Native Chrome on the Mac started local speech for both languages. One sample per language measured 14.6 ms and 15.6 ms respectively from the speech request to the reported start. Caption DOM changes followed by 0.6 ms and 0.3 ms respectively. These are browser event measurements, with actual acoustic onset and listening quality pending.
- The standalone Journey chunk grew from 8.82 to 9.78 kB gzip using rounded Vite results. Narration adds 4.14 kB gzip on demand and zero packaged media bytes. The login and eager workspace JS retained their rounded sizes of 67.94 and 50.44 kB gzip. Five matched throttled desktop runs at 2× CPU slowdown, 50 ms latency and 256 KiB/s measured a silent Journey ready median of 774.2 ms in 4D and 769.2 ms in the final build. Opening the trace took 33.3 → 33.7 ms, and stepping took 33.4 → 33.3 ms. [Measured sample-media size](theory-narration.md#costs-voice-review-and-scale)

### 4F · Visual recall and evidence

1. Start with one Journey recall pack. Include one visual card and one incomplete route diagram that the learner reconstructs with accessible ordering controls. Use an unfamiliar scenario to test transfer. Keep keys stable by episode and exercise edition. Separate a hint, answer exposure, first unaided response and guided practice.
2. Reuse an explicit saved action and the same authenticated, revision-aware and backup patterns if new durable evidence is necessary. Keep immediate reconstruction, delayed review, ungraded explanations and manual rubric feedback distinct. A 60–90 second English interview explanation can use a three-point reviewer rubric. Preserve the original practice and evaluation data.
3. Add one voluntary follow-up and a transparent recommendation based on missing or recent objective evidence. Avoid new schedules based on opens or narration. Record unknown evidence separately from misses. Gate held-out credit on exposure across compatible editions.
4. Verify keyboard and reduced-motion use, answer withholding, retry and concurrent write behavior, cross-device review, legacy restores and exact recovery. Report results from real learners separately. Keep Phase 3D.3, confidence calibration, DSA interviewing and optional local C++ execution on their own backlog.

**Next Codex prompt.** “Implement one Phase 4F Journey recall pack with a keyboard-accessible diagram reconstruction, a concise English interview prompt and one voluntary spaced follow-up. Version the exercises and record answer exposure explicitly. Reuse authenticated recovery and backup contracts, keep ungraded prose and objective checks distinct, and explain each recommendation. Verify deterministic scoring, conflict handling, recovery and device accessibility locally. Keep broader curriculum expansion and DSA evidence out of this batch.”

## 4F · Visual memory and independent recall

The Journey of a Click now has a private revision pack. Start with a blank protocol diagram, take an optional hint or switch to supplied labels. After submission, the map marks each correct connection and puts the correction beside any misplaced label. The English interview prompt has an optional seven-item self-review. A new gateway upload case tests transfer. One voluntary three-day follow-up can be postponed or skipped. The catalog explains the next activity using the recorded attempt and due date. [Contract, rubric and transfer scenario](theory-progress-recovery.md#visual-recall-edition-1)

[Desktop diagram](images/phase-4f/diagram-desktop.png) · [Mobile correction](images/phase-4f/diagram-mobile.png) · [Transfer feedback](images/phase-4f/transfer-desktop.png)

### Local acceptance evidence

| Gate | Result |
| --- | --- |
| Data and scoring | 121 automated tests passed, zero failed or skipped, using a disposable MongoDB 8.2.6 replica. Four new domain/backup tests and one API test cover position scoring, supplied choices, hint history, explicit exposure before submission, unknown editions, rubric-only feedback, competing operations, late retries and unauthenticated reads/writes. Fixed-time fixtures checked the millisecond before eligibility and the due instant. |
| Recovery | The expanded v5 rehearsal restored the original workspace, all 22 Java lessons, both interview curricula, DSA records, and complete visual evidence including a delayed draft at 3,799,999, 3,800,000 and 8,000,000 bytes. The forced late insert failure rolled back. Old unmarked visual-free files remain readable. A browser write with a lost receipt reused the original operation UUID. |
| Browser | Chrome at 1360×900 light and 390×844 dark with reduced motion exercised keyboard reconstruction, touch selection, per-stage correction, first submission, explicit saving, offline retry after session expiry, cross-device drafts, stale comparison, checked rubric after refresh, replay, postponement and skip. Two browser contexts also resumed a due fixture and submitted the delayed answer. The recorded first transfer survived a wrong practice replay and refresh. axe reported zero violations in the inspected revision regions. A low-contrast checkpoint playback control exposed by the regression was corrected. |
| Existing learning | Authenticated episode recovery and standalone Last Ticket, Journey and 4B formative-evaluation scripts passed. The two-language narration controls, missing-voice fallback, native local speech start and reduced-motion silent player passed. Session, restore, DSA, Java and interview regression coverage ran in the automated suite. |
| Build | Content validation, lint, TypeScript, main production build and standalone studio production build passed. The transfer reference paragraph was absent from both browser builds. References, objective comparisons and replay evaluation are served from authenticated server code. |

The local demo uses temporary memory. Use `npm run dev:demo`, open the printed local URL with `/#theory/recall/diagram`, and choose **Open Demo Workspace**. The browser tests use the production frontend build and isolated workspace sessions. The simulated date proves eligibility and resumption only. Human recall, knowledge transfer, long-term retention, bilingual voice naturalness, physical-device and screen-reader use still require observation.

### Measured overhead

Five matched desktop Chromium runs used the same test workspace environment, a cold browser cache, 2× CPU slowdown, 50 ms network latency and 256 KiB/s. Times below are medians. They are local samples, not hosted latency estimates.

| Measurement | 4E | 4F |
| --- | ---: | ---: |
| Login to overview, including navigation and form automation | 2,877.1 ms | 2,888.6 ms |
| Open catalog | 426.4 ms | 426.6 ms |
| Open Journey from catalog | 333.0 ms | 333.0 ms |
| Episode save to confirmed UI | 123.9 ms | 124.0 ms |
| Episode save request | 61.7 ms | 60.9 ms |
| Open revision from catalog | — | 427.4 ms |
| Save diagram draft to confirmed UI / request only | — | 99.3 / 61.4 ms |

Gzip level 9 measured login JS at 67,823 → 67,822 bytes, eager workspace JS at 50,259 → 50,317 bytes, and opt-in catalog JS at 4,459 → 5,240 bytes. Revision adds 4,264 JS bytes and 1,028 CSS bytes when opened. A first blank four-slot draft added 179 bytes to the serialized episode record. User text increases this size up to the validated limits. Changes use the existing compare-and-swap and only request protected feedback when help or a reference is unlocked.

### 4G · One episode and one evidence-based suggestion

**Next batch.** Build **Why is this object still reachable?** as one JVM memory episode. Pair it with one optional Theory Studio recommendation derived from current evidence. Use the existing root/object diagram, scene timeline pattern, silent fallback and narration cue interface where appropriate. Introduce only the domain-specific graph and its transitions. Draw from the existing written JVM lesson. Label graph reachability as a conceptual model. Distinguish reachability from resource ownership and leave GC timing unspecified.

| Priority | Candidate and reuse decision |
| --- | --- |
| 1 | JVM memory architecture fits a rooted object graph. A disappearing local reference and a retained cache entry make a small, testable episode. |
| 2 | Garbage collection can reuse the graph and cue sequence. Include only eligibility in the first episode. A collector-specific episode needs its own implementation assumptions. |
| 3 | Database indexing can reuse route highlights for B-tree descent. Validate a small path model separately from a database optimizer or measured latency. |
| 4 | Deadlock can reuse the ticket scene and stepping controls. Add a separately validated wait-for graph and a fixed two-transaction interleaving. |
| 5 | Spring dependency injection can reuse graph highlights for constructor dependencies. It needs a version-pinned executable context fixture. |
| 6 | Spring Boot request lifecycle fits a request timeline and separate failure paths. It depends on a pinned web configuration and earlier DI foundations. |

**Acceptance.** Ship a single JVM graph with two independently checked root sets, one prediction and one accessible recall prompt. Test a retained alias and the removal of the final path. With existing Journey evidence, recommend finishing a draft, returning to a due attempt, or revisiting a specific missed relationship. Show the reason and identify insufficient evidence when no comparable response exists. Validate ordering and ties using fixed fixtures. No activity may silently change a learner's schedule. Reuse the edition, withholding and recovery rules, verify desktop/mobile and exact backup restoration, and measure the lazy asset cost. Keep additional episodes and optional runtime tutoring deferred. Phase 3D.3 extension feasibility, confidence calibration, DSA interview simulation and optional local C++ execution remain independently tracked. [DSA backlog](dsa-intelligence-backlog.md)

**Next Codex prompt**

> Implement Phase 4G locally. Ship one “Why is this object still reachable?” JVM memory episode and one deterministic Theory Studio recommendation using existing evidence. Follow the acceptance criteria in the Phase 4 ledger. Reuse the scene, accessibility, exposure and backup contracts. Verify rooted-graph fixtures, missing versus incorrect evidence, recovery, browser workflows and lazy-loading costs. Keep other episodes, runtime AI and DSA scheduling outside this batch.

## 4G · JVM reachability and theory recommendations

**Delivered locally.** Open `/#theory/jvm` in the authenticated workspace, `/#theory/recall/jvm/diagram` for practice, or `/?episode=jvm` on the standalone studio. The episode follows a completed export whose diagnostic registry retains its buffer. Switch ownership at the same instruction, inspect J1 or B1, follow a selected root, predict the effect of returning, then remove the last path. English and Hinglish cues follow the same scene as the code and graph. [Storyboard, sources and scripts](theory-jvm-reachability.md) · [Desktop](images/phase-4g/service-retains-desktop.png) · [Mobile](images/phase-4g/unreachable-cycle-mobile.png)

**Personalization.** One optional, dismissible catalog suggestion uses confirmed evidence. It can resume a draft or episode, offer a due opt-in follow-up, identify a fixed relationship to revisit, offer an unexposed transfer or suggest a related episode. A newer delayed diagram can supersede an earlier miss on the same relationship. The original attempt remains intact. No score is assigned to English prose or viewing time. [Rule order, tie-breaking and limitations](theory-recommendations.md)

| Local acceptance gate | Evidence |
| --- | --- |
| Object graph and scripts | Two root sets × eight snapshots. Both TypeScript and Corretto 21.0.13.1 returned 0, 1, 1, 2, 2, 2, 2, 0 objects for the registry case and 0, 1, 1, 2, 2, 2, 0, 0 for the request-only case. Individual root-path and reverse replay checks passed. |
| Recall and transfer | Four short checks, one English explanation with seven optional self-review items, and a cancelled-callback transfer with two objective checks and ungraded reasoning. API tests verified withholding, rejection of client-supplied grades and owner selectors, immutable first responses, concurrency and replay. The transfer reference paragraph was absent from both browser builds. |
| Data and recovery | 129 automated tests passed, zero failed or skipped, on a disposable MongoDB 8.2.6 replica. The version 5 rehearsal included three theory episodes, JVM transfer, Journey delayed draft, DSA, 22 Java lessons and both interview curricula. The 3,799,999, 3,800,000 and 8,000,000 byte snapshots, older-format compatibility, exact restore and forced transactional rollback passed. The existing episode validator makes older releases reject the new episode identity. No format or mandatory environment-variable change. |
| Failure found and fixed | Reordered JSON keys could make a retry conflict. New operations use the existing canonical backup checksum algorithm. Legacy operations also recognize the original serialization. New Mongo writes explicitly retain empty prediction and recall maps. The reader supplies empty maps for absent legacy fields, without a startup migration. |
| Browser | Desktop 1360×900 and emulated 390×844 touch/reduced motion passed. Keyboard creation, forward/back stepping, prediction withholding, root tracing, both graph states, Hinglish transcript, cross-device bookmarks and drafts, stale writes, session expiry and retry, first transfer and replay, English interview response, self-review entry and suggestion dismissal passed. axe found zero violations in the inspected desktop episode and mobile graph regions. |
| Regression gates | Existing Last Ticket and Journey mobile/desktop, local narration including native English and Hinglish starts, silent fallback and 4B synthetic seven-day evaluation passed. The shared authenticated 4D/4F browser and restore routines passed. Content validation, lint, TypeScript and both production builds passed. |

### Local performance

Five Chromium runs used the 4F benchmark settings of a cold browser cache, 2× CPU slowdown, 50 ms latency and 256 KiB/s. Episode opens are timed from the ready catalog to two animation frames after its UI appears. The new JVM open follows a Journey visit, so the common timeline and styles can already be cached. Figures describe the local test build.

| Median | 4F | 4G |
| --- | ---: | ---: |
| Login to overview, including form automation | 2,888.6 ms | 2,887.3 ms |
| Catalog with existing data read | 426.6 ms | 428.3 ms |
| Open Journey | 333.0 ms | 366.0 ms |
| Save Journey bookmark to confirmed UI | 124.0 ms | 123.8 ms |
| Open networking revision | 427.4 ms | 426.1 ms |
| Open JVM episode / create first object | — | 353.3 / 65.7 ms |

Gzip level 9 gave 67,822 → 67,823 bytes for login JS, 50,317 → 50,314 for eager workspace JS, and 6,424 → 6,917 for the optional catalog JS plus CSS. The JVM episode adds 5,162 bytes of dedicated JS and 1,121 bytes of CSS on demand. The shared narrator adds about 2.16 kB gzip JS plus CSS when requested by the JVM episode. Journey entry was 33 ms slower in this sample. The sample does not establish the cause or production latency. The old networking selector and new three-record recommendation routine took 0.104 and 0.985 μs per call respectively (median of warmed batches; p95 batch averages 0.149 and 1.223 μs). Recommendation computation runs inside the existing authenticated read. [Reproducible ranking benchmark](../scripts/benchmark-theory-recommendations.ts)

### Next acceptance gate

Phase 4H begins with **Database indexing: Why did the database visit these pages?** Build one original, fixed two-level **B+ tree** and a linked-leaf range scan. Verify exact key results against a sorted-array oracle and touched page IDs against hand-reviewed fixtures for hit, gap, boundary and range cases. Show assumptions about page capacity and ordering. Separate logical page visits from actual disk I/O, cache behavior and optimizer choices. Ship one prediction, one independent recall and one unfamiliar case through the existing authentication, withholding, recovery and backup flows. Verify keyboard/mobile and measure the lazy payload. Then have Astra independently challenge the fixtures and technical claims. Transactions and isolation follow as the second episode of this bounded database pack. [Prioritized batches, authoring workflow and effort estimates](theory-learning-architecture.md#phase-4g-episode-authoring)

**Next Codex prompt**

> Implement the first Phase 4H database episode locally using Sol High. Teach a B+ tree point lookup and linked-leaf range scan with a two-level fixture, exact page visits, an independent sorted-key oracle, and a counterexample to assuming every page visit is disk I/O. Reuse Theory Studio prediction, protected transfer, narration and backup. Verify the four ledger cases, stale writes, restore, keyboard/mobile and the lazy payload. Prepare the fixture and evidence for an independent Astra audit before starting transaction isolation.

Educational gates remain open for real learner understanding, naturalness of the two voices, physical-device accessibility, human screen-reader sessions and delayed retention. Dismissal is local to the catalog visit. The pilot uses bounded fixed-answer checks and one private workspace per database. Phase 3D.3, DSA confidence calibration, interview simulation and optional local C++ execution remain on the independent DSA backlog.

## 4H.1 · Finding One in a Million

In the authenticated catalog, the fourth episode follows an order number through a full table scan, an exact B+ tree lookup and a linked-leaf range. The same SQL stays visible as pages open. Learners can switch among nine scenarios, inspect row locators, reverse the trace, predict a child or sibling, and compare logical visits with key inspections under a cache assumption. The protected recall pack has a reconstruction, an English interview rubric and a dispatch export case. The catalog can offer the episode as related study after The Last Ticket. [Storyboard, bilingual scripts, fixtures and audit commands](theory-indexing.md) · [Desktop](images/phase-4h1/linked-range-desktop.png) · [Mobile](images/phase-4h1/cached-leaf-mobile.png)

| Local acceptance | Result |
| --- | --- |
| Deterministic traces | All nine page trails and result sets matched the fixtures. The separate table oracle matched both plans. The sweep checked 89 point keys and 900 range configurations. Invariants covered leaf ordering, links, separators and row locators. |
| Regression and recovery | 141 automated tests passed with zero failures or skips on MongoDB 8.2.6. Restore verified four theory records alongside existing DSA, all 22 Java lessons and both interview curricula at 3,799,999, 3,800,000 and 8,000,000 bytes. The forced late-insert fault rolled back. Legacy compatibility, duplicate writes, invalid editions and unauthenticated feedback/write rejection passed. |
| Browser | Chrome desktop 1360×900 and emulated mobile 390×844 passed keyboard launch, autoplay pause, forward/reverse navigation, both prediction gates, scenario switching, cache labels, bookmark reload, cross-device draft, stale comparison, expiry/retry, assisted reconstruction, independent transfer and replay. axe reported zero violations in the inspected episode/page-map regions. Both handoff routes opened. |
| Prior workflows and builds | Existing ticket, networking, JVM, visual recall, authenticated recovery, narration and 4B synthetic evaluation workflows passed. The indexing browser verified its Hinglish transcript and silent play. The shared narrator fixtures and native voice callbacks ran through Journey. Content validation, lint, TypeScript and both production builds passed. The protected dispatch reference paragraph was absent from the two browser asset directories. |

The first point trace inspected another entry after a match. It now stops at equality. The restore assertion sorts expected episodes by ID before comparing records. The browser rehearsal verifies the saved frame from the write receipt and reloads a fresh workspace snapshot before exercising expiry. Stale updates have their own explicit conflict check.

### Performance

Five Chromium runs used the same settings as 4G, with a cold browser cache at the start of each run, 2× CPU slowdown, 50 ms latency and 256 KiB/s. The indexing run followed the other theory visits in each browser context. Common assets may already have been loaded. These values are local browser measurements.

| Median | Phase 4G | Phase 4H.1 |
| --- | ---: | ---: |
| Login to overview including form automation | 2,887.3 ms | 2,885.7 ms |
| Catalog entry | 428.3 ms | 421.7 ms |
| Journey entry | 366.0 ms | 365.7 ms |
| JVM entry | 353.3 ms | 338.7 ms |
| Indexing episode entry | — | 358.8 ms |
| First table-page step | — | 66.0 ms |

The dedicated indexing chunk adds 5,444 bytes of JS and 1,334 bytes of CSS at gzip level 9. Login JS changed 67,823 → 67,825 bytes and eager workspace JS 50,314 → 50,313 bytes. Optional catalog JS plus CSS rose 6,917 → 7,424 bytes. The lazy revision JS rose 4,970 → 5,636 bytes. The episode shares the opt-in narrator and carries no audio assets. This run does not measure query speed, real disk reads or educational outcomes.

The model omits live planner behavior, storage timings, page splits in motion and collector-style telemetry. Physical-device and human screen-reader accessibility, naturalness of narration, real learner outcomes and delayed retention remain pending. The independent Astra review is the next gate. Follow it with the bounded PostgreSQL isolation episode. Phase 3D.3, confidence calibration, DSA interview simulation and optional local C++ execution remain tracked separately. [Audit prompt](theory-indexing.md#independent-audit-packet) · [Transaction-isolation plan](theory-learning-architecture.md#phase-4h1-indexing-episode)

## 4H.2 · Independent indexing audit

**Technical gate — PASS for the next local database episode. Educational effectiveness awaits learner observation.** The clean 4H.1 baseline reproduced 141 passing tests. The audit corrected a false recall miss for I0, an over-cued dispatch question and recommendation, an incomplete range stopping explanation, omitted sort and visibility qualifications, page-only row locators, and narration that could continue the wrong cue after a prediction. No durable record schema changed. [Severity-ranked findings, reproductions and release evidence](phase-4h2-audit.md)

The final disposable suite passed 144/144 with zero skips. An independent SQL engine checked 2,328 queries against both paths; separate fixtures checked all nine inspection sequences. Desktop and emulated mobile recovery, both narration languages, exact backup restore and late failure rollback passed. Five local Chrome runs measured 363.0 ms to the index, 62.9 ms for the first page step and 128.4 ms to confirm the bookmark. The index episode added 122 gzip bytes versus 4H.1. [Desktop stopping boundary](images/phase-4h2/excluded-bound-desktop.png) · [Mobile row locator](images/phase-4h2/cached-leaf-mobile.png)

**Next implementation — 4H.3, PostgreSQL 17 transaction isolation.** Use two disposable connections and a deterministic reader → writer commit → reader sequence, then contrast Read Committed and Repeatable Read. The supplied audit used the previously reserved 4H.2 number. Physical-device and screen-reader checks, learner retention and voluntary exploration remain open. Phase 3D.3 and the deferred DSA evidence, calibration, interview and local execution work remain separately tracked. [Exact bounded prompt](phase-4h2-audit.md#next-bounded-codex-prompt) · [DSA backlog](dsa-intelligence-backlog.md)

## CareerOS V1 · Hybrid learning pilot

The primary learner reported that the four technically verified episodes did not motivate study. **Phase 4H.3 is paused pending direct approval of the new experience.** The catalog now offers illustrated discovery and the indexing episode has a continuous six-chapter film, a linked simulator, a visual revision sheet and a route into the existing protected interview. Watch and Explore share the existing v5 episode bookmark. The pilot adds no durable record type.

December 12–13 release work centers on the local experience, explicit learner feedback and one bounded correction. The local suite passed 145/145 with a disposable database. All 22 Java lessons, both interview curricula and the separate DSA roadmap remain in scope for regression. [Local demo](http://127.0.0.1:4186/#theory/indexes/watch) · [Screenshots, verification, two-day decision and next prompt](careeros-v1-pilot.md)

### V1 playback follow-up

The learner reviewed the indexing pilot positively and requested adjustable speed. The shared Watch & Learn clock now drives seven speeds, seek, keyboard skips and chapter transitions. Native narration is chapter-aligned and can pause until the next cue after transport changes. Speed is stored per browser and workspace. [Playback behavior and next Core Java pack](careeros-v1-pilot.md#playback-controls)

## Final completion sprint · Batch 01

All four original episodes have Watch and Quick Revision presentations with links to their verified simulations. The two Core Java visual lessons reuse the player and the original Java practice and interview routes. The curriculum manifest tracks 215 objectives, with 44 mapped to reviewed local material and 171 planned. The next sprint batch completes Core Java and OOPs coverage. [Batch 01 routes, authoring and next brief](sprint-batch-01.md)

## Final completion sprint · Batch 02

The visual path covers all 25 Core Java and 15 OOPs objectives. Six previously unmapped OOP concepts are now taught through diagrams, explanations and interview practice. Four narrated walkthroughs pair with runnable Java 21 scenarios. The wider manifest now maps 50 of 215 objectives to reviewed material. [Coverage, local routes and Batch 03 brief](sprint-batch-02.md)

## Final completion sprint · Batch 03

DBMS and SQL covers all 25 objectives and Hibernate covers all 15. Four focused experiments add join provenance, PostgreSQL isolation, Hibernate entity lifecycle and measured SQL request counts. The isolation episode uses the existing authenticated evidence and backup v5 contracts. [Batch 03 verification and next operating systems and networking brief](sprint-batch-03.md)

## Final completion sprint · Batch 04

The OS and networks paths cover all 40 objectives with visual teaching material. Four guided labs cover CPU scheduling, address translation, lock ordering and network diagnosis. The network path reuses Journey traces and protected review, and the lock lab adds a separate protected transfer edition in backup v5. The wider manifest now maps 120 of 215 objectives to reviewed local material. [Verification and Batch 05 brief](sprint-batch-04.md)

## Final completion sprint · Batch 05

Spring Boot covers all 30 objectives with diagrams, engineering examples, Quick Revision and interview practice. Four narrated labs cover request dispatch, rejection, rollback and concurrent retries. Eight Spring fixture tests passed on JDK 21 and disposable PostgreSQL. All 160 application regressions passed, including v5 restoration of the new protected order-service edition. The theory map now has 150 of 215 reviewed objectives. [Local lessons, browser and fixture evidence, and Batch 06 brief](sprint-batch-05.md)

## Final completion sprint · Batch 06

Low-Level Design covers 20 objectives and High-Level Design covers 25. Six narrated labs use verified Java or bounded deterministic models. Two protected design interview editions use the existing recovery and backup v5 contracts. The theory map has 195 of 215 reviewed objectives. [Local lessons, evidence and Batch 07 brief](sprint-batch-06.md)

## Final completion sprint · Batch 07

DevOps and Cloud covers all 20 objectives. The complete Theory Studio map has 215 reviewed visual objectives, 26 Watch and Explore routes, 215 Quick Revision diagrams and 215 interview prompts. A searchable index provides ten subject filters, four learning paths and browser-local continuation. The isolated Git and JDK fixture passed, the existing Spring fixture passed eight tests, and the disposable application regression suite passed 174/174. [Coverage, technical and browser evidence, and Batch 08 acceptance gates](sprint-batch-07.md)

## Final completion sprint · Batch 08

DSA Intelligence is locally verified across 938 catalog occurrences, 23 navigable families, 16 enhanced logging occurrences and ten protected recognition/transfer pairs. Four timed interview cases use the existing interview and v5 recovery contracts. Calibration counts explicit first-pass predictions. Manual URL matching is the approved product path for external practice. Local verification passed 179 application tests and 52 C++17 fixture runs. [Coverage matrix, screenshots, integration decisions and exact Batch 09 prompt](sprint-batch-08.md)

## Final completion sprint · Batch 09

The authenticated study tutor now plans a time-bounded session across DSA, Java, Theory Studio and interviews. It offers evidence-linked reasons, alternatives, scheduled recall, voluntary prerequisites, device-aware continuation, daily summaries and server-confirmed session recovery. A plan completion is learner-reported. Existing assessors retain ownership of grading and mastery. The full local suite passed 198/198 with disposable MongoDB, including marked v5 recovery above the browser limit. The next batch combines Interview Lab discovery, working-professional availability and private career goals. [Implementation, verification, screenshots and Batch 10 acceptance criteria](sprint-batch-09.md)

## Final completion sprint · Batch 10

Interview Lab, Working Professional Planner and Career Mission Control are available in the authenticated local workspace. Career requirements can drive a tutor proposal, confirmed time blocks open the corresponding tutor session, projects open private interview rounds, and completed native assessments can be linked to a mixed mock. Local verification passed 207/207 regression tests with no skips, both production builds, accessibility checks and browser workflows on desktop and emulated mobile. The marked v5 restore rehearsal included a saved draft, private career records and exact native assessment references. The next milestone is Batch 11 cross-product navigation, accessibility and learning-continuity refinement. [Capability inventory, screenshots, performance measurements, limits and Batch 11 acceptance brief](sprint-batch-10.md)

## Final completion sprint · Batch 11

The local workspace now opens with an evidence-based study action, lesson continuation, confirmed blocks and due reviews. Global search connects the curriculum, DSA occurrences and written interview prompts. Two confirmed study windows launch separate tutor sessions. Ten subject cases, direct revision links, a focused interview debrief, readable diagram captions and a locally recorded PostgreSQL comparison support the changes. The disposable regression suite passed 210/210. The next milestone is the independent Batch 12 audit, including physical-device accessibility and an owner-led study session. [Implementation status, screenshots, measurements, limitations and Batch 12 acceptance brief](sprint-batch-11.md)

## Final completion sprint · Batch 12

**Independent release verdict — FAIL, 13 December 2026.** All 210 application regressions and all 215 objective routes passed locally. Normal planner moves changed the original plan time in a successful backup. A confirmed skip blocked the full export, and a stale second device could start the skipped block. The built frontend also contained 215 of 223 written interview references verbatim. The unchanged product browser suite failed its catalog contrast assertion in two runs. MongoDB retained the original events in the disposable rehearsal.

The audit added evidence and documentation only. Batch 13 starts with replay/backup fidelity and protected references, followed by planner concurrency and the remaining security and learner-facing gates. [Independent report, screenshots and exact Batch 13 prompt](sprint-batch-12-audit.md)

## Final completion sprint · Batch 13

**Conditional pass for single-owner local daily use, 13 December 2026.** Immutable planner replay, revision-checked transactional starts, post-skip exports, field-equivalent restores and per-device logout passed on disposable MongoDB. New written rounds distinguish 215 public-stem practices from eight protected cases, with 223 server-delivered rubrics. The original accessibility suite and the controlled Watch transition passed. The original corrective run passed 214/214. After adding the migrated-Mac startup checks, the disposable replica suite passed 218/218 with zero failures or skips. All 215 curriculum routes, 26 narrated lab entries and 517 internal links passed. The temporary demo needs no database configuration. The corrected existing-workspace launcher was verified first against disposable legacy records and then against the original Atlas workspace. Authenticated reads matched all 938 problem IDs and five note IDs, with identical before-and-after learning data. Hosted deployment, human accessibility and owner experience remain separate acceptance gates. [Release decision, evidence, screenshots, operating instructions and focused re-audit](sprint-batch-13-release.md)

## Final completion sprint · Batch 14

**Independent local-use verdict — FAIL, 13 December 2026. Internet release — hold.** A fresh read-only snapshot of the owner's 938 problems, five notes and associated records failed full backup validation. Three historical shapes are incompatible with the current export contract: 14 fourth-set topics, four problem statuses outside the current enum and 24 activities referring to 19 absent problem IDs. No learner records were changed. The earlier conditional pass is superseded for this workspace.

All 220 application tests, 52 C++ fixtures, both frontend production builds, the three disposable restore boundaries, 215 curriculum routes and 26 narrated lab entries passed. A separate two-device rehearsal verified immutable history, stale-start rejection, exact re-export and continued study after restore. The next release gate is lossless recovery for mixed-generation records and exclusion of operator backups from Git and deployment inputs. [Final audit, operating instructions, owner checklist and focused correction prompt](sprint-batch-14-final-audit.md)

## Final completion sprint · Batch 15

**Single-owner local daily use — PASS. Internet release — HOLD.** Before compatibility changes, an independent private BSON snapshot of the original Atlas data was verified by restoring all eleven collections to a disposable database. The corrected application file restored all 1,288 records with exact field values and BSON types. Re-export matched and a second apply added zero. The original data was read only. Fourteen historical topics, four retired confidence flags and 24 events with 19 missing parents are retained. The full disposable regression run passed 222/222. The daily command is `npm run dev:workspace`. [Release record, private recovery procedure and independent verification brief](sprint-batch-15-legacy-compatibility.md)
