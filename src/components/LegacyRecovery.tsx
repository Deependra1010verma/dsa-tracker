import { useEffect, useRef, useState } from "react";
import { legacyChanges, recoveryScopeHeader, type RecoveryCommand, type RecoveryView } from "../api/legacyProgress";
import { claimDeviceRecovery, deviceRecovery, downloadDeviceRecovery, readRecoveryRecord, recoveryRows,
  sendRecovery, type RecoveryRecord } from "../utils/legacyRecovery";
import { api } from "../utils/storageUtils";

type Comparison = { current: RecoveryView; slot: string | null; changes: RecoveryCommand["changes"] };
const labels: Record<string, string> = {
  status: "Status", isPinned: "Bookmarked", solvedAt: "Solved at", revisitAt: "Marked for revisit at",
  lastRevisionAt: "Last revision", nextRevisionAt: "Next revision", revisionCompletedAt: "Revision completed",
  revisionCount: "Revision count", revisionStage: "Revision stage",
};

export function LegacyRecovery({ scope, onChanged, onRecovered }: {
  scope: string; onChanged: (available: boolean) => void; onRecovered: () => void;
}) {
  const [source, setSource] = useState(() => deviceRecovery(scope));
  const [confirmed, setConfirmed] = useState(false);
  const [id, setId] = useState("");
  const [comparison, setComparison] = useState<Comparison>();
  const [pending, setPending] = useState<{ raw: string | null; item: RecoveryRecord | null }>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    function sync(event: StorageEvent) {
      if (event.key?.endsWith("legacy-recovery-owner") || event.key === null) {
        const next = deviceRecovery(scope);
        setSource(next);
        onChanged(next.available && !next.claim);
      }
    }
    window.addEventListener("storage", sync);
    return () => {
      mounted.current = false;
      window.removeEventListener("storage", sync);
    };
  }, [scope, onChanged]);

  if (!source.available) return null;
  const rows = source.claim ? recoveryRows(source.claim) : [];
  const path = `/api/problems/${encodeURIComponent(id)}/legacy-progress`;
  const headers = { [recoveryScopeHeader]: scope };
  const changes = legacyChanges(rows.find(([key]) => key === id)?.[1]);

  function choose(value: string) {
    setId(value);
    setComparison(undefined);
    setMessage("");
    setError("");
    try { setPending(value ? readRecoveryRecord(scope, value) : undefined); }
    catch {
      setPending(undefined);
      setError("Browser storage is unavailable. Recovery needs writable browser storage.");
    }
  }

  async function work(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    setMessage("");
    try { await action(); }
    catch (e) { if (mounted.current) setError(e instanceof Error ? e.message : "Device recovery failed."); }
    finally { if (mounted.current) setBusy(false); }
  }

  async function compare() {
    setComparison(undefined);
    const saved = readRecoveryRecord(scope, id);
    setPending(saved);
    const current = await api<RecoveryView>(path, { headers });
    if (!mounted.current) return;
    if (!current.base || !current.progress) throw new Error("Restart the workspace with the current API before recovering device progress.");
    setComparison({ current, slot: saved.raw, changes });
  }

  async function apply(command: RecoveryCommand, slot: string | null) {
    setComparison(undefined);
    let outcome: "applied" | "matches" | undefined;
    try {
      await sendRecovery(scope, id, slot, command, async () => {
        const result = await api<{ outcome: "applied" | "matches" }>(path, {
          method: "POST", headers, body: JSON.stringify(command),
        });
        if (result.outcome !== "applied" && result.outcome !== "matches") throw new Error("The API did not confirm recovery.");
        outcome = result.outcome;
      });
    } finally {
      if (mounted.current) {
        try { setPending(readRecoveryRecord(scope, id)); }
        catch { setPending(undefined); }
      }
    }
    if (!mounted.current) return;
    onRecovered();
    setMessage(outcome === "applied" ? "Saved progress applied." : "The saved fields already match server progress.");
  }

  return (
    <section className="home-settings" aria-labelledby="device-recovery-heading">
      <h2 id="device-recovery-heading">Saved progress on this device</h2>
      {!source.claim ? <>
        <p>An older version saved problem progress or activity here without identifying its workspace.</p>
        <label><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />{" "}
          This device copy belongs to the workspace I am signed into.</label>
        <p><button disabled={!confirmed || busy} onClick={() => void work(async () => {
          await claimDeviceRecovery(scope);
          if (mounted.current) {
            setSource(deviceRecovery(scope));
            onChanged(false);
          }
        })}>Review device copy</button></p>
      </> : <>
        <p>Compare an entry before applying its saved fields. The original device copy stays available for download.</p>
        <button type="button" onClick={() => {
          try { downloadDeviceRecovery(scope); }
          catch { setError("Browser storage is unavailable."); }
        }}>Download original device copy</button>
        {rows.length > 0 ? <p>
          <label>Saved occurrence{" "}
            <select className="device-recovery-select" value={id} disabled={busy} onChange={e => choose(e.target.value)}>
              <option value="">Choose an entry</option>
              {rows.map(([key, row]) => (
                <option key={key} value={key}>{key} · {legacyChanges(row).status ?? "saved fields"}</option>
              ))}
            </select>
          </label>{" "}
          <button disabled={!id || busy} onClick={() => void work(compare)}>Compare with server</button>
        </p> : <p>Download the original copy to recover activity or entries that could not be read.</p>}
        {pending?.item?.state === "pending" && <p>
          A saved attempt is still unconfirmed.{" "}
          <button disabled={busy} onClick={() => void work(() => apply(pending.item!.command, pending.raw))}>Retry saved attempt</button>
        </p>}
        {pending?.item?.state === "confirmed" && <p>Previously confirmed. The device copy is retained.</p>}
        {comparison && <>
          <h3>{comparison.current.title}</h3>
          {Object.keys(comparison.changes).length ? <>
            <dl>
              {Object.entries(comparison.changes).map(([key, value]) => (
                <div key={key}>
                  <dt>{labels[key]}</dt>
                  <dd>Server {String(Reflect.get(comparison.current.progress, key) ?? "none")} · Device {String(value ?? "none")}</dd>
                </div>
              ))}
            </dl>
            <button disabled={busy} onClick={() => void work(() => apply({
              base: comparison.current.base, changes: comparison.changes,
            }, comparison.slot))}>Apply saved fields</button>
          </> : <p>This entry has no supported progress fields. Its raw data is in the device download.</p>}
        </>}
      </>}
      {busy && <p role="status">Checking device recovery…</p>}
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
