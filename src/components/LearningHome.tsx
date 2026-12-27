import {Guide,type DailyDecision} from "./AdaptivePlan";
import { type Snapshot, syncState, usePositionChanges } from "../theory/positionSync";
import { continuation } from "../theory/continuation";
import { useEffect, useState } from "react";
import type { Card } from "../api/tutor/contract";
import { api } from "../utils/storageUtils";
import { readConceptVisits } from "../theory/conceptVisits";
import { conceptRoute } from "../theory/curriculumRoutes";
import { CoverArt } from "../theory/film/CoverArt";
import { readLocal, writeLocal, localKey } from "../utils/drafts";
import { LegacyRecovery } from "./LegacyRecovery";
import "./learning-home.css";

type Daily = {
  decision:DailyDecision;
  continuation?:Snapshot;
  session: null | {
    phase: string;
    title?: string;
    completed: number;
    total: number;
  };
  recent: { title: string; hash: string } | null;
  blocks: { start: string; titles: string[]; phase: string }[];
  zone: string;
  date?: { date: string; kind: string; title: string };
};
export function Setup({ backup }: { backup: () => void }) {
  const [lang, setLang] = useState(
    () => readLocal<string>(localKey("watch-language")) ?? "en",
  );
  return (
    <section className="home-settings">
      <h2>Study preferences</h2>
      <label>
        Watch &amp; Learn language{" "}
        <select
          value={lang}
          onChange={(e) => {
            writeLocal(localKey("watch-language"), e.target.value);
            setLang(e.target.value);
          }}
        >
          <option value="en">English</option>
          <option value="hinglish">Hinglish</option>
        </select>
      </label>
      <p>
        Playback preferences stay on this browser. Confirmed study sessions and
        career goals belong to your signed-in workspace.
      </p>
      <nav>
        <a href="#tutor">Choose time, goal and learning mode</a>
        <a href="#career/planner">Set weekday and weekend availability</a>
        <a href="#career/mission">Edit career priorities</a>
        <button onClick={backup}>Backup and restore</button>
      </nav>
    </section>
  );
}
export default function LearningHome({
  practice,
  open,
  backup,
  settings,
  onSessionState,
  draftScope,
  onDeviceRecoveryChange,
  onProgressRecovered,
}: {
  practice: React.ReactNode;
  open: (c: Card) => void;
  backup: () => void;
  settings: boolean;
  draftScope: string;
  onDeviceRecoveryChange: (available: boolean) => void;
  onProgressRecovered: () => void;
  onSessionState: (active: boolean) => void;
}) {
  const [full, showWeekly] = useState(false);
  const [weeklyError,setWeeklyError]=useState(false);
  const [data, set] = useState<Daily>(),
    [error, fail] = useState(""),
    [retry, attempt] = useState(0);
  useEffect(() => {
    if (settings) return;
    const controller = new AbortController();
    fail("");
    setWeeklyError(false);
    const generation=syncState()?.generation;
    Promise.resolve(syncState()?.flush()).then(()=>api<Daily>(full?"/api/career/home":"/api/career/home?view=today", { signal: controller.signal }))
      .then((daily) => {
        if (controller.signal.aborted) return;
        if (daily.continuation && generation===syncState()?.generation) syncState()?.receive(daily.continuation);
        set(daily);
        onSessionState(!!daily.session);
        writeLocal(localKey("session-return"), !!daily.session);
      })
      .catch((e) => {
        if (!controller.signal.aborted) {
          if(full && data?.decision.weeklyDeferred) setWeeklyError(true);
          else fail(e.message);
        }
      });
    return () => controller.abort();
  }, [retry, settings, onSessionState,full]);
  usePositionChanges();
  if (settings) return <>
    <Setup backup={backup} />
    <LegacyRecovery key={draftScope} scope={draftScope} onChanged={onDeviceRecoveryChange} onRecovered={onProgressRecovered} />
  </>;
  const visits = readConceptVisits();
  const cursor = continuation();
  return (
    <div className="learning-home">
      {error ? (
        <p role="alert">
          {error} <button onClick={() => attempt((n) => n + 1)}>Retry</button>
        </p>
      ) : !data ? (
        <p role="status">Finding your next study activity…</p>
      ) : (
        <Guide weeklyError={weeklyError} loadWeekly={()=>full?attempt(n=>n+1):showWeekly(true)} key={data.decision.day+data.decision.revision} mode="home" d={data.decision} open={open} refresh={()=>attempt(n=>n+1)}/>
      )}
      {practice}
      {(cursor || visits?.recent || data?.session || data?.recent || data?.blocks.length || data?.date) && <div className="home-strip">
        {(data?.session || cursor || visits?.recent || data?.recent) && <section>
          <h2>Continue learning</h2>
          {data?.session && (
            <p>
              <a href="#tutor">Your {data.session.phase} session</a> ·{" "}
              {data.session.completed}/{data.session.total} activities confirmed
            </p>
          )}
          {cursor ? (
            <p><a href={cursor.hash}>{cursor.title}</a></p>
          ) : visits?.recent && (
            <p>
              <a href={conceptRoute(visits.recent)}>
                {visits.titles?.[visits.recent] ??
                  visits.recent.replace(":", " · ").replaceAll("-", " ")}
              </a>{" "}
              · last opened on this device
            </p>
          )}
          {data?.recent && (
            <p>
              <a href={data.recent.hash}>
                Resume saved episode · {data.recent.title}
              </a>
            </p>
          )}
          {(visits?.opened?.length ?? 0) > 1 && (
            <details>
              <summary>Also opened on this device</summary>
              {visits!.opened
                .filter((id) => id !== visits!.recent)
                .slice(-4)
                .reverse()
                .map((id) => (
                  <p key={id}>
                    <a href={conceptRoute(id)}>
                      {visits!.titles?.[id] ??
                        id.replace(":", " · ").replaceAll("-", " ")}
                    </a>
                  </p>
                ))}
            </details>
          )}
        </section>}
        {(!!data?.blocks.length || data?.date) && <section>
          <h2>On your calendar</h2>
          {data?.blocks.map(b=><p key={b.start}>{new Date(b.start).toLocaleTimeString([], {timeZone:data.zone,hour:"2-digit",minute:"2-digit"})} · {b.titles[0]} · {b.phase}</p>)}
          <a href="#career/mission">Career priorities</a>
          {data?.date && (
            <p>
              <a href="#career/mission">
                {data.date.title} · {data.date.date}
              </a>
            </p>
          )}
        </section>}
      </div>}
      <section>
        <h2>Explore a visual lesson</h2>
        <div className="home-editions">
          {(
            [
              [
                "indexes",
                "Finding One in a Million",
                "Follow an index lookup across storage pages.",
                "#theory/indexes",
              ],
              [
                "network",
                "The Journey of a Click",
                "Trace one request from DNS to HTTP.",
                "#theory/journey",
              ],
              [
                "heap",
                "The Retained Export",
                "Find the reference keeping a job alive.",
                "#theory/jvm",
              ],
            ] as const
          ).map(([kind, title, copy, url]) => (
            <a href={url} key={url}>
              <CoverArt kind={kind} />
              <strong>{title}</strong>
              <span>{copy}</span>
            </a>
          ))}
        </div>
      </section>
      <details>
        <summary>Personalize your workspace</summary>
        <Setup backup={backup} />
      </details>
    </div>
  );
}
