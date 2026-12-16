# Data reliability and recovery

## Write contracts

The canonical identifier is a curriculum **occurrence**. A problem can share a title and URL with another record and still own different notes, attempts, bookmarks and activity. All application writes and restores target IDs.

| Operation | Durable boundary | Retry, concurrency and recovery |
| --- | --- | --- |
| Create a problem or note | Insert with the editor-generated ID | Reuses an identity across retries. Conflicting creation payloads are rejected. Older clients without a creation ID keep the legacy POST semantics. |
| Solve, revisit, complete review | The problem, schedule change and pending activity intent commit in one Mongo document write | Mongoose optimistic concurrency detects racing mutations. Projection upserts the calendar event and removes its individual intent after success. Startup, activity reads and full backup reconcile pending intents. |
| Unsolve or skip | One problem update | Clears the active schedule and retains historical activity and attempts. A subsequent solve on the same study day earns one solve event. |
| Problem study text | Compare the original values of changed fields and save the submitted patch | Unrelated server edits survive. Conflicts retain the draft and offer a comparison. Five earlier text/code versions travel with the problem. |
| Shared notes | Expected note version and optimistic document save | The editor keeps the server version with its draft, supports save-as-copy on conflict, and retains five previous snapshots. Pinning alone updates a single field. |
| Attempts | Append uniquely identified evidence to the problem | Identical retries succeed, different details with the same ID conflict. The timer draft freezes its finish time on submission. A failed attempt changes neither solved status nor revision count. |
| Snooze and presets | Individual active problem schedule | The UI supplies the expected review date for snooze. Preset retries derive dates from the original anchor. A concurrent change during a bulk update requires a retry. An interrupted bulk preset can temporarily leave mixed dates. |
| Delete / restore | Notes retain a deletion timestamp. Problems are archived before a version-checked delete | Activities remain associated with the original ID. An archive surviving an interrupted delete cannot overwrite a live problem. Mongo problem restoration inserts the archived document and removes its archive in one transaction. |
| Application import | One Mongo snapshot transaction, or staged synchronous publication in the local memory store | All tables share the commit. A duplicate key or a diverged preview aborts. Repeat preview after a lost response to see what was committed. |

A committed activity intent contains the problem's topic at the time of the action, the kind, the event timestamp, and the study timezone. The projection recognizes existing legacy entries and uses a deterministic ID for new entries. If the process stops between projecting and acknowledging an intent, replay finds the existing event. A failed API response can mean the underlying progress committed and its event awaits replay. Reopening activity or refreshing reconciles it. A serverless instance needs no background worker or persistent process memory. MongoDB documents provide the atomic write boundary. [MongoDB single-document atomicity](https://www.mongodb.com/docs/manual/core/write-operations-atomicity/)

## Browser editing

The server provides an opaque draft namespace after authentication. Keys also include the record and editor slot. A reopened editor can recover its latest draft, and separate mounted pages write their own slots. Legacy settings have a private-workspace fallback. A previous release's unscoped session-storage drafts are outside automatic replay. Recover those in the original tab before upgrading.

Study field changes write local drafts during editing. Shared notes autosave once titled and paused, and support manual save. Full problem forms require manual save. New forms retain their generated creation ID. A workspace save only acknowledges fields still equal to the submitted values. The UI surfaces a failed write, a stale version, and an unavailable browser store. The shared notebook and problem editor offer prior versions. Reverting a prior version creates an editable change and goes through the ordinary save path.

Browser drafts and running timers are private to the browser profile and origin. They are readable to someone using that profile. Eviction, clearing site data, private browsing and storage failure can prevent recovery. Versions and persisted attempts live on the server. Moving laptops requires saving drafts first. Local demo memory resets on server restart.

## Java lesson evidence

An attempt or recall and its schedule commit together in one version-checked document. Exact retries are acknowledged by the original operation UUID and a retry with changed input receives a conflict. The review records the triggering attempt and rejects a stale trigger or a second review for the same study day. Backup validation rechecks objective scores against the pinned content and rejects unknown lesson versions, duplicate operation IDs and broken attempt links. A divergent existing lesson record is a restore conflict and requires review before any insert. Browser drafts remain recoverable on the same workspace profile when local storage is available. [Evidence and schedule rules](../src/api/learning/record.ts)

