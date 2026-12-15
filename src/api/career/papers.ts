import type { Milestone, Studio, Version, Artifact } from "./studio.js";

export const formats = {
  readme: ["Repository README", "README.md"],
  requirements: ["Requirements & SRS", "requirements.md"],
  architecture: ["Architecture", "architecture.md"],
  api: ["API contract", "api.md"],
  database: ["Database design", "database.md"],
  decision: ["Decision record", "decision.md"],
  testing: ["Testing & quality", "testing.md"],
  incident: ["Engineering case study", "case-study.md"],
  portfolio: ["Portfolio summary", "portfolio.md"],
  resume: ["Résumé claims", "resume-project.md"],
  interview: ["Interview notes", "interview-notes.md"],
} as const;
export type Format = keyof typeof formats;
export const bases = [
  "Unverified",
  "Proposed",
  "Learner declaration",
  "Recollection",
  "Simulated",
  "Measured by learner",
] as const;
export type Source = {
  stage: string;
  edit: string;
  changes: number;
  artifact: string;
  version: string;
};
export type Part = {
  id: string;
  heading: string;
  body: string;
  basis: (typeof bases)[number];
  source: Source | null;
};
export type PaperValue = { kind: Format; title: string; sections: Part[] };
export type Paper = {
  id: string;
  versions: Version<PaperValue>[];
  removed?: string;
};
export function pin(m: Milestone, a?: Artifact): Source {
  return {
    stage: m.id,
    edit: m.edits.at(-1)!.id,
    changes: m.history.length,
    artifact: a?.id ?? "",
    version: a?.versions.at(-1)?.id ?? "",
  };
}

export function trace(p: Studio, s: Source) {
  const stage = p.stages.find((m) => m.id === s.stage);
  const spec = stage?.edits.find((e) => e.id === s.edit)?.value;
  const artifact = stage?.artifacts.find((a) => a.id === s.artifact);
  const version = artifact?.versions.find((v) => v.id === s.version);
  const reason =
    !stage || stage.removed || !spec
      ? "Milestone retired or unavailable."
      : s.artifact && (!version || artifact?.removed)
        ? "Source withdrawn or unavailable."
        : s.artifact && version?.id !== artifact?.versions.at(-1)?.id
          ? "Source superseded."
          : stage.edits.at(-1)?.id !== s.edit
            ? "Milestone definition changed."
            : stage.history.length !== s.changes
              ? stage.history
                  .slice(Math.max(0, s.changes - 1))
                  .some((h) => h.status === "Learner completed")
                ? "Milestone reopened since citation."
                : "Milestone status changed."
              : "";
  return { stage, spec, artifact, version, reason };
}

export function concerns(p: Studio, x: Part, kind: Format) {
  const source = x.source && trace(p, x.source);
  const m = source?.stage;
  const doc = source?.version?.value;
  const result: string[] = [];
  const text = x.heading + " " + x.body;
  const achievement = ["Measured by learner", "Learner declaration"].includes(
    x.basis,
  );
  const metric =
    /(?:\d+(?:\.\d+)?\s*(?:%|ms\b|seconds?\b|users?\b|requests?\b|tests?\b|stars?\b|x\b|percent\b)|[$€£₹]\s*\d|\b(?:reduced|improved|increased|cut|saved|faster|million|doubled)\b)/i.test(
      text,
    );
  if (source?.reason)
    result.push(
      source.reason +
        " Compare the original and pin a current source or remove the citation.",
    );
  if (!x.body.trim()) return result;
  if (!doc && ["resume", "portfolio", "incident", "interview"].includes(kind))
    result.push(
      "No supporting artifact linked. Identify your evidence or keep the claim qualified.",
    );
  if (
    m?.status === "Planned" &&
    (achievement ||
      /\b(built|implemented|deployed|completed|released)\b/i.test(text))
  )
    result.push(
      "The milestone is planned. Check the status or describe the proposal.",
    );
  if (
    (metric && x.basis !== "Proposed" && x.basis !== "Simulated") ||
    x.basis === "Measured by learner"
  ) {
    if (
      !doc ||
      !["Test report", "External evidence", "Debugging record"].includes(
        doc.kind,
      )
    )
      result.push(
        "Cite a result or measurement artifact. A plan alone cannot substantiate an outcome.",
      );
    if (metric && x.basis !== "Measured by learner")
      result.push(
        "Check this impact claim. Distinguish a target from a measured result and document the baseline.",
      );
  }
  if (
    /\b(deployed|in production|went live)\b/i.test(text) &&
    !(doc?.kind === "External evidence" && doc.ref)
  )
    result.push(
      "Check the deployment claim against an external deployment reference.",
    );
  if (
    kind === "api" &&
    m &&
    !m.artifacts.some(
      (a) => !a.removed && a.versions.at(-1)?.value.kind === "Implementation",
    )
  )
    result.push(
      "No implementation artifact on this milestone. Describe the contract as intended behavior if appropriate.",
    );
  if (doc?.kind === "Test plan" && achievement)
    result.push(
      "A test plan records intent. Cite observed results separately.",
    );
  return result;
}
export function followUp(p: Studio, x: Part) {
  const doc = x.source && trace(p, x.source).version?.value;
  if (!doc)
    return "What would let an interviewer check this statement? Which part is your own recollection?";
  const question =
    doc.kind === "Architecture decision"
      ? "Which rejected alternative becomes preferable if the constraint changes? What would you measure before switching?"
      : doc.kind === "API contract"
        ? "What happens if the client retries after the write succeeds but the response is lost?"
        : doc.kind === "Database schema"
          ? "Which constraint still holds when two writers race?"
          : doc.kind === "Test report"
            ? "Which failure escaped this test and how would you expose it?"
            : "What did you personally change, and what evidence could contradict your account?";
  return "Regarding “" + doc.title + "” — " + question;
}
