import { useCallback, useEffect, useRef, useState } from "react";
import {
  defaultStudyPreferences, legacyStudyPreferenceKeys, preferenceValues, sameStudyPreferences,
  studyPreferenceKeys, studyPreferenceMigrationKey, validStudyPreference,
  type StoredStudyPreferences, type StudyPreferences,
} from "../api/studyPreferences";
import { draftSlot, legacyPreference, localKey, readLocal, writeLocal } from "../utils/drafts";
import { api, ApiError } from "../utils/storageUtils";

export const studyPreferenceLabels = {
  weeklyGoal: "Weekly goal",
  focus: "Practice focus",
  sessionSize: "Session size",
  interviewDate: "Interview date",
};

type Changes = Partial<StudyPreferences>;
type Draft = { base: StoredStudyPreferences | null; changes: Changes; adoptLocal?: true };
type Response = { preferences: StoredStudyPreferences | null };
const route = "/api/study-preferences";

function legacySettings(marker: string) {
  const values: Changes = {};
  let needsApproval = false;
  if (readLocal<boolean>(marker)) return { values, needsApproval };
  try {
    for (const key of studyPreferenceKeys) {
      const oldKey = legacyStudyPreferenceKeys[key];
      const scoped = localStorage.getItem(localKey(oldKey));
      const raw = scoped ?? legacyPreference(oldKey);
      if (raw === null) continue;
      const value = key === "weeklyGoal" ? Number(raw) : raw;
      if (validStudyPreference(key, value)) {
        Object.assign(values, { [key]: value });
        // Very old keys carry no workspace identity. Require adoption by the owner.
        if (scoped === null) needsApproval = true;
      }
    }
  } catch {
    // Synced values and new drafts do not depend on legacy browser storage.
  }
  return { values, needsApproval };
}

const desiredValues = (draft: Draft) => ({
  ...preferenceValues(draft.base ?? defaultStudyPreferences), ...draft.changes,
});

export function useStudyPreferences() {
  const [slot] = useState(() => draftSlot("study-preferences"));
  const [marker] = useState(() => localKey(studyPreferenceMigrationKey));
  const [remote, setRemote] = useState<StoredStudyPreferences | null>();
  const [legacy, setLegacy] = useState(() => legacySettings(marker));
  const [draft, setDraft] = useState(() => readLocal<Draft>(slot));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [readError, setReadError] = useState("");
  const [notice, setNotice] = useState("");
  const mounted = useRef(false);
  const writing = useRef(false);
  const sequence = useRef(0);

  const dismissLegacy = useCallback(() => {
    writeLocal(marker, true);
    setLegacy({ values: {}, needsApproval: false });
  }, [marker]);

  const reading = useRef<number | undefined>(undefined);
  const refresh = useCallback(async () => {
    if (writing.current || reading.current === sequence.current) return;
    const run = ++sequence.current;
    reading.current = run;
    try {
      const { preferences } = await api<Response>(route);
      if (!mounted.current || run !== sequence.current) return;
      setRemote(preferences);
      setLegacy(legacySettings(marker));
      setReadError("");
    } catch {
      if (mounted.current && run === sequence.current)
        setReadError("Could not load synced study settings. Retry when you reconnect.");
    } finally {
      if (reading.current === run) reading.current = undefined;
    }
  }, [marker]);

  useEffect(() => {
    mounted.current = true;
    void refresh();
    const refreshVisible = () => { if (!document.hidden) void refresh(); };
    const interval = window.setInterval(refreshVisible, 30_000);
    window.addEventListener("focus", refreshVisible);
    window.addEventListener("online", refreshVisible);
    document.addEventListener("visibilitychange", refreshVisible);
    return () => {
      mounted.current = false;
      sequence.current++;
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshVisible);
      window.removeEventListener("online", refreshVisible);
      document.removeEventListener("visibilitychange", refreshVisible);
    };
  }, [refresh]);

  const acknowledge = useCallback((confirmed: Draft) => {
    if (JSON.stringify(readLocal<Draft>(slot)) === JSON.stringify(confirmed)) writeLocal(slot);
    if (confirmed.adoptLocal) dismissLegacy();
    setDraft(undefined);
    setError("");
    setNotice(confirmed.adoptLocal ? "Device settings synced." : "Study settings saved.");
  }, [slot, dismissLegacy]);

  const save = useCallback(async (pending: Draft) => {
    if (writing.current) return;
    writing.current = true;
    sequence.current++;
    setDraft(pending);
    const recoverable = writeLocal(slot, pending);
    setSaving(true);
    setError("");
    setNotice("");
    let changedElsewhere = false;
    try {
      const { preferences } = await api<Response>(route, {
        method: "PUT",
        body: JSON.stringify({ expectedVersion: pending.base?.version ?? null, values: desiredValues(pending) }),
      });
      if (mounted.current) {
        setRemote(preferences);
        setReadError("");
        acknowledge(pending);
      }
    } catch (failure) {
      changedElsewhere = failure instanceof ApiError && failure.status === 409;
      if (mounted.current) {
        setError(changedElsewhere
          ? "Study settings changed elsewhere. Your edits are available to review."
          : recoverable ? "Study settings were not confirmed. Your edits are saved on this device."
          : "Study settings were not confirmed. Keep this tab open to retry your edits.");
      }
    } finally {
      writing.current = false;
      if (mounted.current) {
        setSaving(false);
        if (changedElsewhere) void refresh();
      }
    }
  }, [slot, acknowledge, refresh]);

  useEffect(() => {
    if (saving || remote === undefined) return;
    // A refresh can confirm a completed save whose response was lost.
    if (draft) {
      if (remote && sameStudyPreferences(remote, desiredValues(draft))) acknowledge(draft);
      return;
    }
    if (Object.keys(legacy.values).length === 0) return;
    if (remote === null) {
      if (!legacy.needsApproval) void save({ base: null, changes: legacy.values, adoptLocal: true });
    } else if (sameStudyPreferences(remote, { ...remote, ...legacy.values })) {
      dismissLegacy();
    }
  }, [remote, legacy, draft, saving, save, acknowledge, dismissLegacy]);

  const conflict = !!draft && remote !== undefined && (draft.base?.version ?? null) !== (remote?.version ?? null);
  const values = remote ?? defaultStudyPreferences;

  return {
    values, draft, saving, error, readError, notice, conflict, refresh,
    ready: remote !== undefined,
    hasSyncedSettings: Boolean(remote),
    legacyConflict: !draft && remote !== undefined && (
      remote ? !sameStudyPreferences(remote, { ...remote, ...legacy.values }) : legacy.needsApproval
    ) ? legacy.values : undefined,
    edit: (changes: Changes) => { if (remote !== undefined && !draft) void save({ base: remote, changes }); },
    adoptLegacy: () => { if (remote !== undefined) void save({ base: remote, changes: legacy.values, adoptLocal: true }); },
    dismissLegacy,
    retry: () => { if (draft) void save(draft).then(() => void refresh()); },
    applyToLatest: () => { if (draft && remote !== undefined) void save({ ...draft, base: remote }); },
    discard: () => {
      if (draft?.adoptLocal) dismissLegacy();
      writeLocal(slot);
      setDraft(undefined);
      setError("");
      setNotice("");
      void refresh();
    },
  };
}
