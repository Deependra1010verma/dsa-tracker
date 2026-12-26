import { checkView, objection } from "./fieldChecks.js";
import { bootChains } from "../boot/catalog.js";
import { browserChains } from "../browser/catalog.js";
import { chains } from "../persistence/catalog.js";
import type { Event, State } from "./contract.js";
import type { Evidence } from "../tutor/engine.js";
import { clients, type Client } from "./clients.js";
import { deadline, branchAt } from "./interviewClock.js";

export const phases = [
  "Discover",
  "Define",
  "Design",
  "Build",
  "Test",
  "Handle change",
  "Demonstrate",
  "Review",
  "Delayed transfer",
];
export type Delivery = {
  release?: string;
  commits: { id: string; at: string }[];
  minutes: number;
  guided: boolean;
  end: string;
  expired?: boolean;
  choice?: number;
  asked: number[];
  notes: string[];
  draft?: string;
  due?: number;
  updated: string;
};
const questions = [
  "Who does what today?",
  "Which rows fail?",
  "What counts as success?",
  "Who objects and what can we spend?",
  "What can leave the tenant?",
  "How do we connect?",
];
function conversation(c: Client) {
  const turns = [
    c.owner,
    c.data,
    c.target,
    c.tension,
    "Use scoped service credentials. No raw identifiers in logs or model context. Delete staging after reconciliation.",
    c.api,
  ];
  return questions.map((q, i) => [q, turns[i]]);
}
function valid(v: unknown): asserts v {
  if (!v)
    throw Error("Check the customer, current milestone and deadline. Refresh before trying again.");
}
export function engage(s: State, { at, command: { data: d, id: dEventId } }: Event) {
  const { client, task, step, minutes, guided, answer, probe } = d;
  valid(typeof client === "string" && Object.hasOwn(clients, client) && d.edition === 1);
  const exact = (...keys: string[]) =>
    valid(
      Object.keys(d).every((k) => ["op", "client", "edition", "task", "step", ...keys].includes(k)),
    );
  const book = (s.engagements ??= {}),
    r = book[client];
  if (task === "start") {
    exact("minutes", "guided");
    valid(
      !r &&
        step === 0 &&
        typeof guided === "boolean" &&
        (client !== "dispatch" || !guided) &&
        typeof minutes === "number" &&
        [0, 15, 30, 60, 90, 120].includes(minutes),
    );
    book[client] = {
      guided,
      commits: [],
      minutes,
      end: deadline(at, minutes),
      asked: [],
      notes: [],
      updated: at,
    };
    return;
  }
  valid(r && step === r.notes.length && step < phases.length);
  const now = Date.parse(at);
  if (step === 8) valid(r.due && now >= r.due);
  r.updated = at;
  if (task === "extend") {
    exact();
    valid(r.end && now >= Date.parse(r.end));
    r.expired = true;
    r.end = "";
    return;
  }
  valid(!r.end || now < Date.parse(r.end));
  if (task === "ask") {
    exact("probe");
    valid(
      !step &&
        typeof probe === "number" &&
        Number.isInteger(probe) &&
        probe >= 0 &&
        probe < questions.length &&
        !r.asked.includes(probe),
    );
    r.asked.push(probe);
    return;
  }
  if (step === 3 && clients[client].labs) {
    exact("answer", "choice");
    if (task === "commit" || d.choice !== undefined) {
      valid(
        typeof d.choice === "number" && Number.isInteger(d.choice) && d.choice >= 0 && d.choice < 3,
      );
      r.choice = d.choice;
    } else delete r.choice;
  } else if (client === "dispatch" && step === 7 && task === "commit") {
    exact("answer", "release");
    valid(typeof d.release === "string" && /^[a-f0-9-]{36}$/.test(d.release));
    r.release = d.release;
  } else exact("answer");
  valid(typeof answer === "string" && answer.trim().length > 0 && answer.length <= 3000);
  if (task === "draft") {
    r.draft = answer;
    return;
  }
  valid(task === "commit" && answer.trim().length >= 20 && (step !== 0 || r.asked.length >= 2));
  r.notes.push(answer);
  r.commits.push({ id: dEventId, at });
  const target: Record<number, number> = { 15: 1, 30: 2, 60: 4, 90: 5, 120: 8 };
  if (r.notes.length === target[r.minutes]) r.end = "";
  delete r.draft;
  if (r.notes.length === 8) {
    r.end = "";
    r.due = now + 7 * 86400000;
  }
}
export function activeDelivery(s?: State, now = Date.now()) {
  return Object.entries(s?.engagements ?? {})
    .filter(([, r]) => r.notes.length < 8 || (r.notes.length === 8 && r.due! <= now))
    .sort((a, b) => b[1].updated.localeCompare(a[1].updated))[0]?.[0];
}
export function fieldView(s: State, e: Pick<Evidence, "sqlWork" | "implementations">, now: number) {
  return Object.entries(clients).map(([id, c]) => {
    const r = s.engagements?.[id],
      n = r?.notes.length ?? 0;
    const turns = conversation(c);
    const evidence = (c.labs ?? []).map((key) => {
      const b = e.implementations?.find((x) => x.id === key);
      const track = [
        ...bootChains,
        ...browserChains,
        ...chains,
        ["desk-kit", "change-desk-kit", "review-stock"],
      ].find((t) => t[0] === key);
      const changed = track && e.implementations?.find((x) => x.id === track[1]);
      const retained = track && e.implementations?.find((x) => x.id === track[2]);
      return {
        key,
        passed: b?.passed ?? 0,
        independent: !!b?.independent,
        failed: !!b?.failure,
        retained: !!retained?.designRetained,
        changed: !!changed?.changed,
        due: changed?.designDue ?? 0,
      };
    });
    const db = e.sqlWork?.find((x) => x.id === c.sql);
    if (c.sql)
      evidence.unshift({
        key: c.sql,
        passed: db?.passed ?? 0,
        independent: !!db?.independent,
        failed: !!db?.failed,
        retained: !!db?.retained,
        changed: !!db?.transfer,
        due: db?.due ?? 0,
      });
    return {
      id,
      title: c.title,
      stack: (id === "dispatch"
        ? ["ui-intake", "ui-routing"]
        : id === "inventory"
          ? ["ui-receipts", "ui-reserve", "ui-return"]
          : id === "receipts"
            ? ["ui-ledger", "ui-uncertain", "ui-abort"]
            : []
      ).map((key) => {
        const attempts = e.implementations?.find((x) => x.id === key)?.delivery ?? [];
        return {
          version: attempts.find((a) => a.current)?.op,
          linked: attempts.some((a) => a.op === r?.release),
          verified: attempts.length > 0,
          independent: attempts.some((a) => a.current && !a.assisted),
          current: attempts.some((a) => a.current),
          effective: attempts.some((a) => a.current && a.effective),
          handover: attempts.find((a) => a.current)?.handover ?? 0,
        };
      }),
      brief: c.brief,
      sql: c.sql,
      labs: c.labs,
      evidence,
      questions,
      objection: r?.asked.length ? objection(r.asked[0], c) : undefined,
      decision: checkView(id, n, n >= 4 ? r?.choice : undefined),
      replies: r?.asked.map((i) => branchAt(turns, i)![1]) ?? [],
      facts: n ? turns : undefined,
      trace: n >= 4 ? c.trace : undefined,
      change: n >= 5 ? c.change : undefined,
      comparison: n >= 6 ? c.check : undefined,
      transfer: r?.due && now >= r.due ? c.transfer : undefined,
    };
  });
}
