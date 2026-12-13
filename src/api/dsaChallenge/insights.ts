import { studyDayKey } from "../studyCalendar.js";
import type { Attempt } from "../attempt.js";
import type { RecordedReviewOutcome } from "../reviewOutcome.js";
import { assessMastery } from "./mastery.js";
import { packForAnchor } from "./content.js";
import { pilotOccurrence } from "../dsaPilot.js";
import { viewChallenge, type ChallengeSession } from "./session.js";

// Match catalog metadata, never infer an attempt or a grade from a topic match.
const patterns = [
  [
    "Arrays and hashing",
    "Foundation",
    /arrays|hashing|hash map|frequency map|hash table/,
  ],
  ["Two pointers", "Arrays and hashing", /two pointers?/],
  ["Sliding window", "Two pointers", /sliding window/],
  ["Prefix sums", "Arrays and hashing", /prefix sum/],
  ["Binary search", "Arrays and hashing", /binary search/],
  ["Linked lists", "Foundation", /linked list/],
  ["Stack and monotonic stack", "Arrays and hashing", /stack/],
  ["Queues and deques", "Linked lists", /queue|deque/],
  ["Trees and BSTs", "Stack and monotonic stack", /\btrees?\b|\bbst\b/],
  ["Heaps and priority queues", "Trees and BSTs", /heap|priority queue/],
  ["Backtracking", "Stack and monotonic stack", /backtrack/],
  ["Greedy decisions", "Arrays and hashing", /greedy|activity selection/],
  [
    "Graph traversal",
    "Queues and deques",
    /graph traversal|multi source|connected component|\bbfs\b|\bdfs\b/,
  ],
  ["Topological ordering", "Graph traversal", /topolog|kahn/],
  ["Union-find", "Graph traversal", /union find|disjoint set|\bdsu\b/],
  [
    "Shortest paths",
    "Graph traversal",
    /shortest path|dijkstra|bellman ford|floyd warshall/,
  ],
  [
    "Minimum spanning trees",
    "Union-find",
    /spanning tree|kruskal|\bprim\b|\bmst\b/,
  ],
  ["Dynamic programming", "Arrays and hashing", /dynamic programming|\bdp\b/],
  ["Knapsack", "Dynamic programming", /knapsack|subset sum/],
  ["Subsequences", "Dynamic programming", /subsequence|\blis\b|\blcs\b/],
  ["Intervals", "Greedy decisions", /interval|activity selection/],
  ["Tries", "Trees and BSTs", /\btrie\b|prefix tree/],
  ["Bit manipulation", "Foundation", /bit manipulation|bitwise|bitmask/],
] as const;
export const patternNames=patterns.map(([name])=>name);
type Row = {
  _id: unknown;
  title: string;
  platformUrl: string;
  problemKey?: string;
  isSeeded?: boolean;
  topic: { slug?: string; name?: string; problemSet?: string } | null;
  status?: string;
  pattern?: string;
  tags?: string[];
  roadmapSection?: string;
  nextRevisionAt?: Date;
  revisionCompletedAt?: Date;
  attempts?: Attempt[];
  reviewOutcomes?: RecordedReviewOutcome<Date>[];
  challengeSessions?: ChallengeSession[];
};
export type InsightSource = Row;
function catalogMetadata(row: Row) {
  return [row.topic?.name, row.roadmapSection, row.pattern, ...(row.tags ?? [])]
    .join(" ")
    .toLowerCase()
    .replaceAll("-", " ");
}

