# CareerOS · Batch 24 · Project Studio

14 December 2026 · Packet 27A · Local implementation and synthetic verification. **Owner acceptance remains open.** The milestone and artifact foundation is available for review. There is no claim of completed learner software, independent assessment or educational effectiveness.

## 1. Authoritative scope

The [roadmap](careeros-remaining-completion-roadmap.md) assigns **27A · Project Studio milestones and artifacts** to PROJ-01, ENG-03 and OPS-01/07.

> Depends on a stable project identity and a measured journal growth budget. Reuse Mission project fields. Add project-linked scope, milestones and acceptance criteria, private links to a design decision, implementation, test evidence and retrospective. Resume a specific milestone directly.
>
> Verify historical project load, private visibility, removed references, conflicting edits, exact export and cross-device return. Simulate growth to the stated limit before enabling new durable events. Browser carry one project from brief through a refused criterion to completion. Owner reports whether updating progress saves work. Done when evidence can be reused without rewriting the journal or retrospectively granting skills.

The expanded owner brief supplies ways to exercise this foundation. One optional example, editable prompts and links into existing learning tools fit 27A. Assembling portfolio materials belongs to 27B. The historical [Knowledge Engine](sprint-batch-20-knowledge-engine.md), [initial Lab](sprint-batch-21-software-engineering-lab.md), [advanced Lab](sprint-batch-22-advanced-engineering-lab.md) and [production engineering](sprint-batch-23-production-engineering.md) reports define the existing teaching and evidence boundaries.

## 2. Existing system

Mission already keeps project items, private descriptive fields, history, general milestone items and archive state in the authenticated Career journal. Interview Lab can select a project by ID. Planner records commitments and sessions separately. Notes, saved code, assessment evidence and Lab observations have their own owners and retention rules. Standalone milestones and free text do not establish project ownership. There is no title-based migration or scan of learner notes.

Open an existing project directly from Mission. Its UUID remains the key for Studio and interview practice. Name, Objective and Technologies remain shared. Configuring scope preserves other fields and appends history. Archiving in Mission removes the project from active work and prevents further Studio changes until restored. Historical journals need no initialization write.

## 3. Architecture and measured capacity

[Shared contract](../src/api/career/studio.ts) · [validation and replay](../src/api/career/studioDomain.ts) · [workspace](../src/components/career/ProjectStudio.tsx). The existing career@1 journal accepts a studio action. Replay derives optional project state by Mission UUID. A single creation command can include the proposed milestones. This keeps project, stage, task, decision and reference identities stable across edits and restores. No separate project collection, paid provider, file service or learner execution environment is involved. Workspace protocol 9 covers the client and API change.

Before enabling durable changes, synthetic command envelopes gave these UTF-8 JSON measurements under the existing 2,500-event and 2,000,000-byte Career limits. Payloads are illustrative ASCII lengths. They are independent of the owner's data.

| Envelope payload | Events | Serialized bytes |
| --- | ---: | ---: |
| Empty | 2,500 | 1,058,919 |
| 1,200 characters | 1,232 | 1,999,687 |
| 12,000 characters | 160 | 1,987,599 |

The proposed lending project measured 7,118 bytes in one event. Across all projects, Studio allows up to **1,400 changes or 1,200,000 bytes**, counting each serialized event plus one delimiter byte. The shared Career ceilings apply first if reached earlier. A populated journal can have less room. The UI shows usage. The server rejects excess writes and retains history. Exporting does not reclaim space. Each project supports 60 milestone identities including retired ones, with up to 40 entries per task or other list.

## 4. Lifecycle and milestones

Start a custom project with its name. Refine problem, users, objective, technology, difficulty, estimated effort, requirements, target skills and repository later. Add milestones with a name, objective and observable criterion. Record the intended learning outcome, prerequisites, deliverable, verification method, tasks, notes, related concepts and investigations. Reordering preserves dependency order. Only planned milestones without active dependants can be retired. Earlier versions remain in the journal.

