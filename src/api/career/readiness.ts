import type { Evidence } from "../tutor/engine.js";
import { assessMastery } from "../dsaChallenge/mastery.js";
import type { Item, Status } from "../learning/hub.js";
import { visibleItems } from "../learning/practiceCatalog.js";

// Verified execution is distinct from transfer and delayed retention.
export type ExecutionReceipt = {
  edition: 1;
  question: string;
  attempt: string;
  runner: string;
  testEdition: string;
  completedAt: string;
  outcome: "passed" | "failed" | "inconclusive";
  assisted: boolean;
  source: "isolated-verifier";
};
type Area = [string, (i: Item) => boolean, string, string];
const areas: Area[] = [
  [
    "Java and backend",
    (i) => /^(java|oop|spring|hibernate):/.test(i.topic),
    "#learn/subject/java",
    "Build and test a service change",
  ],
  [
    "SQL reasoning",
    (i) => i.topic.startsWith("db:"),
    "#learn/subject/db",
    "Defend a query plan against data",
  ],
  [
    "Debugging and incidents",
    (i) => i.kind === "debugging" || i.kind === "engineering",
    "#engineering?path=investigation",
    "Verify a fix with a regression",
  ],
  [
    "LLD and machine coding",
    (i) => i.topic.startsWith("lld:") || i.engine === "frontend",
    "#learn/subject/lld",
    "Run an implementation under changed constraints",
  ],
  [
    "HLD and scale",
    (i) => i.topic.startsWith("hld:"),
    "#learn/subject/hld",
    "Defend a design under failure",
  ],
  [
    "Testing and delivery",
    (i) => /^(devops:|java:(jupiter|doubles)|spring:.*test)/.test(i.topic),
    "#learn/subject/devops",
    "Rehearse rollback and prove recovery",
  ],
  [
    "Communication",
    (i) => i.kind === "interview",
    "#career/interviews",
    "Get feedback on a spoken explanation",
  ],
  [
    "Project ownership",
    (i) => i.topic.startsWith("project:") || i.engine === "decision",
    "#career/projects/receipts",
    "Defend a decision with project evidence",
  ],
  [
    "Customer-facing FDE",
    (i) => /^(behavior:|project:incident|project:tradeoff)/.test(i.topic),
    "#career/projects/fde",
    "Clarify the customer impact and acceptance test",
  ],
];
// The catalog is static. Session evidence and recommendations remain request-local.
const pools=new Map<Area[1],Item[]>();
export function readiness(
  input: Evidence,
  status: Record<string, Status>,
  done: Set<string>,
  week: (at?: string) => boolean,
  now: Date,
) {
  const skills = areas.map(([name, match, href, gap]) => {
    const pool = pools.get(match) ?? visibleItems.filter(match);
    pools.set(match,pool);
    const count = (filter: (s: Status) => boolean) =>
      new Set(pool.filter((i) => status[i.id] && filter(status[i.id])).map((i) => i.family)).size;
    const weak = pool.filter((i) => status[i.id]?.weak);
    const next =
      weak.find((i) => !status[i.id]?.lock) ??
      pool.find(
        (i) =>
          done.has(i.topic) &&
          !status[i.id]?.seen &&
          !status[i.id]?.lock &&
          i.engine !== "interview" &&
          i.engine !== "transfer" &&
          (!i.prerequisites || i.prerequisites.every((x) => done.has(x))),
      );
    return {
      name,
      gap,
      families: count((x) => x.count > 0),
      weak: count((x) => !!x.weak),
      recent: count((x) => x.count > 0 && week(x.last)),
      matches: count((x) => !!x.independent),
      retained: count((x) => !!x.held),
      href: next?.route ?? href,
      title: next?.title ?? "Open practice",
    };
  });
  const problems = input.problems.filter(
    (p) => p.attempts?.length || p.challengeSessions?.length || p.reviewOutcomes?.length,
  );
  const scores = problems.map((p) =>
    assessMastery(p.attempts, p.reviewOutcomes, p.challengeSessions, now),
  );
  skills.unshift({
    name: "DSA problem solving",
    gap: "Validate transfer with a blind problem and delayed recall",
    families: problems.length,
    weak: scores.filter((x) => x.state === "needs-practice").length,
    recent: new Set(input.weekActivity?.filter((x) => week(x.at)).map((x) => x.id)).size,
    matches: scores.filter((x) => x.state === "demonstrated").length,
    retained: scores.filter((x) => x.state === "demonstrated" && x.counts.delayedRecall > 0).length,
    href: "#dsa/problems",
    title: "Practice an occurrence",
  });
  return skills;
}
