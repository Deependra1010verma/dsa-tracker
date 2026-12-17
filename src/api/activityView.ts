import type { ActivityKind } from "./types.js";
import { studyDayKey } from "./studyCalendar.js";

type Problem = { _id: string; title: string; difficulty: "Easy" | "Medium" | "Hard"; platformName: string };
type Topic = { _id: string; name: string };
type Activity = { _id: string; problem: Problem; topic: Topic; kind: ActivityKind; occurredAt: string };
type Historical = Omit<Activity, "problem"> & { problemId: string };

export type ActivityPage = {
  activities: Activity[];
  historicalActivities?: Historical[];
  nextCursor?: string | null;
  earlierRun?: EarlierRun;
};

export type CompactActivityPage = {
  format: 1;
  problems: Problem[];
  topics: Topic[];
  rows: [id: string, kind: ActivityKind, occurredAt: string, topic: number, problem: number | string][];
  nextCursor: string | null;
  earlierRun?: EarlierRun;
};

export function packActivityPage(page: ActivityPage): CompactActivityPage {
  const problems: Problem[] = [], topics: Topic[] = [];
  const problemIndexes = new Map<string, number>(), topicIndexes = new Map<string, number>();
  function intern<T extends { _id: string }>(row: T, values: T[], indexes: Map<string, number>) {
    const id = String(row._id);
    const previous = indexes.get(id);
    if (previous !== undefined) return previous;
    const index = values.push(row) - 1;
    indexes.set(id, index);
    return index;
  }
  const rows: CompactActivityPage["rows"] = [];
  for (const { _id, problem, topic, kind, occurredAt } of page.activities) {
    rows.push([_id, kind, occurredAt, intern(topic, topics, topicIndexes), intern(problem, problems, problemIndexes)]);
  }
  for (const { _id, problemId, topic, kind, occurredAt } of page.historicalActivities ?? []) {
    rows.push([_id, kind, occurredAt, intern(topic, topics, topicIndexes), String(problemId)]);
  }
  return { format: 1, problems, topics, rows, nextCursor: page.nextCursor ?? null, earlierRun: page.earlierRun };
}

export function unpackActivityPage(page: ActivityPage | CompactActivityPage): ActivityPage {
  if ("activities" in page) return page;
  if (page.format !== 1 || !Array.isArray(page.rows) || !Array.isArray(page.problems) || !Array.isArray(page.topics)) {
    throw new Error("Unexpected activity format. Refresh the workspace and retry.");
  }
  const activities: Activity[] = [], historicalActivities: Historical[] = [];
  for (const [_id, kind, occurredAt, topicIndex, reference] of page.rows) {
    const topic = page.topics[topicIndex];
    const event = { _id, kind, occurredAt, topic };
    if (!topic || (typeof reference === "number" && !page.problems[reference])) {
      throw new Error("Unexpected activity reference. Retry the workspace read.");
    }
    if (typeof reference === "number") activities.push({ ...event, problem: page.problems[reference] });
    else historicalActivities.push({ ...event, problemId: reference });
  }
  return { activities, historicalActivities, nextCursor: page.nextCursor, earlierRun: page.earlierRun };
}

export const studyActivityWindowMs = 15 * 86_400_000;

// Civil dates advance independently of browser/server DST offset transitions.
const dayMs = 86_400_000;
type EarlierRun = { first: string; last: string };
const dayDate = (day: string) => new Date(day + "T00:00:00.000Z");
const isoDay = (date: Date) => date.toISOString().slice(0, 10);

export function latestDayRun(days: ReadonlySet<string>): EarlierRun | undefined {
  let last = "";
  for (const day of days) if (day > last) last = day;
  if (!last) return;
  const first = dayDate(last);
  while (days.has(isoDay(new Date(+first - dayMs)))) first.setUTCDate(first.getUTCDate() - 1);
  return { first: isoDay(first), last };
}

export function streakFromDays(days: ReadonlySet<string>, now: Date, timeZone?: string, earlier?: EarlierRun) {
  const date = dayDate(studyDayKey(now, timeZone));
  if (!days.has(isoDay(date))) date.setUTCDate(date.getUTCDate() - 1);
  let streak = 0;
  while (true) {
    const key = isoDay(date);
    if (earlier && key >= earlier.first && key <= earlier.last) {
      streak += (+date - +dayDate(earlier.first)) / dayMs + 1;
      date.setTime(+dayDate(earlier.first) - dayMs);
    } else if (days.has(key)) {
      streak++;
      date.setUTCDate(date.getUTCDate() - 1);
    } else {
      return streak;
    }
  }
}
