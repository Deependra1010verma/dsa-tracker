# DSA evidence ingestion and browser extension architecture

## Release contract

An observation belongs to the authenticated workspace, the original problem occurrence and one attempt ID. Each attempt has one optional learner report, separate mistake edit history and up to 32 append-only observations. Version 1 observations preserve the kind, operation ID, opaque source event ID, source, producer, assurance, server receipt time and optional observed time or typed result. These are fields on the existing attempt document. The problem document stays the atomic write boundary.

| Source | Version 1 kind | What it establishes | Current ingress |
| --- | --- | --- | --- |
| Learner | `learner-report` | The learner reported their outcome and optional context. Quick log leaves duration unrecorded. | Authenticated workspace |
| CareerOS workspace | `practice-link-requested` | The workspace accepted a request from an original attempt to open a problem link. The timestamp comes from CareerOS. | Authenticated workspace |
| Browser extension | `problem-selected` | A paired client reported a user-confirmed selection. | Shape available for recovery and adapter tests. Pairing and live ingestion are deferred. |
| External judge | `judge-verdict` | An authorized connector verified a provider submission and its verdict at capture time. An accepted submission supplies no evidence about independence or hints. | Shape available for recovery and adapter tests. Provider authorization is deferred. |
| Local C++ | `cpp-run-result` | A paired local runner reported a result in a particular practice environment. | Shape available for recovery and adapter tests. Runner and pairing are deferred. |

The manual endpoint accepts `POST /api/problems/{problemId}/attempts` with `{"version":1,"attempt":{...}}`. The attempt ID is the manual report's operation and event ID. Pre-existing payloads remain readable and the legacy POST remains usable. A legacy retry after an upgrade returns its original record. It carries no backfilled provenance. A new Quick log uses the same start and finish timestamp as a storage anchor and marks its duration unrecorded. A future source-only attempt can use the same anchor with an `Unreported` outcome and one or more observations. It contributes no learner-outcome evidence.

The workspace observation endpoint accepts `POST /api/problems/{problemId}/attempts/{attemptId}/evidence` with `version: 1`, a UUID operation ID, an opaque event ID and kind `practice-link-requested`. The current same-origin workspace session authenticates both routes. The server selects the source, trusted producer and assurance. The public workspace endpoint rejects external kinds, claimed provenance, and client timestamps for workspace observations. Future source-specific ingress authenticates its own principal before calling the same normalization and append functions. This release adds no external credential scope to existing workspace sessions.

Operation IDs and source event identities are distinct. Within one occurrence, a source event identity is the tuple of source, trusted producer and event ID. A retry with the same immutable payload returns the original observation, including its recorded receipt time. A second transport operation for that source event can return the same receipt with the original operation ID. Reusing a stored operation ID or event identity for changed data or another attempt conflicts. MongoDB guards both identifiers and the per-attempt limit in the same update. Browser drafts retain the original keys through an unconfirmed save. Source event identity remains independent of problem title and URL.

Observed facts, suggestions and learner-confirmed mistakes have separate write paths. The ranking system reads current learner-confirmed mistake labels. It gives an explainable practice suggestion after a repeated label. An observation never creates a mistake label, marks a problem solved, grades mastery or changes a review date. Provider verification describes the original authenticated ingestion. A v5 checksum protects snapshot integrity and does not authenticate a claimed issuer in a manually constructed file. Restoring a backup does not contact external providers to re-verify claims.

### Backup compatibility

V5 keeps the same tables. Snapshots with versioned observations or the untimed marker carry checksummed `attempt-observations-v1` metadata. Existing learner reports still use `learner-attempt-evidence-v1`. Readers require every marker that the records use and reject unknown markers, unknown observation versions, forged field combinations and duplicate keys before applying a restore. Older v5 readers reject the new marker. The current reader keeps compatibility with v1–v4 and v5 snapshots from before versioned observations.

## Challenge evidence

Phase 3D.2 adds a separate server-graded challenge transcript on two existing pilot occurrences. It does not grant workspace clients new observation authority. A fixed pattern choice and transfer trace become objective challenge evidence through server grading. The authored C++ fixtures are reference verification. [Scoring, exposure and backup rules](dsa-mastery-and-transfer.md)