Work can begin or be blocked. Record why a blocked stage resumes. Self-review requires completed prerequisites, checked tasks and current linked versions. A failed check returns to In progress with a reason. Only a distinct declaration after Self-review records Learner completed. Reviews and declarations hold the definition and artifact version IDs, time and rationale. Reopen downstream reviews before reopening their prerequisites. No attachment or checkbox can complete a stage by itself.

## 5. Artifacts and decisions

The 19 editable prompts cover requirements, SRS, user story, acceptance criteria, architecture diagram, ER diagram, database schema, API contract, architecture decision, implementation, test plan, test report, debugging record, security review, deployment checklist, README draft, repository, external evidence and retrospective. Diagram entries accept a description or reference. Text and Markdown source remain literal, up to 12,000 characters per body. The interface separates stored content from a reference.

For an architecture decision, compare alternatives under explicit constraints. Record the choice, reasoning, cost, risks and a condition for revisiting it. A later version keeps the earlier reasoning. Another milestone can cite a specific version in the same project. Revisions and withdrawal surface as Superseded or Removed. Reconcile the link before a new review. Historical pins stay intact. Withdrawal retains private journal history.

## 6. Guided blueprint

[Community lending desk](../src/api/career/blueprint.ts) proposes Java 21, Spring Boot and PostgreSQL for an externally implemented service. Seven editable milestones contain 14 initially unchecked tasks. The five core stages form a chain. Both extensions depend on the API. The learner supplies all results after external implementation.

| Milestone | What to produce and challenge | Existing Lab investigations |
| --- | --- | --- |
| Define the checkout | Specify actors, repeat behavior, stock refusal and receipt privacy. Walk through two readers. | Authorization |
| Design storage and ownership | Draw keys and boundaries. Compare locking with conditional updates on the last copy and force a rollback. | Java concurrency, API reliability |
| Implement the loan API | Specify validation, caller and retry semantics. Check identical retries, changed input and unauthorized writes. | API reliability, Authorization |
| Test the failure paths | Record a failing case and repair. Inspect real committed stock and the foreign-read response. | Spring testing, Authorization, Git integration |
| Prepare a release | Rehearse setup, missing configuration and rollback. Write a README and retrospective. | Container readiness, Release compatibility |
| Optional accessible reader desk | Preserve keyboard input and retry after delayed responses. | Accessible client |
| Optional reports and delivery | Measure cold queries, replay an event and bound retries during dependency failure. | Hibernate performance, Reliable messaging, Service reliability |

## 7. External implementation

Use a local repository and synthetic data. Define a failing case in the learner's IDE or HTTP client, implement the smallest change, run it against isolated storage and inspect both the response and persistent state. Save a redacted observation with the implementation revision and limitations. Revisit the criterion before declaring success. CareerOS stores the learner's description. It does not fetch a repository, execute attachments, grade code or publish work.

## 8. Evidence provenance

Claims and completion are learner declarations. Artifacts are learner supplied. A public reference means the learner identified an inspectable address. The software has not checked accessibility, authorship or correctness. Private references can also use a simple filename or commit identifier. URL fields require HTTPS without user credentials, query or fragment. Keep secrets and identifying material out of free text. A public-reference label leaves the workspace private. Provider verification and independent engineering assessment remain distinct and unavailable through Studio.

## 9. Knowledge Engine

Skill selection uses the existing 215 curriculum objective IDs. The service rejects unknown IDs. For example, db:constraints supports reasoning about stock, spring:transactions frames the atomic boundary, and spring:idempotency connects retries to loan identity. Skills link to the Knowledge Map. No new concept, score or mastery observation is created by reading, editing, linking or declaring completion.

## 10. Engineering Lab

The blueprint table maps all eleven existing incident pairs. Each link reopens its existing investigation. The learner can apply the failure mechanism to a new implementation while preserving the Lab's separate predictions, protected answers and unfamiliar follow-ups. No exercises or assessment checks were copied into the project.

