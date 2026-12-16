import { checkPlan, planSet } from "./personalPlan.js";
export const browserBackupBytes = 3_800_000;
export const recoveryBackupBytes = 32_000_000;
export const currentBackupVersion = 5;

export const preferenceRules: Record<string, RegExp> = {
  "dsa-session-size": /^(short|balanced)$/,
  "dsa-weekly-target": /^(3|5|7|10|14|21)$/,
  "dsa-study-focus": /^[\w-]{1,128}$/,
  "dsa-interview-date": /^(\d{4}-\d\d-\d\d)?$/,
  dsa_srs_preset: /^(standard|aggressive|relaxed)$/,
  "dsa-theme": /^(light|dark)$/,
};

export type BackupPreferences = Record<string, string>;

export function validBackupPreferences(
  value: unknown,
): value is BackupPreferences {
  return (
    !!value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.entries(value).every(([key, setting]) => {
      if (typeof setting !== "string") return false;
      const set = planSet(key);
      if (!set)
        return (
          Object.hasOwn(preferenceRules, key) &&
          preferenceRules[key].test(setting)
        );
      try {
        checkPlan(setting, set);
        return true;
      } catch {
        return false;
      }
    })
  );
}
