# CareerOS final completion sprint · Batch 02

Open [Core Java and OOPs](http://127.0.0.1:4186/#theory/java), then choose **Open Demo Workspace**. Theory Studio also has an **Open Java visual path** action, which becomes **Continue Java visual path** after choosing a concept in the current browser.

## Curriculum and visual coverage

| Area | Before | After | What the visual path covers |
| --- | ---: | ---: | --- |
| Core Java | 25 of 25 objectives mapped | 25 of 25 reviewed and visual | Values, references, scopes, boxing, strings, equality and hashing, collections and generics, functional data flow, exceptions, Java execution, runtime reachability and concurrency |
| OOPs | 9 of 15 objectives mapped | 15 of 15 reviewed and visual | Construction and encapsulation, records, interfaces, composition, behavioral substitutability, overload and override, abstract bases, enums and sealed types, dependency direction, cohesion and a design interview |
| Full theory map | 44 of 215 reviewed and available | 50 of 215 reviewed and available | 165 objectives remain planned in the broader curriculum |

Each of the 40 objectives has an original diagram, concise teaching text, a misconception, Quick Revision, and an English interview prompt with a self-review guide. The previous 34 mappings gained a unified visual route. The six new OOP lessons address inheritance and substitutability, dispatch, abstract classes versus interfaces, dependency direction, behavior-preserving refactoring, and a shipment delivery model review. The path links prerequisites through the same IDs as the curriculum manifest. Every concept links its existing Java lesson and practice, and the appropriate existing timed interview bank. The manifest validator checks that a question exists for the mapped lesson topic. The timed banks retain their normal mixed selection.

All 40 topics in this path have visual material. Four have dedicated animation and interactive experiments, with 12 bilingual chapters and 11 selectable cases. The previous reference and record films and the JVM reachability episode remain separately accessible. Some additional exercises and technical reference material are still presented as written lessons. Worked reveals in the path are voluntary. Scores, recall history and interview evidence belong to the existing assessed flows.

| Guided walkthrough | What changes | What the case demonstrates |
| --- | --- | --- |
| [HashMap lookup](http://127.0.0.1:4186/#theory/java/java:equality) | Equal hashes, different hashes in the same bucket, or a modified key | OpenJDK 21 hash spread and bucket selection narrow the search. Equality distinguishes keys. Fixtures verify lookup outputs. The bucket diagram models one implementation. |
| [Dynamic dispatch](http://127.0.0.1:4186/#theory/java/oop:dispatch) | Receiver and argument declarations | The compiler selects the overload and the receiver dispatches the selected instance signature. Outputs compare Object and String signatures. |
| [Two threads, one counter](http://127.0.0.1:4186/#theory/java/java:atomicity) | Forced volatile read/write sequence, atomic increment, or a monitor around the whole increment | A barrier produces one lost update deterministically. Both protected cases finish at two regardless of thread order. |
| [Composition versus inheritance](http://127.0.0.1:4186/#theory/java/oop:composition) | Swap a sender in a tracing wrapper or enforce validation in a final base-class template | Delegation keeps independent features composable. A shared template is useful when all implementations intentionally follow one lifecycle. |

The shared player supplies speed control, timeline and five-second skips, fullscreen and fallback, shortcuts, captions, and opt-in installed English and Hinglish voices. Native synthesis uses whole chapter cues and can defer speech to a later boundary after seeking. Java path continuation is a concept bookmark scoped to the signed-in workspace and browser. The original server-backed episode bookmarks, assessment history, and backup formats retain their existing behavior. [Curriculum map](curriculum-manifest.md#careeros-theory-concept-map) · [Playback behavior](careeros-v1-pilot.md#playback-controls)

## Verification and screenshots

- Corretto `javac 21.0.13.1` matched **82 executable examples and 10 negative-compilation fixtures** across the Core Java lessons and capstone, including **12 new executable examples and two new negative cases**. The separate Collections run matched 178 fixtures, and the Generics run matched 11 examples and 126 playground configurations.
- **147 of 147 regression tests passed** with disposable MongoDB in 32.94 seconds, with zero failures, skips or cancellations. The full Chrome workspace suite passed, including protected assessments and recovery. The Java path test visited all 40 concepts and checked a prerequisite link, device-local resume, chapter transition at a changed rate, language switching, outputs from the four experiments, and handoff to assessed practice and the timed interview bank. Chrome inspected desktop light at 1360×900 and emulated mobile dark at 390×844. axe reported no violations in the inspected Java path regions after the experiment heading hierarchy was corrected.
- Content validation, lint, both TypeScript projects, the application and standalone theory production builds, and `git diff --check` passed.

[Dispatch · desktop](images/sprint-batch-02/dispatch-watch-desktop.png) · [HashMap · mobile](images/sprint-batch-02/hash-watch-mobile.png) · [Counter experiment · desktop](images/sprint-batch-02/atomic-experiment-desktop.png) · [HashMap experiment · mobile](images/sprint-batch-02/hash-experiment-mobile.png) · [Visual overview · desktop](images/sprint-batch-02/visual-overview-desktop.png)

Physical-device and human screen-reader testing, listening quality across installed voices, and learner retention remain open. The course bookmarks concepts within the current browser. Server-backed assessed records remain recoverable through the existing workspace.

### Local performance

Five fresh Chrome 158.0.8127.109 contexts used disabled cache, 2× CPU slowdown, 50 ms latency and 256 KiB/s. From the catalog click to a painted first diagram, the median was **801.6 ms**. Samples were 801.6, 802.7, 806.0, 797.8 and 798.8 ms. Environments with a warm cache or a different device may see different timings.

The first visit from the catalog requested **25,808 gzip bytes** at level 9, including the shared player, SVG renderer, speech utilities and exercise UI. The path’s own JavaScript and CSS accounted for **18,476 bytes**. Compared with Batch 01, the Studio catalog’s dedicated JS and CSS increased by **238 bytes**, the main workspace JS increased by **58 bytes**, and login JS decreased by **4 bytes**.

## Next batch · DBMS, SQL and Hibernate

> Map the 25 DBMS/SQL and 15 Hibernate objectives to verified material first. Reuse The Last Ticket and the indexing film for conditional writes, page visits, B+ tree point lookups and range scans. Complete a coherent path from keys, null handling, joins, grouping and window functions through transactions, isolation, MVCC and query plans. Start the ORM path with identity, the persistence context, ownership, flush versus commit, fetching, N+1 and optimistic locking. Use short visual comparisons for rules and a few meaningful interactive cases for transactions and ORM behavior. Rehearse database transactions on disposable local fixtures, with controlled ordering for concurrency and explicit engine version assumptions. Keep protected questions and evidence on existing contracts. Publish only reviewed coverage, run desktop/mobile accessibility, fixture, recovery and build checks, and report remaining objectives accurately.
