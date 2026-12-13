# Finding One in a Million

A merchant calls about one order in a table with a million rows. The episode follows that support query through a ten-order fixture. Start with the sequential scan, then run the same SQL through the index and compare the pages it opens. Switch the predicate in place to investigate a missing key, separator equality and a range that crosses three leaves.

Open the workspace at `/#theory/indexes`, its revision at `/#theory/recall/indexes/diagram`, or the standalone studio at `/?episode=indexes`. Choose **Open Demo Workspace** for temporary local storage. [Desktop range trace](images/phase-4h1/linked-range-desktop.png) · [Mobile cached range trace](images/phase-4h1/cached-leaf-mobile.png)

## Storyboard and bilingual cue script

The episode is `dbms.finding-one-in-a-million@1`. Each cue belongs to `dbms.finding-one-in-a-million@1/narration@2`, with a stable script key. Scenario switches and reverse stepping cancel local voice playback. The prediction cue gives a strategy without revealing the destination. All instructions and conclusions also appear as silent text.

| Scene or state | Action | English | Hinglish |
| --- | --- | --- | --- |
| intro | Pick an order or range. | A merchant calls about one order in a table with a million rows. Follow the query through ten sample orders to see what the index changes. | Merchant ko lakhon orders mein se ek order chahiye. Das sample orders par query chala kar dekho index raasta kaise badalta hai. |
| table | Open one table page. | A table page holds several rows. The sequential plan checks each table page for qualifying rows. One page visit can lead to several key inspections. | Ek table page mein kai rows hain. Is scan mein har table page khulta hai aur har row ki key check hoti hai. |
| root | Compare the starting key. | The root stores separators and child pointers. Compare the starting key to the separators to choose one child. These entries guide the search. | Root mein separators aur child pointers hain. Starting key ko separators se compare karo aur ek child chuno. |
| predict | Commit a page choice. | Pause before opening the next page. Use the separator rule or the current upper bound to make a prediction. | Agla page kholne se pehle ruk jao. Separator rule ya upper bound dekh kar prediction karo. |
| first | Inspect keys and row locators. | A leaf stores sorted keys and row locators. Read this leaf to find a match or prove that the point key is absent from its window. | Leaf mein sorted keys aur row locators hain. Is window mein key milegi ya pata chalega ki woh maujood nahin hai. |
| range | Advance across a sibling link. | This model checks keys from the start of each leaf. Keep the keys inside the range. Follow the right link only if more keys could qualify. | Is model mein har leaf ki pehli key se jaanch shuru hoti hai. Range ke andar waali keys rakho. Leaf khatam ho jaaye aur aage match mil sakta ho, toh right link follow karo. |
| result | Compare the result and visits. | The same rows can come from very different paths. A page already in memory can still count as a logical visit. A broad query can make a sequential scan the better plan. | Same rows alag raaston se mil sakti hain. Memory mein maujood page bhi logical visit count hota hai. Bahut rows waali query ke liye sequential scan behtar ho sakta hai. |

## Technical assumptions

