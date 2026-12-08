export const indexRef = "dbms.finding-one-in-a-million@1";
export const indexQueries = [
  "hit",
  "gap",
  "separator",
  "min",
  "max",
  "empty",
  "single",
  "range",
  "exclusive",
] as const;
export type IndexQuery = (typeof indexQueries)[number];
export const scanFrames = ["intro", "T0", "T1", "T2", "T3", "result"] as const;
// Each path includes the root and at least one leaf. Only the wide range follows two sibling links.
export function treeFrames(query: IndexQuery) {
  return query === "range"
    ? (["intro", "root", "first", "next", "last", "result"] as const)
    : (["intro", "root", "first", "result"] as const);
}
export function isIndexQuery(value: unknown): value is IndexQuery {
  return indexQueries.some((query) => query === value);
}
