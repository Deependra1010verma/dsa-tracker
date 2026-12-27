import { springCases } from "../learning/sql.js";
export const foundations = [
  "boot",
  "di",
  "beans",
  "autoconfig",
  "configuration",
  "profiles",
  "mvc",
  "validation",
  "errors",
  "service",
  "transactions",
  "propagation",
  "repositories",
  "pagination",
  "testing",
  "integration-tests",
  "idempotency",
  "spring-interview",
  "proxy",
  "version",
  "audit",
  "fallback",
  "budget",
  "ports",
];
export const operations = springCases.filter((t) => !foundations.includes(t.seed));
export const security = [
  "security-boundary",
  "security-filters",
  "security-testing",
  "identity",
  "jwt",
  "csrf",
  "cors",
  "desk",
  "preflight",
  "owner",
  "handoff",
  "delegation",
  "revocation",
];
export const streams = ["kafka", "events", "poison", "redelivery", "refund"];
export const monitoring = ["actuator", "health", "metrics", "latency"];
export function advancedTask(id: string) {
  if (!isBoot(id)) return false;
  const seed = id.slice(4);
  return (
    operations.some((t) => t.seed === seed) || operationsChains.some((c) => c.some((k) => k === id))
  );
}
export const checkoutSeeds = ["checkout", "backorder", "return-stock"];
export const operationsChains = [
  ["web-checkout", "web-backorder", "web-return-stock"],
  ["web-security-testing", "web-delegation", "web-revocation"],
  ["web-redis", "web-invalidate", "web-catalogue"],
  ["web-kafka", "web-redelivery", "web-refund"],
  ["web-edits", "web-allocation", "web-payment"],
  ["web-resilience", "web-breaker", "web-recovery"],
] as const;
export const receiptTransfers = [
  ["web-receipt-batch","spring:transactions","spring-receipt@1/batch","Independent · Adjust several receipts"],
  ["web-receipt-correction","spring:transactions","spring-receipt@1/correction","Delayed · Apply receipt corrections"],
] as const;
export const bootChains = [
  ["web-transactions",receiptTransfers[0][0],receiptTransfers[1][0]],
  ...operationsChains,
  ["web-pagination", "web-products", "web-library"],
  ["web-spring-interview", "web-reserve", "web-subscription"],
] as const;
const additions = [
  ["checkout", "spring-interview", "Receipt checkout · recover a delivery"],
  ["backorder", "spring-interview", "Change · reserve a safety buffer"],
  ["return-stock", "spring-interview", "Delayed · reconcile returned stock"],
  ["delegation", "security-testing", "Changed policy · read-only reviewers"],
  ["revocation", "security-testing", "Delayed · method access after role removal"],
  ["invalidate", "redis", "Changed prices · invalidate a surcharge"],
  ["catalogue", "redis", "Delayed · cache a computed price"],
  ["redelivery", "kafka", "Changed delivery · receipt credits"],
  ["refund", "kafka", "Delayed · duplicate refund events"],
  ["allocation", "edits", "Changed contention · last inventory units"],
  ["payment", "edits", "Delayed · racing payment attempts"],
  ["breaker", "resilience", "Changed outage · open a circuit"],
  ["recovery", "resilience", "Delayed · half-open probe"],

  ["products", "pagination", "Changed search · active products"],
  ["library", "pagination", "Delayed · reservations by reader"],
  ["reserve", "spring-interview", "Changed service · reserve inventory"],
  ["subscription", "spring-interview", "Delayed · cancel subscription"],
] as const;
export const repairs = [
  ["fanout", "pagination", "Bound the N+1 report"],
  ["detached", "repositories", "Closed session"],
  ["recursion", "mvc", "Recursive JSON graph"],
  ["unique", "errors", "Translate a duplicate key"],
] as const;
export const bootPilots = [
  ...receiptTransfers,
  ...repairs.map(([id, base, title]) => {
    const t = springCases.find((x) => x.seed === base)!;
    return [
      ("bug-" + id) as `bug-${string}`,
      t.topic,
      t.id + "/debug",
      "Repair · " + title,
    ] as const;
  }),
  ...springCases.flatMap((t) => [
    [("web-" + t.seed) as `web-${string}`, t.topic, t.id + "/write", t.title] as const,
    [
      ("bug-" + t.seed) as `bug-${string}`,
      t.topic,
      t.id + "/debug",
      "Repair · " + t.title,
    ] as const,
  ]),
  ...additions.map(([id, base, title]) => {
    const t = springCases.find((x) => x.seed === base)!;
    return [("web-" + id) as `web-${string}`, t.topic, t.id + "/write", title] as const;
  }),
];
export function isBoot(id: string) {
  return id.startsWith("web-") || id.startsWith("bug-");
}
export type RequestSpec = {
  method: string;
  path: string;
  body: string;
  owner: string;
  match: string;
  setup?: number;
};
export function safeRequest(r: RequestSpec) {
  return (
    !!r &&
    typeof r === "object" &&
    ["method", "path", "body", "owner", "match"].every((k) => Object.hasOwn(r, k)) &&
    (Object.keys(r).length === 5 ||
      (Object.keys(r).length === 6 &&
        Number.isInteger(r.setup) &&
        r.setup! >= 0 &&
        r.setup! <= 13)) &&
    Object.entries(r).every(([k, x]) => k === "setup" || typeof x === "string") &&
    ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"].includes(r.method) &&
    /^\/api(?:\/[A-Za-z0-9_-]+)*(?:\?[A-Za-z0-9_=&.-]+)?$/.test(r.path) &&
    r.path.length <= 160 &&
    r.body.length <= 1400 &&
    ["team-a", "team-b", ""].includes(r.owner) &&
    /^\d{0,7}$/.test(r.match)
  );
}
