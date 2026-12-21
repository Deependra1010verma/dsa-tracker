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
export const bootChains = [
  ["web-pagination", "web-products", "web-library"],
  ["web-spring-interview", "web-reserve", "web-subscription"],
] as const;
const additions = [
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
  ...repairs.map(([id, base, title]) => {
    const t = springCases.find((x) => x.seed === base)!;
    return [
      ("bug-" + id) as `bug-${string}`,
      t.topic,
      t.id + "/debug",
      "Repair · " + title,
    ] as const;
  }),
  ...springCases
    .filter((t) => foundations.includes(t.seed))
    .flatMap((t) => [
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
        r.setup! <= 12)) &&
    Object.entries(r).every(([k, x]) => k === "setup" || typeof x === "string") &&
    ["GET", "POST", "PUT", "PATCH", "DELETE"].includes(r.method) &&
    /^\/api(?:\/[A-Za-z0-9_-]+)*(?:\?[A-Za-z0-9_=&.-]+)?$/.test(r.path) &&
    r.path.length <= 160 &&
    r.body.length <= 1400 &&
    ["team-a", "team-b", ""].includes(r.owner) &&
    /^\d{0,7}$/.test(r.match)
  );
}
