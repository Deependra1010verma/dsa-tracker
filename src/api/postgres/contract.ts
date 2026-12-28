import { sqlCases } from "../learning/sql.js";
export const extra = [
  ["inspection", "first-filter-1", "Independent transfer · Unweighed parcels"],
  ["inspection-return", "first-filter-1", "Delayed · Sensor exception queue"],
  ["delivery-match", "first-join-1", "Independent transfer · Successful deliveries"],
  ["delivery-match-return", "first-join-1", "Delayed · Desk visits by date"],
  ["sell-through", "aggregation-1", "Product sell-through"],
  ["net", "windows-2", "Cashflow with refunds"],
  ["salary", "windows-1", "Second distinct salary"],
  ["leaders", "windows-1", "Department winners including ties"],
  ["flow", "windows-2", "Account balances"],
  ["growth", "windows-4", "Monthly revenue growth"],
  ["churn", "aggregation-2", "Cancellations by cohort"],
  ["funnel", "aggregation-2", "First login conversion"],
  ["latest", "windows-2", "Latest production error"],
  ["overlap", "joins-1", "Reservation collisions"],
  ["reserve", "conditional-update-1", "Reserve inventory once"],
  ["dispatch", "db-interview-2", "Missing or duplicate dispatches"],
  ["daily", "normalization-1", "Refresh the order summary"],
  ["pairs", "joins-1", "Available product pairs"],
  ["channels", "subqueries-1", "Repeat customers"],
  ["average", "windows-4", "Three-event moving mean"],
  ["ledger", "wal-1", "Import receipt keys"],
  ["staff-return", "windows-1", "Delayed · next salary gap"],
  ["delivery-return", "db-interview-2", "Delayed · delivery exceptions"],
] as const;
export const tasks = [
  ...sqlCases.map(({ id, title, topic }) => ({ id, title, topic, question: id + "/write" })),
  ...extra.map(([id, key, title]) => {
    const c = sqlCases.find((x) => x.id === "pg17-" + key + "@1")!;
    return { id, title, topic: c.topic, question: c.id + "/write" };
  }),
];
export const paths = [
  ["pg17-first-filter-1@1", "inspection", "inspection-return"],
  ["pg17-first-join-1@1", "delivery-match", "delivery-match-return"],
  ["pg17-windows-1@1", "leaders", "staff-return"],
  ["pg17-db-interview-2@1", "dispatch", "delivery-return"],
];
export const gradingEdition = (id: string) => ["pg17-joins-1@1", "churn", "latest"].includes(id) ? 2 : undefined;
export const planExperiments = {
  "pg17-query-plan-1@1": {
    query:"SELECT count(*) FROM catalog WHERE active AND region=2",
    index:"create index active_regions on catalog(region) where active",
  },
  "pg17-b-tree-1@1": {
    query:"SELECT id FROM catalog WHERE name='item-420'",
    index:"create index catalog_name_order on catalog using btree(name)",
  },
} as const;
export const planExperiment = (id: string) => planExperiments[id as keyof typeof planExperiments];
export const modes = [
  "run",
  "submit",
  "plan",
  "analyze",
  "compare",
  "inspect",
  "sessions",
] as const;
export type Mode = (typeof modes)[number];
export type Table = {
  samples?: Table[];
  columns: string[];
  rows: (string | null)[][];
  count: number;
  affected?: number;
};
export type Outcome = {
  status: "passed" | "sample" | "ran" | "wrong" | "error" | "cancelled" | "offline";
  ms: number;
  table?: Table;
  note?: string;
  plan?: string;
  steps?: string[];
  init?: number;
  query?: number;
};
export type Attempt = {
  op: string;
  at: string;
  mode: Mode;
  source: string;
  assisted: boolean;
  image: string;
  result: Pick<Outcome, "status" | "ms">;
  signature: string;
  edition?: 2;
};
export type Book = {
  id: string;
  version: string;
  source: string;
  hint: number;
  history: Attempt[];
};
export type View = Book & {
  title: string;
  question: string;
  ready: boolean;
  checking?: boolean;
  busy?: string;
  expected: string[];
  schema: string;
  prompt: string;
  hintText: string[];
  review?: string;
  solution?: string;
  write: boolean;
  next?: string;
  due?: string;
  canReview: boolean;
  carriedHelp: boolean;
};
export type Job = { id: string; source: string; mode: Mode };
