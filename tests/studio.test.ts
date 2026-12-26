import {receiptStages,receiptProfile,receiptIndex,receiptRoadmap,incidentPractice,investigations} from "../src/api/career/receiptBlueprint";
import {bootPilots} from "../src/api/boot/catalog";
import {journey} from "../src/api/learning/catalog";
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID as uid } from "node:crypto";
import { replay } from "../src/api/career/domain";
import { usage } from "../src/api/career/studioDomain";
import { lendingProfile, lendingStages } from "../src/api/career/blueprint";
import {
  studioBytes,
  studioChanges,
  resolveLink,
  newDocument,
  newSpec,
  newProfile,
} from "../src/api/career/studio";
import type { Journal } from "../src/api/career/contract";
import { makeBackup, decodeBackup, tables, type Rows } from "../src/api/backup";
import { recommend } from "../src/api/tutor/engine";
import { defaults } from "../src/api/tutor/contract";
import {
  formats,
  concerns,
  followUp,
  trace,
  pin,
  type Format,
} from "../src/api/career/papers";
import { outline, guides, suggest } from "../src/components/career/outlines";
import { markdown } from "../src/components/career/markdown";
import catalog from "../src/api/tutor/catalog";
import { labs } from "../src/api/engineering/contract";
import { propose } from "../src/api/career/routes";
import { mapView } from "../src/api/knowledge/map";
const at = "2026-12-14T08:00:00.000Z",
  now = new Date(at);
function fixture() {
  const project = uid(),
    seed = lendingStages(),
    stage = seed[0].id,
    other = seed[1].id;
  const journal: Journal = { _id: "career@1", events: [] };
  function append(data: Record<string, unknown>, action = "studio") {
    const e = {
      at,
      command: { action, expected: journal.events.length, data, id: uid() },
    };
    journal.events.push(e);
    return e.command.id;
  }
  append({ op: "create", project, value: lendingProfile(), seeds: seed });
  function send(op: string, data: Record<string, unknown> = {}) {
    const id = append({ project, stage, op, ...data });
    try {
      replay(journal);
    } catch (e) {
      journal.events.pop();
      throw e;
    }
    return id;
  }
  const studio = () => replay(journal).studios![project];
  const status = (status: string, note = "checked") =>
    send("status", { status, note });
  return { project, seed, stage, other, journal, append, send, studio, status };
}
const doc = {
  ...newDocument(),
  title: "Why a single owner",
  kind: "Architecture decision",
  body: "PRIVATE reasoning <script>never()</script>",
};
const rows = (j: Journal) =>
  ({
    ...Object.fromEntries(tables.map((t) => [t, []])),
    career: [j],
  }) as unknown as Rows;
