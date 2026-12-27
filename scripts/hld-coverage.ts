import { hasRecovery } from "../src/api/theory/assessmentPolicy";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { journey } from "../src/api/learning/catalog";
import { visibleItems } from "../src/api/learning/practiceCatalog";
import { architectures, workload } from "../src/api/learning/architecture";
import { architectureBriefs, comparisons } from "../src/api/career/architectureCases";
import { parts } from "../src/api/learning/board";
import { probes } from "../src/api/theory/repairFeedback";
import { capacity, failures, fields } from "../src/theory/architecture/model";

const items = visibleItems.filter((i) => i.topic.startsWith("hld:"));
const count = (q: typeof items) => ({
  questions: q.length,
  families: new Set(q.map((i) => i.family)).size,
});
const before = count(
  items.filter((i) => !["architecture", "external"].includes(i.engine) && !/\/(repair|reassessment|retention)$/.test(i.id)),
);
const after = count(items);
assert.deepEqual(before, { questions: 95, families: 67 });
assert.deepEqual(after, { questions: 221, families: 101 });
const objectives = [...journey.topics.values()]
  .filter((t) => t.subject === "hld")
  .map((t) => {
    const rows = items.filter((i) => i.topic === t.id);
    const checks = ["initial", "repair", "delayed", ...(hasRecovery(t.edition)?["reassessment","retention"]:[])].map((k) => t.edition + "/" + k);
    assert.ok(probes[t.id] && checks.every((id) => rows.some((i) => i.id === id)));
    return {
      id: t.id,
      title: t.title,
      level: t.level,
      prerequisites: t.prereqs,
      checks,
      questions: rows.length,
      families: [...new Set(rows.map((i) => i.family))],
    };
  });
assert.equal(objectives.length, 25);
const cases = architectures.map((c) => {
  const a = comparisons[c.topic];
  const {
    id,
    topic,
    title,
    n: [daily, q, m, r, k],
  } = c;
  assert.ok(
    a.base && a.scale && a.diagnosis && a.hi && a.defense && a.change && c.incident && failures[c.fault],
  );
  assert.ok(architectureBriefs[topic].discussion && !c.incident.includes(a.diagnosis));
  const questions = [id + "/write", id + "/debug", "external/v1/" + topic];
  assert.ok(questions.every((key) => items.some((i) => i.id === key && i.topic === topic)));
  const results = capacity([daily * 4, daily, q, m, r, k, 30, 3, 10000, 500, 25]);
  assert.ok(results?.every(([, n]) => Number.isFinite(n)));
  return { title, topic, questions, workload: workload(c), scenario: c.fault };
});
assert.equal(new Set(cases.map((c) => c.topic)).size, 17);
const report = {
  before,
  after,
  objectives,
  cases,
  counting:
    "Design versions and diagnostic exercises share a family. Timed defenses have separate changes and separate identities. These are 17 business contexts, not 34 independent domains.",
  calculations: {
    inputs: fields,
    outputs: capacity([4, 1, 1, 1, 50, 1, 30, 3, 10000, 500, 25])!.map(([n]) => n),
    limits:
      "Decimal units. Constant payload per operation. No protocol overhead or compression. Scratch estimates are locally checked, never evidence of mastery.",
  },
  components: parts,
  simulations: Object.entries(failures).map(([id, [title, x, y, , , output, assumptions]]) => ({
    id,
    title,
    controls: [x, y],
    output,
    assumptions,
  })),
  evidence:
    "Initial transfer, fresh repair after help or miss and delayed assessment use separate submissions. Interviews, incident explanations and diagram comparisons are self-review.",
  limitations: [
    "Ordered labeled edges with learner-selected flow. No deployment or live infrastructure emulation.",
    "Synthetic models are independent and deterministic. No measured fleet throughput, distributed cache guarantee, broker failover or regional recovery proof.",
    "Saved designs include notes and selected hop. Workload and scenario inputs sync with new versions since 49I.4. Guesses remain temporary. Existing 500-entry combined written history limit applies.",
  ],
  primaryReferences: {
    "SLO and error budget": "https://sre.google/sre-book/service-level-objectives/",
    "Raft terms and quorum": "https://raft.github.io/raft.pdf",
    "Kafka groups and replay": "https://kafka.apache.org/41/design/design/",
    "Transactional outbox":
      "https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html",
    "Asynchronous standby": "https://www.postgresql.org/docs/current/warm-standby.html",
    "Recovery objectives":
      "https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_planning_for_recovery_objective_defined_recovery.html",
  },
};
const file = "docs/hld-coverage.json",
  json = JSON.stringify(report, null, 2) + "\n";
if (process.argv.includes("--check"))
  assert.ok(readFileSync(file, "utf8") === json, "Regenerate " + file);
else writeFileSync(file, json);
console.log("HLD questions and families", before, after);
