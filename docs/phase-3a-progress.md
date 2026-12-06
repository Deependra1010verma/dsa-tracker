# Phase 3A implementation ledger

Baseline inspection found a clean Git worktree. At baseline, the API saved a problem before inserting its activity, the editor read drafts from session storage by ID alone, shared-note updates had no client precondition, and export read one set without restoration. The deployed environment is outside this review.

| Batch | Acceptance gate | Status |
| --- | --- | --- |
| A | Recover interrupted progress/activity writes on standalone Mongo; reject stale edits and retain drafts | Passed |
| B | Markdown, structured notes, versioning, recovery and confirmed saves | Passed |
| C | Practice timing, outcomes, navigation and isolation | Passed |
| D | Explained editorial filter and bookmark access | Passed |
| E | Validate, preview and atomically restore exact IDs on disposable storage | Passed |
| F | Document reusable boundaries and mastery evidence | Passed |
| G | Chrome workflows, database contents, build and feature inventory | Passed |

Batch A checkpoint. Nine API integration tests passed on a disposable replica set, including an interrupted activity insert, concurrent repair and stale field rejection. The final Chrome run also passed draft recovery and session expiry.

Batch B checkpoint. Built and opened the editor in Chrome. A simulated 503 preserved the new note title and manual retry completed creation. The editor includes a text-only Markdown renderer, optional solution outline, structured legacy fields, five earlier versions and scoped drafts. Batch G exercised offline recovery and concurrent editors.

Batches C and D passed API and browser verification. Attempts are explicit per-occurrence evidence. The bookmark action moved into the workspace. Focus classifications explain which curriculum text matched and support filtering.

Batch E passed the disposable replica-set rehearsal. The test inserted source progress, revisions, notes and an archive, induced an index failure late in the destination transaction, checked zero destination topics and problems, retried, and compared all five raw collection exports. The memory UI downloaded, previewed and confirmed an identical backup. Independent tabs, an expired session and offline recovery passed in Chrome. The strict merge intentionally reports divergent records as conflicts.

Batch F established explicit attempt outcomes and preserved historical solve and review semantics.

Batch G completed the standalone and replica-set test runs, coverage measurement, Chrome workflows and screenshot review. The local release decision and outstanding hosted checks are in the [Phase 3A audit](phase-3a-audit.md).
