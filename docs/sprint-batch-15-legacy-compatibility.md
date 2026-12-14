# Batch 15 · Lossless recovery of the original CareerOS workspace

**Single-owner local daily use — PASS.** Both an independent database-level recovery and an application-level restore succeeded for the owner's actual dataset. The original Atlas database was read only. All mutation tests, including failed restores and edits, used disposable storage. No migration of the original is needed.

**Internet-facing release — HOLD.** The portability defect is corrected. Shared login throttling, live Preview/Production bindings, HTTPS/session behavior, provider-level infrastructure recovery and owner deployment approval remain separate gates. This batch performed no push or deployment.

## What was recovered

Before changing compatibility logic, the native MongoDB driver read the configured database named `test` and exported raw BSON document sequences. The snapshot directory and its parent have mode 0700. Artifact files have mode 0600. The operator commands never printed a URI, password, learner note or problem ID. Snapshot reads used primary read preference and snapshot read concern within a transaction. Collection enumeration preceded the transaction. The inventory was stable between the independent snapshot and the subsequent application export.

| Collection contents | Documents |
| --- | ---: |
| Curriculum topics | 65 |
| Problems | 938 |
| Activities | 279 |
| General notes | 5 |
| Theory progress | 1 |
| Archives, preferences, Java learning, interviews, tutor sessions and career journal | 0 in each |
| **Total across eleven collections** | **1,288** |

The two artifacts are in `~/CareerOS-Recovery/snapshot-0Yg6Jc/`, outside the repository. The independent manifest SHA-256 is `d572bdb954d7561fc3c4d10ba9fb2e13c1ca4baba662001d28bbfc5e522254a7`. Each entry supplies the collection count and a SHA-256 of the raw BSON sequence. A separate rehearsal restored those files transactionally into a new loopback database and matched the raw checksum for every collection, including the empty ones. Infrastructure configuration, index specifications and operational login tokens are outside this artifact.

The corrected application exporter then read a fresh Atlas snapshot with automatic model collection/index creation disabled. Its v5 file, `workspace-v5.json`, is **978,090 bytes**, SHA-256 `8899068ed08a7a8e43f133149cd70cfeabdd52d99344279e44bd1f0cfe6a8c3e`. Verification compared the independently captured BSON against all restored documents on a new disposable replica, using strict Extended JSON to compare types as well as values. IDs, timestamps, raw statuses, note/code fields, activity references, revision fields and Theory progress all matched. There were zero field exceptions or count changes. Re-exported record tables and the historical inventory matched. Reapplying after a fresh preview added zero rows. An authenticated instance on the restored copy served all five notes, fourteen Set 4 topics, the unresolved activities and the full backup.

## Findings and corrections

| Finding | Previous failure and cause | Correction | Independent verification and limit |
| --- | --- | --- | --- |
| B14-01 · curriculum | Fourteen `set4` topics failed the three-set whitelist. Their original educational intent could not be established from repository history. | Preserve and display them as **Historical curriculum · Set 4**. Offer the selector when this database contains it. Keep topic and problem IDs and existing set filters. | The original has fourteen such topics and zero associated problems. A separate populated synthetic Set 4 verified navigation, per-topic filtering and accurate totals. |
| B14-01 · status | Four original problems carried `shaky`. The current schema removed it. Even saving an unrelated note could fail enum validation or clear a historical revision date. | Git history before `06c6eef` shows a separate “Needs confidence” state and revision eligibility. Display the historical flag, count it separately from solved/unsolved and retain its stored date. Unrelated saves preserve the field. New status writes retain the current whitelist. | All four matched exactly after restore. A disposable edit and restart preserved the original flag and date while saving a new note. An attempt to write the retired value through the API returned 400. No retrospective mastery or grades were assigned. |
| B14-01 · activity | Twenty-four activities reference nineteen absent problem IDs, with no archive tombstones. Earlier code had independent deletion and curriculum cleanup paths. The origin of a particular missing parent cannot be established. | The marked export inventories each unresolved pair. Activity history shows its original date, event kind, topic and unavailable problem ID separately from live practice. Full and per-set exports include the historical data. Ordinary writes still require a live problem and matching topic. | Exactly 24 events and 19 original parent IDs survived. New activity for a nonexistent parent returned 400. No replacement parent or mastery event was created. |
| B14-02 · private files | Downloads, database files and typical backup directories could be tracked or uploaded. A default Vite public directory could copy stray files. | Git/deployment ignore rules, Vite development exclusions, explicit favicon import and disabled public-directory copying on both targets. The direct CLI refuses export into the checkout, resolves the physical destination directory and creates private files. | Checked root/nested downloads, per-set exports, BSON data, local logs, backup directories and the continued presence of the environment template. The working dotenv is ignored. Filename review of reachable history found only the safe template in the inspected sensitive categories. No matching current secret literal of at least eight characters in 1,181 reachable Git blobs. This cannot establish whether an unknown former credential ever appeared. |
| Daily startup | A stale shell could select a different binding from root dotenv. Normal initialization could insert missing seeds on an existing-workspace launch. | The specific workspace launcher takes URI and login/signing aliases only from the root file or explicit override. Read-only preflight precedes the listener. Model initialization occurs on use and this launcher skips seeding. | Two cold starts and clean shutdowns with an isolated root dotenv and stale shell credentials passed. Login, saved note, revision date and exact original problem count survived. An actual plain-command launch verified the owner's preflight and private sign-in page without starting an authenticated owner session. |

