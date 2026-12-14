# Batch 16 · Owner feedback and the daily DSA workspace

**Ready for owner review, 13 December 2026.** The Problems list now opens the selected occurrence directly in Workspace or Notes. The notebook, bookmark star and company reports use the authenticated workspace. On a disposable restore of the original 938 occurrences, Tutor's first action was a due DSA review and its daily plan contained two activities. The screenshots below use synthetic records.

## Daily startup

From the project directory, run `npm run dev:workspace` and sign in with the existing application login. Open the Local URL printed by Vite. The project's current loopback frontend returned HTTP 200 at [localhost:5173](http://localhost:5173/). Use the same browser profile and origin to recover an offline draft. The private launcher needs access to the configured Atlas workspace. Batch 16 used local disposable storage for all learner actions and restoration tests. Changes are local to this checkout.

## Study Tutor

| What went wrong | What changed and how it was checked |
| --- | --- |
| The evidence query omitted historical activity and the bookmark flag. The engine skipped most practice candidates outside the enhanced-assessment pilot. A learner with substantial history could get the default Java collection diagnostic. | Tutor reads the latest dated activity per original occurrence, solved status, revision dates and bookmarks. It can suggest an unsolved problem in a practiced topic, a bookmarked problem or an optional recall. An unresolved activity cannot create a problem or a grade. A 65-occurrence history fixture and the independent restored workspace covered this case. |
| Due and upcoming reviews excluded historical `shaky`. Workspace could also show a different selection in its status dropdown. | A stored date makes the historical flag eligible for review. An undated flag can prompt a confidence check. Workspace displays the retired value and permits a learner-initiated review. The authenticated browser recorded an independent **self-rating**, returned to Tutor, and advanced the session. A historical flag, a self-rating and an independent assessment remain distinct evidence. |
| A fixed points bonus let an unrelated overdue item override an explicit subject choice. Separate curriculum occurrences could put the same external exercise in one plan twice. | Context and subject now determine ordering tiers. Time limits still apply. A mixed session can choose another domain that fits. Normalized external exercise addresses prevent duplicates in a plan. Launch, bookmark, evidence and history still use the selected occurrence ID. |
| Returning after real practice could lead back into the activity just practiced. Selecting an alternative could change the card while retaining the same exercise. | A matching recorded outcome now appears on the main card with **Confirm and continue**. Confirming advances the plan without creating another assessment. Alternatives step past the target exercise. Today's handled work gives way to other suggestions, while a later dated assessment can supply a fresh reason to revisit it. |
| Controls could present defaults during initial loading, and the global refresh button refreshed the library without rereading Tutor. Device visit history was described as an explicit bookmark. | Controls wait for confirmed settings. Refresh, reconnect and returning to the tab reread evidence. Stale read responses are ignored. The device suggestion identifies the last objective opened. Session writes retain their request identity through refresh, login expiry and retry. |

Session completion remains a learner decision. Opening a card, changing the time budget or previewing a plan leaves the saved revision date alone. The browser canceled a reschedule and compared the original date in Mongo. [Recommendation engine](../src/api/tutor/engine.ts) · [Session UI](../src/components/StudyTutor.tsx) · [Evidence fixtures](../tests/tutor.test.ts)

### Intermittent mobile failure

The preserved Batch 15 log timed out **selecting Find an activity** after reload. It contained the selector and ten-second deadline, with no request status, response, rendered state or authentication trace. Its historical cause remains unconfirmed.

The mobile rehearsal now delays the evidence GET at that exact boundary, verifies the loading state, returns a 503, verifies the visible error, and retries into the prerequisite selector. Separate steps exercise real authentication expiry, a committed POST with a lost response, a second browser context, and return from an activity. The original timeout threshold is unchanged.

During this batch a different failure occurred **after the selector succeeded**. A skipped Java objective and a later missed transfer assessment shared a destination. Same-day suppression removed the new prerequisite, leaving no visual preview. Comparing the timestamp of the assessment with the handled activity restored the prerequisite. The browser checks the available cards and opens the actual reference-copy lesson. [Mobile reproduction and assertions](../tests/tutor-browser.mjs)

## Problem notebook and code

The former Notes entry opened the general edit drawer at title, topic and platform fields. It now opens a problem-specific writing surface, with **Write**, **Preview**, **Find in note**, optional section insertion, focus mode and an explicit save button. Workspace and Notes share a field-level draft for that occurrence.

