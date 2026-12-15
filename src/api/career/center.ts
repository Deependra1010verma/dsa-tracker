import {
  additional,
  centerFields,
  fields,
  phases,
  type Values,
  type Item,
  type State,
  type Kind,
  type Journal,
} from "./contract.js";
import { dayOffset, validDay } from "./calendar.js";
import { trace } from "./papers.js";
import { subjects } from "../tutor/contract.js";

export const centerKinds = [
  "goal",
  "company",
  "application",
  "feedback",
  "achievement",
] as const;
export type CenterKind = (typeof centerKinds)[number];
export const isCenter = (k: Kind): k is CenterKind =>
  k === "application" || Object.hasOwn(centerFields, k);
export const caption: Record<CenterKind, string> = {
  goal: "Additional goal",
  company: "Target company",
  application: "Application",
  feedback: "Interview round",
  achievement: "Achievement",
};
export const choices: Record<string, readonly string[]> = {
  Status: phases,
  "Source type": [
    "Employer posting",
    "Public report",
    "Learner research",
    "Unverified assumption",
  ],
  Verification: ["Unchecked", "Checked by learner"],
  "Referral status": [
    "Considering",
    "Requested",
    "Referred",
    "Declined",
    "No response",
    "Closed",
  ],
  Format: [
    "Technical",
    "Coding",
    "Project",
    "Behavioral",
    "System design",
    "Screening",
  ],
  Type: [
    "Project",
    "Certification",
    "Published work",
    "Open source",
    "Coding practice",
    "Professional milestone",
  ],
  Provenance: [
    "Learner declaration",
    "Supporting artifact",
    "Public reference",
  ],
  "Response quality": ["Unsure", "Partial", "Confident"],
};
export const closed = (v: Values) =>
  ["Rejected", "Offer", "Offer received", "Withdrawn", "Closed"].includes(
    v.Status,
  );
export const upcoming = (v: Values) =>
  !closed(v) && v.Status !== "Interview completed";
export const title = (i: Item) =>
  i.values.Name ||
  i.values["Target roles"] ||
  [i.values.Company, i.values.Role].filter(Boolean).join(" · ") ||
  i.values.Round ||
  i.kind;
export const labelsFor = (kind: CenterKind): readonly string[] =>
  kind === "application"
    ? [...fields.application, ...additional]
    : fields[kind];
const reviewFields = [
  "Company",
  "Role",
  "Target",
  "Project",
  "Edition",
  "Version",
  "Claims",
];
export function changes(before: Values, after: Values) {
  const delta = Object.fromEntries(
    Object.entries(after).filter(([k, v]) => (before[k] ?? "") !== v),
  );
  // A second review has the same literal value as the first. Keep that
  // acknowledgement in the new event when the audience or claims change.
  if (after.Edition && after.Approval && reviewFields.some((k) => k in delta))
    delta.Approval = after.Approval;
  return delta;
}
export function edition(s: Pick<State, "items" | "studios">, v: Values) {
  const p = s.studios?.[v.Project];
  const d = p?.papers?.find((x) => x.id === v.Edition);
  const version = d?.versions.find((x) => x.id === v.Version);
  const ids = (v.Claims || "").split(",").filter(Boolean);
  const parts =
    version?.value.sections.filter(
      (x) => x.body.trim() && ids.includes(x.id),
    ) ?? [];
  const reason = !v.Edition
    ? ""
    : !p ||
        !d ||
        !version ||
        d.removed ||
        !s.items.some((i) => i.id === v.Project && !i.archived)
      ? "Document retired or unavailable"
      : d.versions.at(-1)?.id !== v.Version
        ? "A newer edition exists"
        : !parts.length || parts.length !== ids.length
          ? "Select one or more claims"
          : parts.some((x) => x.source && trace(p, x.source).reason)
            ? "Cited evidence changed or was withdrawn"
            : "";
  return { p, d, version, parts, reason };
}
export function artifacts(
  s: Pick<State, "items" | "studios">,
  project: string,
) {
  return (
    s.studios?.[project]?.stages
      .filter((m) => !m.removed)
      .flatMap((m) => m.artifacts.filter((a) => !a.removed)) ?? []
  );
}
export function issue(
  s: Pick<State, "items" | "studios">,
  k: CenterKind,
  v: Values,
  old: Values = {},
  submitted: Values = v,
) {
  const delta = changes(old, v);
  if (k === "goal" && (!v.Name?.trim() || !v.Role?.trim()))
    return "Enter a goal name and target role.";
  if (k === "company" && !v.Company?.trim()) return "Enter a target company.";
  if (
    k === "application" &&
    (!v.Company?.trim() || !v.Role?.trim() || !phases.includes(v.Status))
  )
    return "Enter a company, role and status.";
  if (
    k === "feedback" &&
    (!v.Application || !v.Round?.trim() || !v["Round date"])
  )
    return "Choose an application and record the round name and date.";
  if (k === "achievement" && (!v.Name?.trim() || !v.Provenance))
    return "Describe the achievement and identify its provenance.";
  for (const [key, x] of Object.entries(v)) {
    if (!x) continue;
    if (x.length > 2400 || x.includes("\0"))
      return "Check the length of " + key + ".";
    if (key.endsWith("date") && !validDay(x)) return "Check " + key + ".";
    if (choices[key] && !choices[key].includes(x)) return "Check " + key + ".";
    if (key === "Priority" && !Object.hasOwn(subjects, x))
      return "Choose a listed priority.";
    if ((key === "Job URL" || key === "Reference") && x !== old[key]) {
      try {
        const u = new URL(x);
        if (
          !["https:", "http:"].includes(u.protocol) ||
          u.username ||
          u.password ||
          u.search ||
          u.hash
        )
          throw Error();
      } catch {
        return "Use a plain web address without credentials, query or fragment.";
      }
    }
  }
  if (
    v.Verification === "Checked by learner" &&
    (!v["Source date"] ||
      !v["Job URL"] ||
      !v["Source type"] ||
      v["Source type"] === "Unverified assumption")
  )
    return "Record a source type, address and date before marking a source checked.";
  for (const [key, kinds] of Object.entries({
    Project: ["project"],
    Application: ["application"],
    Goal: ["profile", "goal"],
    Target: ["company"],
  })) {
    if (
      delta[key] &&
      !s.items.some(
        (i) => i.id === v[key] && !i.archived && kinds.includes(i.kind),
      )
    )
      return "Choose an active record for " + key + ".";
  }
  if (v.Provenance === "Public reference" && !v.Reference)
    return "Include a public web reference.";
  if (v.Provenance === "Supporting artifact" && !v.Artifact)
    return "Select a project artifact.";
  if (v.Artifact || v["Artifact version"]) {
    if (
      ["Project", "Artifact", "Artifact version", "Provenance"].some(
        (key) => key in delta,
      ) &&
      !artifacts(s, v.Project).some(
        (a) =>
          a.id === v.Artifact &&
          a.versions.at(-1)?.id === v["Artifact version"],
      )
    )
      return "Choose a current project artifact version.";
  }
  if (v.Edition || v.Version || v.Claims || v.Approval) {
    if ([...reviewFields, "Approval"].some((key) => key in delta)) {
      const ref = edition(s, v);
      if (
        !ref.version ||
        !["resume", "portfolio"].includes(ref.version.value.kind) ||
        ref.reason
      )
        return ref.reason || "Select a current résumé or portfolio version.";
      if (submitted.Approval !== "Reviewed")
        return "Review the selected claims for confidentiality.";
    }
  }
  return "";
}