## 11. Tutor and Planner

Choose Project Studio explicitly in Tutor. The next available milestone, blocker or review informs a small preparation task such as outlining one verification check. Suggestions use at most 15 minutes within the available budget. External implementation and actual recorded session duration remain separate from the estimate. Ordinary revision and interview selection retain their existing path.

**Plan project work** carries the selected project and milestone into Planner. Preview still uses the existing study windows, weekday preferences, commitments and daily limit. Confirmation remains explicit. A project session or schedule entry cannot change milestone acceptance. Existing history, rescheduling and recovery remain under Planner control.

## 12. Browser captures

[Full desktop workspace](images/sprint-batch-24/workspace-1366.png) · Synthetic learner only. Desktop detail captures show the Studio region. Tablet and phone captures show the full page.

| State | Desktop | Tablet | Phone |
| --- | --- | --- | --- |
| Blueprint | [1366 px](images/sprint-batch-24/blueprint-1366.png) | [820 px](images/sprint-batch-24/blueprint-820.png) | [390 px](images/sprint-batch-24/blueprint-390.png) |
| Overview | [1366 px](images/sprint-batch-24/overview-1366.png) | [820 px](images/sprint-batch-24/overview-820.png) | [390 px](images/sprint-batch-24/overview-390.png) |
| Milestone | [1366 px](images/sprint-batch-24/milestone-1366.png) | [820 px](images/sprint-batch-24/milestone-820.png) | [390 px](images/sprint-batch-24/milestone-390.png) |
| Decision | [1366 px](images/sprint-batch-24/decision-1366.png) | [820 px](images/sprint-batch-24/decision-820.png) | [390 px](images/sprint-batch-24/decision-390.png) |
| Evidence | [1366 px](images/sprint-batch-24/evidence-1366.png) | [820 px](images/sprint-batch-24/evidence-820.png) | [390 px](images/sprint-batch-24/evidence-390.png) |
| Completed | [1366 px](images/sprint-batch-24/completed-1366.png) | [820 px](images/sprint-batch-24/completed-820.png) | [390 px](images/sprint-batch-24/completed-390.png) |

## 13. Daily startup and review routes

Run `npm run dev:workspace` from the project root. Use the origin printed by Vite and sign in. These links assume port 5173. Use a disposable profile and database for destructive checks.

