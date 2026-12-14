import {isLab} from "../engineering/contract.js";
import { mixedRef } from "../dsaChallenge/mixed.js";
import { isPilotRef } from "./javaPilot.js";
import {
  jvmRef,
  indexRef,
  isolationRef,
  locksRef,
  springRef,
  lldRef,
  hldRef,
  devopsRef,
  networkRef,
  ticketRef,
  type EpisodeRef,
  type Progress,
} from "./contract.js";
import { recallFeedback } from "./recallFeedback.js";
import { activities, type Activity } from "./visualRecall.js";
export type Suggestion = {
  episode: EpisodeRef;
  task?: Activity;
  title: string;
  reason: string;
};
const names = {
  [devopsRef]: "DevOps delivery interview",
  [lldRef]: "Low-Level Design interview",
  [hldRef]: "High-Level Design interview",
  [springRef]: "Spring Boot order service",
  [locksRef]: "Waiting Forever",
  [ticketRef]: "The Last Ticket",
  [isolationRef]: "Same Query, Different Answer",
  [indexRef]: "Finding One in a Million",
  [networkRef]: "The Journey of a Click",
  [jvmRef]: "Why is this object still reachable?",
};
const cues = {
  [devopsRef]: { diagram: ["source identity","verification gate","immutable image identity","release promotion"], transfer: ["whether old readers can serve the schema","which recovery path to verify"] },
  [lldRef]: { diagram: ["the availability check","the state transition","the stored loan","the result"], transfer: ["whether the second desk can claim","which recorded loan remains active"] },
  [hldRef]: { diagram: ["durable staging","buffering","work ownership","completion signal"], transfer: ["the export effect count","what dead-letter status means"] },
  [springRef]: { diagram: ["the security filters","handler dispatch","service transaction","database access"], transfer: ["the committed receipt for the current account","conflicting payload handling"] },
  [locksRef]: { diagram: ["the held account lock", "the competing worker", "the cross-lock request", "the wait cycle"], transfer: ["the second lock requested by X", "whether Y can proceed while the cycle exists"] },
  [isolationRef]: {
    diagram: ["the first snapshot", "uncommitted visibility", "the second statement", "a fresh transaction"],
    transfer: ["what the newly started transaction sees", "visibility after a rollback"],
  },
  [indexRef]: {
    diagram: [
      "the root page",
      "leaf verification",
      "right-leaf traversal",
      "a missing point key",
    ],
    transfer: ["where a non-covering index gets the payload", "index maintenance"],
  },
  [networkRef]: {
    diagram: [
      "DNS resolution",
      "TCP transport",
      "TLS protection",
      "HTTP exchange",
    ],
    transfer: ["the responding protocol", "which hop enforced the limit"],
  },
  [jvmRef]: {
    diagram: [
      "object identity",
      "the retaining field",
      "an isolated cycle",
      "collection timing",
    ],
    transfer: ["the scheduler’s retaining field", "a detached batch cycle"],
  },
};
export function recommendTheory(
  rows: readonly Progress[],
  now: number,
): Suggestion {
  type Candidate = Suggestion & { priority: number; at: string };
  const candidates: Candidate[] = [];
  for (const row of rows) {
    const episode = row._id;
    if (isLab(episode)||episode===mixedRef||isPilotRef(episode)) continue;
    function add(
      priority: number,
      title: string,
      reason: string,
      task?: Activity,
      at = row.updatedAt,
    ) {
      candidates.push({ episode, task, title, reason, priority, at });
    }
    if (row.position && !row.completedAt)
      add(
        4,
        "Continue " + names[episode],
        "Your bookmark is at " +
          row.position.frame +
          ". Viewing progress says where you stopped.",
      );
    if (episode === ticketRef) continue;
    const state = row.visual?.attempts ?? {};
    for (const task of activities) {
      const a = state[task];
      if (a && !a.submittedAt && !a.exposedAt)
        add(
          0,
          "Finish your " + task + " response",
          "A saved attempt is unfinished." +
            (a.choicesAt
              ? " Labels were supplied."
              : a.hintAt
                ? " A hint was opened."
                : " You can continue from your own draft."),
          task,
          a.startedAt,
        );
    }
    if (
      row.visual?.dueAt &&
      Date.parse(row.visual.dueAt) <= now &&
      !state.delayed?.submittedAt && !state.delayed?.exposedAt
    )
      add(
        1,
        "Recall the request path again",
        "You opted into this follow-up. Its saved date has arrived.",
        "delayed",
      );
    // Diagram and delayed probe the same positions. Transfer probes a different case.
    const latestDiagram =
      state.delayed?.submittedAt &&
      (!state.diagram?.submittedAt ||
        state.delayed.submittedAt >= state.diagram.submittedAt)
        ? "delayed"
        : "diagram";
    for (const task of [latestDiagram, "transfer"] as const) {
      const a = state[task];
      if (!a?.submittedAt) continue;
      const matches = recallFeedback(episode, task, a).matches;
      const miss = matches?.indexOf(false) ?? -1;
      const source =
        task === "delayed"
          ? "delayed recall"
          : task === "transfer"
            ? "transfer"
            : "recall";
      const support = a.choicesAt
        ? "with supplied choices"
        : a.hintAt
          ? "with a hint"
          : "without in-task help";
      if (miss >= 0) {
        const concept =
          cues[episode][task === "transfer" ? "transfer" : "diagram"][miss];
        add(
          2,
          "Revisit " + concept,
          "Your " +
            source +
            " response " +
            support +
            " missed this fixed check. The reference is open for practice.",
          task,
          a.submittedAt,
        );
      } else if (task !== "transfer" && !state.transfer?.submittedAt && !state.transfer?.exposedAt) {
        add(
          3,
          "Try a fresh transfer case",
          "Your " +
            source +
            " response matched the fixed checks " +
            support +
            ". This case has no recorded reference exposure.",
          "transfer",
          a.submittedAt,
        );
      } else if (task === "transfer" && !state.interview?.submittedAt && !state.interview?.exposedAt)
        add(
          5,
          "Explain your reasoning in English",
          "Your transfer checks matched " +
            support +
            ". Try an ungraded explanation.",
          "interview",
          a.submittedAt,
        );
    }
    if (
      !state.diagram?.submittedAt && !state.diagram?.exposedAt &&
      (row.completedAt ||
        state.interview?.exposedAt ||
        state.transfer?.exposedAt)
    )
      add(
        5,
        "Try independent recall",
        state.interview?.submittedAt
          ? "Your written explanation is learner-reported. The diagram has no completed fixed checks."
          : "There is no submitted diagram for this episode.",
        "diagram",
      );
    if (
      state.diagram?.exposedAt &&
      !state.diagram.submittedAt &&
      !state.transfer?.submittedAt && !state.transfer?.exposedAt
    )
      add(
        5,
        "Apply the idea to a fresh case",
        "The diagram reference was opened before submission. A different case is still available.",
        "transfer",
      );
  }
  candidates.sort(
    (a, b) =>
      a.priority - b.priority ||
      b.at.localeCompare(a.at) ||
      a.episode.localeCompare(b.episode) ||
      (a.task ?? "").localeCompare(b.task ?? ""),
  );
  if (candidates.length) {
    const { episode, task, title, reason } = candidates[0];
    return { episode, task, title, reason };
  }
  if (
    rows.some((row) => row._id === ticketRef && row.completedAt) &&
    !rows.some((row) => row._id === indexRef)
  )
    return {
      episode: indexRef,
      title: "Investigate a database lookup",
      reason:
        "You finished The Last Ticket. This related database episode follows the pages a query visits.",
    };
  if (rows.some((r) => r._id === jvmRef))
    return {
      episode: networkRef,
      title: "Explore the request lifecycle",
      reason:
        "Follow another engineering system from cause to effect. This is an optional related episode.",
    };
  return {
    episode: jvmRef,
    title: "Trace a retained object",
    reason:
      "There is no saved JVM episode yet. Explore how a finished request can leave a buffer reachable.",
  };
}
