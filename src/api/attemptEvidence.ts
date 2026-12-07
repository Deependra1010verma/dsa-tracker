import { isReviewOperationId } from "./reviewOutcome.js";

export const evidenceKinds = {
  "learner-report": { source: "learner", assurance: "self-reported", label: "Learner report" },
  "practice-link-requested": { source: "workspace", assurance: "workspace-observed", label: "CareerOS · practice link requested" },
  "problem-selected": { source: "browser-extension", assurance: "client-observed", label: "Browser extension · problem selected" },
  "judge-verdict": { source: "external-judge", assurance: "provider-verified", label: "External judge verdict" },
  "cpp-run-result": { source: "local-cpp", assurance: "local-reported", label: "Local C++ run" },
} as const;
export type EvidenceKind = keyof typeof evidenceKinds;
type EvidenceSource = typeof evidenceKinds[EvidenceKind]["source"];
type EvidenceAssurance = typeof evidenceKinds[EvidenceKind]["assurance"];

const results = {
  "judge-verdict": ["accepted", "wrong-answer", "compile-error", "runtime-error", "time-limit", "memory-limit", "other"],
  "cpp-run-result": ["passed", "failed", "compile-error", "runtime-error", "time-limit"],
} as const;
export type EvidenceResult = typeof results[keyof typeof results][number];
export type EvidenceInput = {
  version: 1;
  operationId: string;
  kind: EvidenceKind;
  eventId: string;
  observedAt?: string;
  result?: EvidenceResult;
};
export type AttemptObservation = EvidenceInput & {
  source: EvidenceSource;
  assurance: EvidenceAssurance;
  producer: string;
  recordedAt: string;
};

export const observationLimit = 32;
const keys = ["version", "operationId", "kind", "eventId", "observedAt", "result"];
const object = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
const iso = (value: unknown): value is string =>
  typeof value === "string" && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value;

function validEventFields(value: Record<string, unknown>): boolean {
  if (value.version !== 1 || !isReviewOperationId(value.operationId) ||
    typeof value.kind !== "string" || !Object.hasOwn(evidenceKinds, value.kind) ||
    typeof value.eventId !== "string" || !/^[a-zA-Z0-9_-]{1,128}$/.test(value.eventId) ||
    (value.observedAt !== undefined && !iso(value.observedAt))) return false;
  return value.kind === "judge-verdict" || value.kind === "cpp-run-result"
    ? (results[value.kind] as readonly unknown[]).includes(value.result)
    : value.result === undefined;
}

export function validEvidenceInput(value: unknown): value is EvidenceInput {
  return object(value) && Object.keys(value).every((key) => keys.includes(key)) && validEventFields(value);
}

export function validObservation(value: unknown): value is AttemptObservation {
  if (!object(value) || !Object.keys(value).every((key) => [...keys, "source", "assurance", "producer", "recordedAt"].includes(key)) ||
      !validEventFields(value) || !iso(value.recordedAt) ||
      typeof value.producer !== "string" || !/^[a-z][a-z0-9-]{0,63}$/.test(value.producer)) return false;
  const provenance = evidenceKinds[value.kind as EvidenceKind];
  return value.source === provenance.source && value.assurance === provenance.assurance &&
    ((value.source !== "learner" && value.source !== "workspace") || value.producer === "careeros") &&
    (value.observedAt === undefined || Date.parse(value.observedAt as string) <= Date.parse(value.recordedAt) + 60_000);
}

export function observationIdentity(observation: AttemptObservation) {
  const { source, producer, eventId } = observation;
  return { source, producer, eventId };
}
export const observationKey = (observation: AttemptObservation) =>
  JSON.stringify(Object.values(observationIdentity(observation)));

export function sameObservation(saved: AttemptObservation, next: AttemptObservation) {
  return observationKey(saved) === observationKey(next) && saved.version === next.version &&
    saved.kind === next.kind && saved.observedAt === next.observedAt && saved.result === next.result;
}

// Ingress supplies the source and producer after authentication. No HTTP payload can confer a source.
export function observationFrom(input: EvidenceInput, principal: { source: EvidenceSource; producer: string }, now: Date) {
  if (evidenceKinds[input.kind].source !== principal.source) return;
  const observation = {
    ...input, ...principal, assurance: evidenceKinds[input.kind].assurance, recordedAt: now.toISOString(),
  };
  return validObservation(observation) ? observation : undefined;
}