test("existing Mission identity, private fields and standalone milestones survive Studio adoption", () => {
  const { append, journal } = fixture();
  const project = uid(),
    legacy = {
      Name: "Legacy",
      Visibility: "Confidential",
      Lessons: "Keep",
      Decision: "Original",
    };
  append(
    { kind: "project", key: project, archived: false, values: legacy },
    "item",
  );
  append(
    {
      kind: "milestone",
      key: uid(),
      archived: false,
      values: { Name: "General", Subject: "db", State: "Planned" },
    },
    "item",
  );
  append({
    op: "configure",
    project,
    value: { ...newProfile(), name: "Revised" },
    seeds: [],
  });
  const s = replay(journal);
  assert.deepEqual(s.items[1].values, {
    ...legacy,
    Name: "Revised",
    Objective: "",
    Technologies: "",
  });
  assert.equal(s.items[2].kind, "milestone");
  assert.deepEqual(s.studios![project].stages, []);
  append(
    { kind: "project", key: project, archived: true, values: legacy },
    "item",
  );
  append({ op: "add", project, stage: uid(), value: newSpec() });
  assert.throws(() => replay(journal), /active Mission/);
});
test("blueprint records no achievement, covers all lab links and preserves task identity", () => {
  const { studio, send, stage, other } = fixture(),
    s = studio();
  assert.equal(s.stages.length, 7);
  assert.deepEqual(
    new Set(s.stages.flatMap((m) => m.spec.labs)),
    new Set(labs),
  );
  assert.ok(
    s.stages.every(
      (m) =>
        m.status === "Planned" &&
        !m.artifacts.length &&
        m.spec.tasks.every((t) => !t.done),
    ),
  );
  assert.throws(() => send("move", { delta: 1 }), /prerequisites/);
  assert.throws(() => send("remove"), /dependent/);
  assert.throws(
    () => send("edit", { value: { ...s.stages[0].spec, depends: [other] } }),
    /Dependencies/,
  );
  const custom = uid();
  send("add", {
    stage: custom,
    value: {
      ...newSpec(),
      name: "Custom",
      criterion: "Fail closed",
      objective: "Deny unknown users",
    },
  });
  send("move", { stage: custom, delta: -1 });
  assert.equal(studio().stages.at(-2)?.id, custom);
  send("remove", { stage: custom });
  assert.ok(studio().stages.find((x) => x.id === custom)?.removed);
  assert.equal(studio().stages[0].id, stage);
});
test("refusal, completion and reopening retain criterion, reason and artifact snapshot", () => {
  const { studio, send, status } = fixture();
  status("In progress");
  assert.throws(() => status("Learner completed"));
  assert.throws(() => status("Self-review"), /remaining tasks/);
  const spec = studio().stages[0].spec;
  send("edit", {
    value: { ...spec, tasks: spec.tasks.map((t) => ({ ...t, done: true })) },
  });
  const version = send("artifact", { key: uid(), base: "", value: doc });
  status("Self-review");
  status("In progress", "refused missing test");
  status("Blocked", "waiting");
  status("In progress");
  status("Self-review");
  status("Learner completed");
  assert.throws(() => send("edit", { value: spec }), /Reopen/);
  status("In progress", "new requirement");
  const m = studio().stages[0];
  assert.equal(m.history[2].note, "refused missing test");
  assert.equal(m.history.at(-2)?.links[0].version, version);
  assert.equal(m.edits[0].value.tasks[0].done, false);
  assert.equal(m.spec.tasks[0].id, spec.tasks[0].id);
});
test("dependencies block premature review even with checked tasks", () => {
  const { send, other, studio } = fixture();
  send("edit", {
    stage: other,
    value: { ...studio().stages[1].spec, tasks: [] },
  });
  send("status", { stage: other, status: "In progress", note: "" });
  assert.throws(
    () =>
      send("status", { stage: other, status: "Self-review", note: "check" }),
    /prerequisites/,
  );
});
test("pinned references detect supersession and withdrawal without rewriting a decision", () => {
  const { send, stage, other, studio } = fixture(),
    key = uid();
  const version = send("artifact", { key, base: "", value: doc });
  const link = { stage, artifact: key, version };
  send("link", { stage: other, link });
  assert.equal(resolveLink(studio(), link).state, "Current");
  const base = send("artifact", {
    key,
    base: version,
    value: { ...doc, body: "New alternative" },
  });
  assert.equal(resolveLink(studio(), link).state, "Superseded");
  assert.equal(resolveLink(studio(), link).version?.value.body, doc.body);
  assert.throws(
    () => send("artifact", { key, base: version, value: doc }),
    /changed/,
  );
  send("withdraw", { key, base });
  assert.equal(resolveLink(studio(), link).state, "Removed");
  send("unlink", { stage: other, link });
  assert.equal(studio().stages[1].links.length, 0);
});
test("forged provenance, cross-stage IDs, credentials and unsupported skills are refused", () => {
  const { send, other, studio } = fixture(),
    key = uid();
  for (const value of [
    { ...doc, verified: true },
    { ...doc, visibility: "Certified" },
    { ...doc, ref: "https://user:token@example.invalid" },
    { ...doc, ref: "javascript:alert(1)" },
    { ...doc, body: "a".repeat(12001) },
  ])
    assert.throws(() => send("artifact", { key, base: "", value }));
  send("artifact", { key, base: "", value: doc });
  assert.throws(() =>
    send("artifact", { key, stage: other, base: "", value: doc }),
  );
  assert.throws(() =>
    send("edit", {
      value: { ...studio().stages[0].spec, skills: ["false:claim"] },
    }),
  );
});
test("private project text stays out of knowledge, general recommendations and planner history", () => {
  const { journal, send, stage } = fixture();
  send("artifact", { key: uid(), base: "", value: doc });
  const career = replay(journal);
  const input = {
    career,
    problems: [],
    theory: [],
    java: [],
    interviews: [],
    preferences: null,
  };
  assert.equal(
    mapView(input, [], now, "UTC", { id: "hld:requirements" })?.detail?.count,
    0,
  );
  assert.ok(
    !recommend(input, defaults, now).cards.some(
      (c) => c.destination.kind === "project",
    ),
  );
  for (const minutes of [5, 10, 15, 20, 45, 60]) {
    const { cards } = recommend(
      input,
      { ...defaults, minutes, context: "projects" },
      now,
    );
    assert.equal(cards.length, 1);
    assert.ok(cards[0].minutes <= Math.min(15, minutes));
    assert.ok(cards[0].key.endsWith(stage));
    assert.ok(!JSON.stringify(cards).includes("PRIVATE"));
  }
  career.availability.zone = "UTC";
  career.availability.rules = [
    { day: 1, kind: "Study", start: "09:00", end: "11:00" },
  ];
  const original = propose(career, input, now, 1, "office", 10, []).blocks[0];
  career.blocks.push(original);
  const before = structuredClone(career.blocks);
  const plan = propose(career, input, now, 1, "projects", 30, []);
  assert.equal(plan.blocks.length, 1);
  assert.ok(plan.blocks[0].keys[0].endsWith(stage));
  assert.ok(
    Date.parse(plan.blocks[0].start) >=
      Date.parse(original.start) + original.minutes * 60000,
  );
  assert.deepEqual(career.blocks, before);
});
test("v5 project feature and exact replay include literal content and immutable IDs", () => {
  const { send, journal } = fixture();
  send("artifact", { key: uid(), base: "", value: doc });
  const file = makeBackup(rows(journal), "memory");
  assert.ok(file.features?.includes("project-studio-v1"));
  assert.deepEqual(decodeBackup(file, "memory").career, [journal]);
  assert.throws(() => makeBackup(rows(journal), "memory", { version: 4 }));
});
test("Studio event and byte budgets reject first excess, leaving room for ordinary career work", () => {
  const { append, journal, project, stage } = fixture();
  for (let i = 1; i < studioChanges; i++)
    append({
      op: "status",
      stage,
      project,
      status: i % 2 ? "In progress" : "Blocked",
      note: "work",
    });
  replay(journal);
  append({ op: "status", stage, project, status: "Blocked", note: "waiting" });
  assert.throws(() => replay(journal), /Studio history/);
  journal.events.pop();
  const other = fixture(),
    key = uid();
  let base = "";
  for (;;) {
    const previous = base;
    const data = {
      op: "artifact",
      project: other.project,
      stage: other.stage,
      key,
      base,
      value: { ...doc, body: "x".repeat(12000) },
    };
    base = other.append(data);
    const over = usage(other.journal).bytes - studioBytes;
    if (over > 0) {
      assert.throws(() => replay(other.journal), /Studio history/);
      other.journal.events.pop();
      assert.ok(over < 12000);
      other.append({
        ...data,
        base: previous,
        value: { ...doc, body: "x".repeat(12000 - over) },
      });
      break;
    }
  }
  assert.equal(usage(other.journal).bytes, studioBytes);
  replay(other.journal);
  for (const candidate of [journal, other.journal]) {
    const backup = makeBackup(rows(candidate), "memory");
    assert.deepEqual(decodeBackup(backup, "memory").career, [candidate]);
  }
  console.log("Project growth", usage(journal), usage(other.journal));
  other.append(
    {
      kind: "project",
      key: uid(),
      archived: false,
      values: { Name: "Legacy", Visibility: "Private" },
    },
    "item",
  );
  replay(other.journal);
});

