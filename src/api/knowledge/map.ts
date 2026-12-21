import { inventory } from "../engineering/service.js";
import {
  areas,
  edition,
  extraPrompts,
  neighbors,
  nodes,
  resolve,
  javaTopics,
} from "./catalog.js";
import { episodeMap, assessedConcept } from "./episodes.js";
import { empty, indexEvidence, promptId } from "./evidence.js";
import { interpret, suggest } from "./reason.js";
import type { Evidence } from "../tutor/engine.js";
import type { Session } from "../tutor/contract.js";
import { mixedStatus } from "../dsaChallenge/deck.js";
import { mixedRef } from "../dsaChallenge/mixed.js";
const pageSize = 12;
export function mapView(
  input: Evidence,
  history: Session[],
  now: Date,
  zone: string | undefined,
  query: Record<string, string>,
) {
  const index = indexEvidence(input, now, zone, history);
  const summary = (id: string) => {
    const { name, subject } = nodes.get(id)!;
    const row = index.get(id) ?? empty();
    const { state, concern, due } = interpret(row, now);
    return {
      id,
      name,
      subject,
      area: areas[subject],
      state,
      review: !!concern,
      due,
      scheduled: row.reminders.length,
    };
  };
  const concept = query.id ? resolve(promptId(query.id)) : undefined;
  if (query.id && !concept) return;
  function detail(id: string) {
    const row = index.get(id) ?? empty();
    const node = nodes.get(id)!;
    const hint = suggest(id, index, now);
    const links = neighbors.get(id)!.map((edge) => {
      const incoming = edge.from !== id;
      return {
        incoming,
        kind: edge.kind,
        why: edge.why,
        source: edge.source,
        status: edge.status,
        node: summary(incoming ? edge.from : edge.to),
      };
    });
    const prompt = Object.entries(extraPrompts)
      .filter(([q, to]) => to === id && q !== id)
      .map(([q]) => q);
    if (node.subject !== "dsa") prompt.unshift(id);
    // A trace transfer and a visual recall episode can assess the same concept.
    // Resolve them independently so adding a trace cannot hide scheduled recall.
    const lessons = Object.entries(episodeMap).filter(
      ([k, v]) =>
        v[1] === id ||
        ["diagram", "transfer"].some(
          (task) => assessedConcept(k as keyof typeof episodeMap, task) === id,
        ),
    );
    const episode = lessons[0]?.[1][0];
    const visual = lessons.find(([, [path]]) =>
      path && !path.includes("/") && path !== "last-ticket"
    )?.[1][0];
    const recall =
      visual
        ? "#theory/recall/" + (visual === "journey" ? "" : visual + "/")
        : undefined;
    const start = Number(query.offset || 0);
    return {
      ...summary(id),
      implementations:input.implementations?.filter(item=>item.topic===id),
      sqlWork: input.sqlWork?.filter(item=>item.topic===id),
      practical: inventory(input.theory)
        .filter((l) => l.skill === id)
        .map((l) => ({ id: l.id, title: l.title })),
      objective: node.objective,
      route: node.route,
      links,
      events: row.events.slice(start, start + 10),
      count: row.events.length,
      examples: row.examples,
      reminders: row.reminders.slice(
        Number(query.reminders ?? 0),
        Number(query.reminders ?? 0) + 10,
      ),
      prompt,
      recall,
      lesson: episode ? "#theory/" + episode : undefined,
      java: Object.keys(javaTopics).filter(
        (k) => javaTopics[k as keyof typeof javaTopics] === id,
      ),
      hint: hint ? { ...hint, node: summary(hint.target) } : undefined,
    };
  }
  const filter = query.filter ?? "all",
    q = (query.q ?? "").trim().toLowerCase();
  const list = concept
    ? []
    : [...nodes.values()]
        .filter(
          (n) =>
            (!query.subject || query.subject === n.subject) &&
            (!q ||
              [n.id, n.name, n.objective, areas[n.subject]]
                .join(" ")
                .toLowerCase()
                .includes(q)),
        )
        .map((n) => summary(n.id))
        .filter((n) =>
          filter === "review"
            ? n.review
            : filter === "revision"
              ? n.scheduled > 0
              : filter === "due"
                ? n.due
                : true,
        );
  const start = Number(query.page ?? 0) * pageSize;
  const mixed = input.theory.find((t) => t._id === mixedRef)?.mixed;
  const gate = mixed && mixedStatus(mixed, +now);
  return {
    edition,
    areas,
    pageSize,
    total: list.length,
    items: list.slice(start, start + pageSize),
    detail: concept ? detail(concept.id) : undefined,
    mixed:
      gate?.due && gate.done < (gate.total ?? 9)
        ? { due: gate.due, available: gate.available }
        : undefined,
  };
}
export type MapView = NonNullable<ReturnType<typeof mapView>>;
