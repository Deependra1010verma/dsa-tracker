# CareerOS Batch 18 · Original vision and product audit

13 December 2026 · Single-owner local workspace · Audit and planning only

CareerOS can already take a learner from today's suggestion to a real exercise, keep the work across sessions, schedule recall, and recover the private workspace. The largest gap is the journey *after* an explanation. In most subjects the learner can read a correct principle, inspect a small diagram and open a related interview question. Far fewer encounters require choosing an approach without a cue, changing a condition, defending an answer and succeeding on unfamiliar work days later. A clean regression run establishes working software. No longitudinal learner result establishes the larger educational claim.

The [permanent requirements matrix](careeros-original-requirements-matrix.md) records source, evidence and acceptance per requirement. The [implementation briefs](careeros-remaining-completion-roadmap.md) identify work an agent can undertake immediately and the decisions that require the learner. The objective inventory at the end of this audit is the curriculum work list for those briefs.

## How the vision changed

| Evidence | What it establishes |
| --- | --- |
| Original owner brief *DSA Tracker — Comprehensive Audit, Redesign & Autonomous Engineering Upgrade*, §§2–11, and early Git history | A fast private practice companion with external links, topic progression, comprehensible recommendations, attempts, review, notes, goals, export/import, responsive UI and data integrity. Monthly goals and custom collections were candidates conditioned on utility. “Frontend Engineering Improvements” concerned the application implementation. Commits 884fe62, 37e81bc and d8e431e document notes autosave, search and spaced review. [Earlier requirement-by-requirement audit](independent-audit.md) |
| Phase 3 and architecture | Keep occurrence identity independent of URL, version teaching content and assessment, preserve provenance, require old and new recovery, and provide a zero-AI completion path. Java labs, targeted DSA evidence and reusable assessments preceded Theory Studio. The commit titled “feat: add extension” (2231f96) added observation contracts and a feasibility design. The checkout has no installable MV3 client. [Architecture decisions](careeros-architecture.md) · [Phase 3 evidence](phase-3b-progress.md) · [External evidence design](dsa-evidence-ingestion.md) |
| Original Phase 4A–H and CareerOS V1 hybrid-learning briefs, 01–07 subject briefs, 08 DSA and 11 daily-experience briefs | Curiosity, meaningful manipulable state, English terms, Hinglish cues, quiet study, diagrams, short recall, explanatory feedback, genuine transfer and voluntary return. The named experience references come from these briefs. The owner reported low motivation in the first Studio and liked the index pilot enough to request speed control. This feedback concerns that experience alone. [Research](theory-learning-research.md) · [Vision and owner feedback](careeros-v1-pilot.md) · [Learning gates](phase-4-progress.md) |
| Batches 08–17 | Shipped bounded DSA packs, deterministic tutor, career/availability journal, interview editions, notebook, historical compatibility and version protection. Later corrections supersede older “complete” labels and older one-block planner descriptions. [DSA](sprint-batch-08.md) · [Tutor](sprint-batch-09.md) · [Career](sprint-batch-10.md) · [Daily workflow](sprint-batch-11.md) · [Audit and corrections](sprint-batch-13-release.md) · [Historical recovery](sprint-batch-15-legacy-compatibility.md) · [Owner feedback](sprint-batch-16-owner-feedback.md) · [Company and development contracts](sprint-batch-17-final-functionality.md) |
| Batch 18 owner decision | Treat Software Engineering Lab, frontend learning, Project Studio, Career Center, Career Command Center and cross-domain Knowledge Engine as explicit current goals. Earlier sources support pieces of these experiences. I found no earlier accepted specification for a dedicated frontend course, referral manager or end-to-end project studio. External LeetCode, GFG and Codeforces profiles are the coding record. The owner's exclusion of learner execution supersedes a historical optional C++ runner proposal. Proposed briefs and suggested measurements below are new editorial decisions. |

I compared the source-controlled plans, subject manifests, sprint ledgers 01–17, original briefs available locally, Git history through a4532fe and the current working tree including the uncommitted Batch 15–17 corrections. Earlier scorecards describe their own revisions. Netflix and Kurzgesagt informed discovery and a motivating question, 3Blue1Brown the continuity of a visual explanation, Brilliant and Duolingo a decision with a consequence, ByteByteGo a diagram an engineer can explain, and Anki a later retrieval attempt. Here those references translate to a learner predicting an outcome, manipulating the same system, closing the explanation and returning to a different problem. None is an asset source. The repository has no single dated contract defining all thirteen product names. “Learning Hub” currently describes Home, Studio and discovery together. System Design and CS Fundamentals span existing tracks. A further sidebar destination would add little on its own.

## Verification and data boundaries

| Fresh check | Result and interpretation |
| --- | --- |
| Application regression | 229 passed, zero failed or skipped, 50.08 s. Generated loopback replica and isolated memory fixtures. Includes auth, stale writes, protected first answer, version mismatch, legacy, late rollback and re-export. |
| Original recovery material | Read the original v5 copy through the actual backup codec for aggregate matching. Rehearsed the independent BSON restore into a new disposable database with the pinned manifest digest. Every collection checksum matched. Snapshot total 1,288 across eleven collections, including 938 problems. The total describes the snapshot at capture time. Original Atlas was never opened by this audit. [Snapshot contract](sprint-batch-15-legacy-compatibility.md) |
| Curriculum and assessment | Ran content:check, the Batch 13 per-objective validator and the protected-artifact check. 215 objective IDs, ten DSA packs structurally valid. 193 objective diagrams have exactly two disconnected directed pairs. Main 81 built files, standalone 15, zero of 223 protected rubric values or long sentences detected. Build guard rejected a deliberate private import. Read public explanations and interview stems separately from that check. |
| Chrome 158 on macOS | Product, Tutor, Career, native Interview, DSA evidence, Problems and authenticated Theory browser journeys passed. The Theory suite reached 215 visual overviews, 215 revision and interview views, 517 internal links and the input-changing experiments in all subject groups. Product checked 1366, 820 and 390 CSS px. Dedicated lab sweep exercised all 26 objectives at 1366 and 390. Browser checks used the existing local built application. New source checks used the working tree. This documentation-only batch used the existing local release binaries and reran the installed offline subject fixtures. |
| Authored technical fixtures | Offline C++17 references passed 52 cases across ten packs. Java 21 matched 178 Collections examples, 11 generics examples and 126 generics configurations, 82 executable Core Java examples and ten negative compilations. Design passed 24 payment configurations, 20 parking states, six invalid operations and 16 capacity contests. Git/build/promotion/config/restore fixtures passed. Hibernate/PostgreSQL passed 7/7 and Spring passed 8/8. These validate named inputs and outcomes and leave other claims open. |
| Operational baseline | Batch 17 provides the restart watcher, duplicate-process guard, draft persistence and development protocol results. Current regression also exercised the existing-workspace launcher. Daily owner command remains `npm run dev:workspace`. The browser and API share one origin. Stop the previous launcher with Ctrl+C before first use of an updated launcher. [Startup](../README.md) |
| Deployment and availability | A session authorizes one owner of one database. An Internet deployment still requires verified environment separation, shared abuse controls, hosted HTTPS and cookie behavior, operational restore, current dependency review and owner approval. A second local copy on the same physical Mac shares its failure domain. Physical devices, human screen readers, installed voice quality and provider-level recovery remain outside the local result. [Production contract](production-deployment.md) |

## Daily experience observed

| Entry and task | What happened | Product judgment |
| --- | --- | --- |
| Home and navigation | The 390 px dark Today screen put a due exercise, its reason, estimated time and Open activity above the fold. No confirmed plan had an explicit empty state. The menu collapses on mobile. Home's Continue learning described how to get started with an empty visit history. | Good default for a short session. Adjust study session, Open planner and the navigation menu offer three planning routes. Preserve the first direct action. |
| Search and progress | Keyboard finder opens, selects an occurrence, public prompt or theory objective and returns focus on dismissal. The mobile public prompt search took 4 ms in the local harness. The demo discovery response was 178,787 bytes. Pattern counts, actual activity and exposure have distinct displays. | Useful for known targets. Forty visible results and public-only indexing make a vague query a poor way to recover a private piece of work. Avoid treating the heatmap as retained knowledge. |
| DSA Problems, workspace, notes and stars | Three widths passed current tests. The same occurrence reopened with its saved bookmark and notes. Tests included fast toggles, combined filtering, stale and failed writes. Chrome closed with a pending offline note, reopened, recovered the draft and saved it. | Preserve the accepted list and notebook. An external practice return still requires choosing the right occurrence or leaving its workspace tab open. Drawer → full workspace costs an extra decision on paths that use the drawer. |
| Tutor and Planner | Authenticated desktop and mobile exercised a budget, direct launch, alternatives, pause on one device and resume on another, expired session and failed-read retry. Desktop Planner showed availability first and separate generate/confirm actions. Mobile preview took 46 ms from click in the fixture. | Previews respect work and rest. On desktop the checkbox text wrapped to three lines with unused space beside the controls. Setting availability, context and a cap is appropriate on setup day. Do not require it on every study day. |
| Theory and labs | Index cover on the phone opens with a question about finding an order among scattered records. An empty continuation has no false progress. Predictions, revision views and the recorded isolation comparison worked in the product journey. | The index has a clear opening problem. In many other entries the object being tracked changes when the diagram changes, and the learner must infer how two states relate. |
| Interview and career | Finder opened a specific written question. Native Java timing, drafts, stale writes, sign-in recovery, completion and v5 export passed on desktop/mobile. A private project opened its contextual round. Mission, planner, interview and tutor tabs are close together. | Useful bridges already exist. There is still a jump from reading a debrief to changing a real engineering artifact. Private notes, project claims and public search have appropriately different visibility. |
| Loading, errors and mobile uncertainty | Tutor used controlled delayed evidence and a failed response followed by Retry. Unconfirmed writes retained drafts. Four fresh consecutive authenticated Tutor browser runs completed the mobile flow, including refresh and recovery. Batch 15 recorded a mobile Tutor timeout without a root cause. | Current success cannot explain the historical failure. Capture route, stage durations, dependency availability, selector state, viewport and trace on a future failure with synthetic data. Owner touch and screen-reader observation remains outstanding. |

