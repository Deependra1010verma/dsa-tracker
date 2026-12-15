# CareerOS · Batch 25 · Technical documentation and portfolio

14 December 2026 · Local packet 27B

## A · Scope and inventory

[Authoritative roadmap](careeros-remaining-completion-roadmap.md) · **27B · Technical documentation and portfolio.** PROJ-02, INT-02/04, CAR-02

> Depends on 27A. Assemble a private README, decision narrative, personal contribution and evidence-backed interview notes. Explicitly separate measured result, learner recollection and proposed improvement. Keep confidentiality visible.
>
> Verify draft recovery, edits/revocation of references, redaction, preview and voluntary local export. A confidential artifact must never enter public search. Owner rehearses one claim and traces it to evidence. Done when a project can support a portfolio/resume draft without automatic publication or fabricated metrics.

The [permanent register](careeros-original-requirements-matrix.md) defines the original capabilities. Editable outlines, reference checks and local Markdown downloads implement the expanded brief. The [27A foundation](sprint-batch-24-project-studio.md) already has stable Mission project IDs, editable milestone criteria, 19 kinds of versioned artifacts and one private journal. The [Knowledge Engine contract](sprint-batch-20-knowledge-engine.md) separates practice and claims from assessed skills. The [production Lab](sprint-batch-23-production-engineering.md) keeps private answer material separate from documentation.

| Existing evidence | Gap addressed by 27B |
| --- | --- |
| Requirements, SRS, user story, acceptance criteria | Separate goals, actors, paths, constraints, measurable limits and exclusions. Compare with a dated milestone criterion. |
| Architecture diagram, ER diagram, database schema, API contract | Explain request flow, ownership, interfaces, persistence, failure and rollback. |
| Architecture decision, implementation | Defend a choice, compare alternatives and explain the learner's own contribution. |
| Test plan, test report, debugging record, security review | Separate strategy, simulations, observed outcomes, failure analysis and limitations. |
| Deployment checklist, README draft, repository, external evidence, retrospective | Prepare setup, release instructions, a case study, portfolio claims, résumé and rehearsal notes. |

The 19 source kinds stay intact. Presentation drafts can outlive milestone review without reopening completed work. Source records remain private.

## B · Technical documentation

Open **Documentation & portfolio** inside a Mission project. The [11 editable outlines](../src/components/career/outlines.ts) are presentations over the existing private sources. A learner can prepare multiple documents of the same kind. Each has a stable project and document ID, ordered sections, claim labels, optional citations and immutable saved versions. The [workspace](../src/components/career/Portfolio.tsx) supports renaming, adding, removing and moving sections. Empty sections stay out of the preview. Retired documents retain private history.

- **Repository README** covers overview, problem, intended users, core functionality, stack, architecture, database design, installation, environment variable names, running locally, API, testing, deployment, screenshots, limitations, improvements and license. **Use project brief** can fill the default title and five blank scope sections from Mission and Studio. Those sections start as proposals. It leaves existing section text, code, notes, repository URLs and test outcomes alone. Write commands as fenced examples and describe screenshots or link a reviewed relative file.
- **Requirements & SRS** separates actors, observable functional rules, success and refusal paths, load and reliability targets, security, constraints, exclusions and acceptance. Cite the milestone and compare its criterion with a specific starting state, action and expected outcome. Writing about a requirement never advances it.
- **Architecture** prompts for components, low-level responsibilities, data ownership, trust boundaries, external dependencies, request flow, failures and deployment topology. Use a fenced text diagram and a narrative. Nothing renders executable diagram syntax.
- **API contract** records method and path, caller permissions, parameters, bodies, validation, responses, status codes and retry identity. It exports Markdown. OpenAPI generation and validation are outside this implementation. No endpoint is invoked.
- **Database design** covers cardinality, keys, indexes, access paths, ownership, atomicity, retention and migrations. The learner explains a competing write and a rollback boundary. No schema is executed.
- **Decision record** connects a specific ADR version to constraints, options, consequences, risks and review conditions. A superseding choice preserves the prior version.
- **Testing & quality** separates planned checks from observed behavior. Document unit, integration, security and regression coverage, failure cases, expected state, build, environment, method, sample, baseline, defects and untested paths. The learner identifies simulations and observed values.
- **Engineering case study** starts with symptoms, competing hypotheses and a cited observation. Follow the failure mechanism through alternatives, the personal correction, trade-offs, a repeat of the failing case and lessons. Use the source milestone's Lab links to revisit the underlying mechanism. The prompts supply no incident or result.