## Monthly targets and collections

Protocol 28 keeps browser-authoritative plans in the authenticated draft namespace, separated by set. The standalone per-set JSON path still works. Browser v5 downloads optionally include saved plans from sets 1–4 as validated device preferences with the checksum and `device-practice-plans-v1` marker. Inclusion defaults off. Opting in sends names, months, quantities and occurrence IDs to the authenticated API for export. This adds zero learner rows and zero journal events. Browser requests and the resulting file still obey their existing byte limits. Export separately if a combined file is too large. Use a compatible browser for recovery. The CLI cannot see browser preferences or install them.

Restore fills only empty plan slots after database success. Web Locks guard concurrent changes. A changed tab must reload before saving. A device failure does not undo a database restore. Keep the original file and retry after resolving storage access. Neither backup flow syncs tabs or devices automatically. Workspace files without the marker remain supported. A marked file cannot be downgraded. Operational sessions and login counters are excluded.

## Workspace backup formats

**Workspace actions → Backup and restore** downloads a version 5 snapshot. It contains topics, problems, activities, notes, archives, study preferences, learning evidence, interview assessments, Theory progress, tutor sessions and the career journal. MongoDB Extended JSON preserves identifiers and dates. Problem records include notes, attempts, recall outcomes, revision schedules and activity relationships. Java lesson records preserve their content reference, answer, seed, evidence kind, review anchor, outcome, and dates. Lesson notes retain their link even if practice has not begun. The browser can include supported device preferences. Those settings apply separately after the database restore.

| File and reader | Compatibility |
| --- | --- |
| Phase 3A version 1 | Current readers validate and restore it. Existing records without recall outcomes retain that absence. These files have no checksum. |
| Version 1 emitted during Phase 3B.1 and 3B.2 | Current readers also accept the previously emitted recall-outcome field. A strict Phase 3A reader can reject these files. Keep a pre-upgrade recovery artifact or use a current reader. |
| Version 2 | Current readers check the SHA-256 and restore the original five tables. A v2 restore leaves any existing synced study settings alone. |
| Version 3 | Adds the versioned study preference record to the checksummed data. |
| Version 4 | Adds learning evidence and note-to-lesson links. Earlier formats cannot represent Java lesson records or note links and conversion is refused when either exists. |
| Version 5 | Adds open and completed interviews, answer revisions, grades, elapsed time, and replay links. The current reader accepts versions 1–4. Older readers cannot represent capstone data. Downloading v1–4 is refused when any interview is present. The version 4 export also refuses Core Java evidence or notebook links. |
| Explicit Phase 3A-compatible download | The current app exports version 1 only when all supported fields fit Phase 3A, including archived problems. When recall outcomes are present, it rejects a Phase 3A downgrade. Both older versions reject export when it would omit a saved study preference record. |
| Unknown versions, storage scopes or record shapes | The reader rejects them before applying a restore. Legacy single-set JSON is a reference export with incomplete coverage. |

The reader validates numeric and typed values, supported schema fields, duplicates, prerequisites for existing relationships, and links to current or archived occurrences. It caps nesting at 16 and arrays at 15,000 entries. A version 2–5 file with a missing or mismatched checksum fails before destination comparison. SHA-256 covers canonical JSON and device preferences, with sorted keys and original array order. A deliberately reconstructed version 1 file with otherwise valid fields cannot be checked for omitted records. Use version 5 for new backups. A reader must understand all included lesson IDs. Use a 3C.4-compatible reader for all twenty-two Java lessons and both interview banks. A 3C.3 reader can open v5 snapshots of all twenty-two lessons and Collections interviews. It rejects snapshots containing Core Java interviews before comparison or writes. The v5 record tables remain unchanged. Unsupported lesson or interview content versions fail before comparison or writes, even with a valid checksum.