- The editor accepts plain text and Markdown. It supports headings, emphasis, lists, checklists, inline code, fenced code with highlighting, HTTP(S) links and simple pipe tables. Preview renders React text nodes. Pasted markup stays text. The browser checked a C++ fence, table cells, emphasis, a link and a literal markup element.
- A single optional section can be inserted at the cursor. The twelve section choices cover understanding, brute force, optimization, intuition, patterns, invariants, mistakes, edge cases, both complexity measures, interview explanation and revision. Each remains ordinary editable text.
- Cmd/Ctrl+S saves, Cmd/Ctrl+F searches the note, and Cmd/Ctrl+B or I wraps a selection. The toolbar supports native undo/redo. Focus mode supports Escape. Short notes remain available. Restoring a note version changes its note fields. Solution history restores code and language separately.
- The save indicator distinguishes pending edits, saving, confirmed save, failure, offline draft and conflict. A save retry with already-confirmed field values preserves the document revision, timestamp and history. A stale divergent value requires comparison. Each tab has a separate draft slot and a tab-specific view, with workspace-scoped restart recovery.
- Code retains language selection and syntax highlighting. Copy code, undo/redo and Enter indentation are available. Chrome copied and read back C++, tested indentation, switched views and problems, and recovered a saved solution. External practice uses the validated exercise URL. The browser opened a real new tab and intercepted that URL locally.

The existing server history retains the latest five prior study snapshots. Autosave runs after a 900 ms pause. Until confirmation, recovery depends on storage in the same browser profile. [Notebook](../src/components/ProblemNotebook.tsx) · [Draft contract](data-reliability.md) · [Browser acceptance fixture](../tests/problems-browser.mjs)

## Problems, bookmarks and companies

The library appears ahead of supplemental study panels. Rows show the star, solved control, title and topic or pattern, difficulty, companies, revision information, Workspace and Notes. On phones these actions wrap into a compact row. Search and filtered or sorted results use one ordered list with Load more. Unfiltered roadmap browsing retains topic and section groups. Filters include ID or title, topic navigation, pattern, difficulty, company, status, historical shaky, bookmark, notes, due review, rating and interview focus. Full-text search uses fields available in the library response. Search within the notebook covers its entire note.

Editorial interview guidance and study flags are available in problem detail. Selecting Notes, moving between problems and returning to the list preserve the chosen filters. Clear filters resets the library controls. The daily workflow also exercised status changes, Quick Log, practice outcomes, confirmed mistake labels, confidence, review scheduling, history and progress counts.

**Bookmarks belong to individual curriculum occurrences.** Each star toggles its occurrence's existing `isPinned` field. An outlined neutral star fills gold on selection. Chrome verified the gold fill, animation name, keyboard activation and reduced-motion suppression. Pending writes are marked on the control. Repeated taps coalesce to the last intent. A failed PATCH rereads the server and rolls back the overlay. The fixture refreshed, filtered bookmarks, unstarred and checked persistence. Restored records preserved the bookmark alongside notes and Tutor history.

**Company coverage on the historical snapshot was 0 of 938.** The snapshot had no explicit company-tag prefixes and no standalone matches in the inspected common-company name list. The seed catalog supplies topic and pattern tags. Editorial interview-focus labels supply no company provenance. Unknown rows display a dash. In Workspace → Company reports, the learner can add or remove a dated, explicitly unverified report. These reports use the existing backed-up tag array. The UI can show three marks, an overflow count and the full list with source and date. Initials cover unavailable logos. Company search and filtering use the reported names.

Five locally bundled marks cover Apple, Docker, GitHub, GitLab and Salesforce. Their source is the MIT-licensed VS Code Modern Icons extension 1.0.0. The marks identify a named company only when a report is present. Browser fixtures entered four synthetic reports to verify multiple logos, overflow, fallback, removal controls, names and filtering. Normal rendering uses local assets. [Company metadata](../src/utils/problemCompanies.ts) · [Asset source and license](../src/assets/company/LICENSE.txt)

## Before and after

