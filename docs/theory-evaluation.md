# The Last Ticket formative evaluation

## Owner workflow

Start the existing local studio once with `npm run theory:dev`. Open `http://127.0.0.1:4176/?evaluation`. During a session, all controls are in the browser. Use the same origin, browser profile and session link for the follow-up. The chooser can reopen, export or delete each session. Export produces versioned JSON, which may contain identifying details if a learner types them. Keep files private and remove exported copies separately when honoring deletion.

For each consenting learner, assign one format and one transfer sequence before starting. Select prior exposure, have the learner check consent and open the lesson. Use the end of the lesson to mark readiness and open assessment. On day seven, resume from the session link or the list on the same device. Scoring happens locally with the moderator guide below after the learner’s independent follow-up. The learner interface preserves drafts and submitted responses, records no mastery and has no external requests or account linkage. Browser storage, a shared origin and a device clock are dependencies. Clearing storage or switching browsers loses access to local sessions. Keep consent and contact information for follow-up apart from the app.

## Assignment and timing

Recruit 6–8 consenting engineers with basic SQL knowledge. Record experience, prior exposure to this lesson or its solution, device, interruptions and whether optional Hinglish was used. Repeat this four-session block to balance order and format within the small cohort:

| Position in block | Format | Immediate transfer | Follow-up transfer |
| --- | --- | --- | --- |
| 1 | Interactive | Lease (A) | Voucher (B) |
| 2 | Written | Voucher (B) | Lease (A) |
| 3 | Interactive | Voucher (B) | Lease (A) |
| 4 | Written | Lease (A) | Voucher (B) |

Both formats start with the same railway incident. They cover two stale reads, the unchecked write, two confirmations despite one final owner, the conditional SQL, both writer orders, commit and zero matches, plus the same assumptions and stop point. Both invite prediction before showing the result. The written version uses complete tables and an expandable result. The interactive version offers animation, manual seeks, a switchable writer and choice feedback. Start comparison sessions with English only. Test optional Hinglish in a separate usability observation when requested. Reading speed, unfamiliarity with controls, interactions, assistance, device, presentation order and transfer difficulty can affect results. Exposure to the other format, the episode recall example, technical discussions or a scoring guide may compromise independent measures. The owner who already knows the outcome can evaluate navigation, clarity and enjoyment, and can check how the kit handles drafts. Record that session as prior exposure and report it as usability evidence.

Measure elapsed completion time from Start learning to Continue to assessment. That timestamp includes loading, interruptions and idle time. When the learner first says they could explain, mark elapsed time and note which scene they are on. The browser’s optional readiness timestamp appears at the field card or written ending and captures their self-report there. Verify understanding from the subsequently submitted explanation. If a participant says they understood at 2:00 but the response omits the mechanism, record the readiness claim and the missing criterion. Avoid silently substituting completion time for understanding.

## Moderator script

1. “You may pause, stop, skip a question or delete the session. May I save your text locally and contact you for a short follow-up in seven days?” Keep contact details outside the app. Record consent separately for any recording. Use a participant code in notes and keep the session ID with that code.
2. “Use this version as you would on a normal study break. Tell me when you think you could explain what happened. I can help with navigation. I’ll record any help I provide.” Start timing. Record scene, confusion, exact help and whether answers were seen. Avoid teaching the mechanism.
3. “Put the lesson away. Explain the incident in English as if you had 90 seconds in an interview. Then finish the recall and new engineering exercise from memory.” In a moderated session, hear the response first and ask the learner to capture its substance in the textbox. Mark spoken or typed, and record elapsed time for the spoken response. Use the effort and enjoyment scales, ask what felt repetitive or confusing, and allow a genuine stop. An unfilled metric is missing evidence.
4. “Please return in seven days. If you review the topic in the meantime, record what you saw.” The form unlocks 168 hours after submitting the immediate assessment. Record actual elapsed days, late or missing follow-ups and any intervening exposure. Withhold feedback on the prompts until after submitted follow-up or withdrawal. If the learner declines, record attrition and offer a debrief.
5. Afterward, score redacted response text without the format label where possible. Report per-format counts, denominators, median and range of time, observed friction, and exposure-adjusted outcomes. Treat stated continuation intent and actual voluntary continuation as different measures. This batch records intent only.

## Moderator-only scoring guide

Keep this section closed during sessions. Score each listed criterion independently with **0** for absent or incorrect, **1** for partly specified and **2** for correct and explicit. Record an evidence excerpt and whether it was unaided. Mark skipped, exposure-compromised or unavailable responses separately. Use the score to identify where an explanation needs work, never as mastery. An equivalent correct design receives credit when its concurrency and commit assumptions are stated. For the interview, judge clarity of sequencing and responses without rating accent or stylistic preference.

| Prompt | Observable criteria |
| --- | --- |
| Immediate incident recall | Both reads observe NULL before any write. Two successful unchecked updates lead to two receipts. The second update leaves one owner, namely the writer that committed last in this schedule. |
| Interview explanation | Explain the stale observation before describing the fix. Put the condition and claim in one database operation, or justify an equivalent atomic transaction. Explain matched row plus successful commit as the point of confirmation, zero rows as unavailable, and distinguish database errors from an ordinary rejected claim. Record whether all three points arrived independently within 90 seconds when timed. |
| Delayed recall | State the stale check and double-confirmation mechanism. Give a conditional write tied to the resource identity and availability. Give the commit, match and zero-match outcomes. |
| Transfer A · Expiring compute lease | Explain how a newer owner or generation invalidates the cleanup decision. Atomically match lease identity, expected generation and expiry where required, or justify a transaction enforcing the same invariant. Treat zero rows as stale work and leave generation 9 intact. |
| Transfer B · Retried voucher redemption | Distinguish the same request ID from the competing request. Persist the successful result with the request ID atomically with redemption, using a unique identity of suitable scope. Return the original committed result on same-ID replay and reject a different request when capacity is exhausted. |

Each prompt has three technical criteria, up to 6 points per prompt. Apply the established feasibility gates to **independent** responses with all three points demonstrated. Analyze the two transfer exercises by prompt because one tests stale version protection and the other tests request identity after an unknown response. Never reclassify a previously exposed problem as held out. [Phase 4 gates](phase-4-progress.md#acceptance-gates-for-expansion)

Blank observation row for moderator notes:

| Session code and app ID | Format, order, device, SQL familiarity | Prior exposure, help, material revisited | Ready time, completion time and interruptions | Interview mode and time | Immediate and delayed rubric with excerpts | Follow-up date or attrition | Effort, enjoyment and continuation intent | Scene-level friction |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| | | | | | | | | |