## Future Manifest V3 client

### User action and platform adapters

1. Start with a popup or side panel. The learner invokes it while working on a problem, reviews the proposed CareerOS occurrence and explicitly confirms sharing. Package adapters with the extension and version them. Use option labels and a manual search when platform identity is ambiguous.
2. Use a small local adapter per platform to normalize a user-supplied link into a provider and a stable problem key. Prefer a documented provider ID where available. Codeforces can use the contest ID and problem index. LeetCode and GeeksforGeeks start with manual link or catalog selection. Enable collection on their sites only after confirming an applicable permission and provider policy. Codeforces publishes an API. A future verdict connector still needs an approved method, permission to associate the account, and provider-specific access and rate-limit handling. [Codeforces API](https://codeforces.com/apiHelp) · [LeetCode terms](https://leetcode.com/terms/) · [GeeksforGeeks terms](https://www.geeksforgeeks.org/legal/terms-of-use/)
3. Resolve the platform key through the shared catalog to a list of authenticated occurrence IDs. Ask the learner to select the learning path when two occurrences share one provider problem. A choice can be remembered per workspace. Confirm the destination before binding a first submission. Preserve old problem IDs and keep cross-curriculum attempts independent.
4. Scope the first release to explicit interactions. Provider page extraction, hidden endpoint access, submission replay, automatic solve detection and unattended site monitoring are outside this design. Use a supported, authorized API or user-entered evidence for verdicts.

### Permissions, credentials and privacy

- Start with local extension storage and, if needed, `activeTab` after an explicit gesture. Request only the optional origin for a configured CareerOS endpoint. Request provider access separately only for an approved adapter and feature. Keep site permissions revocable, show what is shared, and keep manual logging available without the extension. Package executable logic with the extension. [Manifest permissions](https://developer.chrome.com/docs/extensions/reference/api/permissions) · [Active tab access](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab) · [Chrome Web Store user data](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq)
- Pair in an authenticated CareerOS tab using a short-lived, single-use authorization code bound to the workspace, device request, and allowed extension identity. Use a proof-of-possession challenge for the code exchange. Issue a revocable, narrow token for evidence writes to the selected workspace. Handle expiry and revocation explicitly. Keep current browser cookie and origin policy as-is. The extension stores its own credential only in the trusted extension context. Avoid access to site cookies, CareerOS session cookies or platform passwords.
- Submit only a chosen occurrence and attempt ID, typed event, timestamps, and a privacy-safe event ID. Provider connectors derive stable opaque IDs from approved provider submission identifiers and a workspace-specific namespace. Avoid sending source code, raw page content, full browsing history, cookies, handle histories or unrelated URLs. Show a data preview, pairing and disconnect controls, selective deletion and export. Document retention, user consent and what happens to queued events on disconnect. Check current platform terms and extension-store policy before enabling each adapter.
- A Manifest V3 worker may stop between capture and delivery. Keep a bounded local outbox, restore it on wake, and persist each operation ID and event ID before the first send. Retry transient failures with backoff and the same keys. Pause on expired auth and show conflicts for review. Clear acknowledged events after confirmation. Use the same append contract for provider callbacks after verifying the provider and associated account. [Service worker lifecycle](https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle)

## Future local C++ lab

Keep it optional and user-run with reviewed inputs, explicit compile and run actions, and a scoped local runner. A paired runner can submit only versioned run summaries with an opaque run ID. Label these as local reported facts. Keep compiler output, source code and test fixtures local by default. A future implementation needs isolation, network and filesystem limits, deadlines, output caps, fixtures, and a security review before connecting arbitrary code execution to the workspace. CareerOS and Vercel take no execution role in this design.

## Batch 08 · Read-only learning evidence

Authenticated GET /api/dsa-evidence/summary exposes projection version 1. Its action list comes from the existing occurrence-level mastery evaluator. An optional preAnswerConfidence value commits in the same immutable, idempotent answer event as the choice. It accepts confident or uncertain. Hinted answers and exposed replays cannot enter the four calibration buckets. Ordinary browser sessions still have learner and workspace authority only. Manual URL lookup reads catalog metadata and does not issue observations. [Verified scope and recovery rehearsal](sprint-batch-08.md)
