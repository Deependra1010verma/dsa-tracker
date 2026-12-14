import type {
  ActivityRecord,
  LocalProgressMap,
  PersistedViewState,
  Problem,
  SavedProblemProgress,
  Status,
} from "../appTypes";
import { clearRevisionSchedule, initializeRevisionSchedule, toValidDate } from "../revision";
import { localKey } from "./drafts";
import { workspaceApiVersion, workspaceVersionHeader } from "../api/workspaceProtocol";
import { toDateKey } from "./activityUtils";
import { getRevisionState } from "./problemUtils";

export const AUTH_STORAGE_KEY = "dsa-tracker-authenticated";
export const AUTH_TOKEN_KEY = "dsa-tracker-auth-token";
export const APP_VIEW_STATE_KEY = "dsa-tracker-view-state";
export const LOCAL_PROGRESS_STORAGE_KEY = "dsa-tracker-local-user-progress";
export const LOCAL_ACTIVITY_STORAGE_PREFIX = "dsa-tracker-activity-history";

export function clearAuthToken() {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(AUTH_TOKEN_KEY);
  window.localStorage.removeItem(AUTH_TOKEN_KEY);
  window.localStorage.removeItem(AUTH_STORAGE_KEY);
}

export function readPersistedViewState(): PersistedViewState {
  if (typeof window === "undefined") {
    return {};
  }

  try {
    const key = localKey(APP_VIEW_STATE_KEY);
    const raw = sessionStorage.getItem(key) ?? localStorage.getItem(key) ?? localStorage.getItem(APP_VIEW_STATE_KEY);
    if (!raw) {
      return {};
    }

    const parsed = JSON.parse(raw) as PersistedViewState;
    return parsed ?? {};
  } catch {
    return {};
  }
}

export function persistViewState(view: PersistedViewState) {
  const key = localKey(APP_VIEW_STATE_KEY);
  const value = JSON.stringify(view);
  try {
    sessionStorage.setItem(key,value);
    localStorage.setItem(key,value);
  } catch { /* The open view still works when browser storage is unavailable. */ }
}

export function readLocalProgress(): LocalProgressMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_PROGRESS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as LocalProgressMap) : {};
  } catch {
    return {};
  }
}

export function saveLocalProgressItem(key: string, updates: Partial<SavedProblemProgress>) {
  if (typeof window === "undefined" || !key) return;
  try {
    const current = readLocalProgress();
    const existing = current[key] ?? { updatedAt: Date.now() };
    current[key] = {
      ...existing,
      ...updates,
      updatedAt: Date.now(),
    };
    window.localStorage.setItem(LOCAL_PROGRESS_STORAGE_KEY, JSON.stringify(current));
  } catch {
    // ignore storage error
  }
}

export function saveLocalProgressForProblem(problem: Problem, updates: Partial<SavedProblemProgress>) {
  if (typeof window === "undefined") return;
  try {
    const current = readLocalProgress();
    const updatedAt = Date.now();
    for (const key of new Set([problem.title, problem._id])) {
      if (!key) continue;
      const existing = current[key] ?? { updatedAt };
      current[key] = {
        ...existing,
        ...updates,
        updatedAt,
      };
    }
    window.localStorage.setItem(LOCAL_PROGRESS_STORAGE_KEY, JSON.stringify(current));
  } catch {
    // ignore storage error
  }
}

export function getSavedProgressForProblem(problem: Problem, progress = readLocalProgress()) {
  return progress[problem._id] ?? null;
}

