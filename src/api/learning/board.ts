export const parts = [
  "Client",
  "Gateway",
  "Load balancer",
  "Service",
  "Database",
  "Replica",
  "Cache",
  "Queue",
  "Worker",
  "Object storage",
  "CDN",
  "Monitoring",
];
export type Settings = { values?: string[]; scenario?: [string, string, string] };
function validSettings(v: Settings) {
  const number = (x: unknown) =>
    typeof x === "string" && x.length <= 20 && (x === "" || Number.isFinite(Number(x)));
  return (
    !!v &&
    typeof v === "object" &&
    !Array.isArray(v) &&
    Object.keys(v).every((k) => k === "values" || k === "scenario") &&
    (!("values" in v) ||
      (Array.isArray(v.values) && v.values.length === 11 && v.values.every(number))) &&
    (!("scenario" in v) ||
      (Array.isArray(v.scenario) &&
        v.scenario.length === 3 &&
        [
          "spike",
          "database",
          "stampede",
          "lag",
          "hot",
          "queue",
          "duplicate",
          "timeout",
          "node",
          "partition",
          "region",
        ].includes(v.scenario[0]) &&
        number(v.scenario[1]) &&
        number(v.scenario[2])))
  );
}
export type Board = {
  settings?: Settings;
  nodes: [number, string, string][];
  edges: [number, number, string][];
  notes: string;
  step: number;
};
export function readBoard(raw: string): Board | undefined {
  try {
    const b: Board = JSON.parse(raw);
    if (
      !b ||
      Object.keys(b)
        .filter((k) => k !== "settings")
        .sort()
        .join() !== "edges,nodes,notes,step" ||
      ("settings" in b && !validSettings(b.settings!)) ||
      !Array.isArray(b.nodes) ||
      !Array.isArray(b.edges) ||
      b.nodes.length > 18 ||
      b.edges.length > 24 ||
      typeof b.notes !== "string" ||
      b.notes.length > 1200 ||
      !Number.isInteger(b.step) ||
      b.step < 0 ||
      b.step > Math.max(0, b.edges.length - 1)
    )
      return;
    const ids = new Set<number>();
    for (const node of b.nodes) {
      if (!Array.isArray(node) || node.length !== 3) return;
      const [id, type, label] = node;
      if (
        !Number.isSafeInteger(id) ||
        id < 1 ||
        ids.has(id) ||
        !parts.includes(type) ||
        typeof label !== "string" ||
        label.length > 32
      )
        return;
      ids.add(id);
    }
    for (const edge of b.edges) {
      if (!Array.isArray(edge) || edge.length !== 3) return;
      const [a, z, label] = edge;
      if (
        !ids.has(a) ||
        !ids.has(z) ||
        a === z ||
        typeof label !== "string" ||
        !label.trim() ||
        label.length > 40
      )
        return;
    }
    return b;
  } catch {
    return;
  }
}
export function completeBoard(raw: string) {
  const b = readBoard(raw);
  return !!b && raw.length <= 4000 && b.edges.length > 0 && b.notes.trim().length >= 15;
}
export function describeBoard(b: Board) {
  const name = (id: number) => b.nodes.find((n) => n[0] === id)?.[2] || "#" + id;
  return (
    b.edges
      .map(([a, z, label], i) => i + 1 + ". " + name(a) + " → " + name(z) + " · " + label)
      .join("\n") +
    "\n" +
    b.notes
  );
}
