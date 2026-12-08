import {
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type FormEvent,
} from "react";
import {
  followUpAt,
  phase,
  positionPrefix,
  prompts,
  protocol,
  readRecord,
  recordPrefix,
  type RecordEntry,
  type Responses,
} from "./protocol";
import { Written } from "./Written";
import "./evaluation.css";

type StudyProps = {
  id: string;
  ready: boolean;
  onReady: () => void;
  onFinish: () => void;
};
const url = (id?: string) =>
  id ? "?evaluation&record=" + encodeURIComponent(id) : "?evaluation";
const formatLabel = {
  interactive: "Interactive episode",
  written: "Written walkthrough",
};
const time = (stamp: number) => new Date(stamp).toLocaleString();

function records() {
  return Object.keys(localStorage)
    .filter((key) => key.startsWith(recordPrefix))
    .map((key) => readRecord(key.slice(recordPrefix.length)))
    .filter((entry): entry is RecordEntry => !!entry)
    .sort(
      (left, right) =>
        right.startedAt - left.startedAt || left.id.localeCompare(right.id),
    );
}
function exportRecord(record: RecordEntry) {
  const data = URL.createObjectURL(
    new Blob([JSON.stringify(record, null, 2) + "\n"], {
      type: "application/json",
    }),
  );
  const link = document.createElement("a");
  link.href = data;
  link.download = "last-ticket-" + record.id + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(data), 1000);
}