## C · Portfolio and résumé

Portfolio summary covers problem, audience, implemented scope, personal contribution, stack, architecture, decision, challenge, tests, approved links and limitations. The project header and export show scope only, work in progress or learner-declared completion of all active stages. This conservative status includes optional active stages.

Résumé claims starts with one contribution, one outcome and one technical trade-off. Use one claim per section. Each can cite a different artifact. No metric, contribution, deployment or achievement is inferred. The learner selects the sections and approves the exact preview for each download. Approval expires when selections or redactions change. A downloaded résumé description remains a draft. Application editions and referrals belong to 28A.

## D · Project interview practice and learning links

Interview notes guide an explanation of role, stack, API, security, design, database concurrency, testing, deployment, scalability and trade-offs. **Rehearse this claim** names the cited artifact and asks a follow-up chosen by type. For a decision, defend the rejected alternative under a changed constraint. Close the notes before trying to answer without help. **Start project interview** opens the existing Interview Lab deep dive with the same Mission UUID. The browser verified the selected context. Prepared notes do not supply an answer to the round or earn a score. Advanced interviewing and independent evaluation remain separate.

Each outline links to relevant canonical Knowledge Map IDs. Examples include hld:requirements, spring:validation, db:transactions, hibernate:associations, spring:security-testing, devops:incident and lld:lld-interview. The learner can revisit related investigations through the cited milestone. No catalog addition, independent assessment or inferred mastery was introduced.

In Tutor, select **Project Studio**. A linked draft can prompt a short check against a criterion, explanation of an API refusal or rehearsal of a decision or contribution. Blocker and review prompts retain precedence. The recommendation budget stays at 5–15 minutes. Ordinary revision and deadline selection remain unchanged. **Plan review** carries the cited milestone into the existing Planner for explicit preview and confirmation. The task uses a project and milestone key. Private document prose stays out of recommendations, calendar titles and skill evidence.

## E · Evidence and consistency

[Source and provenance rules](../src/api/career/papers.ts) allow one optional source per section. A citation records the milestone ID, definition version, status-history length and optionally an artifact ID and version. The validator checks identities against the owning project during replay. Retained snapshots distinguish the criterion cited from the current state.

| Label or source | Interpretation |
| --- | --- |
| Unverified, proposed | Unknown support or intended behavior. |
| Learner declaration, recollection | A personal assertion or memory. |
| Simulated, measured by learner | Distinct learner reports. Record the method and limitations for measurements. |
| Supporting artifact | Inspect the exact supplied version privately. A test plan alone cannot establish an observed pass. |
| Public reference | The learner labeled the reference. CareerOS has not checked authorship, accessibility or its contents. |
| Provider verification or independent assessment | Neither can be assigned through this editor. The server rejects invented trust labels. |

Warnings identify missing support, a planned milestone behind a completion claim, potential numerical impact without a result, deployment without a supporting reference and API sections on a milestone without implementation evidence. They are heuristics and can miss claims or flag harmless wording. Missing evidence does not disprove work. Changed definitions, reopened stages, superseded artifacts and withdrawals require review before exporting affected sections. The learner can compare versions, pin a current source, remove a citation or omit the section. Earlier documents and decisions remain unchanged.

## F · Local export and privacy

[Markdown projection](../src/components/career/markdown.ts) starts with no selected sections. Select content, mask exact phrases one per line and inspect the final title, project status, headings, attribution and body. Redaction changes only the local output. Project state and claim labels cannot be masked away. Confirm the preview before downloading one fixed filename such as README.md, decision.md, api.md, portfolio.md or resume-project.md.

Only selected document text, title and labels enter the file. No source body, hidden evidence reference, milestone notes, project history or assessment answer is joined automatically. The UI treats text as literal. Export rejects common credential patterns, environment assignments, email addresses, unsafe URLs, HTML, active diagram fences and remote image embeds. It supports ordinary fenced code, text diagrams and simple HTTPS or relative links. The client checks the authenticated workspace revision, current project and Studio contents again before producing a local file. Offline or stale previews cannot be downloaded until rechecked.

