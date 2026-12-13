# CareerOS V1 · Finding One in a Million

**Local release candidate for December 13, 2026.** The primary learner reported that the original Theory Studio did not motivate them to study. That is the baseline product finding. The learner subsequently responded positively to the indexing pilot and requested adjustable speed. The playback batch below records that follow-up. The next implementation prompt remains bounded to two existing lessons.

## Try the pilot

Open the [local demo](http://127.0.0.1:4186/#theory/indexes/watch), choose **Open Demo Workspace**, then **Play film**. The film contains 58 seconds of lesson time across six chapters. In the last chapter, choose **Investigate missing order 54** to take control of the query. To restart the preview later, run `npm run dev:demo` from the repository and append `/#theory/indexes/watch` to the web address printed by the launcher. The temporary demo lasts for the lifetime of that local server.

| What the browser walkthrough showed | What changed |
| --- | --- |
| The original catalog used its largest area for a slogan. A recommendation, prerequisites, related concepts and status competed with the stories. | A featured illustrated episode opens straight to the film. Four original vector covers introduce the archive, train booking, network trip and retained object. A saved position appears in Continue learning, and the subject filter still works. Technical detail is expandable. |
| The Last Ticket had an immediate conflict, but stepping through the timeline repeatedly made it easy to lose the story. Journey brought the request to life, but the mobile handshake transcript competed with its path diagram. | Both remain available in the illustrated catalog. Their original play, prediction, save and revision behaviors are retained. |
| The JVM episode's live ownership graph made a good experiment. Opening on aliases, ownership controls and reference paths assumed the learner already had a question to investigate. | It keeps its experiment and gains a cover showing the owner and retained objects. It has no new continuous film in this release. |
| In the index episode, order 73 was visible on the first table page. Advancing three more times explained little until the learner compared plans. On mobile the SQL panel scrolled away from the keys. | A single play action carries the same order through the full scan, separator, leaf and row address. The range chapter keeps its predicate on the illustrated stage. The four-versus-two-page comparison leads to an unfamiliar missing-key experiment. |

[Catalog before](images/careeros-v1/before-catalog.png) · [Catalog after](images/careeros-v1/catalog-desktop.png) · [Desktop before](images/careeros-v1/before-index.png) · [Desktop film](images/careeros-v1/watch-desktop.png) · [Mobile before](images/careeros-v1/before-mobile.png) · [Mobile film](images/careeros-v1/watch-mobile.png)

## Four ways to study one episode

| Mode | Learner action | What the workspace records |
| --- | --- | --- |
| Watch & Learn | Follow the illustrated support request, physical pages, separator, match, linked range and cost comparison. Play, pause or choose a chapter. Read the subtitle and optionally open its SQL and transcript. | An explicit save records the existing episode position. A second device can resume the chapter. The bookmark is chapter-level. Playback speed persists in this browser for the signed-in workspace. |
| Explore & Experiment | Change the key, range, path or cache assumption. Reverse a step, inspect a page and compare logical visits. | Existing bookmarks and guided choices retain their established meanings. |
| Quick Revision | Compare both paths on one sheet and uncover three short explanations for the row locator, range boundary and cache. | Opening these teaching notes gives no score. Independent recall is a separate optional action. |
| Interview Mode | Explain the trade-off in English, use the optional self-review rubric, or choose the protected transfer case. | The existing authenticated assessment records first response, requested help and exposure. Written reasoning remains ungraded. |

The film uses browser-rendered SVG and deterministic page traces. Captions work in English and Hinglish in silence. Speech uses an installed local English voice on loopback, with an Indian English voice for Hinglish. A single lesson clock drives the animation, captions and chapters. Hiding the tab pauses playback. Narration starts at a chapter boundary and may resume at the next chapter after a mid-chapter transport change. Reduced motion shows a settled diagram for each chapter. Protected answers remain in the existing server flow. The simulator continues to model logical visits in a ten-row fixture; its counters exclude disk timing and real planner costs. [Model and PostgreSQL sources](theory-indexing.md) · [Bookmark and exposure semantics](theory-progress-recovery.md)

## Authoring the next packs

Choose the smallest medium that makes the objective observable. One useful movement is worth more than a sequence of decorative cuts.

| Format | When it earns the effort | Bounded candidates |
| --- | --- | --- |
| Visual micro-lesson | A single relationship or distinction can be explained by a still illustration, a short caption and one check. | Pair Java values/references with classes/records. Later pair strings with equality, interfaces/composition with sealed models, or generics with views/copies. Use the existing lesson and exercise identities. |
| Narrated process | The order of events changes the explanation. Animate the same entities through the sequence and keep the relevant code beside them. | Java iteration → streams → collectors; networking DNS → connection reuse; Spring Boot request dispatch → service call; Hibernate persistence context → flush; DevOps build artifact → rollout. Produce at most two related processes per trial. |
| Premium experiment | Changing a condition produces a different result that can be independently checked. | DBMS index selection and eventual transaction isolation; JVM ownership and executor cancellation; OS scheduling or deadlock; LLD object ownership; HLD cache consistency. Implement one controllable system per batch. |

For the rest of the existing Java curriculum, adapt bounded types, null handling, comparators, exceptions, lambdas, collection selection and API contracts as micro-lessons around counterexamples. Use process traces for aggregations, parallel reductions and custom combiners. Reserve experiments for collection internals, work handoffs, JVM reachability and thread visibility. Use a diagram for an OOP invariant and an execution trace when a method call changes that invariant. The current written lessons, JDK fixtures and interview banks remain available throughout. [Published lesson inventory](curriculum-manifest.md)

1. Write the learner's question, one concrete consequence and one counterexample. Pick a fixture already independently verified. For an external source or asset, record its version and license before including it.
2. Sketch the same objects in the opening, explanation and summary. Reuse the fixture for keys, visits and matching entries. Map each chapter to a valid bookmark, and attach a short English cue, a conversational Hinglish cue, a silent caption and a duration. The pilot uses six such entries. [Chapter definitions](../src/theory/film/indexStory.ts)
3. Use a locally bundled illustration for discovery. Use SVG for diagrams that must adapt to a phone or expose a text description. Use Canvas only when the number of moving elements warrants it, with an equivalent accessible representation. Prerecorded speech or an officially embeddable licensed video can be evaluated where a real demonstration or human delivery materially helps. Both would require captions, usage rights and a loading budget. The pilot adds neither a media service nor a runtime dependency. [Original covers](../src/theory/film/CoverArt.tsx) · [Animated pages](../src/theory/film/IndexPlate.tsx)
4. Keep Watch and the revision sheet public teaching surfaces within the lesson. Put independent questions and their keys behind the existing assessment boundary. Share positions, save receipts and backup identities. Run the fixture, keyboard/mobile and cross-device checks and compare lazy bytes before proposing another subject.
5. Test the teaching claim with the learner. Ask them to predict a new result and explain it in their own words. Record confusion and their choice to continue or leave. A completion event, speaking callback or passing test cannot supply this evidence.

## Release checks

The disposable MongoDB regression passed **145/145**, with zero failures, cancellations or skips. Coverage includes the 22 Java lessons, the two interview curricula (111 authored questions), DSA histories, mixed theory backups, rejected malformed data and rollback. The film-specific unit test round-trips all six chapter identities through the existing valid-position contract. No application schema migration, secret or runtime AI service was introduced. The first temporary MongoDB test launcher timed out; the rerun used an asynchronous child process so its parent could continue servicing the disposable replica.

The desktop and mobile browser tests exercise catalog entry, all four episodes, guided and protected flows, keyboard controls, reduced motion, stale writes, lost responses, expiry and retry. The pilot checks an explicitly saved bookmark on a second browser context and compares the full record before and after visiting optional modes. The local voice test observed matching captions when English and Hinglish utterances started. The available voice was Isha (Premium) on this Mac. Human judgments of pronunciation, prosody and pacing are pending. The reviewed frames used desktop light at 1360×900 and emulated mobile dark at 390×844. Human screen-reader and physical-phone testing remain open. [Browser scenarios](../tests/theory-film-browser.mjs)

Content validation, lint, both TypeScript projects, the app production build and the standalone theory build passed. Automated contrast checks during development found that an inherited dark studio background obscured the light-theme caption. The film now uses its own surface and workspace theme tokens.

The final Chrome run also followed the demo sign-in deep link, played all six chapters continuously, and opened the missing-order experiment from the ending. The full regression run took 31.24 seconds.

### Local performance

Five fresh Chrome 158 contexts per route used disabled cache, 2× CPU throttling, 50 ms network latency and 256 KiB/s in each direction. Times are medians in milliseconds. The first action starts playback in Watch or steps to a page in Explore. The save column ends at visible confirmation.

| Build and route | Open catalog | Open episode | First action to paint | Save bookmark | Save request |
| --- | ---: | ---: | ---: | ---: | ---: |
| Before · Explore | 427.2 | 363.0 | 62.9 | 128.4 | 61.3 |
| V1 · Explore | 425.7 | 363.6 | 62.4 | 96.1 | 60.0 |
| V1 · Watch | 422.8 | 362.3 | 62.8 | 129.7 | 63.0 |

The illustrated catalog's dedicated JS and CSS grew from 7,426 to 9,598 gzip bytes. Watch loads 5,999 gzip bytes of dedicated JS and CSS plus a 1,069-byte tree model shared with Explore. The main JS entry measured 67,823 gzip bytes. These local measurements characterize navigation and transfer overhead; hosted latency and learner engagement require separate evidence. [Benchmark and throttling settings](../scripts/benchmark-index-episode.mjs)

## Two-day release decision

| When | Priority | Work and exit criterion |
| --- | --- | --- |
| December 12 | P0 · Engineering · passed | The full local preview, shared bookmark, protected feedback and backup regressions passed. Desktop and mobile captures are linked above. |
| December 12 | P0 · Primary learner | Watch one pass on the preferred device and language. Try order 54 without coaching. Identify the first confusing or tedious moment, explain what the index avoided, and say whether another episode in this format is wanted. |
| December 13 | P0 · Decision | Fix the largest observed obstacle in this pilot. Recheck the affected workflow. Obtain an explicit approve/revise decision from the primary learner before adapting another lesson. Without a decision, keep the local candidate available and the expansion pause in place. |
| December 13 | P1 · Accessibility and listening | On a physical phone, check text size, touch navigation, screen-reader order and voice pronunciation for “separator”, “leaf” and the bounds of the range. Keep the silent transcript as a complete path. Track any blocker before calling the experience ready for wider use. |

**Original pilot expansion proposal**

> Adapt exactly two existing Core Java foundations lessons, Values, References and Method Calls and Classes, Invariants and Records. Illustrate a copied reference and a shared mutable record component using one coherent example per lesson. Reuse the original lesson IDs, seeded exercises and JDK 21 fixtures. Start with one visual micro-lesson each. Add a short animated transition only where it explains an observable change in state. Supply silent English and Hinglish explanations and one prediction per lesson. Preserve historical assessment and backup semantics. Recheck desktop/mobile, the exact Java outputs, asset cost and the primary learner's response before choosing the next pair. Work locally.

PostgreSQL isolation remains in the Phase 4H queue. Phase 3D.3 extension feasibility, confidence calibration, blind recognition and transfer expansion, DSA interviews and optional local C++ execution remain separately tracked. [Phase 4 ledger](phase-4-progress.md) · [DSA backlog](dsa-intelligence-backlog.md)


## Playback controls

- Choose **0.5×, 0.75×, 1×, 1.25×, 1.5×, 1.75× or 2×**. Speed applies from the current point in the film. It is stored per signed-in workspace and browser through the existing local storage namespace. It is an interface preference for Watch & Learn and stays outside server bookmarks and workspace backup. When storage is unavailable, the player reports that the setting applies to the current visit.
- Drag the timeline or use the five-second buttons. The visible elapsed and remaining values use lesson time. With the timeline focused, arrow keys move five seconds, and Home and End jump to the start and finish. Away from interactive controls, Space or K toggles playback and Left or Right skips five seconds. Choosing a chapter pauses at that chapter's start.
- **Fullscreen** uses the browser API. When the API is unavailable or the request is denied, the player expands within the page and provides **Restore player size**. Escape also restores the in-page layout. [Fullscreen API behavior and availability](https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen)
- Narration uses a suitable installed local voice on loopback and requests the currently selected synthesis rate. Native Web Speech offers whole utterances with platform-dependent startup and rate behavior. The player cancels the previous utterance on chapter changes, pauses, seeks, speed or language changes, and exit. Mid-chapter transport changes defer speech to the next chapter boundary. To hear a chapter from its beginning, select it and press play. Long utterances may be cut off at a boundary. Animation, chapter captions and SQL follow the lesson clock. Speech timing is chapter-aligned on a best-effort basis, with no precise spoken-word seeking or synchronization. [SpeechSynthesisUtterance controls](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisUtterance)

### Playback verification

The final regression run passed 146 of 146 tests in 31.24 seconds against a disposable MongoDB replica, with zero failures or skips. Chrome passed the full desktop light and mobile dark workspace suite with axe checks. The playback probes verified speed changes at the current position, rapid toggling, cross-chapter seeking, stale speech callbacks, keyboard shortcuts, native fullscreen, denied-fullscreen recovery and speed persistence on refresh. Chrome also started both installed-language cues and confirmed protected interview feedback and unchanged saved learning evidence after playback. The credential-free deep link passed a separate mobile check. Content validation, lint, both TypeScript projects and both production builds passed. [Browser checks](../tests/theory-film-browser.mjs)

## Next consolidated curriculum prompt

> Implement one local Core Java visual foundations pack for **Values, References and Method Calls** and **Classes, Invariants and Records**. Keep each authored lesson ID, content version history, exercise seed, assessment and backup identity. Use one shared engineering example to teach copied references, caller-visible mutation, reassignment and defensive copies in records. Use the shared Watch & Learn transport for the narrated trace. Provide silent English and Hinglish captions, two brief visual revision cards and a prediction with a JDK 21 fixture per lesson. Keep simulator and interview answers behind their existing boundaries. Recheck desktop and mobile playback, keyboard and reduced motion, seeded replay and backup restoration with disposable records. Report added asset bytes and keep curriculum expansion to these two lessons.
