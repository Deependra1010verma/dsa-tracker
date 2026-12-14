import { useEffect, useRef, useState } from "react";
import { draftSlot, localKey, readLocal, writeLocal } from "../../utils/drafts";
import { api, ApiError } from "../../utils/storageUtils";
import type { Card } from "../../api/tutor/contract";
import type { Command } from "../../api/career/contract";
import {ProjectStudio} from "./ProjectStudio";
import { Mission } from "./Mission";
import { Planner } from "./Planner";
import { Rounds } from "./Rounds";
import type { View, Save } from "./shared";
import "./career.css";
export default function CareerHub({
  section,
  native,
  openActivity,
}: {
  openActivity: (card: Pick<Card, "destination">) => void;
  section: string;
  native: (key: string, id?: string) => void;
}) {
  const [v, set] = useState<View>(),
    [error, err] = useState(""),
    [busy, wait] = useState(false),
    [clash, conflict] = useState(false),
    [project, select] = useState("");
  const [localFailure, flagLocal] = useState(false);
  const slot = draftSlot("career-operation"),
    [pending, retain] = useState(() => readLocal<Command>(slot));
  const lock = useRef(false);
  async function load() {
    try {
      const data = await api<View>("/api/career");
      set((prev) => (prev && prev.revision > data.revision ? prev : data));
    } catch (e) {
      err((e as Error).message);
    }
  }
  useEffect(() => {
    void load();
  }, [section]);
  async function submit(c: Command) {
    if (lock.current) return false;
    lock.current = true;
    wait(true);
    err("");
    flagLocal(!writeLocal(slot, c));
    retain(c);
    try {
      await api("/api/career", { method: "POST", body: JSON.stringify(c) });
      writeLocal(slot);
      retain(undefined);
      conflict(false);
      await load();
      if (c.action === "round" && c.data.question) {
        writeLocal(localKey("career-round"), c.id);
        location.hash = "career/interviews";
      }
      return true;
    } catch (e) {
      err((e as Error).message);
      if (e instanceof ApiError && [400, 409].includes(e.status)) {
        conflict(true);
        await load();
      }
      return false;
    } finally {
      lock.current = false;
      wait(false);
    }
  }
  const save: Save = (action, data, expected = v?.revision) =>
    pending || expected === undefined
      ? Promise.resolve(false)
      : submit({ id: crypto.randomUUID(), expected, action, data });
  return (
    <div className="career-hub">
      <nav aria-label="Career workspace">
        {[
          ["mission", "Mission control"],
          ["projects", "Project Studio"],
          ["planner", "Study planner"],
          ["interviews", "Interview Lab"],
        ].map(([k, n]) => (
          <a
            key={k}
            aria-current={section === k ? "page" : undefined}
            href={"#career/" + k}
          >
            {n}
          </a>
        ))}
        <a href="#tutor">Study tutor</a>
      </nav>
      {v &&
        (section === "mission" ||
          Math.max(
            v.capacity.bytes / v.capacity.maxBytes,
            v.capacity.events / v.capacity.maxEvents,
          ) >= 0.8) && (
          <details
            open={
              Math.max(
                v.capacity.bytes / v.capacity.maxBytes,
                v.capacity.events / v.capacity.maxEvents,
              ) >= 0.8 || undefined
            }
          >
            <summary>
              Career storage · {v.capacity.events.toLocaleString()} of 2,500
              changes
            </summary>
            <p>
              {v.capacity.bytes.toLocaleString()} of 2,000,000 bytes used. At
              either limit new career writes stop. Existing records remain
              readable. Export a v5 backup from Workspace actions.
            </p>
          </details>
        )}
      {localFailure && pending && (
        <p role="alert">
          Browser storage is unavailable. Keep this tab open until the server
          confirms your change.
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      {busy && <p role="status">Saving to your workspace…</p>}
      {pending && (
        <div>
          <p>Unconfirmed change · {pending.action}</p>
          {!clash && (
            <button disabled={busy} onClick={() => void submit(pending)}>
              Retry original request
            </button>
          )}{" "}
          <button
            disabled={busy}
            onClick={() => {
              writeLocal(slot);
              retain(undefined);
              conflict(false);
              err("");
              void load();
            }}
          >
            Discard request and compare saved state
          </button>
        </div>
      )}
      {!v ? (
        <button onClick={() => void load()}>Load workspace</button>
      ) : (
        <fieldset className="career-body" disabled={busy || !!pending}>
          {section==="projects"?<ProjectStudio v={v} save={save} practice={id=>{select(id);location.hash="career/interviews";}}/>:section === "planner" ? (
            <Planner v={v} save={save} refresh={load} />
          ) : section === "interviews" ? (
            <Rounds v={v} save={save} project={project} native={native} />
          ) : (
            <Mission
              openActivity={openActivity}
              v={v}
              save={save}
              practice={(id) => {
                select(id);
                location.hash = "career/interviews";
              }}
            />
          )}
        </fieldset>
      )}
    </div>
  );
}
