import type { BackendTrack } from "./backend.js";
export const judgment = {
  escalate: {
    path: "Incident leadership",
    skill: "devops:incident",
    requires: ["devops:observability", "hld:reliability"],
    goal: "Triage user impact, escalate explicitly and communicate a bounded update.",
    minutes: 15,
    level: "Advanced",
    initial: {
      title: "A deadline during an outage",
      brief:
        "You own a feature demo in twelve minutes. Payments are failing. A colleague blames a release. Write a first update, delegate one task and justify what can wait.",
      code: "Acceptance criteria · This fictional team pages incident command at 5% or more failed payment requests in a complete minute. Publish the next update ten minutes after declaration. No automatic rollback.",
      trace: "Work item W1A · static excerpts",
      board: {
        domain: "Workplace",
        origin: "2026-12-01T10:00:00.000Z",
        focus: "W1A",
        coverage:
          "One complete minute of payment requests. Unique customer count is unknown. One request can fail more than once internally but appears once in totals.",
        events: [
          [0, "INFO", "W1A", "edge", "Completed minute · 200 payment requests"],
          [
            1,
            "WARN",
            "OTHER",
            "noise",
            "Image job retried on unrelated service",
          ],
          [2, "INFO", "W1A", "payments", "16 requests failed in that minute"],
          [3, "INFO", "W1A", "deploy", "New build active during the interval"],
          [4, "INFO", "W1A", "support", "Customer count unavailable"],
        ],
        files: [
          {
            file: "runbook.txt",
            first: 1,
            lines: [
              "Page incident command at threshold.",
              "Confirm an owner and update time.",
              "Check rollback compatibility before recommending a revert.",
            ],
          },
          {
            file: "chat.txt",
            first: 1,
            lines: [
              "Sales asks for the demo.",
              "A reviewer reports a schema migration.",
              "No rollback compatibility check is available.",
            ],
          },
        ],
        claims: [
          "Sixteen distinct customers were affected",
          "The paging threshold was crossed and the cause remains open",
          "Rollback is proven safe and sufficient",
        ],
        provenance:
          "Fictional team policy. Only trace facts and arithmetic are checked. Judgment and communication need human review.",
      },
      probe: [
        "Which finding belongs in the handoff for W1A?",
        "Failure percentage as a whole number",
      ],
      expected: [2, 8],
      hint: "Check the unit of the paging rule before inferring cause or scope.",
      explanation:
        "E01 and E03 establish an 8% request failure rate. E04 shows overlap. Neither distinct customers nor rollback safety is established. The runbook calls for a page.",
      alternative:
        "One defensible response is to page now, ask a peer to verify fallback capacity and give the demo owner a new time. Another is to delegate the demo while leading triage. State who accepted each task and when the next update is due.",
      verify:
        "Check paging acknowledgement, compare matched cohorts and verify recovery using the same minute definition. Communicate remaining uncertainty and avoid naming a culprit.",
      reflection:
        "Say the update aloud in two sentences. Which customer impact is confirmed and which decision requires another owner?",
      repair: [
        "Separate the escalation trigger from the release hypothesis.",
        "Divide failed requests by all requests in the same minute.",
      ],
      model: {
        name: "Failed requests out of 200",
        labels: ["Failure rate", "Threshold reached"],
        values: [
          ["Nine", "4.5%", "No"],
          ["Ten", "5%", "Yes"],
        ],
      },
    },
    return: {
      title: "Can we announce recovery?",
      brief:
        "Support wants an all-clear before shift change. Hand off the incident, explain whether the evidence permits closure and offer a next action.",
      code: "Acceptance criteria · Closure needs three consecutive complete healthy one-minute bins after mitigation. Missing telemetry breaks the streak. A healthy bin has fewer than 2% failures.",
      trace: "Work item W1B · static excerpts",
      board: {
        domain: "Workplace",
        origin: "2026-12-02T10:00:00.000Z",
        focus: "W1B",
        coverage:
          "Four bins in chronological order. Each observed bin has 100 requests. Probe traffic is separate.",
        events: [
          [0, "INFO", "W1B", "metrics", "First bin complete and healthy"],
          [1, "WARN", "OTHER", "noise", "Health endpoint returned success"],
          [2, "INFO", "W1B", "metrics", "Second bin missing"],
          [3, "INFO", "W1B", "metrics", "Third and fourth bins complete"],
          [4, "INFO", "W1B", "support", "Latest request succeeded"],
        ],
        files: [
          {
            file: "dashboard.txt",
            first: 1,
            lines: [
              "Minute 1 · one failure",
              "Minute 2 · no sample",
              "Minute 3 · one failure",
              "Minute 4 · zero failures",
            ],
          },
          {
            file: "handoff.txt",
            first: 1,
            lines: [
              "Support is waiting for a public update.",
              "There is no named next-shift incident owner yet.",
            ],
          },
        ],
        claims: [
          "The latest healthy streak is shorter than the closure rule",
          "The missing minute proves an outage",
          "The probe alone meets the closure rule",
        ],
        provenance:
          "Fictional team policy. Only trace facts and arithmetic are checked. Judgment and communication need human review.",
      },
      probe: [
        "Which finding belongs in the handoff for W1B?",
        "Current consecutive healthy minutes",
      ],
      expected: [1, 2],
      hint: "Walk backwards from the newest complete minute until the first break.",
      explanation:
        "E03 breaks continuity. E04 and the dashboard supply only two consecutive healthy bins. Missing data proves neither failure nor health. A single success in E05 cannot replace a bin.",
      alternative:
        "Keep incident ownership until a named handoff is acknowledged. Report improvement and the next decision point. A parallel owner can verify telemetry continuity while support checks affected workflows.",
      verify:
        "Collect another complete bin, check for new impact, record the handoff and follow the closure policy. Escalate missing telemetry separately if it persists.",
      reflection:
        "How would you communicate the same facts differently to an on-call engineer and a customer?",
      repair: [
        "Identify the closure policy and the competing signal.",
        "Count only consecutive complete bins at the end.",
      ],
      model: {
        name: "Next observed minute",
        labels: ["Healthy streak", "Closure gate"],
        values: [
          ["One failure in 100", "3", "Met"],
          ["Two failures in 100", "0", "Open"],
        ],
      },
    },
    assignment:
      "Rehearse the decision privately with a peer. Do not send a real message or use employer details.",
    starter:
      "Say the update aloud in two sentences. Which customer impact is confirmed and which decision requires another owner?",
  },
  align: {
    path: "Team decisions",
    skill: "hld:requirements",
    requires: ["hld:apis", "devops:git"],
    goal: "Clarify ownership, negotiate competing priorities and defend a decision without assigning blame.",
    minutes: 15,
    level: "Advanced",
    initial: {
      title: "Two urgent requests, one engineer",
      brief:
        "Product wants a default-on launch. Support wants an opt-in pilot. You have one engineer-day. Propose a priority, a collaboration plan and the smallest reversible slice.",
      code: "Acceptance criteria · Eight hours available. Preserve the approved audit check. Unapproved default behavior requires the product owner. Estimates include verification and are additive.",
      trace: "Work item W2A · static excerpts",
      board: {
        domain: "Workplace",
        origin: "2026-12-03T10:00:00.000Z",
        focus: "W2A",
        coverage:
          "No parallel effort or overtime. The two delivery slices are independent alternatives. No evidence ranks business impact.",
        events: [
          [0, "INFO", "W2A", "planning", "Capacity confirmed for eight hours"],
          [
            1,
            "WARN",
            "OTHER",
            "noise",
            "Another team has spare capacity on a different product",
          ],
          [2, "INFO", "W2A", "review", "Audit due today"],
          [3, "INFO", "W2A", "product", "Default policy still pending"],
        ],
        files: [
          {
            file: "scope.txt",
            first: 1,
            lines: [
              "Audit check required today · 3 hours",
              "Opt-in pilot · 4 hours",
              "Default-on change · 6 hours",
            ],
          },
          {
            file: "decision.txt",
            first: 1,
            lines: [
              "Product owner has not settled the default.",
              "Pilot cohort approval is documented.",
              "Support can supply acceptance examples.",
            ],
          },
        ],
        claims: [
          "Both delivery slices fit after the audit",
          "The opt-in slice fits alongside the audit without deciding the default",
          "A launch deadline is evidence of approval",
        ],
        provenance:
          "Fictional team policy. Only trace facts and arithmetic are checked. Judgment and communication need human review.",
      },
      probe: [
        "Which finding belongs in the handoff for W2A?",
        "Hours remaining after the audit and pilot",
      ],
      expected: [2, 1],
      hint: "Separate feasibility from permission and business value.",
      explanation:
        "E01 gives eight hours. E03 and scope.txt reserve three. Four more fit with one left. Six would exceed capacity and E04 leaves the policy unresolved. Feasibility alone cannot rank value.",
      alternative:
        "Offer the approved pilot behind a reversible flag or use the remaining time for discovery if risk warrants. Ask the decision owner to resolve the default, and record affected users, dissent and a follow-up time.",
      verify:
        "Review examples with support, verify the flag stays off outside the cohort and demonstrate rollback. Re-estimate if approval or scope changes.",
      reflection:
        "How would you take responsibility for a missed commitment without promising an unsupported date?",
      repair: [
        "Identify which decision still lacks authority.",
        "Subtract the mandatory work before comparing slices.",
      ],
      model: {
        name: "Slice after mandatory audit",
        labels: ["Total effort", "Fits eight hours"],
        values: [
          ["Pilot", "7 h", "Yes"],
          ["Default-on", "9 h", "No"],
        ],
      },
    },
    return: {
      title: "A disagreement at release freeze",
      brief:
        "A teammate says the fix is ready and requests immediate approval. You authored it. Respond constructively and decide what evidence to obtain before releasing.",
      code: "Acceptance criteria · This fictional freeze requires a passing integration run on the exact candidate plus one independent approval on that candidate. Only the release lead may grant an exception.",
      trace: "Work item W2B · static excerpts",
      board: {
        domain: "Workplace",
        origin: "2026-12-04T10:00:00.000Z",
        focus: "W2B",
        coverage:
          "The candidate is revision C. A later commit invalidates older approvals for this gate. There is no exception on record.",
        events: [
          [0, "INFO", "W2B", "git", "Candidate changed from B to C"],
          [1, "WARN", "OTHER", "noise", "A separate service was released"],
          [2, "INFO", "W2B", "ci", "Unit checks green on C"],
          [
            3,
            "INFO",
            "W2B",
            "review",
            "Independent approval still points to B",
          ],
        ],
        files: [
          {
            file: "checks.txt",
            first: 1,
            lines: [
              "B · integration PASS",
              "B · peer approval",
              "C · unit PASS",
              "C · integration running",
            ],
          },
          {
            file: "review.txt",
            first: 1,
            lines: [
              "C · author approval only",
              "A peer offers to pair after stand-up.",
              "Release lead has not granted an exception.",
            ],
          },
        ],
        claims: [
          "The old review automatically applies",
          "Unit success fulfills the integration gate",
          "Both required candidate-specific gates remain unconfirmed",
        ],
        provenance:
          "Fictional team policy. Only trace facts and arithmetic are checked. Judgment and communication need human review.",
      },
      probe: [
        "Which finding belongs in the handoff for W2B?",
        "Required gates still unconfirmed for C",
      ],
      expected: [3, 2],
      hint: "Match each approval and check to both the required type and revision.",
      explanation:
        "E01 moves the candidate. E03 is the wrong test level and E04 the wrong revision. A pending check is not a failure. Author approval is not independent.",
      alternative:
        "Acknowledge the urgency, invite a peer to review the delta while CI runs and share a decision time. For demonstrated harm, request an explicit exception through the release lead with mitigation and rollback evidence.",
      verify:
        "Recheck the exact revision immediately before release. Confirm CI status, peer identity, rollback ownership and who communicates the decision.",
      reflection:
        "How would you explain your own late change without blaming the reviewer?",
      repair: [
        "Compare the required evidence types and revision IDs.",
        "Count pending and absent gates separately from failures.",
      ],
      model: {
        name: "Integration result on C without peer approval",
        labels: ["Confirmed gates", "Still required"],
        values: [
          ["Running", "0", "2"],
          ["Pass", "1", "1"],
        ],
      },
    },
    assignment:
      "Rehearse the decision privately with a peer. Do not send a real message or use employer details.",
    starter:
      "How would you take responsibility for a missed commitment without promising an unsupported date?",
  },
} satisfies Record<string, BackendTrack>;
