export const protocol = "last-ticket-formative@1";
export const recordPrefix = "careeros.theory-evaluation.record.";
export const positionPrefix = "careeros.theory-evaluation.position.";
const day = 86_400_000;
export type Format = "interactive" | "written";
export type Phase = "study" | "immediate" | "waiting" | "delayed" | "complete";
export type Responses = Record<string, string>;
export type RecordEntry = {
  protocol: typeof protocol;
  id: string;
  revision: number;
  format: Format;
  sequence: "AB" | "BA";
  priorExposure: "none" | "known" | "unsure";
  startedAt: number;
  readyAt?: number;
  studyEndedAt?: number;
  immediate?: { at: number; responses: Responses };
  delayed?: { at: number; responses: Responses };
  draft: Responses;
};
const a = {
  id: "lease",
  prompt:
    "Cleanup workers reclaim expired compute leases. A worker read generation 8 as expired. The owner renewed the lease to generation 9 before cleanup wrote. How would you change the cleanup operation? What should the worker do when its write matches zero rows?",
};
const b = {
  id: "voucher",
  prompt:
    "A kiosk uses a request ID to redeem the last transit voucher. The database committed, but the kiosk timed out and retries with the same ID. Another kiosk has a different ID. What result should each kiosk get, and what must be recorded together with redemption?",
};
export function prompts(
  sequence: RecordEntry["sequence"],
  stage: "immediate" | "delayed",
) {
  const transfer = (sequence === "AB") === (stage === "immediate") ? a : b;
  return stage === "immediate"
    ? [
        {
          id: "interview",
          prompt:
            "Explain in interview-ready English how the booking service can safely handle competing requests. Give your reasoning as if you had 90 seconds in an interview.",
        },
        {
          id: "recall",
          prompt:
            "From memory, describe an exact order of events that produced two confirmations. What did the database contain at the end?",
        },
        transfer,
      ]
    : [
        {
          id: "delayedRecall",
          prompt:
            "At a later interview, describe what went wrong in the original booking incident and sketch the repaired write. Explain how each caller’s response depends on the database result.",
        },
        transfer,
      ];
}
export function followUpAt(record: RecordEntry) {
  return record.immediate ? record.immediate.at + 7 * day : undefined;
}
export function phase(record: RecordEntry, now: number): Phase {
  if (record.delayed) return "complete";
  if (record.immediate)
    return now >= followUpAt(record)! ? "delayed" : "waiting";
  return record.studyEndedAt === undefined ? "study" : "immediate";
}
export function readRecord(id: string): RecordEntry | undefined {
  const raw = localStorage.getItem(recordPrefix + id);
  if (!raw) return undefined;
  const record = JSON.parse(raw) as RecordEntry;
  if (record?.protocol !== protocol || record.id !== id || !record.draft)
    throw new Error("This evaluation record cannot be read by this version.");
  return record;
}
