export const weeklyTargets = [3, 5, 7, 10, 14, 21] as const;
export const studyPreferencesId = "study";

export type StudyPreferences = {
  weeklyGoal: number;
  focus: string;
  sessionSize: "balanced" | "short";
  interviewDate: string;
};

export type StoredStudyPreferences = StudyPreferences & {
  _id: typeof studyPreferencesId;
  version: string;
};

export const defaultStudyPreferences: Readonly<StudyPreferences> = {
  weeklyGoal: 7,
  focus: "graphs-dp",
  sessionSize: "balanced",
  interviewDate: "",
};

export const studyPreferenceKeys = ["weeklyGoal", "focus", "sessionSize", "interviewDate"] as const;
export const legacyStudyPreferenceKeys = {
  weeklyGoal: "dsa-weekly-target",
  focus: "dsa-study-focus",
  sessionSize: "dsa-session-size",
  interviewDate: "dsa-interview-date",
};
export const studyPreferenceMigrationKey = "study-preferences-legacy-handled";

export function validStudyPreference(key: typeof studyPreferenceKeys[number], value: unknown) {
  switch (key) {
    case "weeklyGoal":
      return typeof value === "number" && weeklyTargets.some((goal) => goal === value);
    case "focus":
      return typeof value === "string" && /^[\w-]{1,128}$/.test(value);
    case "sessionSize":
      return value === "balanced" || value === "short";
    case "interviewDate":
      if (value === "") return true;
      if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
      const date = new Date(value + "T00:00:00.000Z");
      return Number.isFinite(+date) && date.toISOString().slice(0, 10) === value;
  }
}

export function preferenceValues(values: StudyPreferences): StudyPreferences {
  const { weeklyGoal, focus, sessionSize, interviewDate } = values;
  return { weeklyGoal, focus, sessionSize, interviewDate };
}

export function validStudyPreferences(value: unknown): value is StudyPreferences {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
    Object.keys(value).length !== studyPreferenceKeys.length) return false;
  const values = value as Record<string, unknown>;
  return studyPreferenceKeys.every((key) => Object.hasOwn(values, key) && validStudyPreference(key, values[key]));
}

export function sameStudyPreferences(left: StudyPreferences, right: StudyPreferences) {
  return studyPreferenceKeys.every((key) => left[key] === right[key]);
}

export function validPreferenceVersion(version: unknown): version is string {
  return typeof version === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(version);
}