The review gate cannot identify every possible secret, sensitive fact or misleading claim in learner-authored text. Use fictional examples and inspect every selected passage before sharing. No public index, repository access, external document service, automatic publication, code execution or mandatory cost was added. Local downloads are outside later revocation. The private v5 backup contains complete history and must never be treated as a portfolio export.

## G · Persistence, recovery and bounds

[Shared Studio editor](../src/components/career/StudioEditor.tsx) · [server validation](../src/api/career/studioDomain.ts) · [backup](../src/api/backup.ts). Protocol 10 aligns the workspace and API. The same Career journal accepts document versions and retirement. The project-documents-v1 feature accompanies project-studio-v1 for v5 backups that contain documents. Earlier Studio-only backups retain their original marker set. Missing markers, invalid source identities, forged trust labels and lossy downgrade are rejected.

| Visible state | What it means |
| --- | --- |
| Unsaved changes | Browser storage failed. Keep the tab open until the server confirms. |
| Local draft only | Edits autosave in the signed-in browser scope, tab slot and project/document route. Clearing browser data can lose them. |
| Sync pending | Explicit Save sent a conditional operation. |
| Saved to server | The server version can be reopened in another authenticated context. |
| Save failed or response missing | Restore connectivity or sign in, then retry the same operation. A matching committed version clears an identical local draft. |
| Conflict | Compare the retained draft with the confirmed version. Accept the server copy or explicitly keep the draft against that base. |

Local autosave plus explicit synchronization preserves finite append-only capacity. Unsynchronized drafts are absent from server backups. Before enabling new durable writes, a synthetic 17-section document with a citation on every section measured 5,950 bytes at zero body characters, 11,050 at 300 ASCII characters each and 26,350 at 1,200 each. Those envelopes would fit 201, 108 or 45 versions respectively in an otherwise empty Studio byte budget. The first measurement is structural overhead only. Actual capacity varies with existing history and encoding.

The existing ceilings remain 1,400 Studio saves or 1,200,000 bytes within 2,500 Career events or 2,000,000 bytes. A document allows 30 sections, 12,000 characters each and 36,000 total. A test replayed and restored 29 full-length ASCII versions, then exercised rejection at the shared Studio limit. The original exact 1,400-event and 1,200,000-byte boundary tests also passed. Capacity is finite and retirement retains history. Recheck growth before the next write expansion.

## H · Verification and acceptance

### Start and review locally

