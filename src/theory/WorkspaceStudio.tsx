import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  canFinish,
  networkRef,
  jvmRef,
  indexRef,
  type RecallEpisode,
  ticketRef,
  validPosition,
  type Change,
  type Position,
  type Progress,
  type Write,
} from "../api/theory/contract";
import { draftSlot, readLocal, writeLocal } from "../utils/drafts";
import { api, ApiError } from "../utils/storageUtils";
import "./catalog.css";

import type { Suggestion } from "../api/theory/recommend";
const IndexEpisode = lazy(() => import("./indexes/IndexEpisode"));
const HeapEpisode = lazy(() => import("./jvm/HeapEpisode"));
const Revision = lazy(() => import("./recall/Revision"));
import {
  activities,
  isActivity,
  type Activity,
} from "../api/theory/visualRecall";
const Ticket = lazy(() =>
  import("./LastTicket").then((module) => ({ default: module.Studio })),
);
const Network = lazy(() => import("./network/Journey"));
const route = "/api/theory";
const collection = [
  {
    ref: ticketRef,
    subject: "Databases",
    title: "The Last Ticket",
    cover: "ticket",
    cue: "One seat. Two confirmations.",
    objective: "Find the stale check and repair it with one conditional write.",
    prerequisite: "Reading a SQL WHERE clause",
    related: "Transactions and service boundaries",
    minutes: "3–5 min",
  },
  {
    ref: networkRef,
    subject: "Networking",
    title: "The Journey of a Click",
    cover: "network",
    cue: "An address becomes a page.",
    objective:
      "Follow name resolution, connection setup and rendering. Compare a cache hit and a failure.",
    prerequisite: "Recognizing a browser address",
    related: "Connection reuse and service identity",
    minutes: "5–8 min",
  },
  {
    ref: jvmRef,
    subject: "Core Java",
    title: "Why is this object still reachable?",
    cover: "heap",
    cue: "The request returned. Its buffer stayed.",
    objective:
      "Trace two aliases and a service registry through a live object graph. Remove the final retaining path.",
    prerequisite: "Java variables and fields",
    related: "Object identity and garbage collection",
    minutes: "4–6 min",
  },
  {
    ref: indexRef,
    subject: "Databases",
    title: "Finding One in a Million",
    cover: "indexes",
    cue: "One order number. Which pages open?",
    objective:
      "Compare a full scan, a B+ tree lookup and a range that crosses leaf pages.",
    prerequisite: "Reading SQL filters and ranges",
    related: "Query plans and storage pages",
    minutes: "5–7 min",
  },
] as const;
type Episode = (typeof collection)[number];
const load = (signal?: AbortSignal) =>
  api<{ records: Progress[]; suggestion: Suggestion }>(route, { signal });
const message = (cause: unknown) =>
  cause instanceof Error ? cause.message : "Progress is unavailable.";
type LocalDraft = {
  recall: Record<string, string>;
  expected: string | null;
  pending?: Write;
};
const blank = (record: Progress | null): LocalDraft => ({
  expected: record?.revision ?? null,
  recall: {},
});
const status = (record?: Progress) =>
  record?.completedAt
    ? "Completed"
    : record?.position
      ? "In progress"
      : "Not started";

function Cover({ episode }: { episode: Episode }) {
  return (
    <div className={"theory-cover " + episode.cover} aria-hidden="true">
      {episode.cover === "ticket" ? (
        <div className="theory-pass">
          <span>Nightline Express</span>
          <strong>14A</strong>
          <span>Coach 02</span>
        </div>
      ) : episode.ref === indexRef ? (
        <div className="heap-cover-graph">
          <span>I0</span> → <b>L1</b>
          <b>L2</b>
          <b>L3</b>
        </div>
      ) : episode.ref === jvmRef ? (
        <div className="heap-cover-graph">
          <span>Registry</span> → <b>J1</b> ⇄ <b>B1</b>
        </div>
      ) : (
        <div className="theory-packets">
          <i />
          <i />
          <i />
          <span>↵</span>
        </div>
      )}
    </div>
  );
}

