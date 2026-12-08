import { useCallback, useEffect, useRef, useState } from "react";
import { PredictionReveal } from "../components/PredictionReveal";
import {
  beginning,
  bookingTrace,
  episode,
  restorePosition,
  type Passenger,
} from "./episode";
import { Timeline, useTimeline } from "./Timeline";
import "./studio.css";
import { ticketScenes, ticketFrames } from "../api/theory/contract";
import type { PlayerPractice } from "./PlayerPractice";

const bookmark = "careeros.theory-preview." + episode.ref;
function initialPosition(key = bookmark) {
  try {
    return restorePosition(JSON.parse(localStorage.getItem(key) ?? "null"));
  } catch {
    return beginning;
  }
}

function Carriage({ owner }: { owner: Passenger | null }) {
  return (
    <svg
      viewBox="0 0 420 196"
      className="carriage"
      role="img"
      aria-label={
        "Coach seat map. 14A " +
        (owner ? "belongs to request " + owner : "is the last open seat")
      }
    >
      <defs>
        <pattern
          id="paperGrid"
          width="12"
          height="12"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M12 0H0V12"
            fill="none"
            stroke="currentColor"
            opacity=".12"
          />
        </pattern>
      </defs>
      <rect
        x="1"
        y="1"
        width="418"
        height="194"
        rx="3"
        fill="url(#paperGrid)"
      />
      <rect
        x="14"
        y="34"
        width="392"
        height="132"
        rx="25"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M16 101H404"
        stroke="currentColor"
        strokeDasharray="3 6"
        opacity=".5"
      />
      {[10, 11, 12, 13, 14, 15, 16, 17].map((row, i) => (
        <g key={row} transform={"translate(" + (35 + 46 * i) + " 0)"}>
          <text x="13" y="24" textAnchor="middle">
            {row}
          </text>
          {[0, 1].map((side) => {
            const target = row === 14 && side === 0;
            return (
              <g
                key={side}
                transform={"translate(0 " + (side ? 115 : 53) + ")"}
              >
                <rect
                  x="0"
                  y="0"
                  width="28"
                  height="32"
                  rx="5"
                  fill={target ? "#17382d" : "none"}
                  stroke="currentColor"
                  strokeWidth={target ? 3 : 1}
                />
                <path
                  d="M3 24H25"
                  stroke={target ? "#f8dda1" : "currentColor"}
                />
                <text
                  x="14"
                  y="17"
                  textAnchor="middle"
                  fill={target ? "#fff3d7" : "currentColor"}
                >
                  {target ? (owner ?? "•") : "×"}
                </text>
              </g>
            );
          })}
        </g>
      ))}
      <text x="18" y="186">
        COACH 02
      </text>
      <text x="402" y="186" textAnchor="end">
        SEAT PLAN / A + B
      </text>
    </svg>
  );
}

function Ticket({ owner = null }: { owner?: Passenger | null }) {
  return (
    <figure className="ticket">
      <figcaption>
        <span>Nightline Express</span>
        <span>23:58</span>
      </figcaption>
      <div className="ticket-body">
        <div className="ticket-title">
          <span>Seat 14A</span>
          <span className="ticket-status">
            {owner ? "Claimed · " + owner : "Available"}
          </span>
        </div>
        <Carriage owner={owner} />
      </div>
      <div className="ticket-foot">
        <span>Overnight service</span>
        <span>Coach 02</span>
      </div>
    </figure>
  );
}