export function patternMembers(rows: readonly Row[], family: string) {
  const pattern = patterns.find(([name]) => name === family);
  if (!pattern) return;
  return rows
    .filter((row) => pattern[2].test(catalogMetadata(row)))
    .map((row) => ({
      id: String(row._id),
      title: row.title,
      set: row.topic?.problemSet ?? "set1",
      topic: row.topic?.name ?? "Unassigned",
    }))
    .sort(
      (a, b) =>
        a.title.localeCompare(b.title) ||
        a.set.localeCompare(b.set) ||
        a.id.localeCompare(b.id),
    );
}
export function evidenceSnapshot(
  rows: readonly Row[],
  now: Date,
  timeZone?: string,
) {
  const today = studyDayKey(now, timeZone);
  const map = patterns.map(([name, prerequisite]) => ({
    name,
    prerequisite,
    occurrences: 0,
    practiced: 0,
    example: null as null | { id: string; title: string },
  }));
  const topics = new Map<
    string,
    { name: string; set: string; occurrences: number; practiced: number }
  >();
  const calibration = {
    correctConfident: 0,
    correctUncertain: 0,
    incorrectConfident: 0,
    incorrectUncertain: 0,
  };
  const recent: { id: string; title: string; outcome: string; at: string }[] =
    [];
  const improvements: { id: string; title: string; at: string }[] = [];
  const actions: {
    id: string;
    title: string;
    state: string;
    reason: string;
    next: string;
    pattern: string;
    repeated: boolean;
  }[] = [];
  let solved = 0,
    due = 0,
    independent = 0,
    assisted = 0,
    recognized = 0,
    transferred = 0,
    delayed = 0;
  for (const row of rows) {
    const id = String(row._id);
    const attempts = (row.attempts ?? []).filter(
      (a) => a.outcome !== "Unreported" && Date.parse(a.finishedAt) <= +now,
    );
    const reports = attempts
      .filter((a) => a.report?.source === "learner")
      .sort((a, b) => a.finishedAt.localeCompare(b.finishedAt));
    const solo = reports.filter((a) => a.outcome === "Solved independently");
    const help = reports.filter((a) =>
      ["Solved with hints", "Solved after explanation"].includes(a.outcome),
    );
    independent += Number(!!solo.length);
    assisted += Number(!!help.length);
    if (row.status === "solved") solved++;
    if (
      (row.status === "solved" || row.status === "revisit") &&
      row.nextRevisionAt &&
      !row.revisionCompletedAt &&
      studyDayKey(new Date(row.nextRevisionAt), timeZone) <= today
    )
      due++;
    const last = reports.at(-1);
    if (
      last?.outcome === "Solved independently" &&
      help.some((a) => Date.parse(a.finishedAt) < Date.parse(last.finishedAt))
    )
      improvements.push({ id, title: row.title, at: last.finishedAt });
    for (const a of attempts)
      recent.push({
        id,
        title: row.title,
        outcome: a.outcome,
        at: a.finishedAt,
      });
    const set = row.topic?.problemSet ?? "set1",
      name = row.topic?.name ?? "Unassigned";
    const key = set + "/" + name;
    const topic = topics.get(key) ?? {
      name,
      set,
      occurrences: 0,
      practiced: 0,
    };
    topic.occurrences++;
    topic.practiced += Number(!!attempts.length);
    topics.set(key, topic);
    const metadata = catalogMetadata(row);
    patterns.forEach(([, , matcher], i) => {
      if (!matcher.test(metadata)) return;
      const item = map[i];
      item.occurrences++;
      item.practiced += Number(!!attempts.length);
      if (!item.example || id < item.example.id)
        item.example = { id, title: row.title };
    });
    const pack = packForAnchor(pilotOccurrence(row)?.key ?? "");
    if (!pack) continue;
    const assessment = assessMastery(
      row.attempts,
      row.reviewOutcomes,
      row.challengeSessions,
      now,
    );
    actions.push({
      id,
      title: row.title,
      pattern: pack.label,
      repeated:
        assessment.counts.repeatedLabels > 0 ||
        reports.filter((a) =>
          [
            "Unsuccessful",
            "Solved with hints",
            "Solved after explanation",
          ].includes(a.outcome),
        ).length >= 2,
      state: assessment.state,
      reason: assessment.reason,
      next: assessment.next,
    });
    delayed += assessment.counts.delayedRecall;
    recognized += assessment.counts.blind;
    transferred += assessment.counts.transfer;
    for (const session of row.challengeSessions ?? []) {
      if (session.practiceOnly) continue;
      const view = viewChallenge(session);
      for (const event of session.events) {
        const answer =
          event.action === "blind-answer"
            ? view.blind.answer
            : event.action === "transfer-answer"
              ? view.transfer?.answer
              : undefined;
        if (!answer || answer.assisted || !event.preAnswerConfidence) continue;
        if (answer.correct)
          calibration[
            event.preAnswerConfidence === "confident"
              ? "correctConfident"
              : "correctUncertain"
          ]++;
        else
          calibration[
            event.preAnswerConfidence === "confident"
              ? "incorrectConfident"
              : "incorrectUncertain"
          ]++;
      }
    }
  }
  const ranks = [
    "needs-practice",
    "developing",
    "insufficient",
    "demonstrated",
  ];
  const descending = (
    a: { id: string; at: string },
    b: { id: string; at: string },
  ) => Date.parse(b.at) - Date.parse(a.at) || a.id.localeCompare(b.id);
  return {
    version: 1 as const,
    total: rows.length,
    uniqueLinks:new Set(rows.map(row=>row.platformUrl?.trim().replace(/[?#].*$/,"").replace(/\/+$/,"")).filter(Boolean)).size,
    solved,
    due,
    independent,
    assisted,
    recognized,
    transferred,
    delayed,
    calibration,
    topics: [...topics.values()].sort(
      (a, b) => a.set.localeCompare(b.set) || a.name.localeCompare(b.name),
    ),
    patterns: map,
    recent: recent.sort(descending).slice(0, 5),
    improvements: improvements.sort(descending).slice(0, 5),
    actions: actions.sort(
      (a, b) =>
        ranks.indexOf(a.state) - ranks.indexOf(b.state) ||
        a.id.localeCompare(b.id),
    ),
  };
}
export type DsaSnapshot = ReturnType<typeof evidenceSnapshot>;

// Lookup only. No provider request or write. Preserve Codeforces' case-sensitive path.
export function problemAddress(input: string) {
  if (input.length > 2048) return;
  try {
    const u = new URL(input);
    if (
      !["https:", "http:"].includes(u.protocol) ||
      u.username ||
      u.password ||
      u.port
    )
      return;
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    let path = u.pathname.replace(/\/+$/, "");
    if (host === "leetcode.com")
      path = path.match(/^\/problems\/[a-z0-9-]+(?=\/|$)/)?.[0] ?? "";
    return path.length > 1 ? host + path : undefined;
  } catch {
    return;
  }
}