const paths = { [jvmRef]: "jvm", [indexRef]: "indexes" } as const;
function episodeFromHash() {
  return collection.find(
    (item) =>
      item.ref in paths &&
      location.hash === "#theory/" + paths[item.ref as keyof typeof paths],
  );
}
function recallFromHash(): RecallEpisode {
  const [, segment, subject] = location.hash.split("/");
  if (segment === "recall" && subject === "jvm") return jvmRef;
  if (segment === "recall" && subject === "indexes") return indexRef;
  return networkRef;
}
function revisionFromHash(): Activity | undefined {
  const [, segment, subject, activity] = location.hash.split("/");
  const episode = recallFromHash();
  const key = episode === networkRef ? subject : activity;
  return segment === "recall" &&
    isActivity(key) &&
    (key !== "delayed" || episode === networkRef)
    ? key
    : undefined;
}

export default function WorkspaceStudio({
  onWritten,
  refresh,
}: {
  onWritten: (subject: "core" | "collections") => void;
  refresh: number;
}) {
  const [records, setRecords] = useState<Progress[]>();
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [active, setActive] = useState(episodeFromHash);
  const [recallRef, setRecallRef] = useState(recallFromHash);
  const [suggestion, setSuggestion] = useState<Suggestion>();
  const [dismissed, setDismissed] = useState("");
  function openEpisode(item?: Episode) {
    setRevision(undefined);
    setActive(item);
    history.replaceState(
      null,
      "",
      location.pathname +
        location.search +
        ("#theory" +
          (item && item.ref in paths
            ? "/" + paths[item.ref as keyof typeof paths]
            : "")),
    );
    if (!item) setReload((n) => n + 1);
  }
  const [revision, setRevision] = useState(revisionFromHash);
  useEffect(() => {
    const navigate = () => {
      setRevision(revisionFromHash());
      setActive(episodeFromHash());
      setRecallRef(recallFromHash());
      setRecords(undefined);
      setReload((n) => n + 1);
    };
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);
  function openRevision(task?: Activity, ref: RecallEpisode = recallRef) {
    setActive(undefined);
    setRecallRef(ref);
    history.replaceState(
      null,
      "",
      location.pathname +
        location.search +
        (task
          ? "#theory/recall/" +
            (ref === networkRef ? "" : paths[ref] + "/") +
            task
          : "#theory"),
    );
    if (!revision || !task) {
      setRecords(undefined);
      setReload((n) => n + 1);
    }
    setRevision(task);
  }
  const [subject, setSubject] = useState("All subjects");
  const title = useRef<HTMLHeadingElement>(null);
  function received(record: Progress) {
    setRecords((rows) => [
      ...(rows ?? []).filter((row) => row._id !== record._id),
      record,
    ]);
  }
  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal)
      .then(({ records, suggestion }) => {
        if (!controller.signal.aborted) {
          setRecords(records);
          setSuggestion(suggestion);
          setError("");
        }
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setError(message(failure));
      });
    return () => controller.abort();
  }, [refresh, reload]);
  useEffect(() => {
    if (!active) title.current?.focus();
  }, [active]);
  const olderEditions = records?.some(
    (record) => !collection.some((item) => item.ref === record._id),
  );
  const latest = records
    ?.filter(
      (row) =>
        collection.some((item) => item.ref === row._id) &&
        validPosition(row._id, row.position),
    )
    .sort(
      (a, b) =>
        b.updatedAt.localeCompare(a.updatedAt) || a._id.localeCompare(b._id),
    )[0];
  const resume = collection.find((item) => item.ref === latest?._id);
  const journeyRecord = records?.find((row) => row._id === networkRef) ?? null;
  const visual = journeyRecord?.visual;
  const unfinished = activities.find(
    (task) => visual?.attempts[task] && !visual.attempts[task]?.exposedAt,
  );
  const due =
    visual?.dueAt && !visual.attempts.delayed?.exposedAt
      ? visual.dueAt
      : undefined;
  const next: Activity =
    unfinished ??
    (due && Date.parse(due) <= Date.now()
      ? "delayed"
      : (activities.find(
          (task) => task !== "delayed" && !visual?.attempts[task]?.exposedAt,
        ) ?? "diagram"));
  if (revision && records)
    return (
      <Suspense fallback={<p role="status">Opening revision…</p>}>
        <Revision
          key={recallRef + revision}
          episode={recallRef}
          task={revision}
          record={records.find((r) => r._id === recallRef) ?? null}
          onSaved={received}
          choose={openRevision}
          back={() => openRevision()}
        />
      </Suspense>
    );
  if (active && records)
    return (
      <PlayerSession
        key={active.ref}
        episode={active}
        initial={records?.find((record) => record._id === active.ref) ?? null}
        onSaved={received}
        onRecall={() =>
          openRevision("diagram", active.ref === indexRef ? indexRef : jvmRef)
        }
        onBack={() => openEpisode()}
      />
    );
  return (
    <section className="theory-catalog" aria-labelledby="theory-catalog-title">
      <header className="theory-catalog-head">
        <p>CareerOS Theory Studio</p>
        <h2 id="theory-catalog-title" tabIndex={-1} ref={title}>
          Follow the story.
          <br />
          Understand the system.
        </h2>
        <p>
          Step through real engineering problems, make a prediction, and explain
          what changed.
        </p>
      </header>
      {!records && !error && <p role="status">Loading saved episodes…</p>}
      {error && (
        <p role="alert">
          {error}{" "}
          <button
            className="secondary-btn"
            onClick={() => setReload((v) => v + 1)}
          >
            Retry
          </button>
        </p>
      )}
      {records && (
        <>
          {olderEditions && (
            <p>
              Saved progress from another edition is kept separately. Open the
              current edition to begin a new bookmark.
            </p>
          )}
          {suggestion && dismissed !== JSON.stringify(suggestion) && (
            <section
              className="theory-resume"
              aria-label="Suggested next activity"
            >
              <div>
                <small>Suggested next activity</small>
                <h3>{suggestion.title}</h3>
                <p>{suggestion.reason}</p>
              </div>
              <div>
                <button
                  className="secondary-btn"
                  onClick={() =>
                    suggestion.task && suggestion.episode !== ticketRef
                      ? openRevision(suggestion.task, suggestion.episode)
                      : openEpisode(
                          collection.find(
                            (item) => item.ref === suggestion.episode,
                          ),
                        )
                  }
                >
                  Open suggestion
                </button>{" "}
                <button
                  className="secondary-btn"
                  onClick={() => setDismissed(JSON.stringify(suggestion))}
                >
                  Dismiss
                </button>
              </div>
            </section>
          )}
          {resume && latest && (
            <section className="theory-resume" aria-label="Continue learning">
              <div>
                <small>Continue learning</small>
                <h3>{resume.title}</h3>
                <p>
                  Last saved · {latest.position?.scene.replaceAll("-", " ")} /{" "}
                  {latest.position?.frame.replaceAll("-", " ")}
                </p>
              </div>
              <button
                className="primary-btn"
                onClick={() => openEpisode(resume)}
              >
                Resume episode
              </button>
            </section>
          )}
          <div className="theory-catalog-tools">
            <h3>Episodes</h3>
            <label>
              Subject{" "}
              <select
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
              >
                {[
                  "All subjects",
                  ...new Set(collection.map((item) => item.subject)),
                ].map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="theory-cards">
            {collection
              .filter(
                (item) =>
                  subject === "All subjects" || item.subject === subject,
              )
              .map((item) => {
                const record = records.find((row) => row._id === item.ref);
                return (
                  <article key={item.ref} className="theory-card">
                    <Cover episode={item} />
                    <div className="theory-card-copy">
                      <p className="theory-card-meta">
                        {item.subject} · {item.minutes} estimated{" "}
                        <span>{status(record)}</span>
                      </p>
                      <h3>{item.title}</h3>
                      <p className="theory-story">{item.cue}</p>
                      <p>{item.objective}</p>
                      <dl>
                        <dt>Before you begin</dt>
                        <dd>{item.prerequisite}</dd>
                        <dt>Related concepts</dt>
                        <dd>{item.related}</dd>
                      </dl>
                      <button
                        className="secondary-btn"
                        onClick={() => openEpisode(item)}
                      >
                        {record?.position ? "Open" : "Start"} {item.title}
                      </button>
                      {item.ref === networkRef && (
                        <>
                          <button
                            className="secondary-btn"
                            onClick={() => openRevision(next, networkRef)}
                          >
                            Open visual revision
                          </button>
                          {due && (
                            <p>
                              Next voluntary recall ·{" "}
                              {new Date(due).toLocaleString()}
                            </p>
                          )}
                        </>
                      )}
                      {item.ref === indexRef && (
                        <button
                          className="secondary-btn"
                          onClick={() => openRevision("diagram", indexRef)}
                        >
                          Index recall
                        </button>
                      )}
                      {item.ref === jvmRef && (
                        <button
                          className="secondary-btn"
                          onClick={() => openRevision("diagram", jvmRef)}
                        >
                          JVM recall
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
          </div>
        </>
      )}
      <section className="theory-written">
        <h3>Written learning</h3>
        <div>
          <button className="secondary-btn" onClick={() => onWritten("core")}>
            Core Java
          </button>
          <button
            className="secondary-btn"
            onClick={() => onWritten("collections")}
          >
            Java Collections
          </button>
        </div>
      </section>
    </section>
  );
}

function PlayerSession({
  episode,
  initial,
  onSaved,
  onBack,
  onRecall,
}: {
  onRecall: () => void;
  episode: Episode;
  initial: Progress | null;
  onSaved: (record: Progress) => void;
  onBack: () => void;
}) {
  const slot = draftSlot("theory:" + episode.ref);
  const [record, setRecord] = useState(initial);
  const [local, setLocal] = useState(
    () => readLocal<LocalDraft>(slot) ?? blank(initial),
  );
  const [mounted, setMounted] = useState(0);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [storageWarning, setStorageWarning] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [reset, setReset] = useState(false);
  const [position, setPosition] = useState<Position | null>(null);
  const [openingAt, setOpeningAt] = useState(() =>
    validPosition(episode.ref, local.pending?.change.position)
      ? local.pending.change.position
      : validPosition(episode.ref, initial?.position)
        ? initial.position
        : null,
  );
  const incompatible =
    record?.position && !validPosition(episode.ref, record.position);
  const onPosition = useCallback((next: Position) => setPosition(next), []);

  function retain(draft: LocalDraft, clean = false) {
    setLocal(draft);
    setStorageWarning(!writeLocal(slot, clean ? undefined : draft));
  }
  async function send(pending: Write, draft: LocalDraft, exit = false) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    retain({ ...draft, pending });
    try {
      const { record: saved } = await api<{ record: Progress }>(
        route + "/" + encodeURIComponent(episode.ref),
        {
          method: "PUT",
          body: JSON.stringify(pending),
        },
      );
      setRecord(saved);
      retain(blank(saved), true);
      onSaved(saved);
      setConflict(false);
      setNotice("Progress saved.");
      if (pending.change.position === null) {
        setOpeningAt(null);
        setMounted((value) => value + 1);
      }
      if (exit) onBack();
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 409)
        setConflict(true);
      setError(message(failure));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  function save(change: Change, exit = false) {
    const pending = {
      expected: local.expected,
      operation: crypto.randomUUID(),
      change: {
        ...(Object.keys(local.recall).length ? { recall: local.recall } : {}),
        ...change,
      },
    };
    void send(pending, local, exit);
  }
  async function compare() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      const { records } = await load();
      const remote = records.find((row) => row._id === episode.ref) ?? null;
      setRecord(remote);
      if (remote) onSaved(remote);
      setNotice("Saved version loaded. Choose which changes to keep.");
      setError("");
      setConflict(true);
    } catch (failure) {
      setError(message(failure));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  function resolve(keepLocal: boolean) {
    if (!local.pending) return;
    const { prediction, revealRecall } = local.pending.change;
    const change = keepLocal
      ? local.pending.change
      : {
          ...(prediction ? { prediction } : {}),
          ...(revealRecall ? { revealRecall } : {}),
        };
    const draft = keepLocal ? local : blank(record);
    if (Object.keys(change).length) {
      void send(
        {
          expected: record?.revision ?? null,
          operation: crypto.randomUUID(),
          change,
        },
        draft,
        !keepLocal,
      );
    } else {
      retain(blank(record), true);
      setOpeningAt(
        validPosition(episode.ref, record?.position) ? record.position : null,
      );
      setMounted((n) => n + 1);
      setConflict(false);
      setError("");
    }
  }

  const Player =
    episode.ref === ticketRef
      ? Ticket
      : episode.ref === jvmRef
        ? HeapEpisode
        : episode.ref === indexRef
          ? IndexEpisode
          : Network;
  const blocked = busy || !!local.pending;
  const reloadComparison = conflict && !!notice;
  return (
    <section className="theory-session" aria-label={episode.title}>
      <header className="theory-player-bar">
        <button className="secondary-btn" onClick={onBack}>
          All episodes
        </button>
        <div>
          <strong>{episode.title}</strong>
          <span>
            {record?.completedAt
              ? "Completed · viewing progress only"
              : "Private viewing progress"}
          </span>
        </div>
        <button
          className="secondary-btn"
          disabled={blocked || !position}
          onClick={() => position && save({ position }, true)}
        >
          Save and exit
        </button>
      </header>
      <div className="theory-save" aria-label="Progress controls">
        <button
          className="primary-btn"
          disabled={blocked || !position}
          onClick={() => position && save({ position })}
        >
          Save progress
        </button>
        {position &&
          canFinish(episode.ref, position) &&
          !record?.completedAt && (
            <button
              className="secondary-btn"
              disabled={blocked}
              onClick={() => save({ position, finish: true })}
            >
              Mark episode complete
            </button>
          )}
        {record?.position && !reset && (
          <button
            className="secondary-btn"
            disabled={blocked}
            onClick={() => setReset(true)}
          >
            Reset bookmark
          </button>
        )}
        {reset && (
          <div>
            <p>
              Reset the saved position. Your recall drafts, completion and
              answer exposure will be kept.
            </p>
            <button
              className="secondary-btn"
              disabled={blocked}
              onClick={() => {
                setReset(false);
                save({ position: null });
              }}
            >
              Confirm reset
            </button>{" "}
            <button className="secondary-btn" onClick={() => setReset(false)}>
              Cancel
            </button>
          </div>
        )}
        {incompatible && (
          <p role="status">
            The saved scene is unavailable in this edition. The episode opened
            from its beginning.
          </p>
        )}
        {busy && <p role="status">Saving or checking progress…</p>}
        {notice && <p role="status">{notice}</p>}
        {error && <p role="alert">{error}</p>}
        {storageWarning && (
          <p role="alert">
            Browser draft storage is unavailable. Keep this tab open until the
            server confirms the save.
          </p>
        )}
        {Object.keys(local.recall).length > 0 && !local.pending && (
          <p>Recall edits are on this device. Save to sync them.</p>
        )}
        {local.pending && !busy && !conflict && (
          <button
            className="secondary-btn"
            onClick={() => void send(local.pending!, local)}
          >
            Retry saved draft
          </button>
        )}
        {conflict && !reloadComparison && (
          <button
            className="secondary-btn"
            disabled={busy}
            onClick={() => void compare()}
          >
            Compare saved progress
          </button>
        )}
        {reloadComparison && (
          <div className="theory-conflict">
            <p>
              Server bookmark ·{" "}
              {record?.position
                ? record.position.scene + " / " + record.position.frame
                : "No bookmark"}
            </p>
            <p>
              Your pending bookmark ·{" "}
              {local.pending?.change.position
                ? local.pending.change.position.scene +
                  " / " +
                  local.pending.change.position.frame
                : "No new bookmark"}
            </p>
            {Object.keys(local.pending?.change.recall ?? {}).length > 0 && (
              <details>
                <summary>Compare recall edits</summary>
                {Object.entries(local.pending?.change.recall ?? {}).map(
                  ([id, value]) => (
                    <div key={id}>
                      <strong>{id}</strong>
                      <p>Saved answer · {record?.recall[id] || "Empty"}</p>
                      <p>Pending answer · {value || "Empty"}</p>
                    </div>
                  ),
                )}
              </details>
            )}
            <button
              className="secondary-btn"
              disabled={busy}
              onClick={() => resolve(true)}
            >
              Keep my edits
            </button>{" "}
            <button
              className="secondary-btn"
              disabled={busy}
              onClick={() => resolve(false)}
            >
              Use saved version
            </button>
          </div>
        )}
      </div>
      <fieldset className="theory-player-field" disabled={blocked}>
        <legend className="theory-sr">Episode controls and practice</legend>
        <div className="theory-studio">
          <Suspense fallback={<p role="status">Opening the episode…</p>}>
            <Player
              key={mounted}
              onRecall={onRecall}
              practice={{
                initial: openingAt,
                recall: { ...record?.recall, ...local.recall },
                predictions: record?.predictions ?? {},
                recallExposed: !!record?.recallExposedAt,
                onPosition,
                onRecall: (id, value) => {
                  setNotice("");
                  retain({
                    ...local,
                    recall: { ...local.recall, [id]: value },
                  });
                },
                onPredict: (id, choice) => {
                  if (position) save({ position, prediction: { id, choice } });
                },
                onRevealRecall: () => {
                  if (position) save({ position, revealRecall: true });
                },
              }}
            />
          </Suspense>
        </div>
      </fieldset>
      <div className="theory-bottom-actions">
        <button
          className="secondary-btn"
          disabled={blocked || !position}
          onClick={() => position && save({ position }, true)}
        >
          Save and return to episodes
        </button>
      </div>
    </section>
  );
}
