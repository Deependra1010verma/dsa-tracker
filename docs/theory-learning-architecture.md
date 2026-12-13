# Immersive theory learning architecture

The local studio teaches one causal model per episode. In *The Last Ticket* a learner can explain why two successful database operations can produce incompatible promises, fix the write, and explain the repair for a different resource. A precise readout and a learner-controlled trace carry the explanation with the sound off. [Product research](theory-learning-research.md)

## What already exists

| Inspected surface | Reuse and boundary |
| --- | --- |
| Java content and UI | StandardLesson has stages, prerequisites, sources, fixtures, seeded exercises and recap. StandardLessonTrace uses PredictionReveal. The preview directly reuses PredictionReveal. Java descriptors and fixture verification remain the written learning path. [Model](../src/api/learning/standardLesson.ts) · [Trace](../src/components/StandardLessonTrace.tsx) |
| Interview and revision | The shared interview lab handles seeded plans, blind prompts, resume and scoring. Versioned lesson attempts distinguish objective, self-assessed and ungraded answers. A saved assessed attempt can anchor delayed review. The prototype’s free response is ungraded. A later authenticated integration should reuse these paths with registered identities and backup verification. [Interview UI](../src/components/InterviewLab.tsx) · [Learning records](../src/api/learning/record.ts) |
| Identity, notes and preferences | The existing app obtains the signed-in workspace and opaque draft scope. Private note drafts, server-confirmed saves and account preferences belong there. Episode playback is a device convenience. Use the existing note search and link selected concise cards with concept and version when integrating. Add any new durable preference only with stale-write protection, migration and restoration. [Authentication boundary](../src/App.tsx) · [Draft scopes](../src/utils/drafts.ts) · [Preference schema](../src/api/studyPreferences.ts) |
| Design and evidence | Existing detail panels use semantic controls, progressive disclosure and focusable feedback. The studio adds a local editorial surface, a named timeline, and an SVG whose state has a text equivalent. DSA mastery has specific evidence and scope. Learning navigation, playback, prediction exposure and self-reports must retain their distinct meanings. [Prediction component](../src/components/PredictionReveal.tsx) · [Evidence contracts](dsa-mastery-and-transfer.md) |

## Episode, state and playback

The implemented entry point has its own loopback Vite server and isolated output directory. A fresh browser context can use it without a login. It has no API client, hosted route, environment-file loader or database connection. The authoring database runs only in tests. The main workspace keeps its existing entry point and written lessons. [Preview config](../scripts/theory-vite.mjs) · [Versioned trace](../src/theory/episode.ts)

The initial scene is a departure board and an original programmatic coach map. Two changing receipts and an owner row then explain the collision. A prediction pauses play after both reads, and the learner may skip it or reveal feedback. The repaired trace changes a single SQL predicate. A field card summarizes the invariant, and an invitation redemption prompt asks for a new application. A replay, seek or return to the field card carries no learning credit.

**Proposed portable descriptor** for the second episode. Keep the tested pure simulation in code. Keep text, sources and links in data. 4A implements one episode with a typed identity, chapters, captions and SQL. Some scene text and composition still live in React.

```ts
type EpisodeSpec = {
  ref: string                    // immutable subject.concept@version
  prerequisites: string[]        // required concepts, cycle checked at build time
  related: string[]              // optional cross-subject links
  objectives: string[]
  sources: { url: string; claim: string }[]
  license: string
  scenes: {
    id: string
    kind: "incident" | "trace" | "field-card" | "recall"
    model?: string               // finite registered renderer, developer reviewed
    fixture?: string             // named test and its assumptions
    cues?: { step: string; en: string; hiLatn?: string; audioCue?: string }[]
    assessment?: { kind: "objective" | "self" | "ungraded"; exercise: string }
  }[]
}
```

