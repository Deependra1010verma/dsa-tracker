import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { journey } from "../src/api/learning/catalog";
import { visibleItems } from "../src/api/learning/practiceCatalog";
import { uiTasks, browserContract } from "../src/api/learning/uiTasks";
import {
  browserPilots,
  browserChains,
  connected,
  isGuidedBrowser,
} from "../src/api/browser/catalog";
import { programs } from "../src/api/browser/tasks";
import { validSource } from "../src/api/execution/contract";
import { uiFeedback } from "../src/api/theory/uiFeedback";
import { probes } from "../src/api/theory/repairFeedback";
import { studioFor, delay } from "../src/api/theory/javaPilot";
import { trials, simulate } from "../src/theory/studio/model";
import { guidance } from "../src/theory/frontend/Guide";
const read = (file: string) => readFileSync(file, "utf8");
function emit(file: string, value: string) {
  if (process.argv.includes("--check")) assert.ok(read(file) === value, "Stale " + file);
  else writeFileSync(file, value);
}
const sources = Object.fromEntries(
  [...uiTasks]
    .sort((a, b) => (a.seed < b.seed ? -1 : 1))
    .map((t) => {
      assert.ok(uiFeedback[t.id]?.signature);
      return [t.id, read("scripts/frontend/examples/" + t.seed + ".tsx")];
    }),
);
emit(
  "src/api/theory/uiSources.ts",
  "export const uiSources:Record<string,string>=" + JSON.stringify(sources) + ";\n",
);
const count = (items: typeof visibleItems) => ({
  questions: new Set(items.map((i) => i.id)).size,
  families: new Set(items.map((i) => i.family)).size,
});
const all = [...journey.topics.values()],
  front = all.filter((t) => t.subject === "frontend");
