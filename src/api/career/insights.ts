import { nodes } from "../knowledge/catalog.js";
import { indexEvidence, empty } from "../knowledge/evidence.js";
import { interpret, suggest } from "../knowledge/reason.js";
import { inventory } from "../engineering/service.js";
import type { Evidence } from "../tutor/engine.js";
import type { Session } from "../tutor/contract.js";

export function careerSkills(
  input: Evidence,
  now: Date,
  zone?: string,
  sessions: Session[] = [],
) {
  const index = indexEvidence(input, now, zone, sessions);
  const cases = inventory(input.theory);
  return [...nodes.values()].map(({ id, name, subject }) => {
    const row = index.get(id) ?? empty();
    const { state, concern, success, due } = interpret(row, now);
    const step = concern && suggest(id, index, now);
    return {
      remediation: step && { target: step.target, reason: step.reason },
      id,
      name,
      subject,
      state,
      concern: concern?.kind,
      matched: success?.kind,
      due,
      assisted: row.events.some((e) => e.kind === "Assisted"),
      lab: cases.find((c) => c.skill === id)?.id,
    };
  });
}