## Canonical identity and advanced DSA

The early engineering audit counted 934 occurrences and 717 distinct URL strings. Adding House Robber IV and Maximum Profit in Job Scheduling took these to 936 and 719. Number of Ways to Arrive at Destination and Smallest Sufficient Team took them to 938 and 721. The present seed audit returned 542 + 183 + 213, exactly 721 distinct strings, 173 repeated addresses and four shared-address difficulty disagreements. The independent v5 file also returned 721 normalized addresses, zero unkeyed, 75 address groups with divergent normalized display titles, and 217 extra occurrences beyond the first. These are address identities. Semantic equality across providers and four historical difficulty mappings remain unresolved. Separate occurrence IDs still own every attempt, note and schedule. [Early counts and four exceptions](engineering-audit.md) · [Subsequent additions](curriculum-audit.md) · [Matcher](../src/api/webUrl.ts)

I ran the actual metadata family matcher against every seed joined to its topic. Rows below overlap. “Quick” counts distinct eligible occurrences *among the family's members*. A dedicated pack counts only under its intended teaching family. An MST-tagged occurrence with a shortest-path pack does not add an MST assessment. 85 occurrences (72 addresses represented among them) matched no family. Fifty addresses had no matched occurrence anywhere. For a confirmed precision failure, the minimum-spanning-tree results included Bus Routes, Bellman-Ford and Dijkstra's Algorithm. Bus Routes has pattern BFS but sits in “MST & Advanced”. Dijkstra’s Algorithm sits in “Shortest Path & Minimum Spanning Tree”. A broad roadmap section can supply the matching term even when the exercise asks a different question. Do not use those memberships to infer a misconception or suggest a missing prerequisite without further evidence. The audit evaluated the full catalog mechanically and checked concrete misclassifications. An expert has yet to individually adjudicate 721 semantic mappings. [Matcher](../src/api/dsaChallenge/insights.ts) · [Reviewed anchors](../src/api/dsaPilot.ts) · [Packs](sprint-batch-08.md)

| Family | Occurrences / addresses | Quick | Dedicated blind + changed-constraint pack | Next independent teaching target |
| --- | ---: | ---: | --- | --- |
| Arrays and hashing | 153 / 137 | 1 | — | Choose key equivalence and handle duplicate records |
| Two pointers | 63 / 51 | 0 | — | Show when moving an endpoint discards no solution |
| Sliding window | 29 / 28 | 1 | 1 | Break the monotone window assumption |
| Prefix sums | 12 / 12 | 0 | — | Offset a target on a signed stream |
| Binary search | 108 / 86 | 1 | 1 | Prove feasible bounds and termination |
| Linked lists | 81 / 56 | 0 | — | Reason about aliasing after a splice |
| Stack and monotonic stack | 67 / 53 | 0 | — | Resolve ties in nearest-greater queries |
| Queues and deques | 51 / 41 | 0 | — | Evict a stale candidate from a bounded deque |
| Trees and BSTs | 195 / 153 | 1 | 1 | Distinguish search order from traversal order |
| Heaps and priority queues | 47 / 40 | 1 | — | Update a priority without assuming an efficient search |
| Backtracking | 49 / 40 | 0 | — | Identify which state to undo on a failed branch |
| Greedy decisions | 44 / 43 | 1 | 1 | Supply an exchange argument and counterexample |
| Graph traversal | 98 / 93 | 4 | 1 | Change directedness and identify the reachable set |
| Topological ordering | 17 / 14 | 2 | 1 | Explain when multiple valid orders exist |
| Union-find | 11 / 11 | 1 | 1 | Distinguish connectivity from shortest distance |
| Shortest paths | 23 / 20 | 1 | 1 | Choose a method after a weight assumption changes |
| Minimum spanning trees | 34 / 29 | 1 | — | Contrast minimum total cost and single-source distance |
| Dynamic programming | 119 / 98 | 6 | 1 | State the minimal sufficient history |
| Knapsack | 11 / 11 | 2 | 1 | Change item reuse and justify update order |
| Subsequences | 26 / 24 | 1 | — | Reconstruct a witness through ties |
| Intervals | 13 / 13 | 1 | — | Change endpoint inclusivity and prove compatibility |
| Tries | 17 / 15 | 0 | — | Compare prefix lookup with exact-key lookup |
| Bit manipulation | 33 / 33 | 0 | — | Handle width and signedness at a boundary |

**Learning mechanisms.** All three sets support ordinary practice, code/notes, external links, status and scheduled return. Enhanced Quick Log, hint and solution exposure and 16 editable mistake categories cover 16 reviewed Set 1 occurrences. Ten of 23 families have one authored pack with three seeds each. First unassisted recognition and a changed-constraint choice plus predicted output can count. Showing a solution or repeating an exposed pack limits later credit. Opening the pack from a named, categorized exercise gives a contextual clue even with hidden answer keys. Four timed cases ask about constraints, approach, complexity, code and edge cases. Brute-force derivation, invariants, a complete unfamiliar implementation and spoken explanation have no general independent grader. New seeds of the same solution are weak evidence of far transfer. [Assessment rules](../src/api/dsaChallenge/mastery.ts) · [Interview and calibration scope](sprint-batch-08.md)

A repeated learner-confirmed label on distinct attempts can trigger remediation. Timed starts and server receipts are observations. Historical solved/shaky flags and self-rated confidence are weaker signals. Two reported independent attempts at least 24 hours apart, delayed independent recall and fresh correct blind and transfer checks constitute the bounded “demonstrated” rule. Optional pre-answer confidence can be compared with fixed grades, with too few rated cases shown as insufficient. A missing timer, mistake or verdict is unknown. Revision uses stored dates, recall and provenance. The owner has no demonstrated population-level or longitudinal gain from this software. Measure initial and delayed performance on new external exercises, tracking attempts, time, help, explanations and selection bias.

## External practice and company intelligence

**Provider coverage.** The full seed contains 700 LeetCode occurrences (525 addresses), 235 GFG (193), one InterviewBit (one) and two LintCode (two). It contains **zero Codeforces URLs**. The owner’s three preferred platforms therefore have different starting points. A Codeforces adapter needs an owner-selected external activity or a reviewed catalog entry before it can bind a verdict. A new URL alone cannot select an existing occurrence.

**Current loop.** From an existing attempt the explicit link records a workspace link-request observation. It cannot establish that the provider loaded or that the learner submitted. Select an occurrence, open the stored provider URL, solve on the external site, and return to the same CareerOS tab or resolve a pasted URL and choose the correct set. Selection itself creates no solved event. A timer measures elapsed session time, which can include breaks. An untimed report can omit elapsed time. Outcome, hints, prior solution exposure and optional reflection are learner inputs. Three actions confirmed a Quick Log in the disposable DSA browser test (448 ms of automation). Human time to finish and decide what to report remains unmeasured. Standard attempts remain available beyond the sixteen enhanced occurrences. A learner can keep a supporting submission link privately. An external judge-verdict observation has a typed contract but no live provider ingress. A workspace observation cannot acquire provider assurance through a client field. [Contract and replay limits](dsa-evidence-ingestion.md)

**Feasibility, platform by platform.**