const scoped = visibleItems.filter((i) => journey.topics.has(i.topic));
const items = scoped.filter((i) => i.topic.startsWith("frontend:"));
const originalItems = items.filter(
  (i) =>
    !/\/(reassessment|retention)$/.test(i.id) && ![
      "decision/v1/frontend:focus",
      "decision/v1/frontend:testing",
      "decision/v1/frontend:performance",
    ].includes(i.id),
);
assert.deepEqual(count(originalItems), { questions: 125, families: 63 });
const before = count(
  originalItems.filter((i) => i.engine !== "frontend" && !i.id.endsWith("/repair")),
);
assert.deepEqual(before, { questions: 73, families: 49 });
const topics = front.map((t) => {
  const ref = studioFor(t.id)!,
    controls = trials[ref].controls;
  assert.ok(probes[t.id] && guidance[t.id]?.length === 2 && controls.length === 2);
  for (let i = 0; i < 4; i++) assert.ok([2, 3].includes(simulate(ref, [i >> 1, i % 2, 0]).length));
  const task = uiTasks.find((u) => u.topic === t.id);
  return {
    id: t.id,
    title: t.title,
    prerequisites: t.prereqs,
    controls: controls.map((c) => c[0]),
    extra:
      t.id === "frontend:forms"
        ? "DOM delegation"
        : t.id === "frontend:api-recovery"
          ? "Spring session and replay"
          : undefined,
    questions: items
      .filter((i) => i.topic === t.id)
      .map(({ id, family, kind }) => ({ id, family, kind })),
    implementation: task?.title ?? null,
    executable: browserPilots.filter(([, topic]) => topic === t.id).map(([id]) => id),
    reference: task ? "scripts/frontend/examples/" + task.seed + ".tsx" : undefined,
  };
});
const report = {
  before,
  after: count(items),
  topics,
  contract: browserContract,
  evidence: [
    "104 illustrative configurations including eight DOM and Spring variants. No browser timing guarantee.",
    "All 14 existing components have authenticated Chromium exercises. Written work and simulations remain separate.",
    "See frontend-execution-coverage.json for linked submissions, full-stack assignments and evidence boundaries.",
    "React 19.2 client with Spring Boot 3.5.8 and disposable PostgreSQL 17.12. Local session adapter only. No live identity provider or deployment.",
    "Pinned Next.js App Router exports static product routes. Learners implement client fetching and refresh. Server cache revalidation and streaming remain conceptual.",
  ],
  sources: [
    "https://react.dev/reference/react/useEffect",
    "https://react.dev/learn/queueing-a-series-of-state-updates",
    "https://www.typescriptlang.org/docs/handbook/2/narrowing.html",
    "https://nextjs.org/docs/app/guides/caching-without-cache-components",
    "https://nextjs.org/docs/app/getting-started/server-and-client-components",
    "https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch",
    "https://html.spec.whatwg.org/multipage/webappapis.html",
    "https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/",
    "https://docs.spring.io/spring-security/reference/6.5/servlet/exploits/csrf.html",
  ],
};
emit("docs/frontend-coverage.json", JSON.stringify(report, null, 2) + "\n");
const contracts = browserPilots.map(([id, topic, question, title]) => {
  const lab = programs.get(id)!;
  assert.ok(
    items.some((i) => i.id === question && i.topic === topic),
    question,
  );
  assert.ok(
    validSource(lab.starter, true) && validSource({ ...lab.starter, files: lab.reference }, true),
    id,
  );
  assert.notDeepEqual(lab.starter.files, lab.reference, id);
  const chain = browserChains.find((c) => c.some((x) => x === id));
  return {
    id,
    title,
    topic,
    question,
    stage:
      chain?.[2] === id
        ? "seven-day transfer"
        : chain?.[1] === id
          ? "independent change"
          : isGuidedBrowser(id)
            ? "implementation or assisted repair"
            : "implementation",
    runtime: id.endsWith("-checks")
      ? "Playwright test plan against controlled React fixtures"
      : ["ui-product", "ui-revalidate"].includes(id)
        ? "Next.js static export + learner React client"
        : connected(id)
          ? "Chromium + Spring Boot + PostgreSQL"
          : "Chromium",
    publicTask: lab.brief,
    evidence: id.endsWith("-checks")
      ? "Detect faulty components while passing the healthy version"
      : id === "ui-profile"
        ? "Observed list render calls and public interaction timings"
        : connected(id)
          ? "Browser behavior, HTTP and committed state"
          : "Rendered browser behavior",
  };
});
assert.equal(contracts.length, 52);
assert.equal(new Set(contracts.map((c) => c.id)).size, contracts.length);
const original = uiTasks.map((t) => ({
  family: t.id,
  write: t.id + "/write",
  debug: t.id + "/debug",
  contract: "ui-" + t.seed,
  reference: "scripts/frontend/examples/" + t.seed + ".tsx",
}));
assert.equal(original.length, 14);
for (const r of original) {
  assert.ok(programs.has(r.contract));
  assert.ok(items.some((i) => i.id === r.write) && items.some((i) => i.id === r.debug));
}
const inventory = {
  before: 0,
  previous: 38,
  after: contracts.length,
  existingBackend: 355,
  questions: items.length,
  previousQuestions: originalItems.length,
  counting:
    "Each executable is counted once. Guided repairs, interviews and hub links share IDs. Eligibility does not establish mastery.",
  original,
  chains: browserChains,
  contracts,
  objectives: topics.map((t) => ({
    id: t.id,
    title: t.title,
    prerequisites: t.prerequisites,
    coverage: contracts.some((c) => c.topic === t.id)
      ? "selected executable behavior"
      : "concept, trace and written practice",
    simulation: t.controls,
    contracts: contracts.filter((c) => c.topic === t.id).map((c) => c.id),
    questions: t.questions.map((q) => ({
      ...q,
      category:
        q.kind === "assessment"
          ? "protected reasoning"
          : q.kind === "coding"
            ? "coding prompt"
            : q.kind === "debugging"
              ? "diagnosis"
              : q.kind,
      links: contracts
        .filter((c) => c.question === q.id.replace(/^(ui-.*)\/debug$/, "$1/write"))
        .map((c) => c.id),
    })),
  })),
  limits: [
    "Next.js static export plus learner client. Server rendering on demand and distributed invalidation remain conceptual.",
    "Instrumented list renders are diagnostic. No visual design grade.",
    "Synthetic identities, no production traffic",
    "Single Chromium engine",
  ],
};
emit("docs/frontend-execution-coverage.json", JSON.stringify(inventory, null, 2) + "\n");
const evidence: Record<string, string[]> = {
  java: [
    "java",
    "Java author fixtures",
    "Isolated learner JDK and independent code tests. HashMap has its own lab instead of the standard repair probe.",
  ],
  oop: [
    "java",
    "Java design examples and tests",
    "Independent refactoring and executable design evaluation",
  ],
  db: ["sql-dbms", "PostgreSQL author fixtures", "Disposable learner SQL and plan review"],
  os: [
    "systems",
    "Local systems experiments and scheduling models",
    "Controlled learner processes and OS-specific measurements",
  ],
  net: [
    "systems",
    "Local network fixtures and protocol models",
    "Multi-host faults and real network latency",
  ],
  hibernate: [
    "hibernate",
    "Hibernate and PostgreSQL fixtures",
    "Independent mapping and query-count verification",
  ],
  spring: [
    "spring",
    "Boot integration fixtures and synthetic incidents",
    "Isolated learner services, external OIDC, distributed cache coherence, Kafka cluster failover and fleet-wide rate limits",
  ],
  lld: [
    "lld",
    "Java reference tests and modeled traces",
    "Learner machine coding with hidden tests",
  ],
  hld: [
    "hld",
    "Capacity models and written designs",
    "Multi-node execution and independent design defense",
  ],
  devops: [
    "devops",
    "Local delivery checks and simulated orchestration",
    "Real cluster operations and multi-version deployment recovery",
  ],
  frontend: [
    "frontend",
    "Isolated Chromium learner submissions, connected receipt exercises and separate Chrome references",
    "Next.js server execution, deployed hydration, cross-browser and assistive technology checks",
  ],
};
const subjects = journey.subjects.map((s) => {
  const [matrix, runtime, gap] = evidence[s.id],
    file = matrix + "-coverage." + (matrix === "systems" ? "md" : "json"),
    raw = read("docs/" + file);
  const rows = all.filter((t) => t.subject === s.id),
    qs = scoped.filter((i) => journey.topics.get(i.topic)?.subject === s.id);
  const parsed = matrix === "systems" ? null : JSON.parse(raw);
  const ids = parsed
    ? (parsed.topics ?? parsed.objectives).map(
        (x: { topic?: string; id?: string }) => x.id ?? x.topic,
      )
    : [...raw.matchAll(/^\| ((?:os|net):[\w-]+) \|/gm)].map((m) => m[1]);
  assert.deepEqual(
    new Set(ids.filter((id: string) => id.startsWith(s.id + ":"))),
    new Set(rows.map((t) => t.id)),
    file,
  );
  const coverage = (stage: string) =>
    rows.filter((t) =>
      qs.some((i) => i.topic === t.id && i.engine === "transfer" && i.id.endsWith("/" + stage)),
    ).length;
  assert.equal(coverage("initial"), rows.length);
  assert.equal(coverage("delayed"), rows.length);
  return {
    subject: s.id,
    matrix: file,
    topics: rows.length,
    ...count(qs),
    initial: coverage("initial"),
    fresh: coverage("repair"),
    delayed: coverage("delayed"),
    runtime,
    gap,
  };
});
const total = { subjects: subjects.length, topics: journey.topics.size, ...count(scoped) };
emit(
  "docs/learning-coverage.json",
  JSON.stringify(
    {
      total,
      hub: count(visibleItems),
      outsideCurriculum: count(visibleItems.filter((i) => !journey.topics.has(i.topic))),
      method:
        "Unique visible canonical IDs and families across the listed topic sets. Shared links add no credit. Assessment columns count topics with protected transfer variants. Authored coverage gives no evidence of individual completion or retention.",
      delayDays: delay / 86400000,
      subjects,
    },
    null,
    2,
  ) + "\n",
);
console.log("Frontend", before, report.after, "Curriculum", total);