function Recall({ practice }: { practice?: PlayerPractice }) {
  const key = bookmark + ".recall";
  const [draft, setDraft] = useState(() => {
    if (practice) return "";
    try {
      return sessionStorage.getItem(key) ?? "";
    } catch {
      return "";
    }
  });
  const [storageError, setStorageError] = useState(false);
  const [rubric, setRubric] = useState(false);
  return (
    <section className="recall sheet">
      <p className="eyebrow">Interview practice</p>
      <h2 tabIndex={-1}>One invitation left.</h2>
      <label htmlFor="recall">
        Two workers redeem the last invitation. Describe the database operation
        and the response each worker may send. What if the winning transaction
        rolls back?
      </label>
      <textarea
        id="recall"
        rows={4}
        maxLength={2000}
        value={practice ? (practice.recall.invitation ?? "") : draft}
        onChange={(event) => {
          const value = event.target.value;
          if (practice) {
            practice.onRecall("invitation", value);
            return;
          }
          setDraft(value);
          try {
            sessionStorage.setItem(key, value);
            setStorageError(false);
          } catch {
            setStorageError(true);
          }
        }}
      />
      <p className="muted">
        {storageError
          ? "Tab storage is unavailable. Keep a copy of your answer."
          : practice
            ? "Ungraded practice draft. Save progress to resume on another device."
            : "Private practice draft in this tab. Your explanation is ungraded."}
      </p>
      <button
        onClick={() => {
          if (!rubric && practice && !practice.recallExposed)
            practice.onRevealRecall();
          setRubric(!rubric);
        }}
        aria-expanded={
          rubric &&
          (!practice || practice.recallExposed) &&
          (!practice || practice.recallExposed)
        }
      >
        {rubric ? "Hide comparison" : "Compare with the rubric"}
      </button>
      {rubric && (!practice || practice.recallExposed) && (
        <ul>
          <li>
            Put the availability condition in the write against the unique
            invitation row.
          </li>
          <li>
            One affected row and a successful commit permit success. Zero rows
            means unavailable.
          </li>
          <li>
            A rollback leaves the invitation available. Handle errors and retry
            with a fresh decision. Duplicate delivery needs its own request
            identity.
          </li>
        </ul>
      )}
    </section>
  );
}

type StudyControls = {
  id: string;
  ready: boolean;
  onReady: () => void;
  onFinish: () => void;
};

