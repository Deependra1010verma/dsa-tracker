import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID as uid } from "node:crypto";
import { replay } from "../src/api/career/domain";
import {
  historyOf,
  weekly,
  changes,
  edition,
  workItems,
} from "../src/api/career/center";
import { careerSkills } from "../src/api/career/insights";
import { propose } from "../src/api/career/routes";
import { recommend } from "../src/api/tutor/engine";
import { defaults } from "../src/api/tutor/contract";
import { newProfile, newSpec, newDocument } from "../src/api/career/studio";
import { makeBackup, decodeBackup, tables, type Rows } from "../src/api/backup";
import type { Journal, Values } from "../src/api/career/contract";
const now = new Date("2026-12-15T07:00:00Z"),
  today = "2026-12-15",
  tomorrow = "2026-12-16";
const evidence = {
  problems: [],
  theory: [],
  java: [],
  interviews: [],
  preferences: null,
};
const app = {
  Company: "PRIVATE-ORG",
  Role: "Engineer",
  Status: "Applied",
  "Applied date": "2026-12-13",
};
function fixture() {
  const j: Journal = { _id: "career@1", events: [] };
  const state = () => replay(j);
  function send(action: string, data: Record<string, unknown>) {
    const id = uid();
    j.events.push({
      command: { action, id, data, expected: j.events.length },
      at: now.toISOString(),
    });
    try {
      state();
    } catch (e) {
      j.events.pop();
      throw e;
    }
    return id;
  }
  function put(
    kind: string,
    values: Values,
    key: string = uid(),
    archived = false,
  ) {
    send("center", { kind, key, values, archived });
    return key;
  }
  function rows() {
    return {
      ...Object.fromEntries(tables.map((t) => [t, []])),
      career: [j],
    } as unknown as Rows;
  }
  return { j, put, state, send, rows };
}
test("historical item IDs, sparse values and original dates survive correction, closure and reopening", () => {
  const f = fixture(),
    key = uid();
  f.send("item", { kind: "application", key, archived: false, values: app });
  const before = structuredClone(f.j.events);
  f.put(
    "application",
    {
      Status: "Referral requested",
      "Contact reference": "PRIVATE",
      "Request date": today,
    },
    key,
  );
  f.put("application", { Status: "Rejected", Outcome: "Declined" }, key);
  f.put("application", { Status: "Preparing", Outcome: "" }, key);
  f.put("application", {}, key, true);
  f.put("application", {}, key);
  assert.deepEqual(f.j.events.slice(0, 1), before);
  const i = f.state().items[0];
  assert.equal(i.id, key);
  assert.equal(i.values["Applied date"], app["Applied date"]);
  assert.equal(i.history.length, 6);
  assert.equal(historyOf(f.j)[key][2].values.Outcome, "Declined");
  assert.deepEqual(changes(i.values, { ...i.values, Outcome: "Updated" }), {
    Outcome: "Updated",
  });
  assert.throws(() =>
    f.send("item", { kind: "application", key, values: app, archived: false }),
  );
});
test("parallel target roles link to explicit company research without automatic verification", () => {
  const f = fixture();
  const goals = ["Java", "Full stack"].map((Role) =>
    f.put("goal", { Name: Role, Role, Priority: "db" }),
  );
  const target = {
    Company: "Fictional",
    Goal: goals[0],
    Verification: "Checked by learner",
    "Source type": "Employer posting",
  };
  assert.throws(() => f.put("company", target), /source type/);
  const id = f.put("company", {
    ...target,
    "Source date": today,
    "Job URL": "https://example.invalid/job",
  });
  f.put("application", { ...app, Target: id, Goal: goals[0] });
  assert.equal(f.state().items.length, 4);
  for (const values of [
    { Goal: uid() },
    { "Job URL": "https://token:pass@example.invalid" },
    { Verification: "Verified by provider" },
    { "Focus skill": "fake:score" },
    { "Request date": "2026-02-30" },
  ])
    assert.throws(() => f.put("application", { ...app, ...values }));
});
test("learner feedback and rejection do not grant or revoke an independent Knowledge check", () => {
  const f = fixture(),
    Application = f.put("application", { ...app, Status: "Rejected" });
  f.put("feedback", {
    Application,
    Round: "DB",
    "Round date": today,
    "Focus skill": "db:constraints",
    "My interpretation": "unsure",
    "Interviewer feedback": "PRIVATE",
  });
  const row = careerSkills({ ...evidence, career: f.state() }, now).find(
    (c) => c.id === "db:constraints",
  )!;
  assert.equal(row.state, "Not independently assessed");
  assert.equal(row.concern, undefined);
  assert.doesNotMatch(JSON.stringify(row), /PRIVATE|unsure/);
  assert.throws(() =>
    f.put("feedback", {
      Round: "Invented",
      Application: uid(),
      "Round date": today,
    }),
  );
});
test("weekly review uses non-archived records once and excludes settled follow-ups", () => {
  const f = fixture();
  const target = f.put("application", { ...app, "Follow-up date": today });
  for (const Status of ["Rejected", "Offer received", "Closed", "Withdrawn"])
    f.put("application", { ...app, Status, "Follow-up date": today });
  f.put("application", app, uid(), true);
  for (const date of [today, "2026-12-08", "2026-12-09"])
    f.put("feedback", {
      Application: target,
      "Round date": date,
      Round: "System design",
    });
  const r = weekly(f.state().items, today);
  assert.equal(r.apps.length, 5);
  assert.equal(
    r.counts.reduce((n, row) => n + row.n, 0),
    5,
  );
  assert.equal(r.dates.length, 1);
  assert.equal(r.rounds.length, 3);
  assert.equal(r.weekRounds.length, 2);
  assert.equal(weekly([], today).counts.length, 0);
});
test("five-minute interview priority reflects an explicit role focus without disclosing private data", () => {
  const f = fixture(),
    Target = f.put("company", {
      Company: "PRIVATE-ORG",
      "Focus skill": "spring:transactions",
    });
  const key = f.put("application", {
    ...app,
    Target,
    Status: "Interview scheduled",
    "Interview date": tomorrow,
    Notes: "PRIVATE-PROSE",
    "Contact reference": "PRIVATE-MAIL",
  });
  const plan = () =>
    recommend(
      { ...evidence, career: f.state() },
      { ...defaults, minutes: 5 },
      now,
      "UTC",
    );
  const p = plan();
  assert.equal(p.guidance.deadline?.days, 1);
  assert.equal(p.cards[0].key, "question/spring:transactions");
  assert.equal(p.cards[0].minutes, 5);
  assert.equal(new Set(p.cards.map((c) => c.target)).size, p.cards.length);
  assert.doesNotMatch(JSON.stringify(p), /PRIVATE-/);
  for (const Status of [
    "Interview completed",
    "Offer received",
    "Rejected",
    "Closed",
    "Withdrawn",
  ]) {
    f.put("application", { Status }, key);
    assert.equal(plan().guidance.deadline, undefined);
  }
  f.put("application", { Status: "Interview scheduled" }, key, true);
  assert.equal(plan().guidance.deadline, undefined);
});
test("coding, behavioral, design and project interview formats retain short rehearsals", () => {
  for (const [Format, expected] of [
    ["Coding", "dsa-rehearsal"],
    ["System design", "question/hld:"],
    ["Project", "question/project:ownership"],
    ["Behavioral", "question/behavior:"],
  ]) {
    const f = fixture();
    f.put("application", {
      ...app,
      Format,
      "Interview date": today,
      Status: "Interview scheduled",
    });
    const first = recommend(
      { ...evidence, career: f.state() },
      { ...defaults, minutes: 5 },
      now,
      "UTC",
    ).cards[0];
    assert.ok(first.key.startsWith(expected), Format + " " + first.key);
    assert.equal(first.minutes, 5);
  }
});
test("referral and application actions respect booked minutes and never carry personal text", () => {
  const f = fixture(),
    id = f.put("application", {
      ...app,
      "Referral status": "Requested",
      "Contact reference": "PRIVATE",
    });
  const s = f.state();
  // This fixture starts at 07:00 UTC, two hours before its first study window.
  s.availability.zone = "UTC";
  s.availability.rules = [
    { day: 2, kind: "Study", start: "09:00", end: "11:00" },
  ];
  const input = { ...evidence, career: s };
  const first = propose(s, input, now, 1, "office", 10, []).blocks[0];
  s.blocks.push(first);
  const frozen = structuredClone(s.blocks);
  const key = "career/" + id + "/referral";
  const plan = (n: number) =>
    propose(s, input, now, 1, "career", n, [], "", false, key).blocks;
  assert.equal(plan(10).length, 0);
  const block = plan(15)[0];
  assert.equal(block.minutes, 5);
  assert.deepEqual(block.keys, [key]);
  assert.doesNotMatch(JSON.stringify(block), /PRIVATE/);
  assert.deepEqual(s.blocks, frozen);
  s.blocks.push(block);
  assert.equal(plan(30).length, 0);
  f.put("application", { Status: "Closed" }, id);
  assert.equal(workItems(f.state().items).length, 0);
});
test("résumé references require project, approved section and exact version and retain the original choice", () => {
  const f = fixture(),
    Project = uid(),
    Edition = uid();
  f.send("studio", {
    project: Project,
    op: "create",
    value: { ...newProfile(), name: "Sample" },
    seeds: [],
  });
  const value = {
    kind: "resume",
    title: "Draft",
    sections: [
      {
        id: "s0",
        heading: "Contribution",
        body: "A synthetic claim",
        source: null,
        basis: "Learner declaration",
      },
    ],
  };
  const Version = f.send("studio", {
    project: Project,
    op: "paper",
    key: Edition,
    base: "",
    value,
  });
  const link = {
    ...app,
    Project,
    Edition,
    Version,
    Claims: "s0",
    Approval: "Reviewed",
  };
  for (const patch of [
    { Version: uid() },
    { Claims: "s1" },
    { Claims: "s0,s0" },
    { Approval: "" },
    { Project: uid() },
  ])
    assert.throws(() => f.put("application", { ...link, ...patch }));
  const key = f.put("application", link);
  assert.throws(
    () => f.put("application", { Role: "Another role" }, key),
    /Review the selected/,
  );
  const renewed = changes(link, { ...link, Role: "Another role" });
  assert.equal(renewed.Approval, "Reviewed");
  f.put("application", renewed, key);
  f.send("studio", {
    project: Project,
    op: "paper",
    key: Edition,
    base: Version,
    value: { ...value, title: "Changed" },
  });
  assert.match(edition(f.state(), link).reason, /newer/);
  f.put("application", { Status: "Rejected" }, key);
  assert.equal(
    f.state().items.find((x) => x.id === key)?.values.Version,
    Version,
  );
  f.put(
    "application",
    { Edition: "", Version: "", Approval: "", Claims: "" },
    key,
  );
  assert.equal(historyOf(f.j)[key][0].values.Version, Version);
});
test("achievements preserve learner provenance and require an actual current artifact for support", () => {
  const f = fixture(),
    Project = uid(),
    stage = uid(),
    Artifact = uid();
  const row = {
    Name: "Review",
    Provenance: "Supporting artifact",
    Project,
    Artifact,
  };
  assert.throws(() =>
    f.put("achievement", { Name: "Role", Provenance: "Verified by provider" }),
  );
  assert.throws(() =>
    f.put("achievement", { Name: "Role", Provenance: "Public reference" }),
  );
  f.send("studio", {
    project: Project,
    op: "create",
    value: { ...newProfile(), name: "Fixture" },
    seeds: [
      {
        id: stage,
        spec: {
          ...newSpec(),
          name: "Review",
          objective: "Document",
          criterion: "Compare",
        },
      },
    ],
  });
  assert.throws(() => f.put("achievement", row));
  const version = f.send("studio", {
    project: Project,
    stage,
    op: "artifact",
    key: Artifact,
    base: "",
    value: { ...newDocument(), title: "Decision", body: "Synthetic" },
  });
  f.put("achievement", { ...row, "Artifact version": version });
  assert.equal(f.state().items[1].values.Provenance, "Supporting artifact");
});
test("v5 marker is required and the same journal restores without changing dates or IDs", () => {
  const f = fixture();
  const key = f.put("application", app);
  f.put("application", { Status: "Screening" }, key);
  const b = makeBackup(f.rows(), "memory");
  assert.ok(b.features!.includes("career-center-v1"));
  assert.deepEqual(decodeBackup(b, "memory").career, [f.j]);
  assert.throws(() =>
    decodeBackup(
      { ...b, features: b.features!.filter((x) => x !== "career-center-v1") },
      "memory",
    ),
  );
  assert.throws(() => makeBackup(f.rows(), "memory", { version: 4 }));
});
test("a recent uncertain answer points to its reviewed connection without leaking the answer", () => {
  const career = fixture().state(),
    at = "2026-12-14T07:00:00Z",
    key = "spring:transactions";
  career.rounds.push({
    id: uid(),
    start: at,
    end: "",
    finished: now.toISOString(),
    ids: [key],
    config: {},
    project: "",
    drafts: {},
    answers: {
      [key]: {
        confidence: "Uncertain",
        at,
        text: "PRIVATE-ANSWER",
        assisted: false,
        exposed: false,
      },
    },
    hints: [],
    prior: [],
    reveals: [],
    reviews: {},
    followups: {},
    sections: [],
  });
  const skill = careerSkills({ ...evidence, career }, now).find(
    (x) => x.id === key,
  )!;
  assert.equal(skill.concern, "Uncertain");
  assert.equal(skill.remediation?.target, "db:isolation");
  assert.match(skill.remediation!.reason, /uncertain/);
  assert.doesNotMatch(JSON.stringify(skill), /PRIVATE-ANSWER/);
});
test("a selected project trade-off gets a specific short prompt, and new profile templates require a marked backup", () => {
  const f = fixture();
  f.send("item", {
    kind: "profile",
    key: uid(),
    archived: false,
    values: { "Role template": "Spring Boot Developer" },
  });
  assert.ok(
    makeBackup(f.rows(), "memory").features?.includes("career-center-v1"),
  );
  f.put("application", {
    ...app,
    Format: "Project",
    "Focus skill": "project:tradeoff",
    "Interview date": tomorrow,
  });
  const card = recommend(
    { ...evidence, career: f.state() },
    { ...defaults, minutes: 5 },
    now,
    "UTC",
  ).cards[0];
  assert.equal(card.key, "question/project:tradeoff");
  assert.match(card.reason, /trade-off/);
  assert.equal(card.minutes, 5);
});