- [Project Studio](http://localhost:5173/#career/projects) · [Custom project](http://localhost:5173/#career/projects/new/custom) · [Lending proposal](http://localhost:5173/#career/projects/new/lending)
- [Mission](http://localhost:5173/#career/mission) · [Tutor](http://localhost:5173/#tutor) · [Planner](http://localhost:5173/#career/planner) · [Interview Lab](http://localhost:5173/#career/interviews)
- [Authorization case](http://localhost:5173/#engineering/access) · [Requirements concept](http://localhost:5173/#knowledge/hld:requirements)

Copy the current address to resume a saved milestone. Its form is `#career/projects/<project UUID>/<milestone UUID>`. An artifact adds its own UUID. These links require the same authenticated workspace. The disposable example IDs have no meaning in the owner's account.

## 14. Verification and investigations

| Check | Observed result |
| --- | --- |
| npm test with temporary MongoDB replica | **361/361 passed** including 350 baseline and 11 [Studio regressions](../tests/studio.test.ts). Zero failures, cancellations, skips or todos. Final run 50.822 seconds. Prior runs passed 360 before the targeted planning case and 361 before adding boundary backup assertions. |
| npm run lint · npm run typecheck | Passed with warnings denied and both TypeScript projects checked. |
| npm run content:check | Passed 215 objective routes, 23 mixed packs, 10 DSA challenge packs and pattern audits. |
| npm run build · npm run theory:build | API compilation, workspace production build and theory production build passed. |
| node --import tsx docs/verification/batch-13-artifacts.mjs | 90 workspace files and 15 theory files inspected. Zero of 223 protected rubric values or long sentences. Eight private pilot cases, 69 mixed prompts and 22 engineering cases withheld. The intentional private import failed before emission as expected. |
| [Studio Chrome journey](../tests/studio-browser.mjs) | A–I passed at 1366×900 and 820×900 light, and 390×844 dark touch emulation in Chrome 158.0.8127.109. Reduced motion enabled, keyboard entry to blueprint, no page errors, no horizontal overflow and zero scoped axe violations over six states per width. |
| [Existing Career](../tests/career-browser.mjs) and [launcher](../tests/legacy-launcher.mjs) checks | Desktop and mobile Mission, project interview, session recovery, expiry, lost response, concurrent draft, accessibility and viewport tests passed. Two ordinary startup and shutdown cycles preserved login, historical navigation and unrelated note fields. |

The browser harness loads the compiled app. Reproduce with a new disposable loopback replica, a numeric DSA_TEST_MONGO_PORT and DSA_AXE_PATH pointing to axe.min.js. Run `node tests/studio-browser.mjs 390` and repeat at 820 and 1366. DSA_STUDIO_SHOTS is optional. Without the port the Mongo integration test is skipped by design. The recorded run supplied it.

**Investigations.** The first mobile harness selected two headings with a broad selector. A route-specific heading fixed that ambiguity. The next run timed out waiting for a confirmation button after an existing 10-minute block consumed the entire 10-minute allowance. The test now asserts that confirmation is absent at 10, then confirms the remaining 10 minutes at a cap of 20. The timeout stayed at 10 seconds. Review also showed that opening Planner from a specific stage could fall back to the first suggestion. The handoff now includes the chosen stage key. Both the browser and regression check a second choice.

The separate **Batch 15 mobile Tutor “Find an activity” timeout remains unresolved**. These results do not establish its cause. The historical 19 Spring and eight database/Hibernate fixture results are prior evidence. They were not rerun in this packet.

## 15. Persistence, restoration and data protection

Editor drafts autosave on the device with signed-in scope, tab slot and route-specific identity. Save explicitly to synchronize. Drafts survive refresh and same-profile restart when local storage is available. A device storage warning indicates when recovery is unavailable. Unsynced drafts are outside the server backup and can be lost if browser data is cleared.

Career conditional revision checks remain active. A saved operation can be retried with the same request identity and payload after a lost reply or sign-in. Comparison preserves the competing draft. Artifact updates verify the current base version, owning project and milestone. A mismatched version cannot silently replace the newer copy.

- The [v5 contract](../src/api/backup.ts) marks Studio events with project-studio-v1 and validates replay. A downgrade that would lose the feature is rejected. The HTTP backup limit remains 3.8 MB. Larger workspaces retain the existing CLI path.
- Capacity tests replayed 1,400 Studio changes at 394,935 bytes and 97 changes at exactly 1,200,000 bytes. In-memory v5 encode/decode preserved both journals exactly. The first excess at each boundary was refused. An ordinary Mission event still fit the byte-boundary fixture.
- Separate disposable MongoDB source and destination databases exercised snapshot export, preview and transaction apply. A late unique-index collision in generalnotes forced rollback. Every target collection was empty afterward. Removing the injected constraint allowed exact record equality and a repeat with zero additions.
- At each browser width, the harness removed only the synthetic Career row, previewed and applied the v5 backup twice, compared all records after each apply and reloaded the completed stage. The repeat added zero records.
- All mutations used disposable storage. The loopback replica was stopped after verification. Original Atlas records and independent recovery artifacts were untouched. There was no provider-address cleanup, revision migration, Vercel change, push or deployment. The 91 unverified addresses and 27 identity warnings remain outstanding.

## 16. Remaining limits

The owner has yet to implement a real change, return after a genuine delay, test physical devices or evaluate the effort of maintaining evidence. Browser contexts simulate a fresh device. Automated accessibility checks cover the Studio region and selected interactions. A complete assistive-technology review remains open. The history budgets bound growth and cannot guarantee capacity in a nearly full Career journal. Private history is retained after withdrawal. Keep sensitive repository contents outside the workspace.

There is one optional guided example. Advanced independent assessment, repository authorization, automatic verification, additional blueprints and portfolio assembly are outside this foundation. The existing project interview can reuse the ID. No résumé claims are generated. Batch 19A remains on hold.

## 17. Owner acceptance checklist

Every row below passed as a **synthetic browser scenario**. The checkboxes are for the owner's separate review.

| Owner | Scenario | Browser observation and real-work check |
| --- | --- | --- |
| ☐ A | Start a project | The lending proposal created seven planned stages. Choose a problem worth implementing and revise scope. |
| ☐ B | Challenge a criterion | The browser edited ownership criteria and tasks, refused review for a missing denial check and returned to work. Capture a real failing observation and repair. |
| ☐ C | Recover an artifact | A draft survived reload and a full Chrome restart. A dropped committed response retried exactly once without an extra version. A stale tab retained its competing text for comparison. |
| ☐ D | Defend a decision | The decision compared filtering in a controller with an owner-scoped query. Review both versions and explain what would reverse the choice. |
| ☐ E | Reference evidence | After session expiry the synthetic report saved on reauthentication with the existing LendingTest.java fixture filename. No test result was inferred. Cite a redacted external check of your own change. |
| ☐ F | Apply prior learning | Authorization and hld:requirements opened. The fresh concept still had zero observations. Explain one design consequence. |
| ☐ G | Budget project study | Five minutes in the project context yielded a five-minute suggestion. Check whether it is feasible. |
| ☐ H | Keep a commitment | The second milestone reached Planner and its new block followed the unchanged prior block. Check this against a real study window. |
| ☐ I | Resume and recover | The first stage reached declaration after another self-review. A fresh signed-in context resumed it directly, Interview Lab selected the project and full records matched after restoration. Revisit on another device and judge whether evidence reuse saves effort. Use only a disposable copy for restore drills. |

## 18. Permanent register

The [updated matrix](careeros-original-requirements-matrix.md) keeps all 59 permanent identifiers and Batch 23 classifications. There are 30 partially implemented, 17 verified functionally, five externally blocked, three verified against product acceptance criteria, two unimplemented, one explicitly excluded and one implemented but unverified. PROJ-01, ENG-03, OPS-07 and PROJ-02 remain partial. No independent release decision was inferred.

## 19. Completion ledger and roadmap

The [updated roadmap](careeros-remaining-completion-roadmap.md) preserves the original packet table and prior sequences.

| Checkpoint | Durable result |
| --- | --- |
| A · Scope and inventory | Sections 1–3 record the Mission key, compatibility boundary and measured envelope sizes. |
| B · Lifecycle | Sections 4 and 6 cover task IDs, ordering, prerequisites, refusal and reopening. |
| C · Artifacts | Section 5 covers prompts, immutable versions and withdrawn sources. |
| D · Persistence and provenance | Sections 8 and 15 separate learner claims, references, durable saves and recovery. |
| E · Interface | Sections 12–13 link to all 19 captures and owner routes. |
| F · Integration | Sections 9–11 cover skill and case links, bounded Tutor work and selected-stage planning. |
| G · Recovery | Section 15 records exact boundaries, separate storage, rollback and idempotence. |
| H · Verification | Sections 14 and 17 record test counts, investigations and the remaining owner gate. |

## 20. Exact next authoritative packet

**27B · Technical documentation and portfolio.** PROJ-02, INT-02/04, CAR-02

> Depends on 27A. Assemble a private README, decision narrative, personal contribution and evidence-backed interview notes. Explicitly separate measured result, learner recollection and proposed improvement. Keep confidentiality visible.
>
> Verify draft recovery, edits/revocation of references, redaction, preview and voluntary local export. A confidential artifact must never enter public search. Owner rehearses one claim and traces it to evidence. Done when a project can support a portfolio/resume draft without automatic publication or fabricated metrics.