Run `npm run dev:workspace` and sign in at the printed local URL. The usual entry is [Project Studio](http://localhost:5173/#career/projects). Use an [existing Mission project](http://localhost:5173/#career/mission), [custom project](http://localhost:5173/#career/projects/new/custom) or [lending proposal](http://localhost:5173/#career/projects/new/lending). Select **Documentation & portfolio**. [Tutor](http://localhost:5173/#tutor), [Planner](http://localhost:5173/#career/planner) and [Interview Lab](http://localhost:5173/#career/interviews) retain their routes.

Copy a real project ID from its authenticated address. Direct paths are `#career/projects/<project>/docs`, `…/docs/new/readme`, `…/docs/new/portfolio`, `…/docs/new/resume`, `…/docs/new/interview`, `…/docs/<document>`, `…/docs/<document>/edit` and `…/docs/<document>/export`. IDs from the synthetic workspace are intentionally excluded.

### Screenshots

Chrome 158.0.8127.109 with synthetic records, reduced motion and a dark touch-emulated phone. Desktop captures focus on the Studio region.

| State | Desktop 1366 × 900 | Tablet 820 × 900 | Phone 390 × 844 |
| --- | --- | --- | --- |
| Library | [1366 px](images/sprint-batch-25/docs-library-1366.png) | [820 px](images/sprint-batch-25/docs-library-820.png) | [390 px](images/sprint-batch-25/docs-library-390.png) |
| Readme | [1366 px](images/sprint-batch-25/docs-readme-1366.png) | [820 px](images/sprint-batch-25/docs-readme-820.png) | [390 px](images/sprint-batch-25/docs-readme-390.png) |
| Decision | [1366 px](images/sprint-batch-25/docs-decision-1366.png) | [820 px](images/sprint-batch-25/docs-decision-820.png) | [390 px](images/sprint-batch-25/docs-decision-390.png) |
| Portfolio | [1366 px](images/sprint-batch-25/docs-portfolio-1366.png) | [820 px](images/sprint-batch-25/docs-portfolio-820.png) | [390 px](images/sprint-batch-25/docs-portfolio-390.png) |
| Resume | [1366 px](images/sprint-batch-25/docs-resume-1366.png) | [820 px](images/sprint-batch-25/docs-resume-820.png) | [390 px](images/sprint-batch-25/docs-resume-390.png) |
| Export | [1366 px](images/sprint-batch-25/docs-export-1366.png) | [820 px](images/sprint-batch-25/docs-export-820.png) | [390 px](images/sprint-batch-25/docs-export-390.png) |
| Withdrawal | [1366 px](images/sprint-batch-25/docs-withdrawal-1366.png) | [820 px](images/sprint-batch-25/docs-withdrawal-820.png) | [390 px](images/sprint-batch-25/docs-withdrawal-390.png) |

### Results and investigations

| Gate | Observed outcome |
| --- | --- |
| npm test with isolated MongoDB replica | **371/371 passed** including 361 baseline and ten additions. Zero skipped, cancelled, failed or pending. First full run 53.537 seconds. Final full run 51.505 seconds. |
| npm run lint and npm run typecheck | Warnings denied and both TypeScript projects passed. |
| npm run content:check | 215 objective routes, 23 mixed packs, ten DSA challenge packs and pattern checks passed. |
| npm run build and npm run theory:build | API TypeScript compilation, workspace and theory production builds passed. |
| node --import tsx docs/verification/batch-13-artifacts.mjs | 90 workspace files and 15 theory files. Zero of 223 protected rubric values or long sentences. Eight pilot cases, 69 mixed prompts and 22 engineering cases withheld. Intentional private import rejected before emission. |
| [Studio browser](../tests/studio-browser.mjs) with [portfolio journey](../tests/portfolio-journey.mjs) | All three widths passed the 27A journey and A–K below. Keyboard entry, reduced motion, no page errors, no horizontal overflow and zero scoped axe violations in seven documentation states per width. |
| [Existing Career browser](../tests/career-browser.mjs) and [launcher](../tests/legacy-launcher.mjs) | Desktop and mobile Mission, interviews, Planner, Tutor recovery, stale saves and accessibility passed. Two plain launches and shutdowns preserved login, old topic navigation and unrelated note fields. |

For reproduction, build the app, supply DSA_TEST_MONGO_PORT for a fresh disposable loopback replica, set DSA_AXE_PATH to axe.min.js and optionally DSA_STUDIO_SHOTS to an output directory. Run `npm test` and `node tests/studio-browser.mjs 390 portfolio`, repeating the latter at 820 and 1366. The browser harness creates a fresh profile and unique database. The [regressions](../tests/studio.test.ts) include a real MongoDB transaction test when the port is supplied.

- Initial lint flagged a control-character regex. Explicit character checks replaced it. The final lint gate passed.
- Initial mobile axe found 4.4:1 contrast on the download control. The disabled state now uses an opaque surface, contrasting text and a dashed edge. Final phone, tablet and desktop checks passed the same assertion.
- The first narrow unit run had 19 passes, one failure and one intentional MongoDB skip without the replica port. A leading résumé bullet defeated an anchored active-diagram check. The corrected detector checks inside lists. The focused rerun passed 20 with the same skip. Both full runs included the MongoDB case.
- A successful retry initially asked for comparison of identical text. An exact match against a newly confirmed version now clears only that matching draft. Different content still produced the comparison in a second signed-in browser context.
- The historical **Batch 15 mobile Tutor “Find an activity” timeout remains unresolved**. These tests establish no cause. The visual pilot remains on hold. No changes were made to Java or database teaching fixtures and no new Spring/Hibernate results are claimed.

### Data protection and restore evidence

All mutations used synthetic memory or isolated loopback databases. The original Atlas workspace and independent recovery artifacts were untouched. No original identifiers, notes, code, bookmarks, statuses, assessments, revisions, sessions or historical project records were migrated. The 91 unverified addresses and 27 identity warnings remain unchanged. The temporary MongoDB replica stopped cleanly.

The separate source and target MongoDB regression included two document versions and a cited decision. A late generalnotes unique-index failure rolled back every inserted row. After removing the injected failure, all records matched exactly and repeated apply added zero. At all browser widths, the harness removed only its disposable Career row, previewed and applied v5 twice, compared every record and reopened a four-version résumé with a withdrawn source.

During this run an external Git change moved the local branch to d757875. The local origin/master reference also pointed there. That snapshot includes part of 27B, including protocol and schema work. Verification applies to the **complete working tree**, including the remaining uncommitted files. This work did not issue a commit, push, deployment or Vercel change. Remote hosting state was not inspected.

### Owner acceptance checklist

All rows passed with synthetic data. Checkboxes remain open for the owner. Use disposable storage for deliberate failure and restore exercises.

| Owner | Journey | Observed browser result |
| --- | --- | --- |
| ☐ A | Assemble a README | Filled proposed scope, edited an overview, linked a decision and preserved an unselected private section. |
| ☐ B | Specify acceptance | Saved a foreign-reader refusal with the original milestone criterion. |
| ☐ C | Explain architecture | Wrote a fenced data flow and compared repository ownership with controller filtering against a versioned decision. |
| ☐ D | Document an API | A proposed GET contract warned about absent implementation evidence. |
| ☐ E | Reconstruct a challenge | A simulated privacy case cited a learner-supplied test report. No external result was inferred. |
| ☐ F | Prepare a portfolio | An in-progress summary retained the project and supporting decision. |
| ☐ G | Draft a résumé claim | Recorded a design contribution without injected numbers. |
| ☐ H | Rehearse and launch | A decision-specific question and interview notes led to the correct project context. Knowledge observations remained zero. |
| ☐ I | Inspect export | A synthetic environment assignment blocked export. Selected redacted README content matched the download. A changed workspace blocked a stale preview. Reopening, supersession and withdrawal were visible and the affected section became ineligible. |
| ☐ J | Interrupt editing | Switched documents and projects, refreshed, restarted Chrome, recovered offline, signed in again, retried a lost committed response and retained a different draft on another client. |
| ☐ K | Restore | Exact records after both applies, zero additions on repeat and the latest résumé text visible after reopening. |

For owner acceptance, choose a real contribution. Trace it to a specific version and explain what the evidence cannot prove. Close the notes, defend a changed constraint and inspect a redacted file. Record elapsed time, assistance, confusing wording and whether you would reuse the workflow. No owner response, physical-device result, delayed assessment or learning outcome has been inferred.

### Remaining scope, register and next packet

The [59-ID register](careeros-original-requirements-matrix.md) advances CAR-02 to partially implemented for evidence-backed project résumé drafts. PROJ-02 and INT-02/04 remain partial. This leaves 31 partial, 17 functionally verified, five externally blocked, three verified against product acceptance criteria, one implemented but unverified, one excluded and one unimplemented. Independent review, real implementation and physical devices remain open. Automated checks do not replace full assistive-technology review. The editor exports individual Markdown files. No OpenAPI, repository verification, speech scoring, full résumé edition manager or public site is claimed.

The [updated roadmap](careeros-remaining-completion-roadmap.md) preserves the original packet order and conditional storage gate. The exact next packet is **28A · Career Center.** CAR-01/02/03, PLAN-02, HOME-04

> After 27A/B. Extend Mission, preserve application history. Add optional referral relationship, verified opportunity source/date, resume edition and claim references, follow-up and weekly progress review. Decide whether a monthly target or named collection helps this learner.
>
> Synthetic application traverses referral, interview, rejection and separate offer, with original dates preserved. Attach/redact one resume edition and restore the journal. Mobile/desktop weekly review reaches one feasible practice action. Owner completes the workflow without mandatory duplicate entry. Done when all career requirements have tested paths or an explicit owner disposition. No email, applications or publication sent.