| Screen | Desktop, 1366 px | Mobile, 390 px | Tablet, 820 px |
| --- | --- | --- | --- |
| Problems | [Before](images/sprint-batch-16/before-problems-desktop.png) · [After](images/sprint-batch-16/after-problems-desktop.png) | [Before](images/sprint-batch-16/before-problems-mobile.png) · [After](images/sprint-batch-16/after-problems-mobile.png) | [Before](images/sprint-batch-16/before-problems-tablet.png) · [After](images/sprint-batch-16/after-problems-tablet.png) |
| Notes | [Before](images/sprint-batch-16/before-notes-desktop.png) · [After](images/sprint-batch-16/after-notes-desktop.png) | [Before](images/sprint-batch-16/before-notes-mobile.png) · [After](images/sprint-batch-16/after-notes-mobile.png) | [Before](images/sprint-batch-16/before-notes-tablet.png) · [After](images/sprint-batch-16/after-notes-tablet.png) |
| Tutor | [Before](images/sprint-batch-16/before-tutor-desktop.png) · [After](images/sprint-batch-16/after-tutor-desktop.png) | [Before](images/sprint-batch-16/before-tutor-mobile.png) · [After](images/sprint-batch-16/after-tutor-mobile.png) | [Before](images/sprint-batch-16/before-tutor-tablet.png) · [After](images/sprint-batch-16/after-tutor-tablet.png) |

## Acceptance and verification

| Workflow | Observed result |
| --- | --- |
| A · Tutor | Selected a mixed 30-minute session, opened the due historical problem, recorded recall, returned, confirmed the observed outcome and received a different activity. |
| B · Notes | Saved a Markdown note and C++ solution, switched views, refreshed, searched the note, restored a prior note and read the confirmed content. |
| C · Bookmark | Verified outline, gold fill, keyboard and rapid taps, reduced motion, refresh, bookmark filtering, removal and failed-save rollback. |
| D · Company discovery | Verified an unknown row, added reports, inspected named logos and overflow, filtered by company and opened the matching occurrence. |
| E · Navigation | Combined search, company and difficulty filters, edited, returned, verified the filters, checked global title order and navigated Next then Previous. |
| F · Recovery | Interrupted a committed save response, expired the login, signed in and retried. Tested offline editing, two-device conflict comparison and a full Chrome process restart with a pending offline draft. |
| G · Historical compatibility | Edited a disposable shaky occurrence and compared identifiers, status, solve timestamp, tags and link. A separate two-launch rehearsal checked an unrelated note edit against the untouched historical due date and displayed the unresolved activity. |
| H · Backup | Downloaded through Settings, previewed and restored into a second empty replica database, compared every exported record table, reopened the restored note and checked use of the restored occurrence. |

**226/226 application tests passed**, including all 222 baseline regressions and four new tests. There were zero failures, cancellations or skips. The final run took 53.012 seconds. New unit fixtures cover historical recommendations, duplicate external exercises, explicit subject precedence and company validation. Existing note-history assertions now also check exact replay of the saved version, timestamp and history. [Application regressions](../tests/api.test.ts) · [Company fixtures](../tests/problem-companies.test.ts)

Chrome 158.0.8127.109 passed the authenticated Tutor, Problems, existing daily-use, DSA evidence, product-navigation, career and durable planner journeys. Automated axe checks passed on the library and notebook at all three widths and in the Tutor viewport checks. The original legacy launcher also completed two cold starts. One concurrent run timed out waiting for the login field in its temporary Vite checkout. A subsequent run with page-error and HTTP-error diagnostics passed at the original timeout. Its transient cause remains unconfirmed.

Lint, both TypeScript configurations, API compilation, main web build, standalone Theory build and diff whitespace checks passed. Content validation covered 215 objective routes and ten DSA challenge packs. All 52 C++17 fixtures passed. The protected-answer scan checked 81 main-build files and 15 standalone files against all 223 protected rubric values and long sentences. The negative import control and both development-serving exclusions passed.

The existing JDK 21 installation also passed 178 named Java Collections fixtures, 11 generics examples and 126 configurations, 82 executable Core Java examples, and ten negative-compilation cases. Design and DevOps checks passed. Disposable PostgreSQL/Hibernate passed 7/7 and Spring Boot passed 8/8. The first Java invocation found only the macOS launcher stub. After selecting the existing Corretto installation, one compiler subprocess reached its 30-second timeout. Rerunning the affected verifier at its original limit completed in 22.11 seconds.