export function historyOf(j: Journal) {
  const out: Record<
    string,
    { at: string; id: string; archived: boolean; values: Values }[]
  > = {};
  for (const { command: c, at } of j.events) {
    if (c.action !== "center" && c.action !== "item") continue;
    const { kind, key, archived, values } = c.data as {
      kind: Kind;
      key: string;
      archived: boolean;
      values: Values;
    };
    if (isCenter(kind))
      (out[key] ??= []).push({ at, id: c.id, archived, values });
  }
  return out;
}
export function weekly(items: Item[], today: string) {
  const live = items.filter((i) => !i.archived),
    apps = live.filter((i) => i.kind === "application");
  const rounds = live.filter(
    (i) =>
      i.kind === "feedback" && apps.some((a) => a.id === i.values.Application),
  );
  const counts = phases
    .map((name) => ({
      name,
      n: apps.filter((i) => i.values.Status === name).length,
    }))
    .filter((x) => x.n);
  const dates = apps
    .filter((i) => !closed(i.values))
    .flatMap((i) =>
      ["Follow-up date", "Deadline date", "Interview date"].flatMap((field) => {
        const date = i.values[field];
        return date &&
          (field !== "Interview date" || (upcoming(i.values) && date >= today))
          ? [{ i, field, date }]
          : [];
      }),
    )
    .sort((a, b) => a.date.localeCompare(b.date));
  const since = dayOffset(today, -6);
  return {
    apps,
    counts,
    rounds,
    dates,
    since,
    weekRounds: rounds.filter(
      (i) => i.values["Round date"] >= since && i.values["Round date"] <= today,
    ),
  };
}
export const work = {
  prepare: [
    "Prepare one application",
    "Compare one job requirement with an example you can support. Note what still needs checking.",
  ],
  referral: [
    "Review a referral follow-up",
    "Check the last response and decide whether to follow up. Record a next date or close the reminder.",
  ],
  resume: [
    "Review a résumé claim",
    "Trace one claim to its cited version and check what must stay private.",
  ],
  feedback: [
    "Revisit an interview gap",
    "Explain the missed step from memory and choose one check to try next.",
  ],
};
export function workItems(items: Item[]) {
  return items
    .filter((i) => !i.archived)
    .flatMap((i) => {
      const keys: (keyof typeof work)[] =
        i.kind === "feedback" &&
        items.some((a) => a.id === i.values.Application && !a.archived)
          ? ["feedback"]
          : [];
      if (i.kind === "application" && !closed(i.values)) {
        if (i.values["Referral status"] || i.values["Follow-up date"])
          keys.push("referral");
        if (i.values.Edition) keys.push("resume");
        keys.push("prepare");
      }
      return keys.map((type) => ({
        item: i,
        key: "career/" + i.id + "/" + type,
        type,
        title: work[type][0],
        objective: work[type][1],
      }));
    });
}
