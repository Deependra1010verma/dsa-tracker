# CareerOS UI and learning review · 49O

[Indexed gallery of 157 screenshots](images/batch-49o/README.md) · [Requirements](learning-requirements.md)

**Decision** — Ready for owner walkthrough and M02 engineering checks. The main friction came from repeated navigation, disrupted returns and controls pushing the active task off small screens. The 49C course structure and DSA workspace remain in place. No route migration, learner data migration or deployment.

## What changed

| Observed problem | Correction | Comparison |
|---|---|---|
| A fresh Today offered empty continuation space. Secondary panels competed with the next action. | Lead with Start or Continue and the current activity. Suppress empty sections. Keep plan, due work and difficulties in context. | [Before](images/batch-49o/before/today-1366.png) / [After](images/batch-49o/after/today-1366.png) |
| Six Career links repeated the global menu above the work. Planner started with recommendations already available elsewhere. | Keep global destinations and the direct interview ↔ assessment link. Show availability first and disclose plan details below. | [Before](images/batch-49o/before/planner-390.png) / [After](images/batch-49o/after/planner-390.png) |
| Scheduled interview feedback could open an unrelated Tutor card. | Pass the selected round and skill through the authenticated lookup. Honor active sessions and explicit settings. Leave default scheduling rules intact. | [Interview Lab](images/batch-49o/after/interviews-390.png) |
| Lesson hierarchy and evidence labels made reading and completion hard to interpret. | Reuse course typography and theme colors, adjust line height, Hinglish spacing and code width. Explain required practice, two independent matches, retention and code evidence separately. | [Before](images/batch-49o/before/lesson-1366.png) / [After](images/batch-49o/after/lesson-1366.png) |
| Filters displaced the selected question. Due review required returning to the list. | Collapse mobile filters on selection, provide a results shortcut and pagination focus. Show oldest due first and advance across pages in the Hub. | [Before](images/batch-49o/before/practice-390.png) / [After](images/batch-49o/after/practice-390.png) / [Due queue](images/batch-49o/workflows/revision/due.png) |
| Long requirements buried mobile editors. Empty sample input used space. | Add a focusable jump to the editor, improve touch targets and omit empty sample input. Keep diagnostics and protected results separate. | [Before](images/batch-49o/before/editor-390.png) / [After](images/batch-49o/after/editor-390.png) |
| Search could take two Escapes. Activity had the wrong title and Notes offered a DSA action. | Close populated search on Escape, correct singular results, keep the compact search name accessible, align titles and actions to the workspace. | [Before](images/batch-49o/before/search-390.png) / [After](images/batch-49o/after/search-390.png) |

Today selects work. Learn keeps the subject → module → topic → step hierarchy. Practice holds attempts, assessment and revision. Tutor handles a specific difficulty, Planner owns availability and Knowledge Map explains prerequisites. Project Studio retains separate guided, independent and customer paths. Existing links, bookmarks, settings and backups remain accessible.

## Responsive and accessibility evidence

Each engine resized 26 rendered surfaces per width. The check allowed one CSS pixel of rounding at the document and active dialog edges. Sign-in originally exceeded 320 by 36 px. Notes exceeded 320 by 61 px and 360 by 21 px. Constraining grid children corrected all three cases. Wide code and tables may scroll locally.

| CSS widths | Chromium 159 | WebKit 27.2 |
|---|---|---|
| 320, 360, 390, 430 | Pass | Pass |
| 768, 820 × 390 landscape, 1024 | Pass | Pass |
| 1280, 1366, 1440, 1920 | Pass | Pass |

Compared light desktop and dark phone screenshots with the 49C direction. Checked keyboard search, Escape, focus, editor input, Back, reload and 200% root font reflow on Home. Scoped axe checks included learning and Practice Hub views. Width checks do not prove every control, sticky state, announcement or theme combination is accessible. Native browser zoom, physical keyboards on phones, touch with the software keyboard open and human screen-reader testing remain open. WebKit coverage was responsive layout only.

## Journey evidence

Synthetic accounts used production assets with memory storage or a disposable local replica. Rows combine focused fixtures. They do not establish that one person completed the curriculum.

| Journey | Observed checks |
|---|---|
| A · First study | Today start, Java chapter, loop controls, practice launch, protected Java submission and history. Course tests cover completion and next steps. |
| B · Return | Prerequisite detour, Back, reload, desktop/phone continuation, conflicting drafts, reconnect and scoped backup recovery. |
| C · Recovery | Assisted miss, feedback, independent repair, reassessment history and simulated delay gate. |
| D · Coding | Compiler diagnostics, fix, source restore, cancellation, failed tests and accepted submissions. Frontend preview covered syntax, type and runtime failures. |
| E · Revision | Hub filters, bookmarks, direct links and history. A synthetic 48-item due queue advanced from item 20 to 21 without leaving Practice. |
| F · Backend | SQL lesson and workspace, JDBC launch, Hibernate alternative implementation and protected results, Spring rollback and recovery in separate fixtures. |
| G · Interview | Timed machine coding, device change, regression, defense, specific Tutor return, STAR drafting and assessment reload. |
| H · Customer | Eight gated submissions, branches, offline recovery, bidirectional sync and v5 restore. |
| I · Worker unavailable | Mobile editor focus, 160-line saved draft, missing image, retry and multi-file recovery. |
| J · Missed study | Planner recovery, overrides and tight budgets. Four- and six-week synthetic timelines exercise interruptions, completed work and overloaded revision. |

112 targeted tests passed. Browser regressions included DSA navigation, Planner conflicts, practice, interviews, backups and learning continuity. Both browser builds omitted 186 protected strings. Inventory, content validation, lint, both TypeScript projects and production and theory builds passed. The 2,612 IDs, 249 legacy objectives and 452 contracts were inventory baselines. No full execution sweep or individual visual review of every lesson, completed-account state or question was performed.

## Local performance

Single matched Chromium observations in milliseconds, before → after. Timed to the target element, including automation wait time. Phone followed desktop. These are smoke checks under varying local load.

| Target | 1366 | 390 |
|---|---:|---:|
| Sign-in to Today | 120 → 116 | 98 → 118 |
| Search shortcut to first result | 805 → 790 | 794 → 799 |
| Learn route to shell | 6 → 7 | 13 → 12 |
| Lesson content | 798 → 792 | 801 → 799 |
| Editor ready | 847 → 827 | 827 → 832 |

The largest increase was 20 ms on phone sign-in. A separate phone run took 83 ms. The main workspace chunk grew from 94.27 to 94.37 kB gzip. Module inspection passed and warm public prompt lookup took 3–4 ms. No consistent slowdown was established. Retain matched 48F profiles, read counts, polling and phone p95 as release gates.

## Owner walkthrough

- [ ] On a fresh account, identify the next action and time budget on Today. Start Java and explain what remains after a concept match.
- [ ] Read a long lesson in both themes, follow a prerequisite and return on another device. Compare a completed subject and a limited-time day.
- [ ] Filter bookmarked and due work, cross a page boundary and resume a saved multi-file draft with the worker unavailable.
- [ ] Resume a timed round, open its Tutor debrief and find the next customer requirement without exposing future changes.
- [ ] Check native 200% zoom, keyboard focus and announcements with a screen reader. Test real phone typing, rotation, contrast and sticky controls.
- [ ] Compare familiar DSA flows, verify a disposable backup restore and complete M02 before any release decision.
