# Provenance-aware DSA mastery pilot

The challenge pilot binds to the existing Set 1 Course Schedule and Partition Equal Subset Sum occurrences. A first challenge is linked to a previously saved learner attempt. Each immutable pack has three deterministic seeds. A saved seed opens the same question plan and retains the original attempt link. Another seed opens after the prior session is complete. Each pack shares one conceptual solution, so later seeds are practice once that pack has revealed it. Moving this pilot to new patterns requires new reviewed challenge content and separately tested occurrence mappings.

| Pack | Blind recognition | Changed constraint in transfer |
| --- | --- | --- |
| `dsa-ordering@1` | Choose a method for directed prerequisites, with alternatives from shortest paths, disjoint sets and static sorting. | Schedule marine-station upgrades in parallel rounds. A dependency unlocked during one round starts in a later one. Detect incomplete schedules from cycles. |
| `dsa-knapsack@1` | Choose a method for exact reachability with single-use items, with alternatives from greedy, windows and unbounded selection. | Optimize storm-response kit benefit within a battery budget. A descending capacity update enforces single use. |

Blind prompts provide alternatives and an optional private reasoning field. The active projection carries no correct answer, hint text or transfer case. The learner explicitly requests assistance or submits the pattern choice. The next stage returns the new constraints, a fixed scenario and a second decision. The submitted predicted integer and invariant choice determine objective correctness. Reasoning remains ungraded. A transfer hint, an explicit solution reveal or an earlier solution from the same pack limits the result to practice. The two original C++17 reference programs run only during authoring validation. Their sample and edge-case outputs establish the authored answers. Learner code execution and external judge confirmation remain separate evidence sources.

## Explainable state and recommendations

The pilot qualifies an occurrence only when all four requirements hold:

1. Two recorded independent learner attempts at least 24 elapsed hours apart.
2. An independent scheduled recall at least 24 elapsed hours after the first qualifying attempt.
3. A correct initial pattern choice with no hint.
4. A correct initial held-out transfer check, with both its numeric output and invariant choice correct.

Time differences measure spacing between observations. Time spent working plays no role. Reports of hints or explanations, unsuccessful attempts, unresolved failed or assisted recall, repeated confirmed labels and the latest objective misses can create new practice requirements. A newer independent report may start a qualifying sequence. A newer correct practice check can resolve a later objective miss while held-out credit continues to require a genuine earlier held-out success. Corrected or dismissed labels leave the recurrence projection. Earlier observations remain available in the stored history.

The view reports **insufficient evidence**, **building evidence**, **needs targeted practice** or **meets pilot requirements**. It lists the missing requirements and recommends independent reattempt, normal recall or revision, a blind check, unfamiliar transfer or maintenance. It reports independent and assisted learner counts, local runner reports, provider-verified verdict provenance and client activity separately. An accepted submission, solution view, timer value or solved flag supplies none of the four requirements by itself. Current independently verified execution applies to the reference fixtures. The learner's two objective answers are a separate evidence class.

## Persistence and recovery

The attempt ingestion endpoint and Quick log keep their existing contracts. Assessment sessions are bounded to three per anchor and live in the same authenticated problem document. Each session stores the bank version, seed, attempt ID, start time and a bounded event transcript. Attempt links and duplicate seeds are checked on start. Compare-and-append writes test the expected revision and store operation IDs for retries. Feedback and evidence are derived server-side by replaying the versioned transcript. Existing solved states and review dates are read only. Session transcripts are excluded from ordinary problem reads and included in backup and archive recovery.

Backups stay on v5. A checksum covers `dsa-challenge-sessions-v1` when sessions are present. Restore verifies the anchor and earlier attempt, version, unique seed, chronology, operation IDs, valid state transitions and the prior-exposure boundary. Readers from before 3D.2 reject that marker. The current reader accepts supported prior v5 files and v1–v4 legacy formats. Earlier formats cannot export challenge histories. [Existing ingestion contract](dsa-evidence-ingestion.md)
