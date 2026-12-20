import {Assessments, SessionClock} from "./Assessments";

import {CareerStorage} from "./CareerStorage";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { draftSlot, localKey, readLocal, writeLocal } from "../../utils/drafts";
import { api, ApiError } from "../../utils/storageUtils";
import type { Card } from "../../api/tutor/contract";
import type { Command } from "../../api/career/contract";
import type { View, Save } from "./shared";
import "./career.css";
const Mission = lazy(() => import("./Mission").then(m => ({ default: m.Mission })));
const ProjectStudio = lazy(() => import("./ProjectStudio").then(m => ({ default: m.ProjectStudio })));
const Rounds = lazy(() => import("./Rounds").then(m => ({ default: m.Rounds })));
const Planner = lazy(() => import("./Planner").then(m => ({ default: m.Planner })));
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
      data.receivedAt=Date.now();
      set((prev) => (prev && prev.revision > data.revision ? prev : data));
    } catch (e) {
      err((e as Error).message);
    }
  }
  useEffect(() => {
    if (section !== "interviews") select("");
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
      if(c.action==="defense" && c.data.op==="start"){
        writeLocal(localKey("career-round"), c.id);
        if (/^#career\/interviews\/(decision|external)\//.test(location.hash)) {
          const state=history.state;
          location.hash="career/interviews";
          if (state?.hubReturn) history.replaceState(state,"");
        }
        window.dispatchEvent(new Event("decision-started"));
      }
      if (c.action === "round" && c.data.question) {
        writeLocal(localKey("career-round"), c.id);
        const state=history.state;
        location.hash = "career/interviews";
        if (state?.hubReturn) history.replaceState(state,"");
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
          ["interviews", "Interview Lab"],["assessments","Assessment sessions"],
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
      {v && (section==="mission"||v.capacity.near) && (
        <CareerStorage key={v.revision} v={v} save={save} locked={busy||!!pending}/>
      )}
      {localFailure && pending && (
        <p role="alert">
          Browser storage is unavailable. Keep this tab open until the server
          confirms your change.
        </p>
      )}
      {error && <p role="alert">{pending?.action==="studio" && (clash?"Save rejected or conflict detected · ":"Save unconfirmed · ")}{error}</p>}
      {busy && <p role="status">Sync pending · Saving to your workspace…</p>}
      {pending && (
        <div>
          <p>{busy?"Synchronization pending":"Save failed or response missing"} · {pending.action}</p>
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
        error ? <button onClick={() => { err(""); void load(); }}>Load workspace</button>
          : <p role="status">Loading career records…</p>
      ) : (
        <fieldset className="career-body" disabled={busy || !!pending}>
          <Suspense fallback={<p role="status">Opening career section…</p>}>
          {section==="assessments"?<Assessments v={v} save={save}/>:section==="projects"?<ProjectStudio v={v} save={save} practice={id=>{select(id);location.hash="career/interviews";}}/>:section === "planner" ? (
            <Planner v={v} save={save} refresh={load} />
          ) : section === "interviews" ? (
            <><SessionClock key={v.serverNow} current={v.mocks.at(-1)} now={v.serverNow}/><Rounds v={v} save={save} project={project} native={native} /></>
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
          </Suspense>
        </fieldset>
      )}
    </div>
  );
}
