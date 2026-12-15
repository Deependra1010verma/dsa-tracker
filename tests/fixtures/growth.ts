import { randomUUID as uid } from "node:crypto";
import { replay } from "../../src/api/career/domain";
import type { Journal } from "../../src/api/career/contract";
import { newDocument, newSpec, newProfile } from "../../src/api/career/studio";
import { pin } from "../../src/api/career/papers";
import { changeSession } from "../../src/api/tutor/session";
import { recommend } from "../../src/api/tutor/engine";
import { defaults } from "../../src/api/tutor/contract";
import { tables, type Rows } from "../../src/api/backup";

export const bytes = (value: unknown) =>
  Buffer.byteLength(JSON.stringify(value));
export function journalFixture() {
  const j: Journal = { _id: "career@1", events: [] };
  const at = "2026-12-14T00:00:00.000Z";
  const key = uid();
  function add(
    action: string,
    data: Record<string, unknown>,
    id: string = uid(),
  ) {
    j.events.push({
      command: { id, expected: j.events.length, action, data },
      at,
    });
    return id;
  }
  function update(Notes: string) {
    return add("center", {
      kind: "application",
      key,
      archived: false,
      values: { Notes },
    });
  }
  add("item", {
    kind: "application",
    key,
    archived: false,
    values: {
      Company: "PRIVATE-CAREER",
      Role: "Developer",
      Status: "Applied",
      "Applied date": "2026-12-13",
      Notes: "PRIVATE-HISTORIC",
    },
  });
  const rows = {
    ...Object.fromEntries(tables.map((t) => [t, []])),
    career: [j],
  } as unknown as Rows;
  function mix() {
    const project = uid(),
      stage = uid(),
      artifact = uid(),
      Edition = uid();
    add("studio", {
      op: "create",
      project,
      value: { ...newProfile(), name: "PRIVATE-PROJECT" },
      seeds: [
        {
          id: stage,
          spec: {
            ...newSpec(),
            name: "Review",
            objective: "Test",
            criterion: "Compare",
          },
        },
      ],
    });
    add("studio", {
      op: "artifact",
      project,
      stage,
      key: artifact,
      base: "",
      value: {
        ...newDocument(),
        title: "PRIVATE-ARTIFACT",
        body: "PRIVATE-CHECK",
      },
    });
    const m = replay(j).studios![project].stages[0];
    const Version = add("studio", {
      op: "paper",
      project,
      key: Edition,
      base: "",
      value: {
        kind: "resume",
        title: "PRIVATE-EDITION",
        sections: [
          {
            id: "s0",
            heading: "Design",
            body: "PRIVATE-CLAIM",
            basis: "Learner declaration",
            source: pin(m, m.artifacts[0]),
          },
        ],
      },
    });
    add("center", {
      kind: "application",
      key,
      archived: false,
      values: {
        Project: project,
        Edition,
        Version,
        Claims: "s0",
        Approval: "Reviewed",
        "Contact reference": "PRIVATE-CONTACT",
      },
    });
    add("availability", {
      zone: "UTC",
      minutes: 30,
      light: 10,
      blackouts: [],
      rules: [{ day: 1, kind: "Study", start: "09:00", end: "11:00" }],
    });
    const settings = { ...defaults, minutes: 10, context: "career" as const };
    const cards = recommend(
      {
        problems: [],
        theory: [],
        java: [],
        interviews: [],
        preferences: null,
        career: replay(j),
      },
      settings,
      new Date(at),
      "UTC",
    ).cards;
    const keys = [cards[0].key],
      session = uid(),
      operation = uid();
    add("plan", {
      blocks: [
        {
          id: session,
          start: "2026-12-14T09:00:00.000Z",
          minutes: 10,
          state: "planned",
          keys,
          titles: [cards[0].title],
          settings,
        },
      ],
    });
    const planRevision = j.events.length;
    add("start-block", { key: session }, operation);
    rows.tutor = [
      changeSession(
        null,
        {
          action: "start",
          session,
          expected: 0,
          operation,
          planRevision,
          settings,
          keys,
        },
        cards,
        new Date(at),
      ),
    ];
    return { project, stage };
  }
  return { j, rows, add, update, key, mix };
}