export function Studio({
  study,
  practice,
}: {
  study?: StudyControls;
  practice?: PlayerPractice;
}) {
  const Body = practice ? "div" : "main";
  const positionKey = study
    ? "careeros.theory-evaluation.position." + study.id
    : bookmark;
  const [pos, setPos] = useState(() => {
    if (!practice) return initialPosition(positionKey);
    const initial = practice.initial;
    return initial
      ? restorePosition({
          chapter: ticketScenes.findIndex((scene) => scene === initial.scene),
          step: ticketFrames.findIndex((frame) => frame === initial.frame),
          first: initial.scenario,
        })
      : beginning;
  });
  const [hinglish, setHinglish] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const { chapter, step, first } = pos;
  const chapterHeading = useRef<HTMLDivElement>(null);
  const previousChapter = useRef(chapter);
  useEffect(() => {
    if (previousChapter.current !== chapter) {
      chapterHeading.current?.querySelector("h2")?.focus();
      previousChapter.current = chapter;
    }
  }, [chapter]);
  const race = chapter === 1;
  const tracing = race || chapter === 2;
  const frames = bookingTrace(race ? "race" : "repair", first);
  const frame = frames[step];
  const publish = practice?.onPosition;
  useEffect(() => {
    if (publish) {
      publish({
        scene: ticketScenes[chapter],
        scenario: first,
        frame: ticketFrames[step],
      });
      return;
    }
    try {
      localStorage.setItem(positionKey, JSON.stringify(pos));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }, [pos, positionKey, publish, chapter, first, step]);
  const setStep = useCallback(
    (step: number) => setPos((p) => ({ ...p, step })),
    [],
  );
  const { playing, pause, seek, toggle } = useTimeline(
    step,
    4,
    setStep,
    race ? 2 : -1,
    tracing,
  );
  const go = (chapter: number) => {
    pause();
    setPos((p) => ({ ...p, chapter, step: 0 }));
  };
  function changeFirst(first: Passenger) {
    pause();
    setPos((p) => ({ ...p, first, step: 0 }));
  }
  return (
    <>
      {!practice && (
        <header className="mast">
          <div className="brand">
            <b aria-hidden="true">≋</b> CareerOS <i>/</i>{" "}
            <span>Theory studio</span>
          </div>
          {study ? (
            <span className="subject">DBMS · Concurrency</span>
          ) : (
            <a className="episode-link" href="?episode=journey">
              The Journey of a Click <span aria-hidden="true">↗</span>
            </a>
          )}
        </header>
      )}
      <Body className="theory-body">
        <div className="episode-head">
          <p className="eyebrow">
            <i className="signal" /> Engineering field studies
          </p>
          <h1>
            The Last <em>Ticket</em>
          </h1>
          <p>
            Two passengers. Two booking requests. Only one seat left on the
            night train.
          </p>
        </div>
        <nav aria-label="Episode chapters">
          {episode.chapters.slice(0, study ? 4 : undefined).map((title, i) => (
            <button
              key={title}
              onClick={() => go(i)}
              aria-current={chapter === i ? "step" : undefined}
            >
              <span className="chapter-num">0{i + 1}</span>
              {title}
            </button>
          ))}
        </nav>
        <div ref={chapterHeading}>
          {chapter === 0 && (
            <div className="stage intro">
              <div>
                <p className="eyebrow">Departure board · 23:58</p>
                <h2 tabIndex={-1}>
                  Who gets <br />
                  the window seat?
                </h2>
                <p>
                  Mira taps Book on her phone. At the next platform, Dev taps
                  Book on his. Each screen shows 14A as available.
                </p>
                <p>
                  You’re on call for the booking service. Follow the two
                  requests all the way to the seat row.
                </p>
                <button className="primary" onClick={() => go(1)}>
                  Trace the requests <span aria-hidden="true">→</span>
                </button>
              </div>
              <Ticket />
            </div>
          )}
          {tracing && (
            <section className="stage trace">
              <div className="trace-main">
                <div className="section-bar">
                  <p className="eyebrow">
                    {race
                      ? "Experiment 01 · Read then write"
                      : "Experiment 02 · Conditional claim"}
                  </p>
                  <span className="mono">Frame {step + 1}/5</span>
                </div>
                <h2 tabIndex={-1}>{frame.title}</h2>
                <p className="caption" aria-live={playing ? "off" : "polite"}>
                  {frame.caption}
                </p>
                <div className="channels" aria-label="Request status">
                  {(["A", "B"] as const).map((actor) => (
                    <div key={actor}>
                      <span className="actor">{actor}</span>
                      <div>
                        <small>{actor === "A" ? "Mira" : "Dev"}</small>
                        <strong>{frame.receipts[actor]}</strong>
                      </div>
                    </div>
                  ))}
                </div>
                <svg
                  className="wires"
                  viewBox="0 0 400 24"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  {(["A", "B"] as const).map((actor) => {
                    const active =
                      step > 0 &&
                      actor === (step % 2 ? first : first === "A" ? "B" : "A");
                    return (
                      <path
                        key={actor + step}
                        d={
                          actor === "A"
                            ? "M100 0 V7 Q100 12 105 12 H194 Q200 12 200 17 V24"
                            : "M300 0 V7 Q300 12 295 12 H206 Q200 12 200 17 V24"
                        }
                        pathLength="1"
                        className={
                          active ? (step < 3 ? "reading" : "writing") : ""
                        }
                      />
                    );
                  })}
                </svg>
                <div className="owner">
                  <span>Seat row · 14A</span>
                  <strong>
                    {frame.owner ? "Owner " + frame.owner : "Owner NULL"}
                  </strong>
                </div>
                {frame.sql && (
                  <pre aria-label="Statement for this frame">{frame.sql}</pre>
                )}
                {race && step === 2 && (
                  <a className="jump-prediction" href="#predict">
                    Make a prediction ↓
                  </a>
                )}
                <Timeline
                  step={step}
                  last={4}
                  playing={playing}
                  seek={seek}
                  toggle={toggle}
                  markers={[
                    "Start",
                    "Read 1",
                    "Read 2",
                    "Write 1",
                    "Write 2",
                  ].map((label, step) => ({ label, step }))}
                />
                {step === 4 && (
                  <div className="transport">
                    <button className="primary" onClick={() => go(chapter + 1)}>
                      {race ? "Try the atomic claim" : "Open the field card"} →
                    </button>
                  </div>
                )}
              </div>
              <aside>
                <label className="setting">
                  First request in this trace
                  <select
                    value={first}
                    onChange={(e) => changeFirst(e.target.value as Passenger)}
                  >
                    <option value="A">A · Mira</option>
                    <option value="B">B · Dev</option>
                  </select>
                </label>
                {race && step === 2 ? (
                  <div className="checkpoint" id="predict" tabIndex={-1}>
                    <p className="eyebrow">Before the writes</p>
                    <PredictionReveal
                      legend="Both updates use only the seat ID. How many callers can receive confirmation here?"
                      choices={["One caller", "Both callers", "Neither caller"]}
                      answer="Both callers"
                      revealLabel="Check prediction"
                      savedChoice={
                        practice?.predictions["double-confirmation"]?.choice
                      }
                      onCheck={
                        practice
                          ? (choice) =>
                              practice.onPredict("double-confirmation", choice)
                          : undefined
                      }
                    >
                      <p>
                        Both requests saw the seat open. Since the writes check
                        only the seat ID, the second can overwrite the first.
                        Step forward to inspect the receipts.
                      </p>
                    </PredictionReveal>
                  </div>
                ) : (
                  <Ticket owner={frame.owner} />
                )}
                <label className="toggle">
                  <input
                    type="checkbox"
                    checked={hinglish}
                    onChange={(e) => setHinglish(e.target.checked)}
                  />{" "}
                  Hinglish explanation
                </label>
                {hinglish && <p lang="hi-Latn">{frame.hinglish}</p>}
              </aside>
            </section>
          )}
          {chapter === 3 && (
            <section className="sheet">
              <p className="eyebrow">Field card · Conditional writes</p>
              <h2 tabIndex={-1}>Make the database decide.</h2>
              <div className="cards">
                <div>
                  <strong>Read → decide → write</strong>
                  <p>
                    Both requests can remember “open”. A later write can replace
                    the first owner.
                  </p>
                </div>
                <div>
                  <strong>Check + claim in one write</strong>
                  <p>
                    One unique seat row. Both writers require an empty owner.
                    Only the first successful claim can return the seat.
                  </p>
                </div>
                <div>
                  <strong>Commit → confirm</strong>
                  <p>
                    Confirm only after the claim commits. A zero-row result
                    means the seat was unavailable.
                  </p>
                </div>
              </div>
              <details>
                <summary>Model assumptions and limits</summary>
                <p>
                  SQLite, two connections, separate autocommit statements, one
                  primary-key seat row, both reads first. The trace chooses a
                  write order. Both clients use the same database. A busy error
                  or rollback requires explicit handling. Payments, retries with
                  the same request ID, and multi-seat bookings require
                  additional rules. Disabling a button affects only one client.
                </p>
              </details>
              {study ? (
                <div className="transport">
                  <button disabled={study.ready} onClick={study.onReady}>
                    {study.ready
                      ? "Readiness marked"
                      : "I could explain it now"}
                  </button>
                  <button className="primary" onClick={study.onFinish}>
                    Continue to assessment →
                  </button>
                </div>
              ) : (
                <button className="primary" onClick={() => go(4)}>
                  Try independent recall →
                </button>
              )}
            </section>
          )}
          {chapter === 4 && <Recall practice={practice} />}
        </div>
        {!practice && (
          <footer>
            <span>CareerOS / Engineering field studies</span>
            <span>
              {storageError
                ? "Position available only while this page is open"
                : "Position kept on this device"}
            </span>
          </footer>
        )}
      </Body>
    </>
  );
}
