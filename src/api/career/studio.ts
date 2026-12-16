import type { ProjectLab as Lab } from "../engineering/contract.js";
export const studioBytes = 1_200_000;
export const studioChanges = 1400;
export const kinds = {
  Requirements:
    "Who needs which behavior? Specify roles, constraints, load, response time, reliability and a measurable acceptance check.",
  SRS: "Name the scope, data owner, excluded features, failure policy, interfaces and measurable limits.",
  "User story":
    "As which user, in what situation, what outcome matters? Include one forbidden outcome.",
  "Acceptance criteria":
    "Given which starting data, when what happens, then which visible and stored outcomes must follow?",
  "Architecture diagram":
    "Sketch components in text or reference a diagram. Where are trust and transaction boundaries?",
  "ER diagram":
    "Identify entities, ownership, keys, cardinality, optional relationships and deletion policy.",
  "Database schema":
    "Which invariant survives concurrent writers? Include constraints, migration and rollback.",
  "API contract":
    "Specify method, caller, payload, authorization, validation, retry identity, success and error responses.",
  "Architecture decision":
    "Context and constraints\n\nAlternatives considered\n\nChoice and reasoning\n\nTrade-offs and risks\n\nReview status and what would change this decision",
  Implementation:
    "Describe the change you made, the affected boundary and your contribution. Include a commit or pull request if useful.",
  "Test plan":
    "For each requirement, give setup, input, oracle and one way a mock could hide failure.",
  "Test report":
    "Record version, environment, command, expected and actual results. Identify any untested path.",
  "Debugging record":
    "Reproduction → observation → competing hypotheses → cause → repair → regression check.",
  "Security review":
    "Who may read or change this record? Check denial, validation, parameter binding, logs and secret handling.",
  "Deployment checklist":
    "Pin the build, configuration and migration order. Define readiness, stop conditions and safe recovery.",
  "README draft":
    "Problem, scope, local prerequisites, setup, checks, limitations and one contribution you can explain.",
  Repository:
    "Record a repository, commit or pull request and explain what a reviewer should inspect.",
  "External evidence":
    "Describe an observation and cite a screenshot, deployment or other reference without private credentials.",
  Retrospective:
    "What failed? What did you change? What evidence remains weak? What would you defend in an interview?",
};
export type ArtifactKind = keyof typeof kinds;
export type Profile = {
  name: string;
  objective: string;
  stack: string;
  problem: string;
  users: string;
  difficulty: string;
  effort: string;
  requirements: string;
  repo: string;
  skills: string[];
};
export type Spec = {
  name: string;
  objective: string;
  outcome: string;
  prerequisites: string;
  deliverable: string;
  criterion: string;
  verify: string;
  notes: string;
  skills: string[];
  labs: Lab[];
  depends: string[];
  tasks: { id: string; title: string; done: boolean }[];
};
export const statuses = [
  "Planned",
  "In progress",
  "Blocked",
  "Self-review",
  "Learner completed",
] as const;
export type Status = (typeof statuses)[number];
export type DocumentValue = {
  title: string;
  kind: ArtifactKind;
  body: string;
  ref: string;
  visibility: "Private" | "Public reference";
};
export type Version<T> = { id: string; at: string; value: T };
export type Artifact = {
  id: string;
  versions: Version<DocumentValue>[];
  removed?: string;
};
export type Link = { stage: string; artifact: string; version: string };
export type Milestone = {
  id: string;
  spec: Spec;
  status: Status;
  edits: Version<Spec>[];
  history: {
    at: string;
    status: Status;
    note: string;
    spec: string;
    links: Link[];
  }[];
  artifacts: Artifact[];
  links: Link[];
  removed?: string;
};
export type Studio = {
  papers?: import("./papers.js").Paper[];
  profiles: Version<Profile>[];
  stages: Milestone[];
};
export const emptyStudio = (): Studio => ({ profiles: [], stages: [] });
export const newSpec = (): Spec => ({
  name: "",
  objective: "",
  outcome: "",
  prerequisites: "",
  deliverable: "",
  criterion: "",
  verify: "",
  notes: "",
  skills: [],
  labs: [],
  depends: [],
  tasks: [],
});
export const newProfile = (): Profile => ({
  name: "",
  objective: "",
  stack: "",
  problem: "",
  users: "",
  difficulty: "",
  effort: "",
  requirements: "",
  repo: "",
  skills: [],
});
export const newDocument = (): DocumentValue => ({
  title: "",
  kind: "Requirements",
  body: "",
  ref: "",
  visibility: "Private",
});
export function transitions(s: Status): Status[] {
  switch (s) {
    case "Planned":
      return ["In progress", "Blocked"];
    case "In progress":
      return ["Blocked", "Self-review"];
    case "Blocked":
      return ["In progress"];
    case "Self-review":
      return ["In progress", "Learner completed"];
    case "Learner completed":
      return ["In progress"];
  }
}
export function resolveLink(p: Studio, link: Link) {
  const source = p.stages.find((x) => x.id === link.stage);
  const doc = source?.artifacts.find((x) => x.id === link.artifact);
  const version = doc?.versions.find((x) => x.id === link.version);
  const state =
    !source || source.removed || !doc || doc.removed || !version
      ? "Removed"
      : doc.versions.at(-1)?.id !== link.version
        ? "Superseded"
        : "Current";
  return { version, state };
}
export const labNames: Record<Lab, string> = {
  dock: "Container readiness",
  rollout: "Release compatibility",
  relay: "Reliable messaging",
  surge: "Service reliability",
  rollback: "Spring testing",
  counter: "Java concurrency",
  client: "Accessible client",
  access: "Authorization",
  merge: "Git integration",
  report: "Hibernate performance",
  replay: "API reliability",
};
export const projectRoute = (id: string, stage = "") =>
  "#career/projects/" + id + (stage ? "/" + stage : "");
