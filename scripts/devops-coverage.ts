import { hasRecovery } from "../src/api/theory/assessmentPolicy";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { journey } from "../src/api/learning/catalog";
import { visibleItems } from "../src/api/learning/practiceCatalog";
import { delivery } from "../src/api/learning/delivery";
import { deliveryFeedback } from "../src/api/theory/deliveryFeedback";
import { deliveryModes, deliveryInputs } from "../src/api/learning/deliveryModes";
import { probes } from "../src/api/theory/repairFeedback";

const items = visibleItems.filter((i) => i.topic.startsWith("devops:"));
const count = (q: typeof items) => ({
  questions: q.length,
  families: new Set(q.map((i) => i.family)).size,
});
const before = count(items.filter((i) => i.engine !== "delivery" && !/\/(repair|reassessment|retention)$/.test(i.id)));
const after = count(items);
assert.deepEqual(before, { questions: 75, families: 51 });
assert.deepEqual(after, { questions: 175, families: 71 });
const evidence: Record<string, string> = {
  git: "Git conflict and syntax regression executed in temporary repository",
  build: "Java 21 and Boot 3.5.8 thin and executable archive against temporary PostgreSQL 17.12",
  ci: "Workflow contract mutation plus simulated gates",
  deployment: "Mixed schema design review",
  containers: "Compose CLI validation and DNS mutation. Storage modeled",
  "image-security": "Dockerfile static checks and layer simulation",
  networking: "Synthetic route trace",
  config: "Real startup rejection and recovery. Linux account diagnosis is a case study",
  iam: "Policy review",
  storage: "Storage design exercise",
  compute: "Deterministic HPA and pool calculations",
  orchestration: "Service selector mutation and scheduling simulation",
  probes: "HTTP probes executed. Java heap failure reproduced. Pod restarts modeled",
  release: "Synthetic canary and rollback decisions",
  iac: "Plan interpretation only",
  observability: "Measured local semaphore delay and synthetic trace. No live collector",
  incident: "Synthetic Linux evidence and bounded heap substitute",
  backup: "Actual single-file recovery. Regional recovery modeled",
  cost: "Hypothetical credits",
  "devops-interview": "Receipt delivery defense and changed customer constraint",
};
const topics = [...journey.topics.values()]
  .filter((t) => t.subject === "devops")
  .map((t) => {
    const q = items.filter((i) => i.topic === t.id);
    const task = delivery.find((i) => i.topic === t.id)!;
    const checks = ["initial", "repair", "delayed", ...(hasRecovery(t.edition)?["reassessment","retention"]:[])].map((k) => t.edition + "/" + k);
    const exercises = ["write", "debug"].map((k) => task.id + "/" + k);
    assert.ok(probes[t.id] && evidence[task.seed] && deliveryFeedback[task.id].repair);
    assert.ok([...checks, ...exercises].every((id) => q.some((i) => i.id === id)));
    return {
      id: t.id,
      title: t.title,
      prerequisites: t.prereqs,
      level: t.level === "practical" ? "interview-essential" : t.level,
      lab: task.title,
      exercises,
      evidence: evidence[task.seed],
      checks,
      questions: q.length,
      families: [...new Set(q.map((i) => i.family))],
      simulation: deliveryModes[t.id]
        ? { scenarios: deliveryModes[t.id], control: deliveryInputs[t.id]?.[0] ?? "Scenario" }
        : undefined,
    };
  });
assert.equal(topics.length, 20);
const report = {
  before,
  after,
  topics,
  practice: Object.fromEntries(
    [...new Set(items.map((i) => i.kind))]
      .sort()
      .map((k) => [k, count(items.filter((i) => i.kind === k))]),
  ),
  simulationPaths: Object.keys(deliveryModes).length,
  scenarioCount: Object.values(deliveryModes).flat().length,
  evidence:
    "Ungraded lab reports and predictions. Independent checks require the correct outcome and mechanism. Fresh repair follows help or a miss. Retention requires the delayed check.",
  verification: "sh scripts/delivery/verify.sh and tests/delivery-practice.test.ts",
  limits: [
    "No Docker build or container runtime, Kubernetes admission or rollout, hosted workflow, cloud resources or Terraform apply.",
    "Synthetic authentication and isolated read path only in the packaged lab. Original receipt fixtures own writes and event replay.",
    "Isolated learner execution remains mandatory in 49K–49L. No real retention claim.",
  ],
  sources: [
    "https://docs.docker.com/build/cache/invalidation/",
    "https://docs.docker.com/compose/how-tos/networking/",
    "https://kubernetes.io/docs/concepts/workloads/pods/probes/",
    "https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/",
    "https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/",
    "https://docs.spring.io/spring-boot/3.5/reference/actuator/endpoints.html",
    "https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax",
    "https://developer.hashicorp.com/terraform/cli/commands/plan",
    "https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html",
    "https://opentelemetry.io/docs/concepts/signals/",
    "https://maven.apache.org/guides/introduction/introduction-to-the-lifecycle.html",
    "https://git-scm.com/docs/git-rebase",
  ],
};
const file = "docs/devops-coverage.json",
  json = JSON.stringify(report, null, 2) + "\n";
if (process.argv.includes("--check"))
  assert.ok(readFileSync(file, "utf8") === json, "Regenerate " + file);
else writeFileSync(file, json);
console.log(
  "Delivery questions and families",
  before,
  after,
  report.scenarioCount,
  "simulation choices",
);
