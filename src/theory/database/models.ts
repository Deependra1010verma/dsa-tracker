import {
  isolationLevels,
  writerActions,
} from "../../api/theory/isolationIdentity";
export {
  isolationFrames,
  isolationLevels,
  writerActions,
} from "../../api/theory/isolationIdentity";

// Fixed teaching data shared with the SQL oracle. IDs are strings in display only.
export const staff = [
  { id: 1, name: "Ada", team: 10 },
  { id: 2, name: "Bo", team: 10 },
  { id: 3, name: "Cy", team: null },
  { id: 4, name: "Di", team: 20 },
] as const;
export const teams = [
  { id: 10, name: "Fulfillment" },
  { id: 20, name: "Support" },
  { id: 30, name: "Finance" },
] as const;
export const joinTypes = ["INNER", "LEFT", "RIGHT", "FULL"] as const;
export type JoinType = (typeof joinTypes)[number];
export type JoinRow = [employee: string | null, team: string | null];

export function joinRows(type: JoinType): JoinRow[] {
  const matched = new Set<number>();
  const rows: JoinRow[] = [];
  for (const employee of staff) {
    const matches = teams.filter((team) => team.id === employee.team);
    for (const team of matches) {
      matched.add(team.id);
      rows.push([employee.name, team.name]);
    }
    if (!matches.length && (type === "LEFT" || type === "FULL"))
      rows.push([employee.name, null]);
  }
  if (type === "RIGHT" || type === "FULL")
    for (const team of teams)
      if (!matched.has(team.id)) rows.push([null, team.name]);
  return rows;
}

export const joinQuery = (type: JoinType) =>
  `SELECT e.name AS employee, t.name AS team
FROM staff e ${type} JOIN teams t ON e.team_id = t.id
ORDER BY e.id NULLS LAST, t.id;`;

export type IsolationLevel = (typeof isolationLevels)[number];
export const isolationNames = {
  "read-committed": "Read Committed",
  "repeatable-read": "Repeatable Read",
};
export type WriterAction = (typeof writerActions)[number];

// Modeled visibility for this exact order of statements, not a general database simulator.
export function isolationReadings(level: IsolationLevel, finish: WriterAction) {
  return {
    first: 12,
    pending: 12,
    second: level === "read-committed" && finish === "commit" ? 7 : 12,
    fresh: finish === "commit" ? 7 : 12,
  };
}

export const lifecycle = [
  {
    state: "Transient",
    code: 'var order = new Purchase(1001, "draft");',
    sql: "No INSERT. The new instance is outside the context.",
    effect: "No SQL",
  },
  {
    state: "Managed",
    code: "em.persist(order);",
    sql: "The instance joins the context. This fixture assigns the identifier before persist.",
    effect: "INSERT pending until flush",
  },
  {
    state: "Flushed",
    code: 'order.status = "packed";\nem.flush();',
    sql: "The context synchronizes with SQL. The transaction can still roll back.",
    effect: "INSERT / UPDATE inside transaction",
  },
  {
    state: "Detached",
    code: "em.detach(order);",
    sql: "Further edits to this instance are outside dirty checking. The flushed work is still in the transaction.",
    effect: "No SQL for later detached edits",
  },
  {
    state: "Removed",
    code: "em.remove(em.find(Purchase.class, 1001));\nem.flush();",
    sql: "In a later transaction, flush sends the scheduled deletion. The earlier committed row remains visible to another connection until commit.",
    effect: "DELETE inside the new transaction",
  },
] as const;

export const queryStrategies = {
  lazy: {
    label: "Lazy collections, then access each",
    count: 101,
    query: "select p from Purchase p order by p.id",
    detail: "One parent SELECT and one collection SELECT per accessed order.",
  },
  fetch: {
    label: "Fetch join for this bounded list",
    count: 1,
    query: "select p from Purchase p left join fetch p.lines order by p.id",
    detail:
      "A single SELECT includes line rows. Parent data can repeat in the SQL rows.",
  },
  projection: {
    label: "Report projection",
    count: 1,
    query:
      "select p.id, count(l) from Purchase p left join p.lines l group by p.id order by p.id",
    detail:
      "The query returns summary rows. It does not initialize managed order collections.",
  },
} as const;