The browser acceptance and restore can be repeated locally after building. Start a disposable loopback replica, set `DSA_TEST_MONGO_PORT` to its port, and run `node tests/problems-browser.mjs`. The fixture generates separate source and destination database names and refuses to run its mutation workflows without the port. Set `DSA_AXE_PATH` to a local axe-core script to include accessibility checks.

## Data preservation

Testing used generated database names on a disposable loopback replica or authenticated in-memory fixtures. The private Batch 15 archive was read locally. The raw BSON rehearsal matched the checksum of each of eleven collections. The independent v5 rehearsal restored 1,288 records, compared every record field and BSON type with the raw artifact, re-exported equivalent records and historical inventory, then added zero rows on repeat apply. The restored workspace exposed the same five general notes, fourteen Set 4 topics and 24 unresolved historical activities. The original learner database received no test writes. [Batch 15 recovery contract](sprint-batch-15-legacy-compatibility.md)

## Owner acceptance checklist

- [ ] Open Tutor on the daily workspace. Choose your usual time and priority. Judge whether the first action and its reason suit today.
- [ ] Open a familiar occurrence from Problems. Confirm the original note, solution, status, revision information and bookmark are present.
- [ ] Use Notes to write, preview and find text. Switch to Workspace and back. Decide whether writing and saving feel comfortable on your usual device.
- [ ] Star a problem from the table and find it through Bookmarked only. Check a known company report or confirm that an unknown row stays empty.
- [ ] Try your usual search and filters, open a problem, and return. Check that the list still matches your intended context.

Owner satisfaction awaits direct feedback. Chrome viewport emulation and automated accessibility checks cover the tested screen sizes. Physical-device touch, native screen readers and other browser engines still need independent review. The original Batch 15 mobile timeout remains open.

## Focused Batch 17 independent verification

Use a fresh loopback replica and the existing private snapshot. Compare pre-edit records against BSON, repeating the field and type checks. In a synthetic or restored copy, rehearse A–H independently on desktop and a physical phone. Capture sanitized timing, HTTP statuses, active route, authentication state and presence of pending sessions if the mobile selector disappears. Check same-tab and second-device note conflicts, two occurrences sharing an exercise URL, a saved historical date, and a company with no logo. Export after the edits, restore to a separate empty database, and compare record tables again. Collect the owner's verdict on the checklist. Keep private notes, credentials and identifiable screenshots out of the report.

## Owner follow-up · Bookmark persistence

Vite loaded the Batch 16 star code while the local API process, which started before Batch 16, kept the earlier field allowlist. The new frontend sent `PATCH /api/problems/:id` with `{isPinned:true, expectedFields:{isPinned:false}}`. The earlier shared Notes and Workspace validator rejects `isPinned` inside `expectedFields`, so the request returned the reported edit-conflict message before MongoDB wrote anything. Chrome reproduced the exact HTTP 409 on a disposable restore using the earlier allowlist. The same restore accepted the original request when both frontend and backend ran the Batch 16 code.

Bookmark requests now send the confirmed record revision and timestamp with the requested boolean. Both backend versions support those preconditions. Older list responses lack the revision, so the client fetches the occurrence before the first write. The current API compares the version and updates only the bookmark and write metadata. If the record changes in another tab, the client reads the new version, keeps any saved note or solution, and reconciles the last requested star state. Notes and Workspace retain their field-level conflict checks. The private launcher can be restarted locally to load the current server-side bookmark update.

Chrome tested the fixed frontend against the earlier allowlist and the current backend. Historical unstarred, starred and shaky occurrences returned HTTP 200. On the current backend, raw MongoDB comparison found changes only to `isPinned`, `__v` and `updatedAt`. Three rapid taps converged on the last intent and survived refresh. A save from another tab produced a genuine 409 and a successful versioned retry without overwriting its note. A failed network request rolled back the star, and a dropped response after commit recovered the saved value. The follow-up export and second restore matched all 1,288 records and the historical inventory.

The desktop, tablet and mobile Chrome suite verified the animation, reduced motion, bookmark counts, filter results, refresh and failure rollback. The suite includes a regression for the earlier API allowlist. All **227 application tests** passed, with zero failures or skips. Lint, type checking, API compilation and the web build passed. All mutations used disposable databases. [Chrome regression](../tests/problems-browser.mjs) · [Historical write regression](../tests/api.test.ts)
