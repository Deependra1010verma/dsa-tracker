import { planKeys, planSet, checkPlan } from "../api/personalPlan";
import { useLayoutEffect, useRef, useState } from "react";
import { useDialog } from "../hooks/useDialog";
import { api } from "../utils/storageUtils";
import { localKey, legacyPreference, writeLocal } from "../utils/drafts";
import { legacyStudyPreferenceKeys, studyPreferenceMigrationKey } from "../api/studyPreferences";

import { browserBackupBytes, currentBackupVersion, preferenceRules, validBackupPreferences,
  type BackupPreferences as Preferences } from "../api/backupFormat";

type FileData = {
  format: string;
  version: number;
  records: unknown;
  devicePreferences?: Preferences;
};
type Preview = {
  token: string;
  report: {
    added: number;
    updated: number;
    skipped: number;
    conflictCount: number;
    conflicts: { table: string; id: string }[];
    counts: Record<string, number>;
  };
};
const prefKey = (key: string) => (key === "dsa-theme" ? key : localKey(key));
const syncedLegacyKeys = new Set(Object.values(legacyStudyPreferenceKeys));
function preferences(version: number, includePlans: boolean) {
  const result: Preferences = {};
  for (const [k, rule] of Object.entries(preferenceRules)) {
    if (version >= 3 && syncedLegacyKeys.has(k)) continue;
    const v = localStorage.getItem(prefKey(k)) ?? legacyPreference(k);
    if (v !== null && rule.test(v)) result[k] = v;
  }
  if (includePlans) {
    if (version !== 5) throw new Error("Choose version 5 to include personal practice plans.");
    for (const key of planKeys) {
      const raw = localStorage.getItem(prefKey(key));
      if (raw !== null) result[key] = JSON.stringify(checkPlan(raw, planSet(key)!));
    }
  }
  return result;
}
export function BackupDialog({
  onClose,
  onRestored,
}: {
  onClose: () => void;
  onRestored: () => void;
}) {
  const [includePlans, setIncludePlans] = useState(false);
  const dialog = useDialog<HTMLDivElement>(true, onClose);
  const [file, setFile] = useState<FileData>(),
    [preview, setPreview] = useState<Preview>();
  const [busy, setBusy] = useState(""),
    [error, setError] = useState(""),
    [result, setResult] = useState("");
  // Disabling or removing the initiating control can drop keyboard focus
  // onto the document body. Keep Escape and Tab within this modal.
  const feedback = useRef<HTMLParagraphElement>(null);
  useLayoutEffect(() => {
    if (document.activeElement !== document.body) return;
    const target = feedback.current ?? dialog.current?.querySelector("button");
    target?.focus();
  }, [busy, result, error, preview, dialog]);
  const [archived, setArchived] =
    useState<{ id: string; type: string; title: string; at: string }[]>();
  async function loadArchives() {
    setArchived(
      (await api<{ records: NonNullable<typeof archived> }>("/api/archives"))
        .records,
    );
  }
  async function task(status: string, work: () => Promise<void>) {
    setBusy(status);
    setError("");
    setResult("");
    try {
      await work();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Backup operation failed.");
    } finally {
      setBusy("");
    }
  }
  async function download(version = currentBackupVersion) {
    const data = await api<FileData>("/api/backup/export?version=" + version, {
      method: "POST",
      body: JSON.stringify({ devicePreferences: preferences(version,includePlans) }),
    });
    const blob = new Blob([JSON.stringify(data)], { type: "application/json" });
    const url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download =
      "dsa-workspace-v" + data.version + "-" + new Date().toISOString().slice(0, 10) + ".json";
    a.click();
    setResult("Workspace backup prepared. Check your browser downloads for " + a.download + ".");
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function inspect(f: File) {
    setPreview(undefined);
    setFile(undefined);
    if (f.size > browserBackupBytes) {
      throw new Error("This file exceeds the 3.8 MB browser limit. Use the direct database recovery command in the deployment checklist.");
    }
    let data: FileData;
    try {
      data = JSON.parse(new TextDecoder("utf-8", {fatal:true}).decode(await f.arrayBuffer()));
    } catch {
      throw new Error("This backup is incomplete or invalid JSON. Select the original file.");
    }
    if (!data || data.format !== "dsa-workspace") throw new Error("Select a DSA workspace backup.");
    if (data.version !== 1 && data.version !== 2 && data.version !== 3 && data.version !== 4 && data.version !== currentBackupVersion) {
      throw new Error("Unsupported backup version. Use a compatible application release.");
    }
    if (data.devicePreferences !== undefined && !validBackupPreferences(data.devicePreferences)) {
      throw new Error("Invalid device preferences.");
    }
    const info = await api<Preview>("/api/backup/preview", {
      method: "POST",
      body: JSON.stringify({ backup: data }),
    });
    setFile(data);
    setPreview(info);
  }
  async function apply() {
    const response = await api<Preview>("/api/backup/apply", {
      method: "POST",
      body: JSON.stringify({ backup: file, token: preview?.token }),
    });
    setPreview(undefined);
    setFile(undefined);
    let copied = 0,
      kept = 0;
    try {
      for (const [k, v] of Object.entries(file?.devicePreferences ?? {})) {
        if ((file?.version ?? 0) >= 3 && syncedLegacyKeys.has(k)) continue;
        if (planSet(k)) {
          const key = prefKey(k);
          await navigator.locks.request(key, () => {
            if (localStorage.getItem(key) !== null) { kept++; return; }
            localStorage.setItem(key, v);
            copied++;
          });
        } else if (localStorage.getItem(prefKey(k)) === null && legacyPreference(k) === null) {
          localStorage.setItem(prefKey(k), v);
          if (syncedLegacyKeys.has(k)) writeLocal(localKey(studyPreferenceMigrationKey));
          copied++;
        } else kept++;
      }
    } catch {
      setError(
        "Database restore completed. Device preferences could not be written.",
      );
    }
    setResult(
      "Restore completed. " +
        response.report.added +
        " added, " +
        response.report.skipped +
        " already present. " +
        copied +
        " device settings restored, " +
        kept +
        " retained.",
    );
    onRestored();
  }
  return (
    <div className="gnote-modal-backdrop">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Backup and restore"
        ref={dialog}
        className="gnote-modal-dialog notebook"
      >
        <header className="gnote-modal-header">
          <h3>Backup and restore</h3>
          <button onClick={onClose} aria-label="Close backup dialog">
            ×
          </button>
        </header>
        <div className="gnote-modal-form backup-form">
          <p>
            Download your study records, notes, revisions, interviews, tutor sessions and career history together. Keep this private file somewhere safe.
          </p>
          <p>
            This browser supports workspace files up to 3.8 MB. Direct MongoDB
            recovery supports up to 32 MB. A backup contains private history, including archived records.
          </p>
          <details>
            <summary>Recover a larger workspace</summary>
            <p>Use npm run workspace:backup with explicit database credentials in a private terminal. Export outside the checkout. Preview against a separate destination, check the counts and apply only with that preview token. Keep the source intact until a second preview shows zero additions and no conflicts.</p>
            <p>Above 32 MB use the independent BSON snapshot procedure. Never split or hand-edit a backup. See docs/data-reliability.md.</p>
          </details>
          <p>
            Expanded career storage and personal practice plans need a compatible v5 reader.
          </p>
          <label className="backup-plans">
            <input type="checkbox" checked={includePlans} disabled={!!busy}
              onChange={event=>setIncludePlans(event.target.checked)} />
            Include monthly targets and collections
          </label>
          <p>
            This sends saved plans from all sets on this browser to the workspace API for this private download only.
            For a larger backup, export plans separately from Home.
          </p>
          <button
            className="primary-btn"
            disabled={Boolean(busy)}
            onClick={() => void task("Preparing workspace backup…", download)}
          >
            Download workspace backup
          </button>
          <details>
            <summary>Restore with an older release</summary>
            <p>Version 4 downloads require a workspace without interview assessments or Core Java evidence and notebook links.</p>
            <button disabled={Boolean(busy)} onClick={() => void task("Checking version 4 compatibility…", () => download(4))}>
              Download version 4 backup
            </button>
            <p>Version 3 downloads require a workspace without Java lesson evidence or links to lesson notes.</p>
            <button disabled={Boolean(busy)} onClick={() => void task("Checking version 3 compatibility…", () => download(3))}>
              Download version 3 backup
            </button>
            <p>Version 1 downloads are available when all records fit the Phase 3A schema.</p>
            <button disabled={Boolean(busy)} onClick={() => void task("Checking Phase 3A compatibility…", () => download(1))}>
              Download Phase 3A-compatible backup
            </button>
          </details>
          <label>
            Preview a workspace backup
            <input
              type="file"
              accept=".json,application/json"
              disabled={Boolean(busy)}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void task("Validating backup and comparing records…", () => inspect(f));
                e.target.value = "";
              }}
            />
          </label>
          {preview && (
            <section>
              <h4>Restore preview</h4>
              <p>{file?.version === 1 ? "Legacy version 1 · schema checked, checksum unavailable" : `Version ${file?.version} · checksum verified`}</p>
              <p>
                {preview.report.added} to add · {preview.report.updated} to
                update · {preview.report.skipped} identical ·{" "}
                {preview.report.conflictCount} conflicts
              </p>
              <ul>
                {Object.entries(preview.report.counts).map(([t, n]) => (
                  <li key={t}>
                    {t} · {n} to add
                  </li>
                ))}
              </ul>
              {preview.report.conflictCount > 0 && (
                <details>
                  <summary>Conflicting records{preview.report.conflictCount > preview.report.conflicts.length
                    ? " · showing the first " + preview.report.conflicts.length : ""}</summary>
                  <ul>
                    {preview.report.conflicts.map((c) => (
                      <li key={c.table + c.id}>
                        {c.table} · {c.id}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
              <p>
                {Object.keys(file?.devicePreferences ?? {}).some(planSet) &&
                  "This backup includes personal plans. Only sets without a local plan will receive them. "}
                Existing device settings take precedence. Use an empty recovery
                database if record identities conflict.
              </p>
              <button
                disabled={Boolean(busy) || preview.report.conflictCount > 0}
                onClick={() => void task("Restoring records in one operation…", apply)}
              >
                Confirm restore
              </button>
            </section>
          )}
          <details
            onToggle={(e) => {
              if (e.currentTarget.open) void task("Loading archived records…", loadArchives);
            }}
          >
            <summary>Archived records</summary>
            {archived?.length === 0 && <p>No archived records.</p>}
            {archived?.map((a) => (
              <div className="archive-row" key={a.type + a.id}>
                <span>
                  {a.title} · {a.type} · {new Date(a.at).toLocaleDateString()}
                </span>
                <button
                  disabled={Boolean(busy)}
                  onClick={() =>
                    void task("Restoring archived record…", async () => {
                      await api(
                        "/api/archives/" +
                          a.type +
                          "/" +
                          encodeURIComponent(a.id) +
                          "/restore",
                        { method: "POST" },
                      );
                      await loadArchives();
                      onRestored();
                      setResult("Restored " + a.title);
                    })
                  }
                >
                  Restore
                </button>
              </div>
            ))}
          </details>
          {busy && <p role="status">{busy}</p>}
          {result && <p ref={feedback} tabIndex={-1} role="status">{result}</p>}
          {error && <p ref={feedback} tabIndex={-1} role="alert">{error}</p>}
        </div>
      </div>
    </div>
  );
}
