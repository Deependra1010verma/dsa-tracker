# Theory Studio recommendations

The authenticated catalog shows one optional suggestion and its reason. Dismissal hides the current suggestion during this catalog visit. All three episodes, written lessons and revision entry points remain directly accessible. The server evaluates the small collection of saved episode records during the existing catalog read. It uses the server clock. There is no schedule write, DSA interaction, telemetry, model call or recommendation database.

| Order | Evidence | Suggested action |
| ---: | --- | --- |
| 1 | Saved, unexposed attempt | Finish the draft. Say whether a hint or supplied choices were opened. |
| 2 | Due, explicitly opted-in Journey follow-up | Return to delayed recall. A skip removes eligibility and a postponement moves the date. |
| 3 | Miss on a submitted fixed check | Name the missed relationship and open the response for explained practice. The reason names its provenance. |
| 4 | Objective reconstruction matched and transfer remains unexposed | Try the new scenario. The reason distinguishes independent, hinted, supplied-label and delayed evidence. |
| 5 | Unfinished viewing bookmark | Resume the saved scene. It supplies navigation context and contributes no performance assessment. |
| 6 | Successful transfer, viewing completion, independent recall missing, written explanation only, or a reference opened first | Offer the relevant unexposed interview, diagram or transfer. State what happened and which evidence is absent. |
| Fallback | No stronger signal | Offer the JVM episode if it has no saved record, or the networking episode as a related systems walkthrough. |

Within an order, newer evidence sorts first, then edition and activity break ties. The immediate and delayed Journey diagrams test the same four relationships. Use the newer submitted diagram for those relationships, with delayed evidence winning identical timestamps. A new correct delayed response can replace an earlier correction in the catalog. The first response, its assistance and its exposure remain in history. A separate transfer miss continues to count for its own case. Replays have no power to rewrite a first result. Short-answer matches measure only the authored checks, including when a learner used supplied labels. Confidence, durable mastery, natural-language correctness and hiring readiness are outside this rule.

Suggestions are snapshots at catalog read time. Reopen or refresh the catalog to pick up changes from another device. There is no cross-device dismissal preference. Content authors adding a subject must state what the new check measures, which other checks it can supersede, how ties work and which data the reason may expose. Never send a protected answer as a suggestion before its release.

Run `node --import tsx scripts/benchmark-theory-recommendations.ts` for the bounded three-record ranking microbenchmark. It compares the 4F networking-only selector with the full 4G rule over equivalent fixtures and excludes database and rendering time. [Implementation](../src/api/theory/recommend.ts) · [Verified examples](../tests/theory-heap.test.ts) · [Measured navigation](phase-4-progress.md#4g--jvm-reachability-and-theory-recommendations)

Phase 4H.1 adds the eligible index episode as an optional fallback after completing The Last Ticket if there is no saved index episode. Higher-priority signals still decide first. The index recall uses the same server-side reasoning and maps a miss to the root, leaf, sibling traversal, missing point key, payload location for a non-covering index or write maintenance. The protected key stays in server code. [Index assessment](theory-indexing.md#assessment-and-evidence)
