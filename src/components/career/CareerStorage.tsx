import { useState } from "react";
import { api } from "../../utils/storageUtils";
import type { View, Save } from "./shared";

export function CareerStorage({
  v,
  save,
  locked,
}: {
  v: View;
  save: Save;
  locked: boolean;
}) {
  const c = v.capacity,
    s = c.studio;
  const [confirmed, confirm] = useState(false);
  return (
    <details open={c.near || undefined} className="career-storage">
      <summary>
        Career storage · {c.events.toLocaleString()} of{" "}
        {c.maxEvents.toLocaleString()} changes
      </summary>
      <p>
        Edition {c.edition} · {c.bytes.toLocaleString()} of{" "}
        {c.maxBytes.toLocaleString()} bytes used.{" "}
        {(c.maxEvents - c.events).toLocaleString()} changes and{" "}
        {(c.maxBytes - c.bytes).toLocaleString()} bytes remain.
      </p>
      <p>
        Project Studio uses {s.changes.toLocaleString()} of{" "}
        {s.maxChanges.toLocaleString()} saves and {s.bytes.toLocaleString()} of{" "}
        {s.maxBytes.toLocaleString()} bytes within this allowance.
      </p>
      {c.near && (
        <p role="status">
          {c.events === c.maxEvents || c.bytes === c.maxBytes
            ? "Career storage is full."
            : s.changes === s.maxChanges || s.bytes === s.maxBytes
              ? "Project storage is full."
              : "Storage is running low."}{" "}
          New saves stop at either applicable limit. Archiving preserves history
          and does not free space. Saved records remain readable.
        </p>
      )}
      {c.canExpand && (
        <fieldset disabled={locked}>
          <legend>Expand private storage</legend>
          <p>
            First keep a private v5 backup using Workspace actions. This
            one-time change doubles both allowances to 5,000 changes and
            4,000,000 bytes overall, including up to 2,800 project saves and
            2,400,000 project bytes. It adds one history entry.
          </p>
          <p>
            Older releases cannot read the expanded workspace. For a return to
            the earlier edition, restore the earlier backup to a separate
            database. Later work stays in this edition.
          </p>
          <label>
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => confirm(e.target.checked)}
            />{" "}
            I understand the backup and compatibility changes.
          </label>
          <button
            disabled={!confirmed}
            onClick={() =>
              void save(
                "expand-capacity",
                { edition: 2, confirmed: true },
                v.revision,
              )
            }
          >
            Enable expanded storage
          </button>
        </fieldset>
      )}
      <p>
        Keep v5 backups private. MongoDB backups above 3.8 MB require the direct
        recovery command. See Backup and restore for limits.
      </p>
    </details>
  );
}

type Page = { rows: View["centerHistory"][string]; total: number };
export function LongHistory({
  id,
  revision,
  children,
}: {
  id: string;
  revision: number;
  children: (rows: Page["rows"]) => React.ReactNode;
}) {
  const [page, set] = useState<Page>();
  const [start, move] = useState(0),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  async function load(offset: number) {
    if (busy) return;
    wait(true);
    fail("");
    try {
      const data = await api<Page>(
        "/api/career/history/" +
          id +
          "?revision=" +
          revision +
          "&offset=" +
          offset,
      );
      set(data);
      move(offset);
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <section className="career-history" aria-label="Chronological history">
      <button
        aria-expanded={!!page}
        disabled={busy}
        onClick={() => {
          if (page) {
            set(undefined);
            fail("");
          } else void load(0);
        }}
      >
        {page ? "Close history" : "Chronological history"}
      </button>
      {error && <p role="alert">{error}</p>}
      <span role="status">
        {busy
          ? " Loading private history…"
          : page
            ? " Changes " +
              (start + 1) +
              "–" +
              (start + page.rows.length) +
              " of " +
              page.total
            : ""}
      </span>
      {page && (
        <>
          <div>
            <button
              disabled={busy || !start}
              onClick={() => void load(Math.max(0, start - 25))}
            >
              Earlier changes
            </button>
            <button
              disabled={busy || start + page.rows.length >= page.total}
              onClick={() => void load(start + page.rows.length)}
            >
              Later changes
            </button>
            <button
              disabled={busy || start + page.rows.length >= page.total}
              onClick={() => void load(Math.floor((page.total - 1) / 25) * 25)}
            >
              Latest changes
            </button>
          </div>
          {children(page.rows)}
        </>
      )}
    </section>
  );
}