Pilot attempt reports and mistake edits use the existing v5 problem and archive records. A checksum covers the `learner-attempt-evidence-v1` feature marker. This marker is required when a snapshot contains learner-reported attempts. Pre-3D.1 readers reject marked snapshots before comparison or writes. Snapshots without learner reports keep the original v5 metadata. Versions 1–4 cannot export learner reports. The current reader continues to import supported legacy snapshots.

A v5 snapshot that contains versioned observations or an untimed Quick log also declares `attempt-observations-v1`. The reader validates the provenance and event keys for each original attempt. Readers from before this extension to 3D.1 reject the new marker. [Ingestion and recovery contract](dsa-evidence-ingestion.md#backup-compatibility)

Marked v5 snapshots with DSA challenge histories also carry `dsa-challenge-sessions-v1`. Restore validates each original occurrence, learner attempt and versioned session transcript before writes. Active and completed sessions keep their exposure history, and the marker blocks older readers. [Challenge recovery contract](dsa-mastery-and-transfer.md#persistence-and-recovery)

An interview snapshot carries the settings, seed, ordered question IDs, accepted answers and evaluation. Restore validates timestamps and deadlines, regenerates the original question plan, recomputes objective evidence, and checks any replay against its completed parent. Conflicting assessment IDs follow the same preview-and-apply transaction as other records. An older v4 import can merge recognized lesson records into a workspace with interview history. The existing interview records remain intact.

## Transfer limits and recovery

| Boundary | What applies |
| --- | --- |
| Browser and API | The compact backup is limited to 3,800,000 bytes, including metadata and checksum. The file picker uses the same raw file budget. Express accepts up to 4 MiB for the JSON request envelope. A larger compact file must use the direct command. |
| Vercel | The current configuration sets a 60-second function maximum. The documented default request limit is 4.5 MB and the ordinary response limit is 4.5 MB. Increasing Express's limit would leave those hosting limits in effect. The larger-request configuration requires an opt-in and eligible paid resources. [Vercel Function limits](https://vercel.com/docs/functions/limitations) |
| Direct MongoDB recovery | The operator command supports bounded JSON files up to 32,000,000 bytes and connects directly using the selected database credentials. It shares the app validator, compare logic and transaction. The verified large fixture was 8,000,000 bytes. The limit is a resource guard, with runtime also dependent on database size, indexes and latency. |
| MongoDB | Full consistent export and atomic import require a replica set or sharded deployment with transaction support. The BSON document maximum is 16 MiB and the default transaction lifetime is one minute. The app bounds commit attempts with an 8-second commit limit. Standalone workspaces retain regular study and the separate single-set export. [MongoDB transaction prerequisites](https://www.mongodb.com/docs/manual/core/transactions-production-consideration/) · [MongoDB limits](https://www.mongodb.com/docs/manual/reference/limits/) |

Preview reports additions, identical records and conflicts. The conflict list displays up to 100 examples and the total counts all conflicts. Existing divergent IDs, incompatible topic slugs and archived/live collisions abort the operation. Confirmation checks the token against a fresh destination snapshot in the same transaction as the inserts. A lost response requires a new preview. Committed rows then compare as identical. An import can be retried after a failed transaction and never overwrites divergent rows. For an operator restore, pause writes and use an isolated destination with transaction support. [Recovery commands and deployment checks](production-deployment.md)

The direct command handles all eleven application record tables (topics, problems, activities, notes, archives, preferences, learning, interviews, theory, tutor and career). It validates any device preferences in an uploaded file while leaving browser-local state to the browser. If pending activity makes a direct export fail, let the current application finish activity replay and retry. Infrastructure backups remain separate, with infrastructure retention, point-in-time recovery, and access controls. Use that path for larger or unsupported datasets. Application snapshots exclude credentials, indexes, tokens, unsaved drafts, and provider metadata.

Theory Studio progress uses the optional `theory-progress-v1` feature in backup v5. Compatible backups restore the original episode edition, bookmark, revision, completion, ungraded recall and answer exposure. Browser-only pending writes remain scoped to their original device and login. [Theory recovery and older-reader behavior](theory-progress-recovery.md#backup-v5)

## Tutor sessions

A confirmed tutor plan is an independent, revision-checked workspace record. An operation ID deduplicates retries. A partial unique index limits each workspace database to one running or paused session. An explicit plan completion carries learner-report provenance. When an assessment or review occurs, the tutor can look up the matching original activity and its timestamp separately. A changed recommendation can be replaced or skipped without erasing its record.

Backup v5 includes the tutor table when sessions exist and marks the snapshot with `tutor-sessions-v1`. Restore requires a compatible reader and preserves plan identity, assignment times, selections, progress and retry receipts. Merging two different active sessions is a preview conflict. Older snapshots remain readable. An unconfirmed browser command remains device-local and can be retried after signing in. [Contract, tests and recovery rehearsal](sprint-batch-09.md#persistence-and-recovery)

### Career workspace recovery

[Batch 27 storage editions and recovery rehearsal](sprint-batch-27-private-growth-interoperability.md) covers aggregate restore size, explicit expansion, the required v5 marker and the separate BSON path above the direct limit. Retain a pre-expansion backup for earlier releases. A preview that would combine two valid files into an oversized workspace must use a larger supported path or a fresh destination.

Career settings, confirmed blocks, applications, projects and written interviews share a versioned, compare-and-swap journal. Acknowledged draft saves are available to another signed-in device. The native tutor and interview assessors retain their own records. A linked native section must exist in the same backup and belong to the eligible time window. Divergent journals require explicit reconciliation. Use the marked v5 reader for recoveries containing career data. [Limits, conflict behavior and recovery fixtures](sprint-batch-10.md)

## Corrected planner journals and interview editions

Confirmed plan, move, skip and end-day events are append-only. The current schedule is a projection. An original planned instant remains in its confirmation even after two moves and a skip. The tutor session and its first receipt identify a claimed block. A planner start compares the career revision and commits the claim and the new tutor session in one MongoDB transaction. Once claimed, manage completion, skipping individual activities and ending that session in Tutor. Opening the planner or refreshing a stale device records no outcome.

A v5 file containing a start claim or a new written round declares `career-confirmations-v2`. An older reader refuses the unknown marker. The current reader still understands journals without the marker and preserves original interview answers, question IDs, hints and exposure. New public-concept questions have a separate server-delivered self-review rubric. Previous rounds use the historical reference wording. Operational login receipts are excluded from backups.

**Recover a pre-correction planner history.** Keep the original database and any previous export. Take an independent database backup before changing installations. Start the corrected reader against an isolated copy of the database. Export the entire workspace, preview it against a second empty replica, apply that preview, then re-export. Compare the eleven record arrays including the original `plan` event, each subsequent event, and the tutor link. A checksummed file emitted by the old reader after a move may already contain the moved instant in the original event. An intact Mongo journal or an earlier independent backup can establish the original value. When only a rewritten file survives, retain it and document the unknown original time. A malformed historical file that fails validation requires recovery from an intact source. Keep every original artifact.

### MongoDB workspaces with historical DSA records

Batch 15 uses the v5 feature marker `historical-mongo-records-v1`. The checksummed `historical` object lists Set 4 topic IDs, the IDs of live or archived problems carrying the retired `shaky` value, and sorted activity-ID / absent-problem-ID pairs. Records themselves retain their original fields. Decode recomputes the inventory from the records. A mismatched inventory, missing topic, unknown status or unsupported reader blocks restoration. Existing active or archived parents satisfy ordinary reference validation. An import that would attach an unresolved reference to a different destination's existing problem reports a conflict. The feature applies only to MongoDB. Supported files without the feature retain their previous contracts.

The read-only independent snapshot utility copies BSON documents, including their original numeric types, from one snapshot transaction. The accompanying verifier restores only to a newly named loopback database. Collection discovery occurs before the snapshot and assumes stable collection names during export. Database users, service configuration, indexes and login sessions are outside this data artifact. Keep its directory private. [Recovery instructions and verified original-data rehearsal](sprint-batch-15-legacy-compatibility.md)
