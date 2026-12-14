# Batch 17 · Final functionality

13 December 2026 · Local release preparation

The owner accepted the Batch 16 interface and personally verified the bookmark fix. Batch 17 adds a small, source-linked Companies catalog and makes the local development launcher restart the API when backend files change. The original Atlas workspace and independent recovery artifacts were outside the mutation tests. [Batch 15 recovery](sprint-batch-15-legacy-compatibility.md) · [Batch 16 owner review and bookmark follow-up](sprint-batch-16-owner-feedback.md)

## Company metadata and reuse

| Source checked | Provenance, license and release decision |
| --- | --- |
| Individual public interview reports | The catalog records the company, date shown by the publisher, canonical problem link, evidence type and source URL. It links back to candidate reports and carries no copied prompt, interview write-up, username, frequency or proprietary tag table. A report that links to an exercise and describes a variation is labeled **Community-reported variant**. A report is a historical account from its author. [Amazon on Taro](https://www.jointaro.com/interviews/companies/amazon/experiences/software-development-engineer-sde-bengaluru-january-1-2025-no-offer-positive-a8ac4fa1/) · [Amazon on LeetCode Discuss](https://leetcode.com/discuss/post/8523912/amazon-sde-2-interview-experience-by-ano-2sxp/) · [Apple on LeetCode Discuss](https://leetcode.com/discuss/post/8504935/help-needed-for-apple-ai-assisted-coding-iygj/) · [Microsoft on LeetCode Discuss](https://leetcode.com/discuss/post/7495317/microsoft-interview-experience-swe-gener-0cqi/) |
| LeetCode tag exports and mirrors | LeetCode offers company-specific question lists with its Premium subscription. The November 2025 mirror from dataengineervishal declares MIT and has problem IDs and URLs, but cites LeetCode tags as the data source. liquidslr likewise publishes broad CSVs derived from LeetCode tags and dates its update October 2025. A repo license does not establish redistribution rights for the upstream tags. No bulk rows were imported. [LeetCode Premium](https://leetcode.com/subscribe/) · [November mirror](https://github.com/dataengineervishal/leetcode-companywise-questions) · [October mirror](https://github.com/liquidslr/leetcode-company-wise-problems) |
| TrueInterview community index | Reported 7,803 questions and 370 companies as of 13 December 2026. The repository licenses code under MIT and its own tables and published statements under CC BY 4.0. Its links identify TrueInterview questions. A uniform, verified mapping to this curriculum's platform IDs was unavailable, and linked reports and paid content fall outside that license. No rows were imported by title or category. [Index](https://github.com/kevin-2023-code/Tech-Interview-Questions) · [Content license and attribution](https://github.com/kevin-2023-code/Tech-Interview-Questions/blob/main/LICENSE-CONTENT.md) |
| Company guides and candidate preparation lists | Official guides establish the employer's own practice material. A candidate's separately recommended preparation list establishes practice suggestions. The reviewed materials supplied zero confirmed matches for this release's catalog. The UI has distinct wording for company-published samples. [Amazon official preparation](https://www.amazon.jobs/content/en/how-we-hire/sde-iii-interview-prep) · [Microsoft technical interviews](https://careers.microsoft.com/v2/global/en/hiring-tips/technical-interviewing.html) · [Example of a preparation-only list](https://ahl27.com/posts/2025/02/meta-interview/) |

The shipped catalog is revision `2026-12-13.1`. Seven public reports contribute twelve problem references. Source dates run from 1 January 2025 to 17 October 2026. The links provide context for a past interview and no estimate of how often the exercise appears today. Every logo or provenance link is secondary to the exercise itself. [Versioned catalog and all source URLs](../src/utils/companyCatalog.ts)

## Canonical matching and coverage

The matcher uses the shared normalized provider address. It removes the `www.` host alias, query strings, fragments and trailing slashes. It uses the stable problem slug on LeetCode, including links to the exercise's description tab, and preserves case-sensitive paths on other providers. It rejects invalid web URLs and embedded credentials. Another provider's similar title, a similar slug and a reported variant without a direct reference supply no match. The app resolves the company catalog at read time, so duplicate occurrences share the company references while their original IDs, statuses, bookmarks, notes and revision history stay independent.

The aggregate audit read the original v5 recovery file locally and compared the exact same keys used by the interface. A canonical problem in the table below means one normalized provider address. Cross-platform equivalence would require a verified cross-reference. [Canonical URL helper](../src/api/webUrl.ts) · [Read-only coverage audit](../scripts/audit-company-catalog.ts)

| Measure | Count |
| --- | ---: |
| Curriculum occurrences | 938 |
| Unique canonical addresses | 721 |
| Canonical addresses shared by multiple occurrences | 173 |
| Matched canonical addresses | 7 |
| Matched occurrences | 10 |
| Unmatched canonical addresses | 714 |
| Unmatched occurrences | 928 |
| Occurrences without a usable address | 0 |
| Ambiguous matches admitted | 0 |
| Canonical addresses with divergent normalized display titles | 75, with zero among the matches |
| Catalog references outside this curriculum | 5 |
| Company-published matches | 0 |

| Company | Canonical matches | Occurrences |
| --- | ---: | ---: |
| Amazon | 4 | 6 |
| Microsoft | 2 | 3 |
| Apple | 1 | 1 |

## Companies column

The column shows up to three compact marks, an overflow count, accessible company names and a tooltip. Opening the cell shows each evidence type, its date and the source link. Learner reports retain their existing provenance and storage. A learner report and a public report for the same company share one company entry. Students can combine a company with difficulty and status, and a filter remains visible when the next curriculum set has no matching rows.

The three sourced companies use neutral initials. Apple, Amazon and Microsoft publish restrictions on using their corporate marks, so the catalog uses the names and links without bundling their logos into these rows. The GitHub mark from the existing MIT VS Code asset set is rendered in the expanded cell as a link to GitHub, a use identified in GitHub's logo guidance. Other unsupported placements fall back to text. No external image fetch is needed. [Apple policy](https://www.apple.com/legal/intellectual-property/guidelinesfor3rdparties.html) · [Amazon policy](https://affiliate-program.amazon.com/help/operating/amazonmarks/) · [Microsoft guidance](https://cdn-dynmedia-1.microsoft.com/is/content/microsoftcorp/microsoft/mscle/documents/legal/intellectualproperty/trademarks/Microsoft_logo_third_party_usage_guidance_.pdf) · [GitHub logo usage](https://brand.github.com/foundations/logo) · [Bundled asset source](../src/assets/company/LICENSE.txt)

## Development synchronization

Batch 16's Vite process could load a new frontend while the already-running API still used its earlier field validation. The workspace launcher now watches `src/api`, coalesces filesystem events, drains the current child, waits for it to exit and starts its replacement on the same loopback port. Vite stays on the same origin. The launcher keeps a per-checkout PID lock and sends shutdown signals to its children. It allows up to six seconds before terminating an unresponsive child. The owner configuration remains the snapshot selected at launch and the read-only workspace preflight still runs for each new API process.

A shared development protocol version travels with frontend requests. The Vite gate checks the API peer before forwarding, including when the peer predates the handshake. The API rechecks the version before a request reaches auth or data handlers. Mismatch returns HTTP 412 with refresh and restart instructions. A down or restarting process returns HTTP 503. An edit written while the API is down stays in browser draft storage and can be saved after the API is available. The development checks apply to `dev:workspace`. A change that breaks the browser/API contract requires bumping the shared protocol version. [Launcher](../scripts/dev.mjs) · [Proxy checks](../vite.config.ts) · [Protocol](../src/api/workspaceProtocol.ts)

## Verification

- **229 application regressions passed** in 51.05 seconds with zero failures or skips. This includes the 227 baseline tests and two added company tests covering canonical URL matching, similar slugs, hostname isolation, company deduplication and dated source references.
- Chrome on the original restored copy verified the Apple badge, keyboard tooltip and linked variant, combined company, difficulty and status filtering, Amazon initials, and three distinct occurrences that share a canonical address across Sets 1–3. The resulting backup matched all 1,288 records and the historical inventory after restoration to a second empty database.
- The launcher fixture verified two cold starts from a copied checkout. It denied a duplicate launcher, rejected an incompatible write before changes reached MongoDB, and returned 503 when a deliberately broken backend failed to compile. Chrome sent its protocol version while writing the draft during the outage. After restart it recovered and saved the draft on the original browser origin. The existing authenticated session and historical Set 4 records survived. The PID lock cleared on shutdown. [Launcher and browser fixture](../tests/legacy-launcher.mjs)
- The Problems browser suite checked sourced and learner company marks, GitHub's local image link, overflow, filters and unknown examples. It exercised bookmarks, draft recovery, Notes version history, backup restore and Previous/Next on desktop, tablet and mobile with axe. The Tutor suite exercised direct launch, return to the session, refresh, pause, resume, expiry and recovery from a failed mobile request. [Problems fixture](../tests/problems-browser.mjs) · [Tutor fixture](../tests/tutor-browser.mjs)
- A separate raw BSON restore matched all eleven collection checksums. The v5 rehearsal compared all 1,288 records with that independent artifact field-for-field, including types, and repeat apply added zero records. Lint, TypeScript, API compilation, the main and standalone frontend builds, content validation and the protected-answer bundle boundary passed. [Batch 15 recovery contract](data-reliability.md)

## Completion ledger and limitations

| Area | Current status |
| --- | --- |
| DSA daily use, Notes and bookmarks | Owner accepted Batch 16. Batch 17 focused browser checks passed on disposable data. |
| Company intelligence | Public provenance, exact canonical matching, combined filters and fallbacks verified. Coverage is ten of 938 occurrences. The other 928 remain unknown unless the learner adds a report. |
| Local development reliability | Backend restart and failure recovery verified. A hard-killed launcher can leave a PID lock that requires checking the process before removal. |
| Authentication and backups | Verified session continuity on restart, protected writes, legacy handling, exact restoration and duplicate apply. |
| Final independent release verification | Pending. The original Batch 15 intermittent mobile Tutor timeout still has no confirmed cause. The exercised mobile error path recovered. Physical-device and native screen-reader checks remain open. |

## Daily startup

From the project directory run:

```sh
npm run dev:workspace
```

Open the Local URL printed in Terminal, usually [http://localhost:5173/](http://localhost:5173/), and sign in with the original workspace login. Stop any older local launcher with Ctrl+C before switching to this release. If a version mismatch appears, refresh the page. If it persists or the API stays unavailable, check the Terminal, stop the launcher, and rerun the same command. Use the same browser profile and origin for local draft recovery. After a hard crash, use the PID in `.env.workspace.pid` to verify the old launcher has stopped before removing its lock.

## Final independent audit brief

1. Use a fresh loopback replica. Restore the independent artifacts, confirm all eleven checksums and compare all 1,288 record fields and types. Verify repeat apply.
2. Run the [catalog audit](../scripts/audit-company-catalog.ts) against the private v5 copy. Open each public source and spot-check direct canonical references, the variant language, the three duplicate occurrences, unsupported company artwork and a company with no match.
3. On the disposable checkout, keep a Notes draft open. Stop the old API, test an incompatible protocol, force a backend compile failure and recover without losing the draft or accepting an incompatible write. Check that the launcher exits cleanly, releases its lock and leaves the Vite origin stable through backend restart.
4. Repeat the bookmark, Tutor, Notes, company and restore workflows on a physical phone and with a screen reader. If the mobile Tutor selector disappears, record sanitized route, API status, authentication and session state.