export function applySavedProgress(problem: Problem, saved: SavedProblemProgress | null): Problem {
  if (!saved) {
    return problem;
  }

  return {
    ...problem,
    status: saved.status ?? problem.status,
    isPinned: typeof saved.isPinned === "boolean" ? saved.isPinned : problem.isPinned,
    solvedAt: saved.solvedAt ?? problem.solvedAt,
    revisitAt: saved.revisitAt ?? problem.revisitAt,
    lastRevisionAt: saved.lastRevisionAt ?? problem.lastRevisionAt,
    nextRevisionAt:
      Object.prototype.hasOwnProperty.call(saved, "nextRevisionAt") ? saved.nextRevisionAt ?? undefined : problem.nextRevisionAt,
    revisionCompletedAt:
      Object.prototype.hasOwnProperty.call(saved, "revisionCompletedAt")
        ? saved.revisionCompletedAt ?? undefined
        : problem.revisionCompletedAt,
    revisionCount: typeof saved.revisionCount === "number" ? saved.revisionCount : problem.revisionCount,
    revisionStage: typeof saved.revisionStage === "number" ? saved.revisionStage : problem.revisionStage,
  };
}

export function getProblemProgressSnapshot(problem: Problem): Partial<SavedProblemProgress> {
  return {
    status: problem.status,
    isPinned: problem.isPinned,
    solvedAt: problem.solvedAt,
    revisitAt: problem.revisitAt,
    lastRevisionAt: problem.lastRevisionAt,
    nextRevisionAt: problem.nextRevisionAt ?? null,
    revisionCompletedAt: problem.revisionCompletedAt ?? null,
    revisionCount: problem.revisionCount,
    revisionStage: problem.revisionStage,
  };
}

export function toIsoStringOrUndefined(value: unknown) {
  return toValidDate(value)?.toISOString();
}

export function normalizeProblemRevisionDates(problem: Problem): Problem {
  return {
    ...problem,
    solvedAt: toIsoStringOrUndefined(problem.solvedAt),
    revisitAt: toIsoStringOrUndefined(problem.revisitAt),
    lastRevisionAt: toIsoStringOrUndefined(problem.lastRevisionAt),
    nextRevisionAt: toIsoStringOrUndefined(problem.nextRevisionAt),
    revisionCompletedAt: toIsoStringOrUndefined(problem.revisionCompletedAt),
  };
}

export function withStatusSchedule(problem: Problem, nextStatus: Status, nowDate: Date, intervals: number[]): Problem {
  const nextProblem = normalizeProblemRevisionDates({
    ...problem,
    status: nextStatus,
    updatedAt: nowDate.toISOString(),
  });
  const previousStatus = problem.status;

  if (nextStatus === "solved" && previousStatus !== "solved") {
    nextProblem.solvedAt = nowDate.toISOString();
  }

  if (nextStatus === "revisit" && previousStatus !== "revisit") {
    nextProblem.revisitAt = nowDate.toISOString();
  }

  if ((nextStatus === "solved" || nextStatus === "revisit") && previousStatus !== nextStatus) {
    initializeRevisionSchedule(nextProblem, nowDate, intervals);
  } else if (nextStatus === "unsolved" || nextStatus === "skipped") {
    clearRevisionSchedule(nextProblem);
  }

  return normalizeProblemRevisionDates(nextProblem);
}

export function removeLocalProgressItem(key: string) {
  if (typeof window === "undefined" || !key) return;
  try {
    const current = readLocalProgress();
    delete current[key];
    window.localStorage.setItem(LOCAL_PROGRESS_STORAGE_KEY, JSON.stringify(current));
  } catch {
    // ignore storage error
  }
}

export function deduplicateProblems(list: Problem[]): Problem[] {
  const seen = new Set<string>();
  const result: Problem[] = [];
  for (const item of list) {
    if (item && item._id && !seen.has(item._id)) {
      seen.add(item._id);
      result.push(item);
    }
  }
  return result;
}

export function activityStorageKey(problemSet: string) {
  return `${LOCAL_ACTIVITY_STORAGE_PREFIX}:${problemSet || "set1"}`;
}

export function getActivityDedupeKey(activity: ActivityRecord) {
  // Use day-level precision so an optimistic local record and the server's
  // confirmed record (which may differ by a few hundred ms) always collapse
  // to the same key. The heatmap aggregates by day anyway, so this is exact.
  const date = toValidDate(activity.occurredAt);
  const dayKey = date ? toDateKey(date) : "unknown";
  return [
    activity.problem?._id ?? "",
    activity.kind,
    dayKey,
  ].join(":");
}

