import { engage } from "./engagement.js";
import { validPreferenceVersion as uuid } from "../studyPreferences.js";
import { object } from "../tutor/contract.js";
import curriculum from "../tutor/catalog.js";
import { labs } from "../engineering/contract.js";
import {
  emptyStudio,
  newSpec,
  newProfile,
  newDocument,
  resolveLink,
  transitions,
  kinds,
  type Studio,
  type Spec,
  type Profile,
  type Status,
  type DocumentValue,
  type Link,
  type Milestone,
} from "./studio.js";
import { bases, formats, trace, type PaperValue } from "./papers.js";
import type { State, Event, Journal } from "./contract.js";

const skills = new Set<string>(curriculum.map((c) => c.id));
function ensure(ok: unknown, message = "Invalid project change."): asserts ok {
  if (!ok) throw Error(message);
}
function shape(x: unknown, keys: string): x is Record<string, unknown> {
  const names = keys.split(" ");
  return (
    object(x) &&
    Object.keys(x).length === names.length &&
    names.every((k) => Object.hasOwn(x, k))
  );
}
const text = (x: unknown, max = 2400): x is string =>
  typeof x === "string" && !x.includes("\0") && x.length <= max;
function cleanUrl(x: string) {
  if (!/^https:\/\/[^\s]+$/i.test(x)) return false;
  try {
    const u = new URL(x);
    return !!u.hostname && !u.username && !u.password && !u.search && !u.hash;
  } catch {
    return false;
  }
}
function fields(v: unknown, template: object) {
  ensure(shape(v, Object.keys(template).join(" ")));
  for (const [k, val] of Object.entries(template)) {
    if (Array.isArray(val)) ensure(Array.isArray(v[k]) && v[k].length <= 40);
    else
      ensure(
        text(
          v[k],
          k === "body" ? 12000 : k === "title" || k === "name" ? 120 : 2400,
        ),
        "Check text limits and remove invalid characters.",
      );
  }
}
function validSkills(ids: string[]) {
  ensure(
    ids.every((k) => skills.has(k)) && new Set(ids).size === ids.length,
    "Choose distinct curriculum skills.",
  );
}
function profile(x: unknown): asserts x is Profile {
  fields(x, newProfile());
  const p = x as Profile;
  ensure(p.name.trim(), "Give the project a name.");
  ensure(
    !p.repo || cleanUrl(p.repo),
    "Use an HTTPS repository URL without credentials, query or fragment.",
  );
  validSkills(p.skills);
}
function validateSpec(x: unknown, p: Studio, index: number): asserts x is Spec {
  fields(x, newSpec());
  const s = x as Spec;
  ensure(
    s.name.trim() && s.objective.trim() && s.criterion.trim(),
    "Provide a milestone name, an objective and an observable acceptance criterion.",
  );
  validSkills(s.skills);
  ensure(
    s.labs.every((l) => labs.includes(l)) &&
      new Set(s.labs).size === s.labs.length,
  );
  ensure(
    s.depends.every((id) =>
      p.stages.slice(0, index).some((m) => m.id === id && !m.removed),
    ) && new Set(s.depends).size === s.depends.length,
    "Dependencies must be active earlier milestones.",
  );
  const used = new Set(
    p.stages.flatMap((m, i) =>
      i === index ? [] : m.edits.flatMap((e) => e.value.tasks.map((t) => t.id)),
    ),
  );
  for (const task of s.tasks) {
    ensure(
      shape(task, "id title done") &&
        uuid(task.id) &&
        !used.has(task.id) &&
        text(task.title, 240) &&
        task.title.trim() &&
        typeof task.done === "boolean",
      "Tasks need distinct IDs and nonempty descriptions.",
    );
    used.add(task.id);
  }
}
function artifact(x: unknown): asserts x is DocumentValue {
  fields(x, newDocument());
  const v = x as DocumentValue;
  ensure(
    Object.hasOwn(kinds, v.kind) &&
      v.title.trim() &&
      (v.body.trim() || v.ref.trim()),
    "Supply a title and either content or a reference.",
  );
  ensure(v.visibility === "Private" || v.visibility === "Public reference");
  if (v.visibility === "Public reference" || /[:/?#@\\]/.test(v.ref))
    ensure(
      cleanUrl(v.ref),
      "Use a plain HTTPS URL without credentials, query or fragment, or a private commit ID or file name.",
    );
}
function validatePaper(value: unknown, studio: Studio) {
  ensure(shape(value, "kind title sections"));
  const x = value as PaperValue;
  const heading = (v: unknown) =>
    text(v, 120) && !!v.trim() && !/[\r\n]/.test(v);
  ensure(
    typeof x.kind === "string" &&
      Object.hasOwn(formats, x.kind) &&
      heading(x.title),
    "Choose a format and document title.",
  );
  ensure(
    Array.isArray(x.sections) &&
      x.sections.length > 0 &&
      x.sections.length <= 30,
    "Use 1 to 30 sections.",
  );
  const ids = new Set<string>();
  for (const part of x.sections) {
    ensure(
      shape(part, "id heading body basis source") &&
        typeof part.id === "string" &&
        (/^(?:s[0-9]{1,2})$/.test(part.id) || uuid(part.id)) &&
        !ids.has(part.id),
    );
    ids.add(part.id);
    ensure(
      heading(part.heading) &&
        text(part.body, 12000) &&
        bases.includes(part.basis),
      "Check each heading, claim label and section length.",
    );
    const s = part.source;
    if (s === null) continue;
    ensure(
      shape(s, "stage edit changes artifact version") &&
        uuid(s.stage) &&
        uuid(s.edit) &&
        Number.isSafeInteger(s.changes) &&
        s.changes >= 0 &&
        ((s.artifact === "" && s.version === "") ||
          (uuid(s.artifact) && uuid(s.version))),
    );
    const ref = trace(studio, s);
    ensure(
      ref.stage &&
        ref.spec &&
        s.changes <= ref.stage.history.length &&
        (!s.artifact || ref.version),
      "Unknown source for this project.",
    );
  }
  ensure(
    x.sections.some((s) => s.body.trim()) &&
      x.sections.reduce((sum, s) => sum + s.body.length, 0) <= 36000,
    "Write at least one section and use at most 36,000 characters in total.",
  );
}
export function usage(j: Journal) {
  const rows = j.events.filter((e) => e.command.action === "studio");
  return {
    changes: rows.length,
    bytes: rows.reduce(
      (n, e) => n + Buffer.byteLength(JSON.stringify(e)) + 1,
      0,
    ),
  };
}
export function applyStudio(s: State, e: Event) {
  const { id, data: d } = e.command,
    at = e.at;
  const { op, project, stage } = d;
  if(op==="engage")return engage(s,e);
  ensure(uuid(project));
  const item = s.items.find((i) => i.id === project);
  const studio = ((s.studios ??= {})[project] ??= emptyStudio());
  const list = studio.stages;
  function add(key: unknown, spec: unknown) {
    ensure(
      uuid(key) && !list.some((m) => m.id === key) && list.length < 60,
      "Choose a new milestone ID. Each project supports 60 milestone identities.",
    );
    validateSpec(spec, studio, list.length);
    list.push({
      id: key,
      status: "Planned",
      spec,
      edits: [{ id, at, value: spec }],
      artifacts: [],
      history: [],
      links: [],
    });
  }
  if (op === "create" || op === "configure") {
    ensure(
      shape(d, "op project value seeds") &&
        Array.isArray(d.seeds) &&
        d.seeds.length <= 13,
    );
    ensure(
      op === "create"
        ? !item
        : item?.kind === "project" && !item.archived && !d.seeds.length,
      "Project is unavailable or already exists.",
    );
    profile(d.value);
    const f = d.value;
    const values = {
      Visibility: "Private",
      ...item?.values,
      Name: f.name,
      Objective: f.objective,
      Technologies: f.stack,
    };
    if (item) {
      item.history.push({ at, changes: ["Project scope"] });
      item.values = values;
      item.updated = at;
    } else
      s.items.push({
        kind: "project",
        id: project,
        values,
        archived: false,
        updated: at,
        history: [{ at, changes: ["Created in Project Studio"] }],
      });
    studio.profiles.push({ id, at, value: f });
    for (const seed of d.seeds) {
      ensure(shape(seed, "id spec"));
      add(seed.id, seed.spec);
    }
    return;
  }
  if (op === "paper" || op === "retire-paper") {
    ensure(
      item?.kind === "project" && !item.archived && uuid(d.key),
      "Choose an active Mission project.",
    );
    const papers = (studio.papers ??= []);
    const old = papers.find((x) => x.id === d.key);
    ensure(
      !old?.removed && d.base === (old?.versions.at(-1)?.id ?? ""),
      "Document changed. Compare the saved version.",
    );
    if (op === "retire-paper") {
      ensure(old && shape(d, "op project key base"));
      old.removed = at;
      return;
    }
    ensure(shape(d, "op project key base value"));
    validatePaper(d.value, studio);
    const value = d.value as PaperValue;
    ensure(!old || old.versions[0].value.kind === value.kind);
    const version = { id, at, value };
    if (old) old.versions.push(version);
    else papers.push({ id: d.key, versions: [version] });
    return;
  }
  ensure(
    item?.kind === "project" && !item.archived && uuid(stage),
    "Choose an active Mission project.",
  );
  if (op === "add") {
    ensure(shape(d, "op project stage value"));
    add(stage, d.value);
    return;
  }
  const i = list.findIndex((m) => m.id === stage),
    m = list[i];
  ensure(m && !m.removed, "Milestone unavailable in this project.");
  const active = list.filter((x) => !x.removed);
  const ready = (ms: Milestone) =>
    ms.spec.depends.every((k) =>
      active.some((x) => x.id === k && x.status === "Learner completed"),
    );
  if (op === "move") {
    ensure(
      shape(d, "op project stage delta") && (d.delta === 1 || d.delta === -1),
    );
    const other = active[active.indexOf(m) + d.delta];
    ensure(other, "No adjacent milestone.");
    const j = list.indexOf(other);
    list[i] = other;
    list[j] = m;
    ensure(
      list.every(
        (x, k) =>
          x.removed ||
          x.spec.depends.every(
            (dep) => list.findIndex((a) => a.id === dep) < k,
          ),
      ),
      "Keep prerequisites before dependent milestones.",
    );
    return;
  }
  if (op === "remove") {
    ensure(
      shape(d, "op project stage") &&
        m.status === "Planned" &&
        !active.some((x) => x.spec.depends.includes(stage)),
      "Only unused planned milestones can be retired. Remove dependent links first.",
    );
    m.removed = at;
    return;
  }
  if (op === "status") {
    ensure(
      shape(d, "op project stage status note") &&
        transitions(m.status).includes(d.status as Status) &&
        text(d.note),
      "Invalid milestone transition.",
    );
    const next = d.status as Status;
    if (next !== "In progress" || m.status !== "Planned")
      ensure(d.note.trim(), "Record the reason or verification result.");
    if (next === "Self-review" || next === "Learner completed") {
      ensure(ready(m), "Complete prerequisites before review.");
      ensure(
        m.spec.tasks.every((t) => t.done),
        "Complete or revise the remaining tasks before review.",
      );
      ensure(
        m.links.every((l) => resolveLink(studio, l).state === "Current"),
        "Reconcile changed or removed references before review.",
      );
    }
    if (m.status === "Learner completed")
      ensure(
        !active.some(
          (x) =>
            x.spec.depends.includes(stage) &&
            ["Self-review", "Learner completed"].includes(x.status),
        ),
        "Reopen downstream reviews first.",
      );
    m.status = next;
    m.history.push({
      status: next,
      note: d.note,
      at,
      spec: m.edits.at(-1)!.id,
      links: [
        ...m.links,
        ...m.artifacts
          .filter((a) => !a.removed)
          .map((a) => ({
            stage,
            artifact: a.id,
            version: a.versions.at(-1)!.id,
          })),
      ],
    });
    return;
  }
  ensure(
    m.status !== "Learner completed" && m.status !== "Self-review",
    "Reopen for changes first.",
  );
  if (op === "edit") {
    ensure(shape(d, "op project stage value"));
    validateSpec(d.value, studio, i);
    m.spec = d.value;
    m.edits.push({ id, at, value: d.value });
    return;
  }
  if (op === "link" || op === "unlink") {
    ensure(
      shape(d, "op project stage link") &&
        shape(d.link, "stage artifact version") &&
        Object.values(d.link).every(uuid),
    );
    const link = d.link as Link;
    const old = m.links.find(
      (x) => x.stage === link.stage && x.artifact === link.artifact,
    );
    if (op === "link") {
      ensure(
        !old &&
          link.stage !== stage &&
          resolveLink(studio, link).state === "Current",
        "Only a current version from another milestone in this project can be linked.",
      );
      m.links.push(link);
    } else {
      ensure(old?.version === link.version);
      m.links.splice(m.links.indexOf(old), 1);
    }
    return;
  }
  ensure(uuid(d.key));
  const doc = m.artifacts.find((x) => x.id === d.key);
  ensure(
    !doc?.removed && (doc?.versions.at(-1)?.id ?? "") === d.base,
    "Artifact changed. Compare the latest version.",
  );
  if (op === "withdraw") {
    ensure(shape(d, "op project stage key base") && doc);
    doc.removed = at;
    return;
  }
  ensure(op === "artifact" && shape(d, "op project stage key base value"));
  artifact(d.value);
  const version = { id, at, value: d.value };
  if (doc) doc.versions.push(version);
  else {
    ensure(
      !list.some((x) => x.artifacts.some((a) => a.id === d.key)),
      "Artifact already belongs to another milestone.",
    );
    m.artifacts.push({ id: d.key, versions: [version] });
  }
}
