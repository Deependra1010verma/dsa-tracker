import type { RecoveryCommand } from "../api/legacyProgress";
import { LOCAL_PROGRESS_STORAGE_KEY, LOCAL_ACTIVITY_STORAGE_PREFIX, activityStorageKey } from "./storageUtils";

const claimKey = "dsa:3:legacy-recovery-owner";
const progressKey = (scope: string, id: string) => `dsa:3:${scope}:legacy-recovery:${id}`;
type Archives = { rawProgress: string | null; rawActivities: Record<string, string> };
type Claim = Archives & { owner: string };
export type RecoveryRecord = { state: "pending" | "confirmed"; command: RecoveryCommand };

function rawArchives(): Archives {
  const rawActivities: Record<string, string> = {};
  for (const key of Object.keys(localStorage)) {
    if (!key.startsWith(LOCAL_ACTIVITY_STORAGE_PREFIX + ":")) continue;
    const value = localStorage.getItem(key);
    if (value !== null) rawActivities[key] = value;
  }
  return { rawProgress: localStorage.getItem(LOCAL_PROGRESS_STORAGE_KEY), rawActivities };
}

function parse(raw: string | null): unknown {
  try { return raw === null ? null : JSON.parse(raw); } catch { return null; }
}

function ownedClaim(scope: string) {
  if (!scope) return;
  const claim = parse(localStorage.getItem(claimKey)) as Claim | null;
  return claim?.owner === scope ? claim : undefined;
}

export function deviceRecovery(scope: string) {
  try {
    if (!scope) return { available: false };
    const claim = ownedClaim(scope);
    if (claim) return { available: true, claim };
    if (localStorage.getItem(claimKey) !== null) return { available: false };
    const hasProgress = localStorage.getItem(LOCAL_PROGRESS_STORAGE_KEY) !== null;
    const hasActivity = ["set1", "set2", "set3", "set4"].some(set => localStorage.getItem(activityStorageKey(set)) !== null);
    return { available: hasProgress || hasActivity };
  } catch { return { available: false }; }
}

export function hasUnclaimedDeviceRecovery(scope: string) {
  const { available, claim } = deviceRecovery(scope);
  return available && !claim;
}

function exclusively<T>(name: string, action: () => T | Promise<T>) {
  if (!navigator.locks) throw new Error("Device recovery needs a secure browser context with shared tab locking.");
  return navigator.locks.request(name, action);
}

export function claimDeviceRecovery(scope: string) {
  return exclusively(claimKey, () => {
    if (!scope || (localStorage.getItem(claimKey) !== null && !ownedClaim(scope))) {
      throw new Error("This device copy belongs to a different workspace.");
    }
    const claim = ownedClaim(scope) ?? { owner: scope, ...rawArchives() };
    localStorage.setItem(claimKey, JSON.stringify(claim));
    return claim;
  });
}

export function recoveryRows(claim: Archives) {
  const parsed = parse(claim.rawProgress);
  return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? Object.entries(parsed) : [];
}

export function scopedRecoveryExport(scope: string, set: string) {
  const { claim } = deviceRecovery(scope);
  if (!claim) return {};
  return {
    deviceProgressRecovery: Object.fromEntries(recoveryRows(claim)),
    deviceActivityRecovery: parse(claim.rawActivities[activityStorageKey(set)] ?? null) ?? [],
    deviceRecoveryArchive: { rawProgress: claim.rawProgress, rawActivities: claim.rawActivities },
  };
}

export function readRecoveryRecord(scope: string, id: string) {
  const raw = localStorage.getItem(progressKey(scope, id));
  return { raw, item: parse(raw) as RecoveryRecord | null };
}

export function sendRecovery(
  scope: string, id: string, expectedRaw: string | null, command: RecoveryCommand, send: () => Promise<void>,
) {
  const key = progressKey(scope, id);
  return exclusively(key, async () => {
    if (!ownedClaim(scope) || localStorage.getItem(key) !== expectedRaw) {
      throw new Error("The device recovery changed in another tab. Compare again.");
    }
    // If durable storage fails, leave the existing copy untouched and send no request.
    localStorage.setItem(key, JSON.stringify({ state: "pending", command }));
    await send();
    localStorage.setItem(key, JSON.stringify({ state: "confirmed", command }));
  });
}

export function downloadDeviceRecovery(scope: string) {
  const claim = ownedClaim(scope);
  if (!claim) return;
  const { rawProgress, rawActivities } = claim;
  const url = URL.createObjectURL(new Blob([JSON.stringify({ rawProgress, rawActivities }, null, 2)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "careeros-device-recovery.json";
  link.click();
  URL.revokeObjectURL(url);
}
