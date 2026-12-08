# Theory Studio progress and recovery

Open the workspace with `#theory` or choose **Theory Studio** in its navigation. The catalog opens a versioned episode only when selected. The Last Ticket and The Journey of a Click use the same deterministic playback as the standalone studio. Estimates of 3–5 minutes and 5–8 minutes are author estimates for a short walkthrough and exclude written recall. They are provisional until observed learner sessions. [Phase 4 ledger](phase-4-progress.md)

## Ownership and storage

The existing signed session grants access to one configured workspace. The existing same-origin write validation applies to the theory route. This application uses one database per private workspace and a separate Preview binding, with no multi-tenant account table. The endpoint accepts an episode edition identifier and never accepts an owner, workspace or database selector. The reader sends `Cache-Control: private, no-store`. Local demo uses temporary in-memory storage. A Mongo-backed workspace stores one bounded record per supported edition. [Authentication](../src/api/auth.ts) · [Routes and model](../src/api/theory/progress.ts)

| User action | Record |
| --- | --- |
| Playback or navigation within the player | The current frame stays in memory. An explicit **Save progress** or **Save and exit** pins the exact scene, scenario and stable frame. There are no writes for playback ticks. |
| Submit a prediction | The server records the first choice and its exposure timestamp. The player reveals the feedback after confirmation. This is practice context. |
| Edit recall | The current field is saved in a workspace- and edition-scoped browser draft. Explicit saving patches only the edited fields on the server. |
| Review recall answers | Confirmation records first exposure and reveals the reference. Ungraded practice earns no skill rating. |
| Mark episode complete | An explicit action at a landing or recap records the first completion timestamp. Completion expresses viewing progress. |
| Reset bookmark | Clears the saved scene and returns to the beginning. Completion, first choices, answer exposure and recall drafts remain. |

The facilitated study remains on the isolated development origin, with its own storage and 168-hour follow-up. The integrated workspace makes no claim about retention, generates no analytics events and creates no revision schedules or DSA evidence. Local drafts can be evicted by the browser. An authenticated backup contains confirmed records only.

## Conflict rules and interrupted saves

The PUT carries the current expected revision and a new UUID. Mongo matches on edition and revision in one compare-and-swap, including unique first creation. In-memory mode uses the same comparison. A repeated operation with the same payload returns the original result as long as it is the current revision. Reusing an ID with different data or retrying after a newer write returns a conflict. Monotonic exposure timestamps and first choices survive reset, edits and retries. [Record contract](../src/api/theory/contract.ts)

The client writes a pending request to the existing scoped draft slot before sending it. A successful response clears that request. A lost receipt, offline interruption or rejected session leaves a local retry. After sign-in, reopen the episode and retry the unchanged operation. Recoverable text can also be edited and synced with an explicit save while connected. To resolve a conflict, compare the latest bookmark and the changed recall fields. **Keep my edits** resubmits against the displayed revision. **Use saved version** keeps that version and only reconciles a pending explicit answer exposure if applicable. A further race returns another conflict. The player uses server confirmation before showing a first reference answer. Authenticated lesson assets contain authored explanations, so withheld UI feedback is a study aid.

## Stable editions and compatibility

| Content change | Recovery behavior |
| --- | --- |
| Reorder existing equivalent scenes | Keep their keys. Find the saved scene and frame by identity instead of playback index. Scenario-dependent frame IDs still have to belong to that scenario. |
| Remove or materially change a scene or correction | Register a new edition and retain the earlier validation rule. A new edition starts from its opening. Historical records remain bound to their previous edition. |
| Change a checkpoint, option order or rubric | Publish a new edition. First predictions and exposure remain with the original prompt and cannot be used as new held-out evidence. |
| Encounter an incompatible saved scene | Open at the beginning with an explanation. Keep the stored bookmark until the learner explicitly replaces it. An unknown edition rejects writes, and an unsupported backup edition fails validation before insertion. |

There are two current editions. Future releases that remove a renderer should keep the corresponding record validator and back up historical exposure. A new edition must declare any explicitly equivalent checkpoint IDs and exposure mapping before sharing held-out material. Ordinary practice has no held-out certification. There is no automated content migration in this batch.

## Backup v5

Backups include `records.theory` only when records exist and declare the checksummed `theory-progress-v1` feature. The reader checks every field, content identity, scenario, frame, known checkpoint, bounded answer and timestamp. It rejects unsupported editions, incompatible exports to v1–v4 and unexpected or missing tables. Unmarked pre-4D v5 files and supported legacy backups still open. Earlier readers reject the marked feature. Restore merges by ID within the existing snapshot transaction and refuses conflicting records. No database credentials, session keys or browser-only drafts are included. [Data reliability](data-reliability.md) · [Deployment and recovery](production-deployment.md)

## Visual recall edition 1

Open **Theory Studio → Open visual revision** or use `/#theory/recall/diagram`. The pack belongs to `networks.journey-of-a-click@1`. Its independent assessment edition is `journey.visual-recall@1`. A learner can choose any of the three immediate activities. The catalog recommends an unfinished response first, then a due follow-up, then an activity with no first response or reveal. A replay is labeled as practice once all references are open.