export function mergeActivityRecords(...activityGroups: ActivityRecord[][]) {
  const map = new Map<string, ActivityRecord>();
  for (const activity of activityGroups.flat()) {
    if (!activity?.problem?._id || !activity?.topic?._id || !toValidDate(activity.occurredAt)) {
      continue;
    }
    map.set(getActivityDedupeKey(activity), activity);
  }

  return [...map.values()].sort((left, right) => {
    const leftTime = toValidDate(left.occurredAt)?.getTime() ?? 0;
    const rightTime = toValidDate(right.occurredAt)?.getTime() ?? 0;
    return rightTime - leftTime;
  });
}

export function isRevisionActionable(problem: Problem, now: Date) {
  const state = getRevisionState(problem, now);
  if (!state.isScheduled || state.isComplete) {
    return false;
  }

  const lastRevisionAt = toValidDate(problem.lastRevisionAt);
  const lastRevisionDay = lastRevisionAt ? toDateKey(lastRevisionAt) : null;
  const todayKey = toDateKey(now);

  if ((problem.revisionCount ?? 0) > 0 && lastRevisionDay === todayKey) {
    return false;
  }

  return true;
}

export function readLocalActivities(problemSet: string): ActivityRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(activityStorageKey(problemSet));
    return raw ? (JSON.parse(raw) as ActivityRecord[]) : [];
  } catch {
    return [];
  }
}

export function writeLocalActivities(problemSet: string, activities: ActivityRecord[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(activityStorageKey(problemSet), JSON.stringify(activities.slice(0, 5000)));
  } catch {
    // ignore storage error
  }
}

/**
 * Remove local-* placeholder activity records that are older than `maxAgeMs`
 * (default: 24 hours). These are optimistic records that were never confirmed
 * by the server. After a full refresh cycle the server should have created its
 * own record; any leftover local-* entries are stale ghosts.
 */
export function pruneLocalActivities(activities: ActivityRecord[], maxAgeMs = 24 * 60 * 60 * 1000): ActivityRecord[] {
  const cutoff = Date.now() - maxAgeMs;
  return activities.filter((activity) => {
    if (!activity._id.startsWith("local-")) {
      return true; // keep all server-confirmed records
    }
    const date = toValidDate(activity.occurredAt);
    return date ? date.getTime() >= cutoff : false;
  });
}

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30_000); // 30s timeout

  // Merge the caller's signal with the internal timeout signal so both are honoured.
  let signal: AbortSignal;
  if (init?.signal) {
    if (typeof AbortSignal.any === "function") {
      signal = AbortSignal.any([init.signal, controller.signal]);
    } else {
      const callerSignal = init.signal;
      if (callerSignal.aborted) {
        controller.abort();
      } else {
        callerSignal.addEventListener("abort", () => controller.abort(), { once: true });
      }
      signal = controller.signal;
    }
  } else {
    signal = controller.signal;
  }

  try {
    const response = await fetch(path, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        "X-Study-Time-Zone": Intl.DateTimeFormat().resolvedOptions().timeZone,
        ...(import.meta.env?.CAREEROS_WORKSPACE_DEV ? { [workspaceVersionHeader]: workspaceApiVersion } : {}),
        ...init?.headers,
      },
      signal,
    });

    if (response.status === 401 && path !== "/api/auth/login") {
      clearAuthToken();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("dsa-unauthorized"));
      }
      const error = await response.json().catch(() => ({ message: "Unauthorized access" }));
      throw new ApiError(error.message || "Unauthorized access", response.status);
    }

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: "Request failed" }));
      throw new ApiError(error.message || "Request failed", response.status);
    }

    return response.json();
  } finally {
    clearTimeout(timeoutId);
  }
}