A deterministic model maps variant, scenario and step to a snapshot. Previous, next, replay and play select the same snapshots. A timer advances the step only while the learner opts in. It stops at the prediction, final frame, chapter change and hidden tab. Native CSS interpolates only presentation. Screen readers get labeled receipts and the current owner. Reduced motion suppresses interpolation, and direct steps stay usable. The prototype restores the validated episode version, chapter, frame and first actor on this browser origin. The free response survives refresh through tab storage. Another tab can move the shared device bookmark. Reopening offline from a cold start and cross-device resume require additional work. [Player](../src/theory/main.tsx) · [Browser storage lifetime](https://developer.mozilla.org/en-US/docs/Web/API/Window/sessionStorage)

**Database guarantee.** There is one primary-key seat row with a nullable owner. The two read statements finish before either update. Each update executes in a separate autocommit statement. Both unchecked writes can return the seat ID, although the second replaces the first owner. Checking the owner in the UPDATE lets one committed write succeed. The service confirms only once it has both a returned row and successful commit. Zero matches is a sold-out response under these assumptions. Busy errors, unknown commit acknowledgement, retries, external payments and multi-seat invariants need explicit application contracts. The fixture uses SQLite’s serialized writers and a third connection to read the committed state. The selected ordering illustrates an allowed interleaving. Other engines and isolation levels require verification before reusing the example. [SQLite isolation](https://www.sqlite.org/isolation.html) · [RETURNING and commit boundaries](https://www.sqlite.org/lang_returning.html)

## Curriculum graph

Give each concept one canonical reference and optional related edges. Keep required edges acyclic and allow cycles among related concepts. Group episodes into navigable paths, link back to the written explanation and surface the next *reason* to continue. Example planning map, with topic names rather than published identities:

| Subject | First suitable mechanism | Prerequisite → later connection |
| --- | --- | --- |
| Core Java | References and aliasing | Variables → object ownership |
| OOP | Encapsulation of an invariant | References → aggregate design |
| DBMS and SQL | Atomic seat claim | SQL predicate → isolation and transactions |
| Operating Systems | Two threads update shared state | Memory model → lock ownership |
| Computer Networks | A request times out after the server commits | Request/response → retry semantics |
| Spring Boot | Service transaction boundary | Java exceptions + SQL transaction → rollback |
| Hibernate | Versioned entity update | OOP identity + SQL predicates → optimistic locking |
| Backend Engineering | Idempotent reservation request | HTTP retry + seat claim → request identity |
| Low-Level Design | Reservation state transitions | Encapsulation + atomic claim → state machine |
| High-Level Design | Capacity and availability | Request lifecycle + storage ownership → partitioning |
| Distributed Systems | An acknowledged write across replicas | Networks + atomic local writes → consensus trade-offs |
| DevOps and Cloud | Diagnosing saturation from traces | Pools + latency + queues → resource limits |

## Rendering, media and dependency choices

| Option | Compatibility, license and cost | Decision |
| --- | --- | --- |
| Existing React 19 + native HTML, SVG and CSS | React uses MIT. Same React/Vite stack as the workspace. SVG text scales, paths can interpolate, and DOM alternatives are available. Native APIs add zero package bytes. Mobile rendering was checked in Chromium. | Use named snapshots and explicit native controls. Web Animations API can seek and pause longer transitions if a second scene demands it. [React license](https://github.com/facebook/react/blob/main/LICENSE) · [SVG](https://developer.mozilla.org/en-US/docs/Web/SVG) · [Web Animations API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Animations_API) |
| Motion for React | MIT core. Its Rollup guide estimates around 33 kB for the full component and just over 5 kB initial with lazy features, with more code loaded for features. These are vendor estimates. Gestures, SSR/hydration boundaries and animation updates increase the test surface. | Defer until a measured interaction needs choreography beyond native controls. [Bundle guide](https://motion.dev/docs/react-reduce-bundle-size) · [License](https://github.com/motiondivision/motion) |
| Browser audio and captions | Native audio and WebVTT have no package dependency. Codec support and available voices vary by device. Speech synthesis exposes whether a voice is local. A generated or recorded asset needs explicit redistribution rights and pronunciation review. | Use a per-scene English transcript first. Optional Hinglish should retain identifiers and have bilingual review. For recorded narration use timed cues against audio.currentTime, with caption, pause, rate, seek and mute controls. Cancel narration on chapter change. For local TTS select an available localService voice after opt-in and sync at cue boundaries. Silent reading handles missing voices. [WebVTT](https://developer.mozilla.org/en-US/docs/Web/API/WebVTT_API) · [Local voice flag](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService) |
| Video export | Browser MediaRecorder requires feature and MIME checks. Capturing a DOM scene needs a separate rendering/capture path. Remotion offers React composition and local rendering under eligibility-dependent licensing and adds a renderer/toolchain. Video is costly to edit, translate and distribute. | Defer to an optional author-side export. Never make a video the only way to seek, inspect state or answer. Review licensing before adding tooling. [MediaRecorder](https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder) · [Remotion terms](https://www.remotion.dev/docs/license) |

For a catalog, load the manifest first, then import the selected scene and only its media. Cache immutable versioned assets by hash. Treat account data, drafts, tokens and private answers separately from public media. Design any later offline download around an explicit pack, size display, eviction test and deletion control. The current downloaded episode can continue after disconnect. A service worker would add stale-content, privacy and update hazards before an offline launch requirement is validated.

## Authoring economics and maintenance

Estimates are planning ranges in person-hours per 3-minute episode after the first template. They assume one author and a technical reviewer, original assets, a browser already capable of running CareerOS, and no paid service. The time ranges for alternatives overlap. They are not measurements or supplier quotes.

| Content approach | Authoring and review | Typical payload assumption | Recurring work |
| --- | --- | --- | --- |
| Static illustration + text | 3–6 h | 15–100 kB | Redraw on semantic or layout changes |
| Programmatic diagram + cue sequence | 6–12 h | 5–30 kB incremental | Review labels, order, nonvisual equivalent |
| Browser animation over existing model | +2–5 h | 1–10 kB | Verify timing, seeking and reduced motion |
| Novel interactive simulation | 12–30 h | 10–80 kB | Verify state-space boundaries, golden traces and browser behavior |
| Pre-rendered video | 8–24 h plus revisions | 22.5 MB at 1 Mb/s for 180 s | Re-render and caption each affected language |
| Local/browser TTS | +1–3 h for cue QA | Transcript only | Voice availability and pronunciation vary |
| Recorded or generated narration | +3–8 h per language | 1.44 MB at 64 kb/s for 180 s | Voice rights, re-recording and subtitle alignment |
| Future optional AI tutor | Separate prototype | Variable per interaction | Consent, citations, evaluation, spend caps and a deterministic fallback |

At 200 concepts × 30 kB of incremental diagram/scene data, the catalog adds about 6 MB before shared code. At 10,000 cold episode views/month, 30 kB per view adds about 300 MB of transfer, plus shared shell cache misses. The same views at 22.5 MB each use about 225 GB for video. Hosting quotas and cache hit rate determine money cost. The local baseline incurs zero service fees per view. At 8–16 hours per reviewed, template-based episode, 200 concepts represent 1,600–3,200 person-hours. Budget an extra 1–3 hours per affected episode when a technical premise changes. Measure two actual episodes before committing to that scale.

**Authoring workflow.** Pick one interview behavior and one misconception. Write the failing and repaired traces with assumptions and primary sources. Verify the model, then storyboard a minimal incident and a changed-context prompt. Bind the captions and diagram to the tested state IDs. Review the answer key, technical terms, accessibility and licensing. Run fixture, version, desktop and mobile checks. Use the research gate before promoting a pack. Keep immutable referenced editions available for replay and backup restore. Reuse the existing content factory’s prerequisite checks and fixture discipline before extracting a broader engine. [Existing authoring guide](content-authoring.md) · [Acceptance gates](phase-4-progress.md)

## Phase 4C implementation boundary

The standalone studio loads either episode through its URL. The Journey of a Click imports its scene and styles on demand. Phase 4B keeps its independent learning route and invitation-free comparison. The two episodes reuse the timeline controls, stepping and pause logic, and the prediction component. Each domain keeps its own trace model, explanatory content, map and answer exposure rules. The networking player restores its scenario and frame through a separate versioned local key. Stable frame IDs and captions provide anchor points for an optional later narration track. Local data remains outside the authenticated workspace. [Storyboard, sources and assumptions](the-journey-of-a-click.md)

## Phase 4D authenticated integration

Theory Studio is a lazy workspace destination with a subject filter, two versioned episodes and links to the existing written Java paths. The catalog uses the workspace theme. Each embedded episode retains its own scoped visual palette and shared timeline. The booking episode, networking episode and facilitated evaluation remain available from the standalone studio. Server progress uses the authenticated workspace and the existing transactional recovery endpoint. [Progress contract, conflict rules and version compatibility](theory-progress-recovery.md)

## Phase 4E narration pilot

The Journey of a Click loads a local-only narration panel on demand. Stable frame IDs bind bilingual caption segments to the selected scene. The installed browser speech engine supplies onset and completion events, while the playback state remains owned by the existing timeline. A cancelled utterance cannot update captions from a previous scene. The visual player and authenticated progress both operate independently of voice availability. [Narration contract and technology comparison](theory-narration.md)

## Authenticated visual revision

The Journey revision pack is lazy-loaded from the episode catalog. One episode-scoped document holds viewing progress and independently versioned recall evidence. Protected feedback is a server-only module. The standalone studio and 4B research evaluation continue to work independently. The next bounded experiment pairs a rooted JVM graph with one explainable recommendation. [Evidence and recovery](theory-progress-recovery.md#visual-recall-edition-1) · [Expansion criteria](phase-4-progress.md#4g--one-episode-and-one-evidence-based-suggestion)

## Phase 4G episode authoring

The catalog now contains three episodes. A JVM graph, a DNS trace and a transaction timeline share player controls, checkpoint interaction, captions, scoped drafts and restore infrastructure. Each domain owns the code that determines the next legal state. The JVM graph can be reversed without recreating the retained-object scenario in the persistence layer. The optional local narrator now accepts bilingual lines from the active episode. The existing Journey wrapper supplies its original cue edition. Episode opening loads the domain lazily. The recommendation module and protected assessment keys execute on the server. [JVM storyboard and scripts](theory-jvm-reachability.md) · [Recommendation semantics](theory-recommendations.md)

### A repeatable content batch

1. **Define the mystery and the boundary.** Name the learner's question, an observable change and a case where the usual answer fails. Cite a versioned primary source for each technical assumption. Check existing exercises before claiming a transfer case is fresh.
2. **Model the evidence before illustrating it.** Define durable scene IDs, two contrasting traces and expected state after each operation. Choose an oracle outside the illustration. Use a database for ticket ownership, protocol facts for networking, and identity traversal for heap reachability. Write the answer key and rubric on the server for protected tasks.
3. **Author the explanation.** Pair each state with one meaningful action, an inspectable relationship, a short caption, optional bilingual cue and corresponding code or event. Include a prediction before the consequence and a separate unfamiliar case. Write original material. Keep written explanations and self-review ungraded.
4. **Integrate only what the story needs.** Reuse navigation, reversible stepping, saved positions, feedback release, draft recovery and backup. Add a domain-specific renderer only when it makes a relationship clearer. Supply a text alternative. Keep eligibility and scores independent of playback time.
5. **Close the batch with evidence.** Run fixtures, mixed-history restore and rollback, a fresh browser session, reduced-motion mobile and keyboard checks. Measure the lazy payload. Record unsupported assumptions and the learner observations still needed.

**Planning estimates per ordinary episode** are 4–8 engineering hours for source review, storyboard, transcript and assessment, 3–6 for the model and visual interaction, and 3–6 for fixtures, browser QA and independent review. These are planning ranges, not measured authoring times. A collector-specific or framework-dependent oracle can add 3–6 hours. Shared infrastructure work has a separate budget and should require a demonstrated blocker. A first content batch should carry one or two episodes through verification before increasing breadth.

| Phase 4H order | Bounded content batch | Model and independent check |
| --- | --- | --- |
| 1 | Database indexing, then transaction isolation | One two-level B+ tree lookup and one linked-leaf range scan. Check against a sorted-key oracle. Separately replay a two-connection visibility anomaly with engine and isolation level pinned. Reuse the Last Ticket visual language. |
| 2 | Java memory/GC, then collection internals | One scoped weak-reference graph with permitted outcomes and no GC-clock assertions. One hash table resize with load-factor and collision fixtures tied to a named JDK version. |
| 3 | Java concurrency, then operating-system deadlocks | A deterministic happens-before trace and a two-resource wait-for cycle. Use controlled interleavings, lock ownership and a cycle oracle. |
| 4 | CPU scheduling and virtual memory | One arrival/burst trace under a specified scheduling policy. One address translation with a compact page table and controlled miss. |
| 5 | Networking/HTTP, then caching | Reuse the request timeline for conditional requests and cache validation. Model validators, status and cache state with fixed HTTP fixtures. |
| 6 | Spring dependency injection and Spring Boot request lifecycle | Start with a constructor dependency graph. Build the request path only after the pinned application context and request fixture agree with the storyboard. |
| 7 | Hibernate persistence, then distributed systems | One persistence-context identity case with a pinned ORM. Separately build one replicated cache invalidation timeline with an explicit consistency assumption. |

Use **Sol High** for each bounded content implementation. Follow with an **independent Astra audit** that reruns the oracle, seeks counterexamples, checks transfer novelty and inspects one mobile and one keyboard flow. These are future roles. Phase 4G has local engineering verification and awaits independent learner observation. Keep Phase 3D.3 extension feasibility, confidence calibration, DSA interview simulation and optional local C++ execution in the separate [DSA backlog](dsa-intelligence-backlog.md).

## Phase 4H.1 indexing episode

Finding One in a Million adds a typed fixture and a domain-specific page map. It shares the timeline, checkpoint, narrated captions, catalog, revision form, protected feedback and snapshot recovery. Its fixture is independent of the app's own database. Three isolated types live at the integration boundary. The playback identity lists supported scenarios and frames, the recall edition keeps its own key, and the temporary cache control describes a diagram assumption. Earlier episode and recall IDs continue to load through their existing validators. [Indexing evidence and audit packet](theory-indexing.md)

Phase 4H.2 completed the [independent indexing audit](phase-4h2-audit.md). The next bounded implementation is Phase 4H.3. Use two connections against a disposable engine with a named isolation level. Recreate a case where two reads within the same transaction see different committed results at Read Committed, then repeat under Repeatable Read with the second writer committing between reader statements. SQLite cannot serve as an oracle for PostgreSQL's Read Committed semantics. Record statement order and snapshots, capture exact observed rows, and distinguish engine behavior from SQL isolation terminology. Reuse the Last Ticket timeline, gated predictions, protected recall and v5 restore. Keep setup temporary and separate from production and hosted environments. [PostgreSQL 17 transaction isolation](https://www.postgresql.org/docs/17/transaction-iso.html)
