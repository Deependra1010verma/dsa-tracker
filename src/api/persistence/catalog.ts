import { ormCases } from "../learning/sql.js";
const more = [
  ["staff", "entities", "Department payroll"],
  ["cart", "fetch-pagination", "Customer orders with line totals"],
  ["stock", "locking", "Concurrent stock reservation"],
  ["bank", "transactions", "Transfer or roll back"],
  ["plan", "states", "Cancel a subscription with an audit record"],
  ["library", "associations", "Library reservations"],
  ["shared", "cache", "Second-level and query cache"],
  ["claim", "import", "Changed import · retries after restart"],
  ["gap", "reconcile", "Changed report · outstanding balance"],
  ["audit", "import", "Delayed · append-only payment events"],
  ["missing", "reconcile", "Delayed · unfulfilled receipts"],
] as const;
export const jdbcPilot = ["orm-jdbc", "db:transactions", "jdbc@1/transaction", "JDBC · Save a receipt and its dispatch"] as const;
export const jdbcTransfers = [
  ["orm-jdbc-batch","db:transactions","jdbc@1/batch","JDBC · Import a dispatch batch atomically"],
  ["orm-jdbc-retry","db:transactions","jdbc@1/retry","JDBC · Verify a rejected batch and retry"],
] as const;
export const ormPilots = [
  jdbcPilot,
  ...jdbcTransfers,
  ...ormCases.flatMap((t) => [
    [("orm-" + t.seed) as `orm-${string}`, t.topic, t.id + "/write", t.title] as const,
    [
      ("fix-" + t.seed) as `fix-${string}`,
      t.topic,
      t.id + "/debug",
      "Repair · " + t.title,
    ] as const,
  ]),
  ...more.map(([id, seed, name]) => {
    const t = ormCases.find((c) => c.seed === seed)!;
    return [("orm-" + id) as `orm-${string}`, t.topic, t.id + "/write", name] as const;
  }),
] as const;
export const chains = [
  ["orm-jdbc","orm-jdbc-batch","orm-jdbc-retry"],
  ["orm-import", "orm-claim", "orm-audit"],
  ["orm-reconcile", "orm-gap", "orm-missing"],
] as const;
export const isOrm = (id: string) => id.startsWith("orm-") || id.startsWith("fix-");