function Landing() {
  const [error, setError] = useState("");
  const [pending, setPending] = useState("");
  const [entries, setEntries] = useState<RecordEntry[]>(() => {
    try {
      return records();
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try {
      records();
    } catch {
      setError("The browser could not read local evaluation records.");
    }
  }, []);
  function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const id = crypto.randomUUID();
    const record: RecordEntry = {
      protocol,
      id,
      startedAt: Date.now(),
      revision: 0,
      draft: {},
      format: values.get("format") === "written" ? "written" : "interactive",
      sequence: values.get("sequence") === "BA" ? "BA" : "AB",
      priorExposure:
        values.get("priorExposure") === "known"
          ? "known"
          : values.get("priorExposure") === "unsure"
            ? "unsure"
            : "none",
    };
    try {
      localStorage.setItem(recordPrefix + id, JSON.stringify(record));
      location.assign(url(id));
    } catch {
      setError(
        "Storage is unavailable. Enable local browser storage before starting the evaluation.",
      );
    }
  }
  function remove(id: string) {
    try {
      localStorage.removeItem(positionPrefix + id);
      localStorage.removeItem(recordPrefix + id);
      setEntries(entries.filter((record) => record.id !== id));
      setPending("");
      setError("");
    } catch {
      setError("The browser could not delete this record. Please retry.");
    }
  }
  return (
    <main className="evaluation">
      <header>
        <p className="eyebrow">CareerOS · Local study</p>
        <h1>Evaluate The Last Ticket</h1>
        <p>
          Choose one version of the lesson. Answer from memory at the end, then
          return in seven days.
        </p>
      </header>
      {error && <p role="alert">{error}</p>}
      <section className="sheet">
        <h2>Start a session</h2>
        <form onSubmit={start}>
          <label>
            Learning format
            <select name="format">
              <option value="interactive">Interactive episode</option>
              <option value="written">Written walkthrough</option>
            </select>
          </label>
          <label>
            Transfer order
            <select name="sequence">
              <option value="AB">A then B</option>
              <option value="BA">B then A</option>
            </select>
          </label>
          <label>
            Prior exposure
            <select name="priorExposure" required defaultValue="">
              <option value="" disabled>
                Choose one
              </option>
              <option value="none">No prior exposure</option>
              <option value="known">Saw the lesson or solution</option>
              <option value="unsure">Unsure</option>
            </select>
          </label>
          <label className="eval-check">
            <input type="checkbox" required /> I agree to store my responses in
            this browser. I can stop or delete the session.
          </label>
          <button className="primary">Start learning</button>
        </form>
      </section>
      <section className="sheet">
        <h2>Sessions on this device</h2>
        {entries.length === 0 && <p>No sessions yet.</p>}
        <ul className="eval-records">
          {entries.map((entry) => (
            <li key={entry.id}>
              <a href={url(entry.id)}>
                {formatLabel[entry.format]} · {time(entry.startedAt)}
              </a>
              <small>
                {phase(entry, Date.now())} · {entry.id.slice(0, 8)}
              </small>
              <div className="transport">
                <button
                  onClick={() => {
                    try {
                      const latest = readRecord(entry.id);
                      if (!latest) throw new Error();
                      exportRecord(latest);
                    } catch {
                      setError("The browser could not export this record.");
                    }
                  }}
                >
                  Export JSON
                </button>
                {pending === entry.id ? (
                  <>
                    <button onClick={() => remove(entry.id)}>
                      Confirm local deletion
                    </button>
                    <button onClick={() => setPending("")}>Cancel</button>
                  </>
                ) : (
                  <button onClick={() => setPending(entry.id)}>
                    Delete session
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
        <p className="muted">
          Use an agreed session code in moderator notes. Keep real names and
          contact details outside this tool.
        </p>
      </section>
    </main>
  );
}

function Session({
  initial,
  Studio,
}: {
  initial: RecordEntry;
  Studio: ComponentType<{ study?: StudyProps }>;
}) {
  const [entry, setEntry] = useState(initial);
  const [draft, setDraft] = useState<Responses>(initial.draft);
  const [problem, setProblem] = useState("");
  const [now, setNow] = useState(Date.now);
  const stage = phase(entry, now);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, [stage]);
  useEffect(() => {
    if (stage !== "waiting") return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [stage]);
  function save(fields: Partial<RecordEntry>) {
    const next = { ...entry, ...fields, revision: entry.revision + 1 };
    try {
      const stored = readRecord(entry.id);
      if (!stored || stored.revision !== entry.revision) {
        setProblem(
          "This record changed in another tab or was deleted. Copy any pending text before reloading.",
        );
        return;
      }
      localStorage.setItem(recordPrefix + entry.id, JSON.stringify(next));
      setProblem("");
      setEntry(next);
      return true;
    } catch {
      setProblem(
        "This change could not be saved. Keep the tab open and retry.",
      );
    }
  }
  function edit(key: string, value: string) {
    const next = { ...draft, [key]: value };
    setDraft(next);
    save({ draft: next });
  }
  function submit(
    event: FormEvent<HTMLFormElement>,
    assessment: "immediate" | "delayed",
  ) {
    event.preventDefault();
    if (save({ [assessment]: { at: Date.now(), responses: draft }, draft: {} }))
      setDraft({});
  }
  const acknowledgeReady = () => {
    if (entry.readyAt === undefined) save({ readyAt: Date.now() });
  };
  const finish = () => {
    const studyEndedAt = Date.now();
    setNow(studyEndedAt);
    save({ studyEndedAt });
  };
  const study = {
    id: entry.id,
    ready: entry.readyAt !== undefined,
    onReady: acknowledgeReady,
    onFinish: finish,
  };
  if (stage === "study")
    return (
      <>
        {problem && (
          <div className="evaluation">
            <p role="alert">{problem}</p>
          </div>
        )}
        {entry.format === "interactive" ? (
          <Studio study={study} />
        ) : (
          <Written {...study} />
        )}
      </>
    );
  const answering = stage === "immediate" || stage === "delayed";
  const outcome =
    stage === "waiting" ? "Return for the follow-up" : "Session complete";
  return (
    <main className="evaluation" key={stage}>
      <p className="eyebrow">CareerOS · Local study</p>
      <h1 ref={heading} tabIndex={-1}>
        {stage === "immediate"
          ? "Independent assessment"
          : stage === "delayed"
            ? "Seven-day follow-up"
            : outcome}
      </h1>
      {problem && <p role="alert">{problem}</p>}
      {answering ? (
        <form className="sheet" onSubmit={(event) => submit(event, stage)}>
          <p>
            Answer from memory in English. If you are unsure, write what you
            remember or enter “Skipped.” Responses are reviewed by a person.
          </p>
          {prompts(entry.sequence, stage).map((item) => (
            <label key={item.id}>
              {item.prompt}
              <textarea
                required
                rows={4}
                maxLength={4000}
                value={draft[item.id] ?? ""}
                onChange={(event) => edit(item.id, event.target.value)}
              />
            </label>
          ))}
          <fieldset>
            <legend>Help or answer exposure</legend>
            <label className="eval-check">
              <input
                type="checkbox"
                checked={draft.assisted === "yes"}
                onChange={(event) =>
                  edit("assisted", event.target.checked ? "yes" : "no")
                }
              />{" "}
              I received help or reviewed material before or during this
              assessment.
            </label>
            <label className="eval-check">
              <input
                type="checkbox"
                checked={draft.exposed === "yes"}
                onChange={(event) =>
                  edit("exposed", event.target.checked ? "yes" : "no")
                }
              />{" "}
              I saw an assessment answer.
            </label>
            <label>
              What did you see, and when? <small>(optional)</small>
              <textarea
                rows={2}
                maxLength={2000}
                value={draft.exposureNotes ?? ""}
                onChange={(event) => edit("exposureNotes", event.target.value)}
              />
            </label>
          </fieldset>
          {stage === "immediate" && (
            <>
              <label>
                How mentally demanding was the lesson?
                <select
                  required
                  value={draft.effort ?? ""}
                  onChange={(event) => edit("effort", event.target.value)}
                >
                  <option value="">Choose one</option>
                  <option value="1">1 · Very low effort</option>
                  <option value="2">2 · Low</option>
                  <option value="3">3 · Moderate</option>
                  <option value="4">4 · High</option>
                  <option value="5">5 · Very high effort</option>
                </select>
              </label>
              <label>
                How enjoyable was the lesson?
                <select
                  required
                  value={draft.enjoyment ?? ""}
                  onChange={(event) => edit("enjoyment", event.target.value)}
                >
                  <option value="">Choose one</option>
                  <option value="1">1 · Very unenjoyable</option>
                  <option value="2">2 · Somewhat unenjoyable</option>
                  <option value="3">3 · Neutral</option>
                  <option value="4">4 · Enjoyable</option>
                  <option value="5">5 · Very enjoyable</option>
                </select>
              </label>
              <label>
                Would you start another episode now?
                <select
                  required
                  value={draft.continue ?? ""}
                  onChange={(event) => edit("continue", event.target.value)}
                >
                  <option value="">Choose one</option>
                  <option>Yes</option>
                  <option>No</option>
                  <option>Unsure</option>
                </select>
              </label>
              <label>
                Where did you feel confused, bored or ready to stop?{" "}
                <small>(optional)</small>
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={draft.friction ?? ""}
                  onChange={(event) => edit("friction", event.target.value)}
                />
              </label>
            </>
          )}
          <button className="primary">
            Submit{" "}
            {stage === "immediate"
              ? "immediate responses"
              : "follow-up responses"}
          </button>
        </form>
      ) : (
        <div className="sheet">
          <p>Responses are saved on this device.</p>
          {stage === "waiting" && (
            <p>
              Follow-up opens {time(followUpAt(entry)!)}. Keep this link or
              reopen it under Sessions on this device.
            </p>
          )}
          <button onClick={() => exportRecord(entry)}>Export JSON</button>
        </div>
      )}
      <p>
        <a href={url()}>Return to sessions</a>
      </p>
    </main>
  );
}

export default function Evaluation({
  Studio,
}: {
  Studio: ComponentType<{ study?: StudyProps }>;
}) {
  const id = new URLSearchParams(location.search).get("record");
  const [initial] = useState(() => {
    try {
      return id ? readRecord(id) : undefined;
    } catch {
      return undefined;
    }
  });
  if (!id) return <Landing />;
  if (!initial)
    return (
      <main className="evaluation">
        <h1>Evaluation unavailable</h1>
        <p>This session could not be found in this browser.</p>
        <a href={url()}>Return to sessions</a>
      </main>
    );
  return <Session initial={initial} Studio={Studio} />;
}