| Method | Legitimate input and evidence boundary | Decision |
| --- | --- | --- |
| Manual, all three providers | Learner selects a normalized URL/occurrence, confirms their own outcome, assistance and optional link. Omit unknown duration or hints. Authenticated CareerOS writes require a stable operation identity. | Works today in the documented scopes. Make ordinary reflection skippable and measure five-to-ten-second human logging before adding fields. |
| MV3 explicit selection | A user gesture can grant temporary active-tab access. Pasted URLs and synthetic tabs provide a useful development path. Inspecting verdict DOM, intercepting requests or reading cookies would require different authority. Browser permission alone establishes none of those rights. | Feasible optional local client. Pair with a short-lived challenge, bind a revocable write-only credential to the workspace and origin, locally queue minimal versioned payloads, expire or discard pending data visibly. Resolve duplicates with a learner choice. Reject changed replays and cross-attempt rebinding. [Chrome activeTab](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab) |
| LeetCode and GeeksforGeeks | Their published terms restrict automated collection/access. A knowingly supplied personal result is a self-report. No authorized submission-verdict feed for this app was established. | Keep manual entry. Require provider permission for any proposed automated adapter. No subscription bypass, private endpoints or DOM extraction. [LeetCode terms](https://leetcode.com/terms/) · [GeeksforGeeks terms](https://www.geeksforgeeks.org/legal/terms-of-use/) |
| Codeforces | Documented user.status returns public submission records including provider IDs and verdict fields where available. Match contest ID plus problem index where supplied. A public handle alone establishes neither ownership nor independent solving. Pending/rejudged submissions need versioned observations. | Feasible opt-in after handle binding, applicable reuse and access review, request limits and error handling. Preserve source timestamp, submission ID and later correction, authenticate receipt server-side, and leave help/time/ownership unconfirmed unless separately evidenced. No connector was installed. [Methods](https://codeforces.com/apiHelp/methods?locale=en) · [Objects](https://codeforces.com/apiHelp/objects) |
| Scope limit | The existing key tuple binds source, producer and event ID inside the occurrence. An adapter that sees the same provider submission in two sets needs a workspace-level binding decision. A provider receipt, learner confirmation and CareerOS elapsed time answer different questions. | Verify exact retries, ambiguous matches, offline delivery, revoked pairing, sign-out, replay after response loss, v5 export/restore and source-claim rejection before enabling ingestion. No learner-code execution. |

**Company data.** The read-only v5 rerun reproduced 7/721 addresses (0.97%) and 10/938 occurrences (1.07%). Amazon covers four addresses/six occurrences, Microsoft two/three, Apple one/one. Seven public accounts, twelve problem references, five outside this curriculum, zero company-confirmed matches. Dates range from January 2025 to October 2026. Unknown remains useful because the ordinary difficulty, status and bookmark filters still work. Initials, names, dates, source kind, overflow and accessible disclosure carry the information even where artwork is unavailable. Keep trademark permission by asset and placement. The GitHub mark has a narrowly linked use. [Catalog, source and logo decisions](sprint-batch-17-final-functionality.md)

One additional public Amazon candidate report dated **16 March 2025** identifies five direct links in described interview rounds. Against the current seed they resolve to Path Sum (1 occurrence), Path Sum II (1), Intersection of Two Linked Lists (2), Word Break (2) and Longest Substring Without Repeating Characters (3). None already has a shipped public association. This gives a concrete upper bound for that one source of **five additional addresses and nine occurrences**, subject to provenance/reuse review at publication. Its OA section gives no identifiable questions. The current shipped counts remain 7 and 10. Record dated facts and attribution only. Manual curation can improve coverage incrementally. This sample cannot forecast reliable catalog-wide coverage. [Public candidate report](https://leetcode.com/discuss/post/6542280/amazon-sde-1-interview-experience-by-ano-e59a/)

No verified licensed bulk crosswalk to these exact provider addresses emerged. TrueInterview's CC BY 4.0 offer concerns its covered content. Third-party linked reports need separate review, and similar titles are insufficient. GitHub mirrors reproducing paid platform tags supply no demonstrated upstream permission. Official recruiting guides establish preparation guidance only. Accept optional learner reports with explicit private provenance and date, a correction/removal path, and no implied employer endorsement. [TrueInterview content license](https://github.com/kevin-2023-code/Tech-Interview-Questions/blob/main/LICENSE-CONTENT.md) · [Batch 17 source comparisons](sprint-batch-17-final-functionality.md)

## Tutor, Knowledge Engine and planning

The tutor really consumes historical activity, DSA attempts, Java outcomes, Theory assessment progress, interview sessions, preferences and bookmarks. Cards carry a source, reason, duration and destination. Session actions and estimated durations stay separate from learning records. The graph includes authored prerequisites and a few diagnostic edges. A Theory JVM transfer miss can lead to Java reference semantics, while opening a lesson changes no independent grade. The Career skill view reuses summaries and Planner can start an identified Tutor session. These are genuine connections. There is no general model that learns an individual's pace, maps private project evidence to tested capabilities or validates broad cross-domain mastery. [Ranking engine](../src/api/tutor/engine.ts) · [Scenario fixtures](../tests/tutor.test.ts)

| Synthetic history inspected | Output observed or asserted in the passing regression | Learner consequence |
| --- | --- | --- |
| Substantial DSA | Fixed 13 December clock, first 80 seeded occurrences with 62 solved, one shaky. Mixed 20-minute plan offered Revisit Longest Palindromic Substring (8 min) then a collection-choice diagnostic (10). A separate 65-row legacy fixture used actual linked activity outside pilot anchors. | Useful historical signal. Solved alone supplies neither independence nor graph proficiency. The switch to Java may be unwelcome in a short DSA day. |
| Weak graph/DP | A hint-dependent Number of Islands review produced Reconstruct Number of Islands (10). Regression also exercised two distinct confirmed traversal mistakes, a targeted repair and a real prerequisite. Dedicated DP anchors can record recognition/transfer. | Reproducible remediation on selected records. No diagnosis of which invariant was wrong on an arbitrary DP solution. |
| Working weekday | Ten-minute low-energy context with the 80-row history selected Atomic transactions (5) and Message queues and delivery (5). Availability fixture confirms that commute, sleep, exceptions and a separate weekend window constrain seven-day previews. | Fits the clock arithmetically. Two context switches in ten minutes merit owner comparison with one uninterrupted recall. |
| Java full-stack | Backend goal, Java priority and 20 min produced collections (10), service boundaries (5), aliasing/pass by value (5). The Full-Stack Developer template selects network, database, OOP and project. | A plausible backend session. No browser-rendering, accessibility or client-state skill can become the learner's next full-stack exercise. |
| Returning after interruption | A revisit occurrence due in October produced Recall Number of Islands (8) plus collections (10). Ending unfinished plans creates no new backlog. | Can restart quickly. No measured decay estimate, recovery interview or phased return calibrated to time away. |
| Uneven theory | Fresh regression supplied an actual failed JVM transfer and checked the named Java prerequisite under its evidence reference. A separate Hibernate preference with empty evidence offered persistence context first. | A miss and an interest have different meaning. An unassessed Hibernate preference should never mark Hibernate weak. |
| Near interview | With a stored interview two days away and a normal 20-minute budget, output was identical to the no-date control. The dated rehearsal candidate is 30 minutes and gets filtered out. Interview context and longer budgets can select it. | A confirmed product gap for short sessions. Offer a deadline-specific shorter rehearsal or explain the missing fit. Make the prerequisite and the opportunity cost visible. |

**Cost choices.** A free deterministic baseline can use authored diagnostic edges, case trees, recency, budget and disclosed uncertainty. A local or offline authoring assistant is optional and still requires human editorial review and private-content controls. A hosted model could generate a novel contextual follow-up or tentative free-text critique. Treat that as opt-in formative feedback, track costs, require consent per data scope, and keep a complete offline/manual route. No credential, subscription entitlement, model grading or paid voice is assumed. There is no present need for an AI service to implement the next batch.

## Interview Lab, engineering practice and career

The written bank has **223 distinct stems**. I inspected their topics and learner tasks. The 215 public stems align one-to-one with the objective rows below. The server generates the next written follow-up from seven stock alternatives selected by subject prefix or experience lens. It does not interpret the submitted answer to choose the next question. This is a concrete limit even though all rubrics are distinct. The eight additional case stems were also inspected. They comprise three project, three behavioral, one LLD and one HLD. All 223 have distinct current server-held self-review rubrics. That count measures rubric disclosure. An independent exam requires a distinct task and controlled exposure. A prior learner may know the public lesson or a similar design even on a fresh local account. Native 51 Collections and 60 Core Java items and four timed DSA cases use different assessment contracts. The Java banks overlap with public practice on 24 and 10 items respectively. No protected response, rubric or answer is reproduced here. [Disclosure audit](sprint-batch-13-release.md) · [Interview UI](../src/components/career/Rounds.tsx)

| Interview area | Actual depth | Gap and appropriate response |
| --- | --- | --- |
| Online assessments and DSA | Timed fixed cases, hints/exposure, stage checkpoints, code draft, written reasoning, debrief and optional reflection. Actual online solving goes to external profiles. | No general OA verdict ingestion or blind multi-pattern series. Build reviewed constraint variants and manual/provider evidence with provenance. |
| Java, Spring Boot, SQL/DBMS and CS fundamentals | Two native Java banks can score fixed outputs. Written questions cover 25 Java, 15 OOP, 30 Spring, 25 DB and 15 Hibernate objectives, plus 20 OS and 20 network. Time, response locking and explicit disclosure work. | Prose quality, depth of reasoning and oral clarity remain unevaluated by the program. Use bounded follow-ups that test a changed assumption, with human review of alternative defensible answers. |
| LLD and HLD | Twenty and 25 public stems, plus one additional case each. Can discuss ownership, estimates, failure, interfaces and trade-offs. | Drawing and defending an evolving design, estimating with units and revising after new constraints need linked artifacts and branching scenarios. |
| Projects, behavioral and communication | Six additional stems, project reference, timed writing, authored follow-up, STAR self-review and a saved ungraded follow-up. | No verified personal contribution, adaptive conversation, voice or interviewer judgment. Prompt the learner to attach evidence or mark a claim personal. |
| Machine coding | Java practice, stored code, four timed DSA cases and project notes are adjacent building blocks. | Missing a timed external repository change, tests, design explanation, debrief and independent review. Use learner-run tools or a human review. No in-platform judge. |
| Full mock and feedback | A written queue can attach a completed native section. Editioned disclosure, retries, expired rounds and previous exposure are handled. | Deterministic authored branches can react to explicit choices, failed predictions or a self-selected gap. Free-form, unanticipated semantic follow-ups need a human or optional model. Human-interviewer equivalence has no evidence. |

**Software Engineering Lab.** The 22 assessed Java lessons, Spring MVC, JPA, transaction, test and deployment examples, Git demonstrations and distributed-system exercises make substantive teaching ingredients. The learner still cannot follow a single practical brief through a REST contract, persistence model, authorization rule, failing test, diagnosis, fix, reviewed change and measured rollout. No first-class frontend subject appears among ten manifests. Browser networking and CORS cover only part of frontend engineering. Missing areas include semantic forms, layout/reflow, JavaScript asynchrony, client state, keyboard access, component testing, loading/retry and rendering performance. Teach these with original fixtures and artifacts from a learner-controlled repository. A production React app is insufficient evidence that the learner has practiced them.

The early theory architecture explicitly identified Backend Engineering and Distributed Systems as candidate learning mechanisms. The four navigable paths include a backend journey, while the subject index has neither of those as a standalone track. Spring replay, HLD replication, outbox and cache invalidation supply real coverage. Acknowledgement under failure, fencing an old writer and reasoning about a changed consistency requirement across those examples need a coherent practical assessment. [Original subject map](theory-learning-architecture.md)

**Project Studio and Career Center.** Mission Control stores learner-entered objective, technologies, architecture, contribution, decision, setback, outcome and interview discussion. A milestone has subject, target, criterion and evidence note. A project can open its interview rehearsal. The existing model has no project-linked implementation stages with acceptance tests, reviewable design records, before/after evidence, versioned README or portfolio assembly. An application records company, role, link, stage, dates, follow-up and outcome, including offer/rejected. Five role templates and self-assessments support gap review. Referral relationships, resume bullet evidence, resume editions and a review of which project evidence supports a particular application are absent as dedicated workflows. A private “portfolio” flag has no publishing effect. The dated planner, weekday/weekend schedules, editable application history, honest unknowns and weekly preview should carry into the future work. Manual source links and learner confirmation remain the authority for opportunities and outcomes. Career journal capacity is 2,500 events or 2,000,000 serialized bytes. Capacity planning and recovery precede any richer private artifact storage. [Career fields](../src/api/career/contract.ts) · [Planner and journal semantics](sprint-batch-10.md) · [Later corrections](sprint-batch-13-release.md)

## Theory Studio · what was reviewed

**Substantive coverage.** I read the public technical explanation and English interview stem of **215/215** objectives in the six content modules, checked the stated teaching distinctions by subject and compared the reusable learning modes with the underlying material. All 215 have public revision/recall material, a visual relationship and an interview stem. A revealed explanation or self-review is practice. The per-objective inventory identifies the actual teaching distinction plus a testable improvement and proposed medium for every objective. It does not imply that every model output, edge of every diagram, translation, pacing choice or protected rubric was independently revalidated. Two technical claims were checked against current primary specifications, and the Git wording below was tested on a fresh example. There was no independent subject-expert sign-off on any of the 215 objectives. The two specification spot-checks concerned java:memory-model and db:isolation. The separate Git counterexample concerned devops:git. The remaining 212 received the stated editorial read and applicable authored fixture checks. No objective received a human delayed learning-outcome review in Batch 18. Aggregate authored fixture results below support particular examples. They cannot certify all prose, media or transfer cases.

| Subject | Finding from content, with its instructional implication |
| --- | --- |
| Java / OOP | The reference-copy text distinguishes mutating a shared object from rebinding a parameter. The monitor example correctly requires a release and subsequent acquisition of the same monitor. A learner can still read the answer before reasoning about a different program. Preserve object identity across code, state and counterexample. Use a code diff for interface design. [Java memory model](https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html) |
| DBMS / Hibernate | PostgreSQL 17 snapshot timing is correctly bounded to ordinary reads and first non-control statement. The Hibernate query count is tied to a fixed cache/batching configuration. Comparing plans, row multiplicity and rollback visibility are better experiments than animating SQL terminology. [PostgreSQL isolation](https://www.postgresql.org/docs/17/transaction-iso.html) |
| OS / Networks | TLB miss versus page fault, runnable versus blocked and ACK versus application consumption are explicitly distinguished. Generic paired arrows underspecify time/order. Add competing worker timelines or persistent packet/byte coordinates when order matters. |
| Spring | Proxy self-invocation and outer transactions are distinguished. The content separates binding, validation, policy and storage. Carry one request ID through observed response and committed database state, then ask which boundary can explain a new failure. |
| LLD / HLD | Idempotent replay, queue redelivery, cache races, CAP and consistency have bounded statements. A reference sketch can reveal one design too soon. Draw state ownership first, require explicit requirements, and accept alternatives under changed constraints. |
| DevOps | Digest promotion, restart versus replacement and probe roles are useful. **Confirmed technical correction needed in devops:git.** Its misconception text says that a clean merge guarantees syntax-level integration. Two branches each renamed a different top-level binding to the same name. Both branches parse. Three-way git merge-file exited 0 and node --check on the merged JavaScript exited 1. Teach that Git merged the text without a conflict and the language toolchain must validate the result. [Lesson source](../src/theory/devops/content.ts) · [Git's merge behavior](https://git-scm.com/book/en/v2/Git-Branching-Basic-Branching-and-Merging) |

**What the media deliver.** Static diagrams and concise explanations cover all objectives. Exactly 26 are indexed for both Watch and Explore. The other 189 lack that dedicated pair in the catalog, though some link to deep episodes or native Java teaching. Ten subject case previews add predict/reveal. Four guided paths and dedicated episodes, including the index film, extend beyond that flag. The index tracks the same order across physical page illustrations and a learner-controlled search. Many Watch chapters instead animate labels and edges within discrete diagrams. A change of diagram after a timer advances is a sequence of narrated visual slides. Explore mutates bounded inputs and displays a modeled consequence. That interaction has more instructional value when the learner first commits to a prediction. Independent assessment uses a separate server record with assistance/exposure rules.

I opened each of the following 26 **actual catalog objectives** at both viewport sizes, played/paused, selected the last chapter, switched language, checked displayed captions and entered Explore. DB isolation uses links to a dedicated player and passed after using that entry. All 52 combinations fit horizontally. The authenticated Theory suite separately exercised the domain-specific model inputs, checked distinct predictions and completed protected handoffs. Chrome started the installed Isha voice in English and Hinglish. This verifies speech dispatch and language switching on this Mac. Chapter selection verifies seeking at a chapter boundary. The product journey additionally tested native timeline seeking in the supplemental 16-second silent database recording with four English cues. Chapter captions and lesson animation share a clock. TTS uses installed local voices on loopback and can resume only at the next cue following a seek. Human fluency, intelligibility at all speeds, word-level alignment and uninterrupted comprehension have **zero listening-panel observations**. Local TTS is distinct from a recorded voice actor. There is no need to purchase narration to fix unclear diagrams. [Player](../src/theory/film/WatchFilm.tsx) · [Narration boundaries](theory-narration.md)

**Pacing measurement.** I counted whitespace-delimited words in the displayed English and Hinglish captions for all 82 chapters across the 26 indexed labs and divided by the actual duration at 1×. The median English / Hinglish rates were 114 / 114 words per minute. The final nine-second composition chapter displayed 32 English words and 29 Hinglish words (213 and 193 words/minute) while the diagram also changed. This is a specific chapter to shorten, lengthen or split in 19C. These rates measure on-screen reading load. Audio intelligibility needs a listening trial. The owner should try that chapter at their usual speed and in silence.

| Labs (chapters × lesson runtime) | Visual/interaction audit and proposed change |
| --- | --- |
| Hash lookup, counter, composition, dispatch (each 3 chapters, 27 s) | Each Watch uses chapter diagrams. Explore separates hash/equality, thread interleaving, wrappers or dispatch. Keep the same key, task or receiver on screen when the deciding property changes. Nine seconds per scene leaves little time to read code and a bilingual cue together. |
| SQL joins (3, 30 s), isolation (5, 49 s), entity state (5, 50 s), N+1 (3, 30 s) | Pair matching and NULL-extension need row identities. Isolation keeps reader/writer state visible across a commit. Keep detached versus merged objects visibly separate. Vary parent cardinality alongside query count so a single joined query has a visible cost. |
| CPU scheduling, paging, deadlock and website diagnosis (each 3, 30 s) | Queue order, address translation, lock waits and earliest failed network stage have observable consequences. The scheduler timeline supports motion. A fault classification or network diagnosis often deserves a frozen incident trace and alternative hypothesis. |
| Spring request, validation, transaction and idempotency (each 3, 33 s) | Watch describes request boundaries through chapter diagrams. Explore changes routing, rejection, transaction or replay conditions. Keep a request and its committed effect on the same screen when decisions diverge. |
| Payment strategy and parking lot (each 3, 37 s) | Use a substitutable policy and a bay/ticket lifecycle. A change to a class diagram shows structure. An alternative policy with the same tests demonstrates the contract. |
| Scaling (3, 34 s), cache (3, 36 s), delivery (3, 38 s), shortener (3, 36 s) | Model bottlenecks, stale values, redelivery and system choices. Inspect quantities with units and clocks. Ask for a changed assumption before showing the sample architecture. |
| CI, containers, probes and release (each 3, 37 s) | Track one artifact digest, file, container identity or request cohort. Stage diagrams are appropriate to an overview. A failure at a selected boundary should visibly change the downstream state. |

## Reproducing the evidence

Use the repo's isolated test-environment fixture, a new disposable loopback replica and an installed Chrome. Leave owner credentials and provider accounts out of the process. Run `npm run audit:catalog`, the read-only `scripts/audit-company-catalog.ts` on the independent v5 copy, `npm run content:check`, and the two read-only Batch 13 curriculum/artifact checks. To reproduce family counts, join the three published seed arrays to their own topic arrays by topic slug and set. Apply the production patternMembers to each family, group the returned occurrence IDs by problemAddress, and count pilotOccurrence matches. Count the complement of the union separately at both address and occurrence level.

Run `npm test` with DSA_TEST_MONGO_PORT set to that disposable replica. For browser evidence use tests/product-browser.mjs, tutor-browser.mjs, career-browser.mjs, interview-browser.mjs, dsa-evidence-browser.mjs, problems-browser.mjs and theory-workspace-browser.mjs. Redirect optional captures to a temporary directory. To reproduce pacing, select each indexed Watch objective, each chapter and each language. Count whitespace-delimited caption words and divide by elapsed lesson minutes between the selected chapter and the next chapter or the end. For the Git counterexample, use a temporary three-way merge of two valid JavaScript files that independently rename separate top-level bindings to the same name, then parse the merged file. Keep the snapshot verifier's pinned digest and generated-destination rule. [Application and verification commands](../README.md) · [Restore procedure](sprint-batch-15-legacy-compatibility.md)

## Completion ledger

| Boundary | Decision |
| --- | --- |
| Accepted daily software | Preserve original records, independent recovery, external links, occurrence-level progress, bookmarks, Notes, healthy Tutor navigation and planner confirmations. Regressions and browser runs establish local functional behavior. |
| Established educational assets | Preserve 215 objective IDs, 26 lab entries, public/protected boundaries, 22 native Java lessons, ten DSA packs and four timed cases. Editorial quality and learner transfer have separate gates. |
| Confirmed defects or gaps | Correct the clean-merge teaching claim. Review inaccurate pattern tagging. Add a usable short deadline path. Build substantive external engineering practice, frontend learning, project milestones/evidence and career artifact workflows. |
| External and human gates | Wider lawful company coverage, provider verdict permissions, voice comprehension, actual-device accessibility and delayed owner experience remain open. Keep the original mobile Tutor timeout unresolved until traced. |
| Release decision | Audit complete for the stated evidence boundaries. Independent final release verification follows implementation and owner learning review. No release approval, push or deployment. |

## Objective-level improvement inventory

Each ID is stable and also locates its public interview stem. Every row received an editorial read of its core public explanation and stem. **Teaching focus** is the actual authored diagram conclusion, which identifies the technical proposition inspected. **Visual today** identifies the indexed Watch/Explore pair or a shorter visual path and its diagram topology. An overview, quick-revision sheet and English explanation prompt supply retrieval practice. The 26 paired paths add bilingual cues and an experiment. Elsewhere, availability of a linked episode or local voice varies. A topic-level protected assessment does not establish that each objective has a fresh independent case. Technical accuracy beyond the stated review, subjective depth, unaided transfer, spoken explanation, Hinglish comprehension and revision after delay remain open per row. For each proposed task, collect a first prediction, explanation, assistance and later unfamiliar response separately. Choose the suggested medium where it makes state or code easier to inspect. This column interprets the manifest’s preferred format for future work and describes no shipped feature.

### Core Java

| Objective | Teaching focus in the current lesson | Visual today | Proposed medium | Changed case to author or verify |
| --- | --- | --- | --- | --- |
| `java:types` | Copied values | Overview, paired arrows | annotated still | Trace two assignments when the referenced list is later cleared |
| `java:scope` | One name ends at the block | Overview, paired arrows | annotated still | Remove a block-local name while a field still points at its object |
| `java:reference-copy` | Shared object, separate parameters | Overview, other node layout | causal trace | Predict caller-visible changes after append, reassignment and a second append |
| `java:method-calls` | Assignment happens in the caller | Overview, paired arrows | causal trace | Ignore one returned replacement and assign the next |
| `java:null` | Unboxing needs an object | Overview, paired arrows | side-by-side comparison | Contrast missing versus present-null map entries before unboxing |
| `java:strings` | Equal text can have two identities | Overview, paired arrows | side-by-side comparison | Compare a request string with a literal and an equal fresh value |
| `java:string-building` | Accumulate, then publish | Overview, paired arrows | code walkthrough | Choose a representation for one log line and a thousand-line export |
| `java:exceptions` | Handle where recovery is possible | Overview, paired arrows | architecture / state diagram | Translate a boundary failure while retaining its underlying cause |
| `java:resources` | Close in reverse order | Overview, other node layout | code walkthrough | Make two resources fail during close and trace suppression order |
| `java:generics` | Producer and consumer roles | Overview, paired arrows | code walkthrough | Reverse a producer and consumer in a bounded copy signature |
| `java:collections` | Choose by contract and workload | Overview, paired arrows | side-by-side comparison | Change uniqueness, stable order and indexed-read requirements separately |
| `java:equality` | One bucket can hold several keys | Watch + Explore, paired arrows | parameter experiment | Change a stored key before looking it up with a fresh equal key |
| `java:comparators` | Compare primary key, then tie-break | Overview, paired arrows | parameter experiment | Order equal deadlines with extreme integer priorities |
| `java:views` | Same elements, different structure | Overview, paired arrows | parameter experiment | Mutate an element after copying the list structure |
| `java:iteration` | Mutate through the current iterator | Overview, paired arrows | parameter experiment | Choose a supported removal when traversal must continue |
| `java:lambdas` | Behavior needs a target type | Overview, paired arrows | code walkthrough | Capture a list, then change its contents after creating the lambda |
| `java:optional` | Eager argument, lazy supplier | Overview, paired arrows | side-by-side comparison | Count repository calls on cache hits for two fallback expressions |
| `java:streams` | Nothing flows until consumption | Overview, paired arrows | causal trace | Predict which intermediate callbacks a short-circuit terminal needs |
| `java:collectors` | Group or resolve collisions explicitly | Overview, paired arrows | parameter experiment | Resolve a duplicate business key with a documented tie policy |
| `java:class-loading` | Build and run are distinct | Overview, paired arrows | architecture / state diagram | Sort failure timelines by compile, load, link and initialize |
| `java:reachability` | The owner outlives the call | Overview, other node layout | parameter experiment | Remove two root paths in different orders and mark eligibility |
| `java:memory-model` | Publish across an agreed edge | Overview, other node layout | parameter experiment | Compare publication through the same monitor and two distinct monitors |
| `java:atomicity` | Concurrent updates need one operation | Watch + Explore, other node layout | parameter experiment | Protect an invariant across a stock counter and its reservation record |
| `java:executors` | Submission is not completion | Overview, paired arrows | causal trace | Return failure from a task owned by a shared executor |
| `java:cancellation` | A request needs cooperation | Overview, paired arrows | parameter experiment | Cancel after the external operation accepted the request |

### OOPs

| Objective | Teaching focus in the current lesson | Visual today | Proposed medium | Changed case to author or verify |
| --- | --- | --- | --- | --- |
| `oop:classes` | Shared policy, separate state | Overview, paired arrows | side-by-side comparison | Move one shipment through a transition and inspect a second instance |
| `oop:constructors` | Reject bad state at the boundary | Overview, paired arrows | code walkthrough | Reject inconsistent amount and currency before publishing the object |
| `oop:encapsulation` | One route to valid change | Overview, paired arrows | code walkthrough | Show how a mutable collection getter bypasses a valid transition |
| `oop:records` | Shallow can be enough | Overview, paired arrows | causal trace | Mutate a nested record component after a shallow defensive copy |
| `oop:interfaces` | The caller owns an expectation | Overview, paired arrows | code walkthrough | Test an implementation that accepts a valid request but violates its result contract |
| `oop:composition` | Swap behavior at a narrow boundary | Watch + Explore, paired arrows | side-by-side comparison | Swap transport and trace-wrapper order with the same caller |
| `oop:inheritance` | A subtype keeps the caller contract | Overview, paired arrows | side-by-side comparison | Specify the precondition that an apparently convenient subtype breaks |
| `oop:dispatch` | Signature first, receiver second | Watch + Explore, paired arrows | causal trace | Change declared argument type while preserving the runtime receiver |
| `oop:abstract-types` | Choose contract or lifecycle base | Overview, paired arrows | side-by-side comparison | Choose shared lifecycle or shared capability for unrelated transports |
| `oop:enum-models` | Allow only explicit alternatives | Overview, paired arrows | code walkthrough | Add a state between two persisted states without relying on ordinal |
| `oop:sealed-models` | Known result shapes | Overview, other node layout | code walkthrough | Introduce a new subtype with an older consumer still deployed |
| `oop:object-contracts` | Logical identity survives copying | Overview, other node layout | side-by-side comparison | Retrieve equal identifiers after mutable delivery state changes |
| `oop:dependency-direction` | Policy depends on its own port | Overview, other node layout | architecture / state diagram | Replace an outbound SDK and identify the tests that should survive |
| `oop:behavior-refactor` | Split reasons to change | Overview, paired arrows | incident walkthrough | Add metrics without changing delivery count or error type |
| `oop:model-interview` | Assign ownership before choosing types | Overview, paired arrows | design or interview walkthrough | Defend ownership boundaries when successful dispatch loses its acknowledgement |

### DBMS and SQL

| Objective | Teaching focus in the current lesson | Visual today | Proposed medium | Changed case to author or verify |
| --- | --- | --- | --- | --- |
| `db:relational` | One team, many staff rows | Overview, paired arrows | annotated diagram | Add repeat memberships for the same employee at different times |
| `db:constraints` | Invalid rows stop at the write boundary | Overview, paired arrows | code walkthrough | Compare missing price, zero price and duplicate SKU at insert time |
| `db:filtering` | WHERE keeps only true | Overview, paired arrows | code walkthrough | Predict a predicate on NULL before applying a NOT |
| `db:joins` | Each matching pair produces a row | Watch + Explore, paired arrows | parameter experiment | Move an optional-side condition from ON into WHERE |
| `db:aggregation` | Reduce rows into groups | Overview, paired arrows | code walkthrough | Count a team with no rows and another with two rows |
| `db:subqueries` | Ask whether a matching row exists | Overview, paired arrows | side-by-side comparison | Compare anti-join results after inserting a single NULL |
| `db:cte` | Name a query step | Overview, paired arrows | causal trace | Choose refresh semantics for a shared report used in two transactions |
| `db:windows` | Keep each input row | Overview, paired arrows | parameter experiment | Rank tied rows and trace ROWS versus peer-based frames |
| `db:normalization` | Store a fact where its determinant lives | Overview, other node layout | incident walkthrough | Change a team name in a write model and a delayed read model |
| `db:transactions` | One order and one reservation | Overview, paired arrows | architecture / state diagram | Choose a commit boundary when a remote service times out |
| `db:conditional-update` | Check and claim together | Overview, paired arrows | parameter experiment | Change which conditional writer commits and compare both receipts |
| `db:isolation` | Statement snapshot versus transaction snapshot | Watch + Explore, paired arrows | parameter experiment | Move a commit before the first read and between the two reads |
| `db:locks` | Two workers can wait on each other | Overview, paired arrows | parameter experiment | Reverse one of two workers' lock acquisition orders |
| `db:mvcc` | Reader and writer can see different versions | Overview, paired arrows | causal trace | Retain a long reader while a writer replaces the row twice |
| `db:wal` | Log record before the changed page | Overview, paired arrows | causal trace | Recover a change with a durable log and dirty data page |
| `db:pages` | Rows live in pages | Overview, paired arrows | causal trace | Add another qualifying row on the last data page |
| `db:b-tree` | Separators route to candidate leaves | Overview, paired arrows | parameter experiment | Decide when a leaf entry still requires heap visibility work |
| `db:index-range` | Once positioned, advance through leaves | Overview, other node layout | parameter experiment | Move the exclusive upper endpoint across a page boundary |
| `db:composite-index` | The ordered key begins with a prefix | Overview, paired arrows | parameter experiment | Change equality on the first column to a range |
| `db:query-plan` | Compare estimate with observed work | Overview, paired arrows | incident walkthrough | Interpret estimates against actual rows multiplied by loops |
| `db:index-cost` | Read benefit, write work | Overview, paired arrows | side-by-side comparison | Compare an import-heavy day with a point-lookup benchmark |
| `db:pagination` | Continue from an ordered key | Overview, paired arrows | side-by-side comparison | Insert another row with the last page's exact timestamp |
| `db:backup` | Replay from a retained base | Overview, paired arrows | incident walkthrough | Choose a recovery point after accidental deletion reached a replica |
| `db:replication` | Commit can precede replica visibility | Overview, paired arrows | parameter experiment | Place a read immediately after a confirmed write during standby lag |
| `db:db-interview` | Protect the invariant at its owner | Overview, paired arrows | design or interview walkthrough | Resolve a lost response for a seat hold after its expiry time |

### Operating Systems

| Objective | Teaching focus in the current lesson | Visual today | Proposed medium | Changed case to author or verify |
| --- | --- | --- | --- | --- |
| `os:processes` | A running program has its own context | Overview, paired arrows | annotated diagram | Follow an inherited descriptor and a private mapping across processes |
| `os:threads` | Share memory, keep separate execution state | Overview, other node layout | side-by-side comparison | Show two private stacks reaching the same mutable queue |
| `os:syscalls` | Cross a checked privilege boundary | Overview, other node layout | causal trace | Contrast an immediately available pipe read with a blocked one |
| `os:scheduling` | Policy changes who runs first | Watch + Explore, other node layout | parameter experiment | Introduce one late short job and compare response and wait time |
| `os:context` | Resume the chosen thread where it left off | Overview, paired arrows | causal trace | Trace the same thread through a syscall versus timer preemption |
| `os:vm` | Each program sees its own address space | Overview, paired arrows | annotated diagram | Observe offset movement after duplicating a descriptor |
| `os:paging` | Translate the page and retain the offset | Watch + Explore, other node layout | parameter experiment | Rename and unlink while another process retains an open handle |
| `os:faults` | Classify whether a fault can be repaired | Overview, paired arrows | parameter experiment | Wake two consumers for one ready socket and explain the second result |
| `os:memory-mapping` | Access file data through memory | Overview, paired arrows | causal trace | Split one message across two reads and repair the framing |
| `os:files` | An integer names a kernel reference | Overview, paired arrows | code walkthrough | Trace a child that exited before its parent reaped it |
| `os:filesystem` | A pathname lookup finds an object | Overview, paired arrows | annotated diagram | Give two processes the same virtual page and different physical frames |
| `os:sync` | Protect the invariant, or count permits | Overview, paired arrows | side-by-side comparison | Compare a TLB miss with a valid resident translation and a missing page |
| `os:conditions` | Wait for state, then recheck it | Overview, other node layout | parameter experiment | Classify a zero-fill, copy-on-write and protection fault by consequence |
| `os:deadlock` | An ownership cycle prevents progress | Watch + Explore, paired arrows | parameter experiment | Compare two readers after a private versus shared mapped write |
| `os:ipc` | Pick an ownership and synchronization boundary | Overview, paired arrows | side-by-side comparison | Release a permit on a failed path without unlocking another owner's mutex |
| `os:io` | Wait for bytes or wait for a signal | Overview, paired arrows | side-by-side comparison | Wake multiple waiters after adding one item and recheck the predicate |
| `os:signals` | Ask for shutdown, then reap | Overview, paired arrows | causal trace | Break a wait cycle by changing only one acquisition order |
| `os:containers` | Isolation and accounting solve different problems | Overview, paired arrows | annotated diagram | Distinguish a restricted PID view from a CPU limit using two observations |
| `os:observability` | Measure where work spends time | Overview, paired arrows | incident walkthrough | Choose a second measurement after a misleading low average CPU reading |
| `os:os-interview` | Compare blocked and runnable time | Overview, paired arrows | design or interview walkthrough | Reduce worker count under measured contention and predict the result |

### Computer Networks

| Objective | Teaching focus in the current lesson | Visual today | Proposed medium | Changed case to author or verify |
| --- | --- | --- | --- | --- |
| `net:layers` | Each layer supplies a different service | Overview, paired arrows | annotated diagram | Track which address changes at each hop across two LANs |
| `net:url` | Name the service and resource | Overview, paired arrows | annotated still | Change only port, fragment or hostname and classify origin |
| `net:dns` | Follow referrals to an authority | Overview, paired arrows | parameter experiment | Trace a referral after a cached delegation survives but the answer expires |
| `net:dns-cache` | An absence can be cached | Overview, paired arrows | parameter experiment | Distinguish a cached name error from a missing record type |
| `net:ip` | Forward to the most specific next hop | Overview, other node layout | causal trace | Route one address covered by a default, a /16 and a /24 |
| `net:cidr` | Prefix fixes the leading bits | Overview, paired arrows | parameter experiment | Compare inclusion and assignment at a /31 boundary |
| `net:lan` | Find the local next-hop link address | Overview, paired arrows | side-by-side comparison | Choose the link destination for a remote host off the subnet |
| `net:nat` | Configure a host, then translate at a boundary | Overview, paired arrows | causal trace | Trace a second outbound connection through a reused public address |
| `net:transport` | Choose a stream or datagrams | Overview, paired arrows | side-by-side comparison | Choose delivery semantics for messages with stale deadlines |
| `net:tcp` | Establish both directions, close them separately | Overview, paired arrows | causal trace | Half-close one direction and predict what the reverse channel can do |
| `net:tcp-loss` | Three separate limits on progress | Overview, paired arrows | parameter experiment | Drop one earlier segment and interpret a later cumulative ACK |
| `net:tls` | Authenticate the service and protect traffic | Overview, paired arrows | causal trace | Compare TCP reachability with failed requested-name verification |
| `net:http` | A request has semantics above transport | Overview, other node layout | causal trace | Replace a connection while keeping the valid session cookie |
| `net:http-cache` | Reuse a response or ask if it changed | Overview, paired arrows | parameter experiment | Revalidate a stale representation for two different Vary keys |
| `net:http-versions` | Keep semantics and change the framing | Overview, paired arrows | side-by-side comparison | Lose one stream's data while two requests share a connection |
| `net:proxies` | Place the intermediary on the correct side | Overview, paired arrows | annotated diagram | Localize a 503 from separate proxy and origin observations |
| `net:load-balancing` | Send new work to eligible instances | Overview, paired arrows | parameter experiment | Balance few busy HTTP/2 connections among idle backends |
| `net:websocket` | Match the direction to the update pattern | Overview, paired arrows | side-by-side comparison | Resume a one-way event stream after a missing event ID |
| `net:timeouts` | Spend a bounded time budget | Overview, paired arrows | incident walkthrough | Budget a retry after a write acknowledgement timed out |
| `net:net-interview` | Find the earliest boundary with failed evidence | Watch + Explore, paired arrows | design or interview walkthrough | Distinguish DNS failure, stale HTTP cache and stale application data |

### Spring Boot

| Objective | Teaching focus in the current lesson | Visual today | Proposed medium | Changed case to author or verify |
| --- | --- | --- | --- | --- |
| `spring:boot` | Boot assembles a Framework application | Overview, paired arrows | causal trace | Remove a conditional dependency and inspect startup evidence |
| `spring:di` | Policy declares what it needs | Overview, paired arrows | code walkthrough | Use a fake dependency to exercise a real error contract |
| `spring:beans` | Choose who owns state | Overview, paired arrows | causal trace | Inject a prototype into a singleton and trace its actual lifetime |
| `spring:autoconfig` | Registration and conditions are distinct | Overview, paired arrows | causal trace | Add an explicit bean, then inspect the condition report |
| `spring:configuration` | Feed settings from outside the artifact | Overview, paired arrows | parameter experiment | Change precedence of two safe dummy values and identify the winner |
| `spring:profiles` | Switch wiring by environment | Overview, paired arrows | side-by-side comparison | Switch local wiring without changing the business rule being tested |
| `spring:mvc` | Follow one order from HTTP to a committed row | Watch + Explore, paired arrows | causal trace | Trace a malformed body and a valid body to their stopping points |
| `spring:validation` | Find the boundary that stopped the request | Watch + Explore, paired arrows | code walkthrough | Compare invalid JSON, invalid quantity and insufficient inventory |
| `spring:errors` | Expose a stable contract with useful status | Overview, paired arrows | code walkthrough | Return the same public error shape from two different boundaries |
| `spring:service` | Give each decision an owner | Overview, paired arrows | architecture / state diagram | Move a DTO mapping outside the session and inspect dependencies |
| `spring:transactions` | Rollback depends on the intercepted boundary | Watch + Explore, paired arrows | causal trace | Compare an external proxy call with self-invocation inside another transaction |
| `spring:propagation` | Join or suspend the outer transaction | Overview, paired arrows | parameter experiment | Exhaust a tiny pool with independent inner transaction requests |
| `spring:repositories` | Keep repository and schema responsibilities separate | Overview, paired arrows | code walkthrough | Compare issued SQL, rollback and durable state after repository save |
| `spring:pagination` | Sort and bound what the caller can read | Overview, paired arrows | code walkthrough | Insert a tied sort value while requesting a second page |
| `spring:security-boundary` | Identity and permission answer different questions | Overview, paired arrows | architecture / state diagram | Check identity, role and resource ownership as separate decisions |
| `spring:security-filters` | Reject before the controller runs | Overview, paired arrows | causal trace | Choose between two matching chains using order and matchers |
| `spring:cors` | Server declares readable cross-origin responses | Overview, paired arrows | side-by-side comparison | Trace a preflight and actual request as distinct interactions |
| `spring:csrf` | Verify the user intended a state change | Overview, paired arrows | incident walkthrough | Classify a browser mutation by how the credential is attached |
| `spring:testing` | Use a fast check and one real path | Overview, paired arrows | side-by-side comparison | Choose a slice and a storage test for one refusal guarantee |
| `spring:integration-tests` | Observe stored state after the boundary | Overview, other node layout | code walkthrough | Distinguish two simultaneous starts from actual overlapping database work |
| `spring:actuator` | Expose only the operational signals needed | Overview, paired arrows | annotated diagram | Choose readiness and liveness responses to a shared outage |
| `spring:metrics` | Correlate symptoms without leaking values | Overview, paired arrows | incident walkthrough | Remove unbounded dimensions from a high-volume metric |
| `spring:async` | Hand off work and context deliberately | Overview, paired arrows | causal trace | Trace which context crosses a worker boundary |
| `spring:events` | Tie event guarantees to the boundary | Overview, paired arrows | side-by-side comparison | Crash after commit and before external publication |
| `spring:cache` | Cache at the right identity and lifetime | Overview, paired arrows | parameter experiment | Invalidate the representation only when its owning change commits |
| `spring:resilience` | Keep failure work bounded | Overview, paired arrows | incident walkthrough | Split a finite deadline between an initial call and one retry |
| `spring:idempotency` | Claim the key before creating the order | Watch + Explore, paired arrows | parameter experiment | Reuse the same key with a different payload during an outstanding write |
| `spring:deployment` | Stop new work and drain bounded in-flight requests | Overview, paired arrows | causal trace | Drain requests while a completed write awaits acknowledgement |
| `spring:security-testing` | Prove action and resource boundaries | Overview, paired arrows | code walkthrough | Verify denial leaves each resource in its original state |
| `spring:spring-interview` | Defend the whole request boundary | Overview, paired arrows | design or interview walkthrough | Defend a claimed service guarantee using independent stored evidence |

### Hibernate

| Objective | Teaching focus in the current lesson | Visual today | Proposed medium | Changed case to author or verify |
| --- | --- | --- | --- | --- |
| `hibernate:entities` | One row identity, many Java instances | Overview, paired arrows | side-by-side comparison | Compare identifier availability before and after flush for two strategies |
| `hibernate:context` | One managed identity in one context | Overview, paired arrows | causal trace | Clear the context between two finds for one row |
| `hibernate:states` | Code changes who manages the object | Watch + Explore, paired arrows | parameter experiment | Track original and returned objects after merge on a detached entity |
| `hibernate:flush` | Changes reach SQL at flush | Overview, other node layout | causal trace | Roll back after a successful flush and inspect a second connection |
| `hibernate:transactions` | SQL issued, outcome still pending | Overview, other node layout | side-by-side comparison | Compare database state and retained Java fields after rollback |
| `hibernate:associations` | The mapping identifies who writes the FK | Overview, paired arrows | parameter experiment | Move a line between parents with only one side edited |
| `hibernate:cascade` | Propagation versus dependent lifecycle | Overview, paired arrows | parameter experiment | Remove a privately owned line and detach a shared product link |
| `hibernate:fetch` | Availability differs from SQL strategy | Overview, paired arrows | side-by-side comparison | Close the context before serializing an uninitialized association |
| `hibernate:n-plus-one` | One parent query, many collection queries | Watch + Explore, other node layout | parameter experiment | Count statements and returned rows as parent fan-out grows |
| `hibernate:fetch-pagination` | Page parents before loading children | Overview, paired arrows | incident walkthrough | Page tied parent keys before fetching two multi-valued relationships |
| `hibernate:queries` | Select the shape the caller needs | Overview, paired arrows | code walkthrough | Choose managed edits or DTO reads for one reporting endpoint |
| `hibernate:locking` | Version check or lock before change | Overview, paired arrows | parameter experiment | Reconcile two versions when each operator edits a different field |
| `hibernate:batching` | Flush and clear in controlled chunks | Overview, paired arrows | causal trace | Move clear before flush during a bounded import |
| `hibernate:cache` | Choose scope and freshness deliberately | Overview, paired arrows | side-by-side comparison | Repeat a query under cold, first-level and shared-cache conditions |
| `hibernate:orm-interview` | Measure, bound, then choose | Overview, paired arrows | design or interview walkthrough | Investigate fan-out and lost update as separate hypotheses |

### Low-Level Design

| Objective | Teaching focus in the current lesson | Visual today | Proposed medium | Changed case to author or verify |
| --- | --- | --- | --- | --- |
| `lld:requirements` | Write down what must stay true | Overview, paired arrows | incident walkthrough | Write refusal and replay postconditions for the last available item |
| `lld:responsibilities` | Keep related rules with the state they protect | Overview, paired arrows | architecture / state diagram | Move a capacity rule into the one component that owns all entry paths |
| `lld:value-objects` | Model identity separately from descriptive fields | Overview, paired arrows | side-by-side comparison | Separate a mutable ticket identity from immutable pricing inputs |
| `lld:boundaries` | Keep business rules independent of delivery tools | Overview, paired arrows | architecture / state diagram | Replace storage while preserving the outcome contract |
| `lld:uml` | Structure on one side, message order on the other | Overview, paired arrows | annotated diagram | Turn a class sketch into a sequence with a refused allocation |
| `lld:strategy` | Replace dispatch where the behavior actually varies | Watch + Explore, paired arrows | code walkthrough | Substitute a new payment policy without exposing vendor errors |
| `lld:factory` | Choose a creation tool for the failure you need to prevent | Overview, paired arrows | code walkthrough | Select a creation boundary for region-specific compatible components |
| `lld:adapter` | Translate boundaries or simplify an entry point | Overview, paired arrows | side-by-side comparison | Translate a vendor outcome while leaving the client's interface stable |
| `lld:decorator` | Wrapping, forwarding and inheritance have different costs | Overview, paired arrows | causal trace | Move retry inside versus outside a timing wrapper |
| `lld:observer` | Decide whether a listener may miss an update | Overview, paired arrows | parameter experiment | Unsubscribe during a notification and define consistent behavior |
| `lld:state` | Transitions protect occupancy and ticket lifecycle | Overview, paired arrows | parameter experiment | Reduce several booleans to legal, testable transitions |
| `lld:commands` | Replay policy is part of the command contract | Overview, paired arrows | code walkthrough | Compare replay of assignment with replay of a charge |
| `lld:repository` | Expose operations with the consistency callers require | Overview, paired arrows | code walkthrough | Design a fake repository that can reproduce a version conflict |
| `lld:errors` | Tell callers what they can safely do next | Overview, paired arrows | side-by-side comparison | Make a caller distinguish capacity refusal from dependency failure |
| `lld:concurrency` | Protect a transition across all related mutations | Overview, paired arrows | parameter experiment | Change the lock boundary to cover inter-floor moves |
| `lld:testing` | Test the observable state after failed operations | Overview, paired arrows | incident walkthrough | Introduce a controllable clock for one expiry boundary |
| `lld:reservation` | Protect capacity and identity across entry and exit | Watch + Explore, paired arrows | parameter experiment | Replay an exit after another vehicle took the bay |
| `lld:scheduler` | Keep task state distinct from executor state | Overview, paired arrows | parameter experiment | Cancel a task after it began producing side effects |
| `lld:refactoring` | Change one responsibility at a time | Overview, paired arrows | incident walkthrough | Prove one observable behavior survives extraction of a policy |
| `lld:lld-interview` | Explain an invariant before adding patterns | Overview, paired arrows | design or interview walkthrough | Adapt an allocation design to an expiring waitlist without changing ownership |

### High-Level Design

| Objective | Teaching focus in the current lesson | Visual today | Proposed medium | Changed case to author or verify |
| --- | --- | --- | --- | --- |
| `hld:requirements` | Agree on scope before drawing components | Overview, paired arrows | incident walkthrough | Define measurable service success for an expired public link |
| `hld:estimation` | Estimate reads and writes separately | Overview, paired arrows | code walkthrough | Propagate a burst multiplier and bytes per record through an estimate |
| `hld:apis` | Compatibility belongs to callers and servers | Overview, paired arrows | code walkthrough | Introduce optional expiry with an older client still writing |
| `hld:ownership` | Start from state ownership instead of process count | Overview, paired arrows | architecture / state diagram | Split one service and enumerate ownership and failure semantics |
| `hld:balancing` | Separate connection routing from application policy | Overview, paired arrows | annotated diagram | Lose an instance holding sessions while traffic is connection-balanced |
| `hld:scaling` | Scaling one tier may reveal the next bottleneck | Watch + Explore, paired arrows | side-by-side comparison | Double workers behind a saturated database and compute the limit |
| `hld:cache` | Trade memory and staleness for fewer origin reads | Overview, paired arrows | parameter experiment | Add a region-dependent response to an existing cache key |
| `hld:invalidation` | A successful write can coexist with a stale read | Watch + Explore, paired arrows | parameter experiment | Schedule a stale fill after invalidation and distinguish remedies |
| `hld:cdn` | Keep public delivery and private data separate | Overview, paired arrows | architecture / state diagram | Rotate a public asset while retaining private response boundaries |
| `hld:partitioning` | The busiest partition sets its own limit | Overview, paired arrows | parameter experiment | Compare more shards with a single disproportionately busy tenant |
| `hld:replication` | Specify consistency for each user flow | Overview, paired arrows | parameter experiment | Pick freshness guarantees per operation during a partition |
| `hld:multi-region` | Separate serving location from write authority | Overview, paired arrows | side-by-side comparison | Fence the former writer during an ambiguous regional failure |
| `hld:queues` | Follow one order through delivery and recovery | Watch + Explore, other node layout | causal trace | Crash between effect commit and acknowledgement, then retry |
| `hld:streaming` | Delivery order has a defined scope | Overview, paired arrows | parameter experiment | Delay one effect after its offset was advanced |
| `hld:outbox` | Make the intent durable with the originating change | Overview, paired arrows | causal trace | Crash the relay between publishing and marking work sent |
| `hld:sagas` | Compensations are business operations | Overview, paired arrows | parameter experiment | Compensate a partially fulfilled order after the price changed |
| `hld:rate-limit` | Define identity and the token clock | Overview, paired arrows | parameter experiment | Test bursts that straddle a refill boundary |
| `hld:overload` | Preserve useful work under pressure | Overview, paired arrows | parameter experiment | Bound queue admission under a retry storm |
| `hld:reliability` | Count actual good events in a stated window | Overview, paired arrows | incident walkthrough | Design a denominator that treats expected refusals fairly |
| `hld:observability` | Measure the path and preserve privacy | Overview, paired arrows | architecture / state diagram | Distinguish trace correlation from evidence of identity |
| `hld:disaster-recovery` | Restore from an independently usable copy | Overview, paired arrows | incident walkthrough | Measure cutover time separately from copying bytes |
| `hld:feed` | Use separate strategies for separate traffic shapes | Overview, paired arrows | parameter experiment | Compare fan-out after one very high-degree account posts |
| `hld:storage` | Separate bytes from ownership metadata | Overview, paired arrows | architecture / state diagram | Validate a private upload before admitting its completion event |
| `hld:notifications` | Retry per channel with durable identity | Overview, paired arrows | parameter experiment | Distinguish provider acceptance from delivery and user acknowledgement |
| `hld:hld-interview` | Defend the first design against a concrete failure | Watch + Explore, paired arrows | design or interview walkthrough | Defend an architecture twice when availability and freshness priorities reverse |

### DevOps and Cloud

| Objective | Teaching focus in the current lesson | Visual today | Proposed medium | Changed case to author or verify |
| --- | --- | --- | --- | --- |
| `devops:git` | Connect a reviewed change to a durable commit | Overview, paired arrows | causal trace | Merge independently valid edits that produce invalid syntax together |
| `devops:build` | A digest ties the release to specific bytes | Overview, paired arrows | code walkthrough | Vary one build input while holding the source commit constant |
| `devops:ci` | Stop at the first failed gate | Watch + Explore, paired arrows | architecture / state diagram | Place a failing test before packaging and identify any promoteable artifact |
| `devops:deployment` | Environments change configuration around a fixed artifact | Overview, paired arrows | causal trace | Promote a digest under different environment settings without rebuilding |
| `devops:containers` | Deleting a container removes its writable layer | Watch + Explore, paired arrows | annotated diagram | Compare stop, removal and replacement with a named volume attached |
| `devops:image-security` | Follow dependencies back to their build | Overview, paired arrows | incident walkthrough | Find affected artifacts by dependency and verify the replacement digest |
| `devops:networking` | Grant only the network paths the service uses | Overview, paired arrows | architecture / state diagram | Trace network reachability apart from resource permission |
| `devops:config` | Fail before serving with missing critical settings | Overview, paired arrows | side-by-side comparison | Rotate a synthetic setting without exposing the value in logs |
| `devops:iam` | A role answers what this caller may do | Overview, paired arrows | incident walkthrough | Limit an export worker to just its source and destination roles |
| `devops:storage` | Match the data contract and lifetime | Overview, paired arrows | side-by-side comparison | Recover metadata and blob contents when their recovery points differ |
| `devops:compute` | Pick what the team wants to own | Overview, paired arrows | side-by-side comparison | Choose compute for a spiky workload with a strict cold-start budget |
| `devops:orchestration` | The addressing layer survives Pod replacement | Overview, paired arrows | causal trace | Replace a Pod while keeping the Service address fixed |
| `devops:probes` | A failed probe and a deleted Pod have different effects | Watch + Explore, paired arrows | parameter experiment | Distinguish an unready endpoint from a restarted container by identity |
| `devops:release` | Limit exposure before expanding the rollout | Watch + Explore, paired arrows | parameter experiment | Route back an application version after a forward-only schema change |
| `devops:iac` | Expect differences between intent and deployed state | Overview, paired arrows | incident walkthrough | Detect stale desired-state plans before applying a replacement |
| `devops:observability` | Measure user impact and identify the failed boundary | Overview, paired arrows | incident walkthrough | Trace one failed request when all health checks are green |
| `devops:incident` | Restore service before optimizing the investigation | Overview, paired arrows | incident walkthrough | Choose a reversible mitigation before root cause is known |
| `devops:backup` | Recovery promises need a restore drill | Overview, paired arrows | code walkthrough | Verify a restore against a measured RPO and a cutover clock |
| `devops:cost` | Explicit units make estimates auditable | Overview, paired arrows | side-by-side comparison | Calculate cost per successful request when retries double |
| `devops:devops-interview` | Explain the release from source to recovery | Overview, paired arrows | design or interview walkthrough | Defend release or rollback using current compatibility and recovery evidence |

