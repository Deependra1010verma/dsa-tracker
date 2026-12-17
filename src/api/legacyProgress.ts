export const recoveryScopeHeader = "x-careeros-draft-scope";

export const progressDates = [
  "solvedAt", "revisitAt", "lastRevisionAt", "nextRevisionAt", "revisionCompletedAt",
] as const;
const progressCounts = ["revisionCount", "revisionStage"] as const;
export const progressFields = ["status", "isPinned", ...progressDates, ...progressCounts] as const;
type Field = typeof progressFields[number];
type Value = string | boolean | number | null;
export type Progress = Partial<Record<Field, Value>>;
type Base = { version: number; updatedAt: string | null };
export type RecoveryView = { title: string; base: Base; progress: Progress };
export type RecoveryCommand = { base: Base; changes: Progress };

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
export function validProgressVersion(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}
function date(value: unknown) {
  if (!(typeof value === "string" || value instanceof Date)) return null;
  const time = new Date(value);
  return Number.isFinite(time.getTime()) ? time.toISOString() : null;
}
function dateField(key: Field) {
  return progressDates.some(field => field === key);
}

/** Decode only recoverable fields. Keep invalid or unknown data in the raw device copy. */
export function legacyChanges(value: unknown): Progress {
  if (!record(value)) return {};
  const changes: Progress = {};
  for (const key of progressFields) {
    if (!Object.hasOwn(value, key)) continue;
    const field = value[key];
    if (key === "status") {
      if (typeof field === "string" && ["unsolved", "solved", "revisit", "skipped"].includes(field)) changes.status = field;
    } else if (key === "isPinned") {
      if (typeof field === "boolean") changes.isPinned = field;
    } else if (dateField(key)) {
      const normalized = date(field);
      if (field === null || normalized) changes[key] = normalized;
    } else if (validProgressVersion(field)) {
      changes[key] = field;
    }
  }
  return changes;
}

export function parseRecoveryCommand(body: unknown): RecoveryCommand | undefined {
  if (!record(body) || Object.keys(body).length !== 2 || !record(body.base) || !record(body.changes)) return;
  const { version, updatedAt } = body.base;
  if (Object.keys(body.base).length !== 2 || !validProgressVersion(version) ||
    !(updatedAt === null || (typeof updatedAt === "string" && date(updatedAt) === updatedAt))) return;
  const changes = legacyChanges(body.changes);
  const entries = Object.entries(body.changes);
  if (!entries.length || entries.some(([key, value]) => !Object.hasOwn(changes, key) || changes[key as Field] !== value)) return;
  return { base: { version, updatedAt }, changes };
}

export function recoveryView(row: Record<string, unknown>): RecoveryView {
  const progress: Progress = {
    status: typeof row.status === "string" ? row.status : "unsolved",
    isPinned: row.isPinned === true,
  };
  for (const key of progressDates) progress[key] = date(row[key]);
  for (const key of progressCounts) progress[key] = validProgressVersion(row[key]) ? row[key] : 0;
  return {
    title: String(row.title),
    base: { version: validProgressVersion(row.__v) ? row.__v : 0, updatedAt: date(row.updatedAt) },
    progress,
  };
}

export function sameRecoveryBase(a: Base, b: Base) {
  return a.version === b.version && a.updatedAt === b.updatedAt;
}

export function hasLegacySnapshotFields(body: Record<string, unknown>) {
  // The retired hydration payload always supplied both nextRevisionAt and
  // revisionCompletedAt, even when absent. Preserve supported single-field edits.
  return [...progressDates, ...progressCounts].filter(field => Object.hasOwn(body, field)).length >= 2;
}
