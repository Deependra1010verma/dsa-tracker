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
  continuation?:Snapshot;
  next?: Card;
  session: null | {
    phase: string;
    title?: string;
    completed: number;
    total: number;
  };
  recent: { title: string; hash: string } | null;
  blocks: { start: string; titles: string[]; phase: string }[];
  zone: string;
  due: number;
  reviews: Card[];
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
  const [data, set] = useState<Daily>(),
    [error, fail] = useState(""),
    [retry, attempt] = useState(0);
  useEffect(() => {
    if (settings) return;
    const controller = new AbortController();
    fail("");
    const generation=syncState()?.generation;
    api<Daily>("/api/career/home", { signal: controller.signal })
      .then((daily) => {
        if (controller.signal.aborted) return;
        if (daily.continuation && generation===syncState()?.generation) syncState()?.receive(daily.continuation);
        set(daily);
        onSessionState(!!daily.session);
        writeLocal(localKey("session-return"), !!daily.session);
      })
      .catch((e) => {
        if (!controller.signal.aborted) fail(e.message);
      });
    return () => controller.abort();
  }, [retry, settings, onSessionState]);
  usePositionChanges();
  if (settings) return <>
    <Setup backup={backup} />
    <LegacyRecovery key={draftScope} scope={draftScope} onChanged={onDeviceRecoveryChange} onRecovered={onProgressRecovered} />
  </>;
  const c = data?.next,
    visits = readConceptVisits();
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
        <section className="home-feature">
          <div>
            <p className="home-eyebrow">
              {data.session ? "Current study session" : "Recommended for you"}
            </p>
            <h2>
              {data.session?.title ??
                c?.title ??
                (data.session
                  ? "Review your session"
                  : "Choose your first study session")}
            </h2>
            <p>
              {c?.reason ??
                "Choose your time budget and a subject in the study tutor."}
            </p>
            {c && (
              <small>
                {c.minutes} min estimate · {c.mode}
              </small>
            )}
            <div>
              {c ? (
                <button onClick={() => open(c)}>
                  Open activity <span aria-hidden="true">→</span>
                </button>
              ) : (
                <a href="#tutor">Open tutor</a>
              )}{" "}
              <a href="#tutor">
                {data.session ? "Resume study session" : "Adjust study session"}
              </a>
            </div>
          </div>
          <aside>
            <p className="home-eyebrow">Today’s plan</p>
            {data.blocks.length ? (
              data.blocks.map((b) => (
                <p key={b.start}>
                  <b>
                    {new Date(b.start).toLocaleTimeString([], {
                      timeZone: data.zone,
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </b>{" "}
                  · {b.titles[0]} <small>{b.phase}</small>
                </p>
              ))
            ) : (
              <p>No study block confirmed for today.</p>
            )}
            <a href="#career/planner">Open planner →</a>
          </aside>
        </section>
      )}
      {practice}
      <div className="home-strip">
        <section>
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
          {!data?.session && !cursor && !visits?.recent && !data?.recent && (
            <p>Start a visual lesson to keep your place here.</p>
          )}
        </section>
        <section>
          <h2>Preparation notes</h2>
          {data &&
            (data.due ? (
              <details>
                <summary>{data.due} due review suggestions</summary>
                {data.reviews.map((card) => (
                  <p key={card.key}>
                    <button onClick={() => open(card)}>{card.title}</button> ·{" "}
                    {card.minutes} min
                  </p>
                ))}
                <a href="#tutor">See review options in tutor</a>
              </details>
            ) : (
              <p>No reviews due within this session budget.</p>
            ))}
          {data?.date && (
            <p>
              <a href="#career/mission">
                {data.date.title} · {data.date.date}
              </a>
            </p>
          )}
        </section>
      </div>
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