const port = process.env.DSA_TEST_MONGO_PORT;
test(
  "real Mongo journal rolls back a late collision, restores into another store and repeats exactly",
  { skip: !port },
  async () => {
    assert.match(port!, /^[1-9]\d{0,4}$/);
    const { default: mongoose } = await import("mongoose");
    const { planMongoRestore, mongoRows, inSnapshot } =
      await import("../src/api/backup");
    const { send, journal, status, studio, project, append } = fixture();
    status("In progress");
    const key = uid(),
      base = send("artifact", { key, base: "", value: doc });
    send("artifact", {
      key,
      base,
      value: {
        ...doc,
        body: "Second version",
        ref: "https://example.invalid/test",
      },
    });
    const m = studio().stages[0];
    const value = outline("decision");
    value.sections[0].body = "Review our alternatives.";
    value.sections[0].source = pin(m, m.artifacts[0]);
    const paper = uid();
    const first = append({
      op: "paper",
      project,
      key: paper,
      base: "",
      value: structuredClone(value),
    });
    value.sections[0].body = "Reconsidered after the change.";
    append({ op: "paper", project, key: paper, base: first, value });
    const goal = uid(),
      target = uid(),
      application = uid();
    const record = (
      kind: string,
      key: string,
      values: Record<string, string>,
    ) => append({ key, kind, archived: false, values }, "center");
    record("goal", goal, { Name: "Test goal", Role: "Developer" });
    record("company", target, { Company: "Example", Goal: goal });
    const resume = uid();
    const résumé = outline("resume");
    résumé.sections[0].body = "A learner-provided example";
    résumé.sections[0].source = pin(m, m.artifacts[0]);
    const version = append({
      op: "paper",
      project,
      key: resume,
      base: "",
      value: résumé,
    });
    record("application", application, {
      Company: "Example",
      Role: "Developer",
      Status: "Referral requested",
      Target: target,
      "Referral status": "Requested",
      "Request date": "2026-12-14",
      Project: project,
      Edition: resume,
      Version: version,
      Claims: "s0",
      Approval: "Reviewed",
    });
    record("application", application, {
      Status: "Interview scheduled",
      "Interview date": "2026-12-15",
    });
    record("feedback", uid(), {
      Round: "Design",
      "Round date": "2026-12-15",
      Application: application,
      "Focus skill": "db:transactions",
    });
    record("application", application, { Status: "Rejected" });
    record("application", uid(), {
      Company: "Example two",
      Role: "Developer",
      Status: "Offer received",
    });
    const input = rows(journal);
    input.notes = [0, 1].map((i) => ({
      _id: new mongoose.Types.ObjectId(),
      title: "Synthetic " + i,
      content: "collision",
    }));
    const uri = () =>
      "mongodb://127.0.0.1:" +
      port +
      "/studio_test_" +
      uid().replaceAll("-", "");
    const limit = 3800000;
    await mongoose.connect(uri());
    try {
      const preview = await planMongoRestore(input, limit);
      await planMongoRestore(input, limit, preview.token);
      const file = makeBackup(
        await inSnapshot((s) => mongoRows(s, limit)),
        "mongo",
      );
      await mongoose.disconnect();
      await mongoose.connect(uri());
      const incoming = decodeBackup(file, "mongo"),
        target = mongoose.connection.db!;
      const plan = await planMongoRestore(incoming, limit);
      await target
        .collection("generalnotes")
        .createIndex({ content: 1 }, { unique: true });
      await assert.rejects(planMongoRestore(incoming, limit, plan.token), {
        code: 11000,
      });
      for (const records of Object.values(
        await inSnapshot((s) => mongoRows(s, limit)),
      ))
        assert.equal(records.length, 0);
      await target.collection("generalnotes").dropIndex("content_1");
      await planMongoRestore(incoming, limit, plan.token);
      const actual = makeBackup(
        await inSnapshot((s) => mongoRows(s, limit)),
        "mongo",
      );
      assert.deepEqual(actual.records, file.records);
      const repeat = await planMongoRestore(incoming, limit);
      assert.equal(
        (await planMongoRestore(incoming, limit, repeat.token)).report.added,
        0,
      );
    } finally {
      await mongoose.disconnect();
    }
  },
);
test("direct planning quotes the requested milestone instead of a different suggested task", () => {
  const { journal, project, other } = fixture();
  const s = replay(journal);
  s.availability.zone = "UTC";
  s.availability.rules = [
    { day: 1, kind: "Study", start: "09:00", end: "11:00" },
  ];
  const input = {
    career: s,
    problems: [],
    theory: [],
    java: [],
    interviews: [],
    preferences: null,
  };
  const task = "project/" + project + "/" + other;
  const plan = propose(s, input, now, 1, "projects", 30, [], "", false, task);
  assert.equal(plan.blocks.length, 1);
  assert.equal(plan.blocks[0].minutes, 15);
  assert.deepEqual(plan.blocks[0].keys, [task]);
  assert.deepEqual(
    propose(s, input, now, 1, "projects", 30, [], "", false, "project/missing")
      .blocks,
    [],
  );
});
function publication(kind: Format = "resume") {
  const f = fixture(),
    key = uid(),
    artifact = uid(),
    value = outline(kind);
  const base = f.send("artifact", { key: artifact, base: "", value: doc });
  const m = f.studio().stages[0];
  const part = value.sections[0];
  part.body = "Compared ownership checks.";
  part.basis = "Learner declaration";
  part.source = pin(m, m.artifacts[0]);
  function write(version = "", payload = value) {
    const id = f.append({
      op: "paper",
      key,
      project: f.project,
      base: version,
      value: structuredClone(payload),
    });
    try {
      f.studio();
    } catch (e) {
      f.journal.events.pop();
      throw e;
    }
    return id;
  }
  return { ...f, key, artifact, value, part, base, write };
}