- Table pages contain rows in the fixture's storage order. Index pages contain routing entries or sorted key and row-locator pairs. They represent different structures. The PostgreSQL 17 documentation explains the distinction and its page layout. [Page layout](https://www.postgresql.org/docs/17/storage-page-layout.html)
- The model has one internal page, three leaves, a maximum of four pictured entries per leaf and unique integer order IDs. Each separator equals the minimum key of its right subtree. A key equal to a separator moves into that right interval. That is the rule for this fixture. PostgreSQL uses a multi-level B-tree implementation and linked pages, with details beyond the fixture. [PostgreSQL B-tree structure and splits](https://www.postgresql.org/docs/17/btree.html#BTREE-STRUCTURE)
- The full table scan inspects every key. The index route counts a separator inspection once and each examined leaf entry once, even when the predicate tests two bounds. This is a key-inspection count. A logical visit counts each page opened by the selected route. The warm-cache toggle assumes every visited page is resident and leaves both counts unchanged. It does not simulate OS cache, physical reads, eviction or latency. The plotted paths are logical plans and have no execution-time claims. [PostgreSQL EXPLAIN](https://www.postgresql.org/docs/17/using-explain.html)
- The example returns order IDs carried by the leaf entries in the model. An engine may still need table visits for unindexed payload or visibility. A broadly matching query may favor a table scan. Real decisions depend on estimated row counts, locality, visibility, predicates and costs. Index entries occupy extra storage. Inserts and relevant updates maintain them, and an overflowing page can split. [Indexes and write overhead](https://www.postgresql.org/docs/17/indexes-intro.html) · [PostgreSQL index-only scans](https://www.postgresql.org/docs/17/indexes-index-only-scans.html)

## Fixture evidence

The independently sorted oracle flattens the table fixture and checks the inclusive integer interval. It has no tree separators, leaf links or traversal calls. Tests compare both plans to the oracle and independently assert exact index page paths, all row locators, sorted order and leaf links. The sweep covers 89 point keys and 900 range configurations, including reversed and equal bounds. The table plan always visits T0 → T1 → T2 → T3 and inspects ten keys.

| Scenario | Index page visits | Result | Key inspections |
| --- | --- | --- | ---: |
| Point 73 | I0 → L3 | 73 | 3 |
| Missing point 54 | I0 → L2 | ∅ | 4 |
| Separator 50 | I0 → L2 | 50 | 3 |
| Minimum 12 | I0 → L1 | 12 | 2 |
| Maximum 96 | I0 → L3 | 96 | 5 |
| Empty [51, 59] | I0 → L2 | ∅ | 4 |
| Single leaf [50, 65] | I0 → L2 | 50, 60, 65 | 5 |
| Multiple leaves [33, 84) | I0 → L1 → L2 → L3 | 33, 42, 50, 60, 65, 73 | 10 |
| Exclusive lower bound (50, 60] | I0 → L2 | 60 | 4 |

The underlying model is deterministic and limited to a fixed, immutable fixture. It does not simulate page writes, actual PostgreSQL routing, MVCC, indexes taller than two levels, duplicate keys, IO or query optimization. Deliberately forcing a full scan makes the teaching comparison inspectable.

## Assessment and evidence

- Guided checkpoints ask where equality routes and what happens after the first range leaf. The visual UI reveals feedback after a confirmed saved choice in the workspace. The guided lesson and its own navigation remain available locally.
- The protected `finding-one.recall@1` diagram reconstructs root, leaf, right link and missing-key result. The server records whether labels or a hint were supplied. The English interview asks why narrow lookups and broad queries can favor different plans. It offers a seven-item optional rubric. The response remains ungraded.
- The protected transfer concerns a dispatch export with a timestamp index, a payload projection, and many qualifying rows alongside frequent imports. Two fixed checks ask where the index-driven plan obtains the payload and whether imports maintain the index. The learner's written planner reasoning remains ungraded. The original reference is withheld at the authenticated route until confirmed submission or explicit reveal. Replay preserves the first response. Notes and bookmark resets do not rewrite evidence.
- The catalog can recommend this episode as related study after The Last Ticket. Saved drafts, recent objective evidence and viewing bookmarks affect its existing deterministic rules. Exposure, completion and missing answers confer no mastery. This episode does not create an opted-in follow-up schedule.

[Recovery and compatibility](theory-progress-recovery.md) · [Recommendation rules](theory-recommendations.md)

## Independent audit packet

| Integration boundary | Files to review |
| --- | --- |
| Scene model, route rendering, captions and accessible page map | [Index episode source](../src/theory/indexes) · [Stable frame inventory](../src/api/theory/indexIdentity.ts) |
| Authenticated catalog and standalone entry | [Workspace catalog](../src/theory/WorkspaceStudio.tsx) · [Standalone router](../src/theory/main.tsx) |
| Recall, eligibility, withholding and recommendation | [Shared revision UI](../src/theory/recall/Revision.tsx) · [Protected index feedback](../src/api/theory/indexFeedback.ts) · [Feedback dispatcher](../src/api/theory/recallFeedback.ts) · [Progress validator](../src/api/theory/contract.ts) · [Recommendations](../src/api/theory/recommend.ts) |
| Verification and backup rehearsal | [Independent oracle and invariant tests](../tests/theory-indexes.test.ts) · [Index browser workflow](../tests/theory-indexes-browser.mjs) · [Disposable database and restore suite](../tests/deployment.test.ts) |

Run these from the checkout. Supply the numeric loopback port of a disposable MongoDB replica set for the full suite. Browser scripts start their own local application, and the browser rehearsal uses temporary workspace records. Supply an existing axe-core script path to run the same accessibility checks. The screenshot environment variable is optional.

```sh
node --import tsx --test tests/theory-indexes.test.ts
DSA_TEST_MONGO_PORT=<disposable-port> npm test
npm run content:check
npm run lint
npm run typecheck
npm run build
npm run theory:build
DSA_AXE_PATH=<local-axe-script> THEORY_INDEX_SCREENSHOTS=docs/images/phase-4h1 node tests/theory-workspace-browser.mjs
node tests/theory-browser.mjs
node tests/theory-network-browser.mjs
node tests/theory-narration-browser.mjs
node tests/theory-evaluation-browser.mjs
git diff --check
```

**Astra review prompt**

> Independently audit Phase 4H.1 locally. Read this evidence packet and rerun the nine fixtures, the independent range oracle, the mixed-history v5 restore and the signed-in browser workflow. Challenge separator equality, missing keys and inclusive/exclusive stopping. Check that row locators, key inspections, logical page visits, cache assumptions and actual I/O stay distinct. Attempt unauthorized and premature transfer feedback calls, a stale save, and replay after reset. Review desktop/mobile and keyboard operation, and validate the technical claims against the pinned PostgreSQL docs. Report counterexamples and severity with exact repro steps. Use disposable data. Complete the review before starting the transaction-isolation episode.
