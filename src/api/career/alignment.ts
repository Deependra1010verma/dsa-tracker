import { adaptive } from "./adaptive.js";
import { localDate, road } from "./calendar.js";
import { journey } from "../learning/catalog.js";
import type { Card, Session, Settings } from "../tutor/contract.js";
import type { Evidence } from "../tutor/engine.js";

// Adapt only server-generated destinations. Never interpret a client key as a URL.
export function align(
  cards: Card[],
  input: Evidence,
  settings: Settings,
  now: Date,
  history: readonly Session[],
  requested: readonly string[],
) {
  const s = input.career,
    source = input.daily;
  if (
    !source ||
    !s ||
    !["focused", "mixed", "backend", "revision", "light"].includes(settings.context) ||
    settings.goal !== "balanced" ||
    settings.mode !== "any" ||
    ["interview", "dsa"].includes(settings.subject)
  )
    return cards;
  const day = input.scheduledDay ?? localDate(now, s.availability.zone);
  const focus = ["any", "theory"].includes(settings.subject) ? road(s).focus : settings.subject;
  const decision = adaptive(
    s,
    input,
    [...history],
    now,
    source.position,
    source.hub,
    cards,
    undefined,
    {
      day,
      minutes: settings.minutes,
      focus,
      includeReserved: requested.some((k) => k.startsWith("learn/")),
    },
  );
  const chosen: Card[] = [];
  const defaultsOnly = settings.subject === "any" && settings.context === "focused";
  // A direct request from Knowledge keeps its diagnostic tied to the original skill.
  if (defaultsOnly) {
    const diagnostic = cards.find(
      (c) =>
        c.key.startsWith("knowledge/") &&
        (requested.includes("bookmark/" + c.knowledge) || requested.includes(c.key)),
    );
    if (diagnostic) chosen.push(diagnostic);
  }
  const extra =
    decision.alternatives?.filter(
      (t) => requested.includes(t.href.slice(1)) || (defaultsOnly && t.lane === "Learn"),
    ) ?? [];
  for (const t of [...decision.plan, ...extra]) {
    if (
      ["light", "revision"].includes(settings.context) &&
      !["Revision", "Repair", "Recovery"].includes(t.lane)
    )
      continue;
    if (
      settings.subject !== "any" &&
      settings.subject !== "theory" &&
      t.topic?.split(":")[0] !== settings.subject
    )
      continue;
    if (t.card) {
      if (settings.subject === "any") chosen.push(t.card);
      continue;
    }
    if (!t.href.startsWith("#learn/")) continue;
    const topic = t.topic && journey.topics.get(t.recovery?.target ?? t.topic);
    if (!topic) continue;
    chosen.push({
      key: "learn/" + t.href.slice(7),
      target: "concept/" + topic.id,
      knowledge: topic.id,
      title: t.title,
      domain: "theory",
      mode: t.lane === "Learn" ? "visual" : "practice",
      minutes: t.minutes,
      reason: t.reason,
      source: "Daily plan",
      objective: topic.title,
      produces: t.finish,
      destination: { kind: "theory", hash: t.href },
      category: t.lane === "Revision" ? "due" : t.lane === "Continue" ? "continue" : "practice",
    });
  }
  const booked = new Set(
    s.blocks
      .filter(
        (b) =>
          b.state === "planned" && !b.startedAt && Date.parse(b.start) + 60000 * b.minutes > +now,
      )
      .flatMap((b) => b.keys),
  );
  const deferred = new Set(s.roadmap?.deferred?.filter((x) => x.until > day).map((x) => x.id));
  const targets = new Set<string>();
  // Keep deliberate choices and legacy pins available. Do not pad a beginner plan
  // with arbitrary advanced topics just because the time budget has room.
  const remaining = cards.filter(
    (c) =>
      !defaultsOnly ||
      requested.includes(c.key) ||
      c.domain === "dsa" ||
      c.category === "due" ||
      c.category === "continue",
  );

  return (
    settings.subject === "any" ? [...chosen, ...remaining] : [...remaining, ...chosen]
  ).filter((c) => {
    if (targets.has(c.key)) return false;
    targets.add(c.key);
    const topic = c.target.startsWith("concept/")
      ? journey.topics.get(c.target.slice(8))
      : undefined;
    return (
      requested.includes(c.key) ||
      (!booked.has(c.key) &&
        !booked.has(c.target) &&
        !deferred.has(c.key) &&
        !deferred.has(c.target) &&
        !(topic && deferred.has(topic.edition)))
    );
  });
}