test("11 document outlines teach existing objectives and start without accomplishments", () => {
  const keys = Object.keys(formats) as Format[];
  assert.equal(keys.length, 11);
  assert.equal(new Set(keys.map((k) => formats[k][1])).size, keys.length);
  for (const kind of keys) {
    const x = outline(kind);
    assert.ok(
      x.sections.every((s) => !s.body && !s.source && s.basis === "Unverified"),
    );
    assert.ok(
      guides[kind].skills.every((id) => catalog.some((c) => c.id === id)),
    );
    assert.match(formats[kind][1], /^[a-z-]+\.md$/i);
  }
  const readme = outline("readme");
  assert.equal(readme.sections.length, 17);
  readme.sections[0].body = "Keep this statement";
  const result = suggest(readme, {
    ...lendingProfile(),
    repo: "https://private.invalid",
  });
  assert.equal(result.sections[0].body, "Keep this statement");
  assert.ok(
    result.sections
      .slice(1)
      .filter((s) => s.body)
      .every((s) => s.basis === "Proposed"),
  );
  assert.doesNotMatch(JSON.stringify(result), /private.invalid/);
});
test("presentation versions retain the decision ID and reject races, type swaps and writes after retirement", () => {
  const f = publication();
  const first = f.write();
  f.part.body = "An amended explanation";
  assert.throws(() => f.write(), /changed/);
  assert.throws(() => f.write(first, { ...f.value, kind: "api" }));
  const second = f.write(first);
  const d = f.studio().papers![0];
  assert.equal(d.versions.length, 2);
  assert.notEqual(d.versions[0].value.sections[0].body, f.part.body);
  assert.equal(d.versions[0].value.sections[0].source?.version, f.base);
  f.append({
    op: "retire-paper",
    project: f.project,
    key: f.key,
    base: second,
  });
  assert.equal(f.studio().papers![0].removed, at);
  assert.throws(() => f.write(second));
});
test("only real same-project source versions and known learner bases can be saved", () => {
  const f = publication();
  const source = f.part.source!;
  for (const invalid of [
    { stage: f.other },
    { edit: uid() },
    { changes: 1 },
    { version: uid() },
    { artifact: uid() },
  ]) {
    f.part.source = { ...source, ...invalid };
    assert.throws(() => f.write());
  }
  f.part.source = source;
  for (const invalid of [
    { basis: "Provider verified" },
    { basis: "Independent assessment" },
    { verified: true },
    { body: "x".repeat(12001) },
  ]) {
    assert.throws(() =>
      f.write("", {
        ...f.value,
        sections: [{ ...f.part, ...invalid } as typeof f.part],
      }),
    );
  }
  assert.throws(() => f.write("", { ...f.value, sections: [f.part, f.part] }));
  f.write();
});
test("citation edits and withdrawal keep the original reasoning readable and block stale downloads", () => {
  const f = publication("decision");
  f.write();
  assert.match(followUp(f.studio(), f.part), /Which rejected alternative/);
  const base = f.send("artifact", {
    key: f.artifact,
    base: f.base,
    value: { ...doc, body: "alternative" },
  });
  assert.match(trace(f.studio(), f.part.source!).reason, /superseded/);
  assert.throws(() => markdown(f.studio(), f.value, ["s0"], []), /changed/);
  f.send("withdraw", { key: f.artifact, base });
  const ref = trace(f.studio(), f.part.source!);
  assert.match(ref.reason, /withdrawn/);
  assert.equal(ref.version?.value.body, doc.body);
  assert.throws(() => markdown(f.studio(), f.value, ["s0"], []));
});
test("reopened milestones require source review and never change previously saved claims", () => {
  const f = publication();
  f.send("edit", { value: { ...f.studio().stages[0].spec, tasks: [] } });
  assert.match(trace(f.studio(), f.part.source!).reason, /definition changed/);
  f.status("In progress");
  f.status("Self-review");
  f.status("Learner completed");
  const m = f.studio().stages[0];
  f.part.source = pin(m, m.artifacts[0]);
  f.write();
  f.status("In progress", "revisit ownership");
  assert.match(concerns(f.studio(), f.part, "resume").join(), /reopened/);
  assert.equal(
    f.studio().papers![0].versions[0].value.sections[0].body,
    f.part.body,
  );
});
test("warnings distinguish a test plan from a measurement, flag planned work, deployment and missing implementation", () => {
  const f = publication("api");
  f.send("artifact", {
    key: uid(),
    base: "",
    value: { ...doc, kind: "Test plan" },
  });
  const m = f.studio().stages[0];
  f.part.source = pin(m, m.artifacts[1]);
  f.part.body = "Deployed and reduced latency by 80%";
  const result = concerns(f.studio(), f.part, "api").join();
  for (const expected of [
    /test plan/i,
    /measurement/,
    /planned/,
    /deployment/,
    /implementation artifact/,
  ])
    assert.match(result, expected);
});
test("Markdown projects approved text only, protects status, fences and relative links, and never serializes private records", () => {
  const f = publication("readme");
  f.value.title = "Owner notes";
  f.part.body =
    "Alias sample\n\n```text\nclient → service\n```\n[guide](setup.md)";
  f.value.sections[1].body = "omitted";
  assert.throws(() => markdown(f.studio(), f.value, [], []));
  const out = markdown(
    f.studio(),
    f.value,
    ["s0"],
    ["sample", "Work in progress"],
  );
  assert.equal(out.file, "README.md");
  assert.equal(
    out.output,
    "# Owner notes\n\n> Work in progress\n\n## Overview\n\n*Learner declaration*\n\nAlias [redacted]\n\n```text\nclient → service\n```\n[guide](setup.md)\n",
  );
  assert.doesNotMatch(out.output, /omitted|PRIVATE|script|receipt/);
  assert.match(f.part.body, /sample/);
});
test("local export rejects environment values, private links, active content, tokens, email and unsafe headings", () => {
  const f = publication();
  for (const bad of [
    "DATABASE_URL=dummy",
    "Bearer fakeValue",
    "password: fake",
    "a@example.invalid",
    "[name](javascript:alert(1))",
    "<script>alert(1)</script>",
    "![](https://example.invalid/image)",
    "https://example.invalid/path?id=1",
    "https://user:password@example.invalid",
    "https://127.0.0.1/",
    "~~~mermaid\ngraph LR\n~~~",
  ]) {
    f.part.body = bad;
    assert.throws(() => markdown(f.studio(), f.value, ["s0"], []), bad);
  }
  f.part.body = "hello";
  f.value.title = "<script>";
  assert.throws(() => markdown(f.studio(), f.value, ["s0"], []));
});
test("v5 paper marker and repeated exact boundary versions protect prior readers", () => {
  const f = publication("readme");
  const prior = makeBackup(rows(f.journal), "memory");
  assert.ok(!prior.features?.includes("project-documents-v1"));
  let base = "";
  for (const s of f.value.sections.slice(0, 3)) s.body = "x".repeat(12000);
  for (let i = 0; i < 29; i++) base = f.write(base);
  assert.ok(usage(f.journal).bytes > 1000000);
  const backup = makeBackup(rows(f.journal), "memory");
  assert.ok(backup.features?.includes("project-documents-v1"));
  assert.deepEqual(decodeBackup(backup, "memory").career, [f.journal]);
  assert.throws(() =>
    decodeBackup(
      {
        ...backup,
        features: backup.features!.filter((f) => f !== "project-documents-v1"),
      },
      "memory",
    ),
  );
  assert.throws(() => makeBackup(rows(f.journal), "memory", { version: 4 }));
  assert.throws(() => {
    for (let i = 0; i < 5; i++) base = f.write(base);
  }, /Studio history/);
});
test("project preparation stays opt-in, ungraded and bounded in both Planner and Tutor", () => {
  const f = publication();
  f.part.body = "PRIVATE-CLAIM";
  f.write();
  const career = replay(f.journal);
  const input = {
    career,
    problems: [],
    theory: [],
    java: [],
    interviews: [],
    preferences: null,
  };
  assert.equal(
    mapView(input, [], now, "UTC", { id: "hld:requirements" })?.detail?.count,
    0,
  );
  assert.doesNotMatch(
    JSON.stringify(recommend(input, defaults, now)),
    /PRIVATE-CLAIM/,
  );
  const card = recommend(
    input,
    { ...defaults, context: "projects", minutes: 5 },
    now,
  ).cards[0];
  assert.match(card.objective, /Rehearse/);
  assert.equal(card.minutes, 5);
  assert.doesNotMatch(JSON.stringify(card), /PRIVATE-CLAIM/);
  career.availability.zone = "UTC";
  career.availability.rules = [
    { day: 1, kind: "Study", start: "09:00", end: "11:00" },
  ];
  const block = propose(career, input, now, 1, "projects", 10, []).blocks[0];
  assert.deepEqual(block.keys, [card.key]);
  assert.doesNotMatch(JSON.stringify(block), /PRIVATE-CLAIM/);
  assert.deepEqual(career.blocks, []);
});

test("Receipt dependencies, incident links and original milestone identities survive backup",()=>{
  const {append,journal}=fixture(),project=uid(),seeds=receiptStages();
  append({op:"create",project,value:receiptProfile(),seeds});
  const stages=replay(journal).studios![project].stages;
  assert.equal(stages.length,13);
  stages.forEach((m,i)=>{
    assert.equal(receiptIndex(m),i);
    assert.deepEqual(m.spec.depends,i?[stages[i-1].id]:[]);
    assert.equal(m.status,"Planned");
  });
  assert.equal(investigations.length,incidentPractice.length);
  for(const [id,...guidance] of incidentPractice){
    assert.ok(bootPilots.some(([contract])=>contract===id),id);
    assert.ok(guidance.every(text=>text.trim().length>0));
  }
  for(const path of [...receiptRoadmap.map(r=>r[6]+"/"+r[7]),...investigations.map(r=>r[2])]){
    const [topic,step]=path.split("/");
    assert.ok(journey.topics.get(topic)?.steps.some(s=>s.id===step),path);
  }
  assert.deepEqual(decodeBackup(makeBackup(rows(journal),"mongo"),"mongo").career,[journal]);
});
