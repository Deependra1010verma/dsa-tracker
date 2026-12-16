import { cases, assessedSkill } from "./cases.js";
import { investigation, labRefs, allLabs as labs } from "./contract.js";
import { indexEvidence } from "../knowledge/evidence.js";
import { interpret } from "../knowledge/reason.js";
import type { Evidence } from "../tutor/engine.js";
import type { Settings, Card } from "../tutor/contract.js";

export function practicalCards(
  input: Evidence,
  settings: Settings,
  now: Date,
  zone?: string,
  budgetFor: (key: string) => number = () => settings.minutes,
): Card[] {
  const cards: Card[] = [];
  const active = input.theory.some((r) => r.lab);
  const explicit = settings.context === "engineering";
  if (
    !active &&
    !explicit &&
    !input.career?.rounds.length &&
    !input.theory.length
  )
    return cards;
  const evidence = indexEvidence(input, now, zone);
  for (const id of labs) {
    const lab = cases[id],
      ref = labRefs[id],
      w = input.theory.find((r) => r._id === ref)?.lab;
    const due = !!w?.due && !w.return?.submitted && Date.parse(w.due) <= +now;

    const row = evidence.get(lab.skill),
      concern = row && interpret(row, now).concern;
    if (w?.initial.submitted && !due) {
      if (!w.due && concern?.source === ref + "/initial") {
        cards.push({
          key: "engineering/" + id + "/review",
          target: "engineering/" + id,
          domain: "theory",
          category: "reinforce",
          mode: "recall",
          minutes: 5,
          knowledge: lab.skill,
          title: "Review " + lab.initial.title,
          objective: lab.goal,
          source: concern.source,
          at: concern.at,
          reason:
            "A fixed prediction missed. Change one condition in the comparison and plan a different case when ready.",
          produces: "Review only. The saved response remains locked.",
          destination: { kind: "engineering", id, stage: "initial" },
        });
      }
      continue;
    }
    // A lab miss already has its own review or scheduled return. Do not
    // turn it into another automatic assignment on a shared skill.
    if (
      !w &&
      !explicit &&
      (!concern || concern.source.startsWith("engineering."))
    )
      continue;
    const stage = due ? "return" : "initial";
    const estimated = due ? 15 : lab.minutes;
    const key = "engineering/" + id + "/" + stage;
    const short = budgetFor(key) < estimated;
    const entry = w?.[stage];
    if (investigation(id) && short && !entry) continue;
    const action = short
      ? entry?.inspected
        ? "Trace one failure in "
        : "Inspect "
      : due
        ? "Revisit "
        : entry
          ? "Resume "
          : "Investigate ";
    const reason = due
      ? "Your scheduled changed case is available. Rebuild the mechanism before comparing."
      : entry
        ? "Your investigation is unfinished. Return to the saved evidence."
        : concern
          ? "A " +
            (concern.kind === "Uncertain"
              ? "self-reported interview uncertainty"
              : "missed check") +
            " suggests a practical check of " +
            lab.skill +
            ". The cause is still open."
          : "Practice a concrete engineering decision. Start with " +
            lab.requires[0] +
            ".";
    cards.push({
      key,
      target: "engineering/" + id,
      domain: "theory",
      category: due
        ? "due"
        : entry
          ? "continue"
          : concern
            ? "reinforce"
            : "explore",
      mode: due ? "recall" : "practice",
      minutes: short ? 5 : estimated,
      knowledge: assessedSkill(id, stage),
      title: action + lab[stage].title,
      objective: lab.goal,
      reason:
        reason +
        (short
          ? " Use five minutes for a hypothesis and one trace. Save the full response for later."
          : " Compare the prediction with the incident and design a regression test."),
      source: entry || due ? ref + "/" + stage : (concern?.source ?? ref),
      at: entry?.opened ?? concern?.at,
      due: due ? w?.due : undefined,
      produces:
        "Only submitted predictions are checked. The explanation stays ungraded.",
      destination: { kind: "engineering", id, stage },
    });
  }
  return cards;
}
