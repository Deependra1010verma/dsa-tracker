import type { IndexQuery } from "../../api/theory/indexIdentity";

export type Plan = "table" | "index";
type Point = { key: number };
type Range = {
  low: number;
  high: number;
  includeLow: boolean;
  includeHigh: boolean;
};
export type Query = Point | Range;
export const queries = {
  hit: { label: "Find order 73", query: { key: 73 } },
  gap: { label: "Look for missing order 54", query: { key: 54 } },
  separator: { label: "Find separator key 50", query: { key: 50 } },
  min: { label: "Find the first key (12)", query: { key: 12 } },
  max: { label: "Find the last key (96)", query: { key: 96 } },
  empty: {
    label: "Empty interval [51, 59]",
    query: { low: 51, high: 59, includeLow: true, includeHigh: true },
  },
  single: {
    label: "One leaf [50, 65]",
    query: { low: 50, high: 65, includeLow: true, includeHigh: true },
  },
  range: {
    label: "Across leaves [33, 84)",
    query: { low: 33, high: 84, includeLow: true, includeHigh: false },
  },
  exclusive: {
    label: "Exclusive lower bound (50, 60]",
    query: { low: 50, high: 60, includeLow: false, includeHigh: true },
  },
} satisfies Record<IndexQuery, { label: string; query: Query }>;

export const table = {
  T0: [73, 12, 65],
  T1: [50, 96, 25],
  T2: [42, 84, 60],
  T3: [33],
} as const;
export type TablePage = keyof typeof table;
export const tableIds = Object.keys(table) as TablePage[];
export type Leaf = "L1" | "L2" | "L3";
type Entry = { key: number; page: TablePage; slot: number };
export const root = {
  id: "I0",
  separators: [50, 73],
  children: ["L1", "L2", "L3"],
} as const;
export const leaves: Record<Leaf, { rows: Entry[]; next?: Leaf }> = {
  L1: {
    rows: [
      { key: 12, page: "T0", slot: 2 },
      { key: 25, page: "T1", slot: 3 },
      { key: 33, page: "T3", slot: 1 },
      { key: 42, page: "T2", slot: 1 },
    ],
    next: "L2",
  },
  L2: {
    rows: [
      { key: 50, page: "T1", slot: 1 },
      { key: 60, page: "T2", slot: 3 },
      { key: 65, page: "T0", slot: 3 },
    ],
    next: "L3",
  },
  L3: {
    rows: [
      { key: 73, page: "T0", slot: 1 },
      { key: 84, page: "T2", slot: 2 },
      { key: 96, page: "T1", slot: 2 },
    ],
  },
};
export type Page = TablePage | Leaf | "I0";
export type Visit = {
  page: Page;
  checked: number[];
  matches: number[];
  stopped?: number;
};
type Trace = {
  visits: Visit[];
  rows: number[];
  comparisons: number;
  child?: Leaf;
};
function matches(query: Query, key: number) {
  return "key" in query
    ? key === query.key
    : (query.includeLow ? key >= query.low : key > query.low) &&
        (query.includeHigh ? key <= query.high : key < query.high);
}
export function trace(query: Query, plan: Plan): Trace {
  if (plan === "table") {
    const visits = tableIds.map((page) => ({
      page,
      checked: [...table[page]],
      matches: table[page].filter((key) => matches(query, key)),
    }));
    return result(visits);
  }
  const start = "key" in query ? query.key : query.low;
  const end = "key" in query ? query.key : query.high;
  const checked: number[] = [];
  let branch = 0;
  for (const separator of root.separators) {
    checked.push(separator);
    if (start < separator) break;
    branch++;
  }
  const child = root.children[branch];
  const visits: Visit[] = [{ page: root.id, checked, matches: [] }];
  let leaf: Leaf | undefined = child;
  while (leaf) {
    const visit: Visit = { page: leaf, checked: [], matches: [] };
    visits.push(visit);
    const page: { rows: Entry[]; next?: Leaf } = leaves[leaf];
    for (const { key } of page.rows) {
      visit.checked.push(key);
      if (
        key > end ||
        (!("key" in query) && !query.includeHigh && key === end)
      ) {
        visit.stopped = key;
        break;
      }
      if (matches(query, key)) visit.matches.push(key);
      if (key === end) break;
    }
    // A point can belong to only one leaf. Range scans follow right links until the upper bound or end.
    if (
      "key" in query ||
      visit.stopped !== undefined ||
      visit.checked.at(-1) === end
    )
      break;
    leaf = page.next;
  }
  return { ...result(visits), child };
}
function result(visits: Visit[]): Trace {
  return {
    visits,
    rows: visits.flatMap((v) => v.matches).sort((a, b) => a - b),
    // One key inspection, even when testing both range bounds in this teaching model.
    comparisons: visits.reduce((count, v) => count + v.checked.length, 0),
  };
}
export function sql(query: Query) {
  return (
    "SELECT order_id\nFROM orders\nWHERE " +
    ("key" in query
      ? "order_id = " + query.key
      : "order_id " +
        (query.includeLow ? ">=" : ">") +
        " " +
        query.low +
        "\n  AND order_id " +
        (query.includeHigh ? "<=" : "<") +
        " " +
        query.high) +
    "\nORDER BY order_id;"
  );
}