The v5 marker is required only when the Mongo snapshot contains recognized historical shapes. Old compatible files continue to validate. Older readers explicitly refuse the new marker. Unknown statuses, malformed values, missing topics, unsupported assessment editions and mismatched inventories fail validation. Explicit approval of a portable file still belongs to the authenticated workspace owner. A checksum is an integrity check, not proof of authorship. [Format contract](data-reliability.md) · [Regression fixtures](../tests/legacy-recovery.test.ts)

## Verification

- The original Batch 14 offline reproducer failed on three distinct validation paths before implementation. The current regression fixture contains 14 historical topics, four retired statuses and 24 events referring to 19 absent IDs. An older unmarked format continues to refuse the unsupported shapes.
- **222/222 application regressions passed**, zero failures or skips, in 50.235 seconds on the final full run. This includes prior planner-history, start-conflict, disclosure, evidence and rollback tests. Mixed-generation fixtures restored at **3,799,999**, **3,800,000** and **8,000,000** bytes. The large file exceeded the browser limit and passed direct recovery. Each mixed-generation boundary induced a late unique-index failure, checked zero inserted records, then completed restore, re-export and duplicate apply.
- **52/52 C++17 fixtures**, 178 named Collections Java fixtures, 11 generics examples and 126 configurations, 82 Core Java executions and ten negative compilation cases passed. Design and DevOps verifiers passed. Disposable PostgreSQL/Hibernate passed **7/7** and Spring Boot **8/8**.
- A dedicated Chrome rehearsal expanded a populated synthetic Set 4 topic, displayed the Shaky label and opened the dated historical activity by its original parent ID. The historical row offered no dead problem link. Early browser selectors missed the collapsed group and then matched both the sidebar and group header. The final check expands the same table control a learner uses. [Plain-command and browser fixture](../tests/legacy-launcher.mjs)
- Chrome checked **215 objective routes**, **26 Watch/Explore entries**, 215 visual revisions/interview views and 517 internal links. The original product and Watch transition accessibility suites passed. The DSA, career, tutor and authenticated Theory journeys passed. A first tutor run timed out waiting for its activity selector after a mobile refresh. An unchanged rerun completed the same sequence. The cause of that intermittent timeout was not established.
- TypeScript, API compilation, lint, content validation and both production builds passed. The build boundary check scanned 81 web files and 15 standalone files, including the negative import control. None of the 223 current private rubric values appeared in the scanned assets.
- Early implementation checks caught a JSX fragment error, an incomplete status sort mapping and a type narrowing error. A launcher fixture initially symlinked the API entry point and failed the standalone identity check. Copying the source into a genuine temporary checkout exposed the separate Mongoose note-save defect. The corrected rehearsal includes the failing edit and strict new-write rejection.

## Daily operation and recovery

Run this from the project directory in Terminal. Open the printed Local URL. The verified private listener was [http://localhost:5173/](http://localhost:5173/). The frontend port can change when another process is using it.

```sh
npm run dev:workspace
```

Use the original application login. Finish pending saves before Ctrl+C. After restarting the Mac, run the same command. Use the same browser profile and origin for browser-local drafts. Atlas requires network access. The local demo is separate and temporary.

For routine backups, use Settings → Backup and restore and keep the file outside the checkout. For a portable restore, select an explicitly separate empty replica, preview with the Batch 15 reader, check counts and conflicts, then apply and re-export. Destination login receipts are independent. [Direct recovery commands](production-deployment.md)

To rehearse the **independent** artifact, start a separate disposable loopback replica, set `DSA_TEST_MONGO_PORT` to its port, then run:

```sh
node scripts/verify-bson-snapshot.mjs "$HOME/CareerOS-Recovery/snapshot-0Yg6Jc" d572bdb954d7561fc3c4d10ba9fb2e13c1ca4baba662001d28bbfc5e522254a7 "$DSA_TEST_MONGO_PORT"
```

The verifier checks the manifest digest and each collection checksum, chooses a new database name, restores in one transaction and rereads the BSON. No Atlas URI is accepted by this verifier. The raw files are private plaintext. This local copy shares the Mac's physical failure domain. Atlas point-in-time recovery, an off-device backup, physical-device accessibility, owner satisfaction and long-term learning effectiveness remain independent gates.

## Focused independent verification brief

Use a newly created loopback replica. Verify the manifest digest above, compare the raw restore against a separate application-file restore, and repeat apply after a fresh preview. Inspect one historical problem in the restored copy, save an unrelated note, reopen it and compare its status and schedule. Switch to Set 4, inspect the unavailable-problem history, and confirm current-write validation. Repeat the injected late failure and the three exact transfer sizes. Check private-file exclusions with harmless filenames, both builds and the default startup sequence. Never use the original binding as a restore destination.