| Activity | What the workspace can establish |
| --- | --- |
| Diagram | The learner supplied four protocol abbreviations from memory, requested an in-task hint, or chose from supplied labels. The server checks each position separately. A swap identifies the precise connections to revisit. |
| Interview | The learner wrote an English explanation before opening the model response. Seven optional, individually persisted self-review checks cover the stages, DNS, TCP, TLS, HTTP, an exception and clarity. Prose has no automated correctness grade. |
| Transfer | A small upload succeeds and a larger upload returns 413 through the same gateway. Two fixed checks test which protocol reported the refusal and whether those observations identify the enforcing hop. The learner can describe which records to compare. That reasoning stays ungraded. |
| Delayed | After completing or explicitly reviewing the diagram, the learner may schedule one new reconstruction 72 hours later. A postponement adds 24 hours after the later of the due instant and now. Skipping removes the reminder. While a response is in progress it can be left and resumed. Admission uses the server clock, and the UI displays the date in local time. |

The diagram models cold name resolution, a new HTTPS-over-TCP connection and a fresh HTML response. It simplifies overlapping work. The feedback explains DNS caching, connection reuse, and the alternative HTTP/3 path over QUIC. The new upload case exercises an application-layer boundary and uncertainty about which service emitted an error. Comparison against the earlier networking questions, narration, ticket episode and formative protocol found no upload-limit case. The earlier hostname/certificate case remains ordinary practice. A 413 alone does not locate the enforcing hop. [HTTP semantics §15.5.14](https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.14) · [HTTP/3](https://www.rfc-editor.org/rfc/rfc9114.html#section-3)

### Ownership, assistance and exposure

The existing signed, single-workspace session and same-origin write controls protect the edition. Each task owns one bounded first-attempt record with a server timestamp and a UUID from the accepted operation that first created it. Drafts can change until first submission or explicit reference review. Hint and label-choice times can only accumulate. Submission freezes the response and records first exposure in the same conditional write. An explicit reveal before submission preserves the draft and provides practice without independent submission credit. Rubric edits remain explicitly self-reported. Further replays are read-only checks on the server and leave first evidence intact.

The feedback endpoint returns only the help already unlocked for that task. The server first checks durable exposure before it will return reference text, diagram corrections or replay scores. Clients cannot submit scores, timestamps, eligibility or owner IDs. The reference key for the new transfer is absent from the shipped web bundles. Ordinary episode material teaches the concepts and remains accessible. Reading it, consulting other material, manually editing a private export or seeing a similar case elsewhere cannot be ruled out. “Without in-task help” describes observed interaction in this workspace. Prior episode recall exposure is retained separately. One diagram, a self-review or a correct yes/no response cannot establish mastery.

### Recovery and editions

This pack uses the existing TheoryProgress document, compare-and-swap, operation fingerprint and scoped local draft slots. Explicit **Save for later** supports cross-device resume. A lost receipt can retry the same request. An intervening write returns a conflict. The comparison shows server and device responses, so the learner can discard the device version or explicitly send still-editable text. A concurrent first submission is immutable. Browser drafts may be evicted, and an in-memory demo ends with its server process. Viewing-progress reset touches only the bookmark.

Backup v5 adds the feature marker `theory-visual-recall-v1` only when a visual record exists. The reader checks the edition, allowed activity set, unique attempt IDs, field lengths, time ordering, exposure/submission consistency, rubric bounds and delayed eligibility. Unknown editions and marker mismatches are rejected. Existing v5 files without visual evidence and supported older formats retain their readers. Earlier clients cannot restore the newly marked backups. Merging divergent episode records requires resolving the conflict outside automatic restore. Infrastructure snapshots and access controls remain separate from application-level backup.

Keep this edition and its key available for restored evidence. A presentation-only change retains both IDs and the exposure record. A future equivalent transfer prompt must carry forward its exposure before it is eligible for selection. A materially different protected case needs an explicit new identity and validation fixtures. Edition 1 accepts no other assessment edition. The 4B research protocol, viewing progress and DSA scheduling remain independent.

## JVM episode compatibility

Phase 4G registers `java.retained-export@1` and its `retained-export.recall@1` edition. The JVM episode accepts its two ownership cases, eight frame keys and two case-specific predictions. Its recall edition accepts diagram, transfer and interview. Network and JVM editions cannot be attached to one another. Only the Journey edition supports an opted-in delayed task. Both use the existing v5 theory and visual feature markers; an older validator rejects an unknown episode instead of dropping it. [Scenario and recovery evidence](phase-4-progress.md#4g--jvm-reachability-and-theory-recommendations)

Theory operation fingerprints now canonicalize object key order and preserve array order. The current-revision retry check also accepts the original exact serialization for pre-4G records. Conflicting data and stale revisions still fail. Earlier Mongo writers could omit empty prediction or recall maps on initial insert. The reader and snapshot exporter supply empty maps for those absent fields. Existing populated maps remain intact and no startup rewrite runs.

Phase 4H.1 registers `dbms.finding-one-in-a-million@1` and `finding-one.recall@1`. Bookmark validation admits only the given plan, scenario and reachable frame. Index recall supports diagram, interview and transfer. Current backups use the existing v5 theory and visual markers. An older reader rejects the new episode identity before restoration. No format migration or new credential is required. [Index evidence](theory-indexing.md#assessment-and-evidence)
