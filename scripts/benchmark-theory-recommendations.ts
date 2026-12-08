// Pure ranking time only. No database, sessions or user data.
import { performance } from "node:perf_hooks";
import {
  networkRef,
  jvmRef,
  ticketRef,
  type Progress,
} from "../src/api/theory/contract";
import {
  activities,
  visualEdition,
  jvmVisualEdition,
} from "../src/api/theory/visualRecall";
import { recommendTheory } from "../src/api/theory/recommend";
const at = "2026-01-01T00:00:00.000Z",
  now = Date.parse(at) + 4 * 86400000;
const base = {
  revision: "00000000-0000-0000-0000-000000000001",
  fingerprint: "0".repeat(64),
  updatedAt: at,
  position: null,
  predictions: {},
  recall: {},
};
const evidence = {
  id: base.revision,
  startedAt: at,
  submittedAt: at,
  exposedAt: at,
};
const rows: Progress[] = [
  {
    ...base,
    _id: ticketRef,
    position: { scene: "race", frame: "start", scenario: "A" },
  },
  {
    ...base,
    _id: networkRef,
    visual: {
      edition: visualEdition,
      dueAt: "2026-01-04T00:00:00.000Z",
      attempts: {
        diagram: { ...evidence, answers: ["DNS", "TLS", "TCP", "HTTP"] },
      },
    },
  },
  {
    ...base,
    _id: jvmRef,
    visual: {
      edition: jvmVisualEdition,
      attempts: {
        transfer: {
          ...evidence,
          answers: ["pending", "no", "Compare owners."],
        },
      },
    },
  },
];
function legacy() {
  const state = rows.find((r) => r._id === networkRef)?.visual;
  const unfinished = activities.find(
    (k) => state?.attempts[k] && !state.attempts[k]?.exposedAt,
  );
  const due =
    state?.dueAt && !state.attempts.delayed?.exposedAt
      ? state.dueAt
      : undefined;
  return (
    unfinished ??
    (due && Date.parse(due) <= now
      ? "delayed"
      : (activities.find(
          (k) => k !== "delayed" && !state?.attempts[k]?.exposedAt,
        ) ?? "diagram"))
  );
}
let consumed = 0;
function measure(f: () => string) {
  for (let i = 0; i < 10000; i++) consumed += f().length;
  const samples = [];
  for (let batch = 0; batch < 101; batch++) {
    const t = performance.now();
    for (let i = 0; i < 1000; i++) consumed += f().length;
    samples.push(performance.now() - t); // ms / 1000 calls equals microseconds per call
  }
  samples.sort((a, b) => a - b);
  return { medianMicroseconds: samples[50], p95Microseconds: samples[95] };
}
console.log(
  JSON.stringify({
    previous: measure(legacy),
    current: measure(() => recommendTheory(rows, now).title),
    consumed,
  }),
);