export function nextStage(p: Studio) {
  const active = p.stages.filter(
    (s) => !s.removed && s.status !== "Learner completed",
  );
  return (
    active.find((s) => s.status !== "Planned") ??
    active.find(
      (s) => !s.spec.depends.some((id) => active.some((d) => d.id === id)),
    ) ??
    active[0]
  );
}
export function nextStep(s: Milestone, studio?: Studio) {
  if (s.status !== "Blocked" && s.status !== "Self-review") {
    const docs = studio?.papers
      ?.filter((d) => !d.removed)
      .map((d) => d.versions.at(-1)!.value)
      .filter((d) =>
        d.sections.some((section) => section.source?.stage === s.id),
      );
    const doc = docs?.at(-1);
    if (doc) {
      if (
        doc.kind === "resume" ||
        doc.kind === "portfolio" ||
        doc.kind === "interview"
      )
        return "Rehearse one contribution without reading your notes. Check the claim against its cited version.";
      if (doc.kind === "api")
        return "Describe one refused request and compare its expected result with the implementation.";
      if (doc.kind === "decision" || doc.kind === "architecture")
        return "Explain which constraint would reverse a documented design choice.";
      return "Check one documentation section against its cited criterion and record a remaining gap.";
    }
    if (
      s.artifacts.some(
        (a) =>
          !a.removed &&
          a.versions.at(-1)?.value.kind === "Architecture decision",
      )
    )
      return "Explain a recorded decision and write one reason to reconsider it.";
  }
  switch (s.status) {
    case "Blocked":
      return "Name one blocking assumption and a small check that could rule it out.";
    case "Self-review":
      return "Compare one observed result with the acceptance criterion. Record any missing evidence.";
    case "In progress":
      return "Write the expected outcome for one unfinished task before changing code.";
    case "Planned":
      return "Choose one input and describe a result that would fail the criterion.";
    default:
      return "Rehearse one decision, its alternative and the limit of your evidence.";
  }
}
