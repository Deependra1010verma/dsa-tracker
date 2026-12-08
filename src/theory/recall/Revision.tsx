import { useEffect, useRef, useState } from "react";
import {
  networkRef,
  jvmRef,
  indexRef,
  recallEdition,
  type RecallEpisode,
  type Progress,
  type Write,
} from "../../api/theory/contract";
import {
  activities,
  isDiagram,
  type Activity,
  type Feedback,
  type RecallAction,
} from "../../api/theory/visualRecall";
import { api, ApiError } from "../../utils/storageUtils";
import { draftSlot, readLocal, writeLocal } from "../../utils/drafts";
import "./revision.css";
import { indexRecall } from "../indexes/recallContent";

const titles = {
  diagram: "Rebuild the route",
  interview: "Explain the journey",
  transfer: "Investigate an upload",
  delayed: "Recall after a delay",
};
const rubric = [
  "I followed the route from URL to rendered page.",
  "I explained how the hostname becomes an address.",
  "I described TCP’s ordered byte stream.",
  "I separated TLS identity checks and protection from transport.",
  "I described the HTTP request and response.",
  "I named an assumption and a case where the route changes.",
  "I connected each stage to the next in plain English.",
];
const jvmTitles = {
  diagram: "Find the retaining path",
  interview: "Explain object lifetime",
  transfer: "Investigate a cancelled batch",
  delayed: "",
};
const jvmQuestions = [
  "How many job objects? Enter a number.",
  "Which field retains the job after return? Enter its name.",
  "After clearing that field, is the cycle eligible? Yes or no.",
  "Can you conclude its storage was reclaimed? Yes or no.",
];
const jvmRubric = [
  "I distinguished a reference from an object.",
  "I named two aliases for one identity.",
  "I followed a live root through fields.",
  "I explained why one cleared local can leave a path.",
  "I explained an unreachable cycle.",
  "I separated eligibility from collection timing.",
  "I explained the ownership fix in plain English.",
];
type Draft = { answers: string[]; expected: string | null; pending?: Write };
const empty = (task: Activity) =>
  isDiagram(task)
    ? ["", "", "", ""]
    : task === "transfer"
      ? ["", "", ""]
      : [""];
const describe = (e: unknown) =>
  e instanceof Error ? e.message : "The workspace could not be reached.";
type Props = {
  task: Activity;
  episode?: RecallEpisode;
  record: Progress | null;
  onSaved: (r: Progress) => void;
  choose: (task: Activity) => void;
  back: () => void;
};
export default function Revision({
  task,
  episode = networkRef,
  record,
  onSaved,
  choose,
  back,
}: Props) {
  const jvm = episode === jvmRef;
  const indexing = episode === indexRef;
  const networking = episode === networkRef;
  const edition = recallEdition(episode)!;
  const questions = indexing
    ? indexRecall.questions
    : jvm
      ? jvmQuestions
      : undefined;
  const interviewRubric = indexing
    ? indexRecall.rubric
    : jvm
      ? jvmRubric
      : rubric;
  const path = "/api/theory/" + encodeURIComponent(episode);
  const attempt = record?.visual?.attempts[task];
  const due = record?.visual?.dueAt;
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!due || Date.parse(due) <= now) return;
    const timer = window.setTimeout(
      () => setNow(Date.now()),
      Math.min(Date.parse(due) - now + 1, 2147483647),
    );
    return () => clearTimeout(timer);
  }, [due, now]);
  const waiting = task === "delayed" && (!due || Date.parse(due) > now);
  const slot = draftSlot(edition + ":" + task);
  const [draft, setDraft] = useState(() => readLocal<Draft>(slot));
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [notice, setNotice] = useState("");
  const [conflict, setConflict] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>();
  const [readError, setReadError] = useState("");
  const [reload, setReload] = useState(0);
  const [practice, setPractice] = useState<string[]>();
  const [practiceResult, setPracticeResult] = useState<Feedback>();
  const [storageIssue, setStorageIssue] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  const answers =
    practice ??
    (attempt?.exposedAt ? attempt.answers : draft?.answers) ??
    attempt?.answers ??
    empty(task);
  const locked = !!attempt?.exposedAt && !practice;
  const blocked = busy || !!draft?.pending || conflict;
  const hasSupport = !!(
    attempt?.exposedAt ||
    attempt?.hintAt ||
    attempt?.choicesAt
  );
  useEffect(() => {
    if (!hasSupport) return;
    const ctl = new AbortController();
    setReadError("");
    void api<Feedback>(path + "/feedback/" + task, {
      method: "POST",
      body: "{}",
      signal: ctl.signal,
    })
      .then((r) => {
        if (!ctl.signal.aborted) setFeedback(r);
      })
      .catch((e) => {
        if (!ctl.signal.aborted) setReadError(describe(e));
      });
    return () => ctl.abort();
  }, [hasSupport, task, record?.revision, reload]);
  function store(next?: Draft) {
    setStorageIssue(!writeLocal(slot, next));
    setDraft(next);
  }
  function edit(i: number, value: string) {
    const next = answers.map((old, n) => (n === i ? value : old));
    setNotice("");
    if (practice) {
      setPractice(next);
      setPracticeResult(undefined);
    } else
      store({
        answers: next,
        expected: draft ? draft.expected : (record?.revision ?? null),
      });
  }
  async function send(input: Write) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setNotice("");
    const current = { answers, expected: input.expected, pending: input };
    store(current);
    try {
      const { record: saved } = await api<{ record: Progress }>(path, {
        method: "PUT",
        body: JSON.stringify(input),
      });
      onSaved(saved);
      const savedAttempt = saved.visual?.attempts[task];
      if (
        !savedAttempt?.exposedAt &&
        answers.some(Boolean) &&
        JSON.stringify(answers) !== JSON.stringify(savedAttempt?.answers)
      )
        store({ answers, expected: saved.revision });
      else store();
      setNotice("Saved to your workspace.");
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        setConflict(true);
        setNotice(
          "Another save changed this edition. Load the current response to compare.",
        );
      } else
        setNotice(describe(e) + " Your local response is available for retry.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  function action(
    fields: Omit<RecallAction, "edition" | "task"> & {
      answers?: string[];
      checks?: number[];
    },
    target: Activity = task,
  ) {
    const visual = {
      ...fields,
      ...(["hint", "choices", "reveal"].includes(fields.action)
        ? { answers }
        : {}),
      task: target,
      edition,
    } as RecallAction;
    void send({
      operation: crypto.randomUUID(),
      expected: draft ? draft.expected : (record?.revision ?? null),
      change: { visual },
    });
  }
  async function compare() {
    setBusy(true);
    try {
      const { records } = await api<{ records: Progress[] }>("/api/theory");
      const latest = records.find((r) => r._id === episode);
      if (!latest) throw new Error("The saved edition could not be found.");
      onSaved(latest);
      store({ answers: draft?.answers ?? answers, expected: latest.revision });
      setConflict(false);
      setNotice(
        "Server version loaded. Compare it below before choosing which response to keep.",
      );
    } catch (e) {
      setNotice(describe(e));
    } finally {
      setBusy(false);
    }
  }
  async function checkReplay() {
    setBusy(true);
    setNotice("");
    try {
      setPracticeResult(
        await api<Feedback>(path + "/feedback/" + task, {
          method: "POST",
          body: JSON.stringify({ answers }),
        }),
      );
    } catch (e) {
      setNotice(describe(e));
    } finally {
      setBusy(false);
    }
  }
  const checks = attempt?.checks ?? [];
  const result = practice ? practiceResult : feedback;
  const complete = answers.every(
    (a, i) => a.trim() || (task === "transfer" && i === 2),
  );
  const scheduling =
    networking &&
    record?.visual?.attempts.diagram?.exposedAt &&
    !record.visual.attempts.delayed;
  return (
    <section className="recall-lab">
      <button className="secondary-btn" disabled={busy} onClick={back}>
        All episodes
      </button>
      <header>
        <p className="recall-kicker">
          {indexing
            ? "Finding One in a Million"
            : jvm
              ? "Why is this object still reachable?"
              : "The Journey of a Click"}{" "}
          · Visual revision
        </p>
        <h2 ref={heading} tabIndex={-1}>
          {(indexing ? indexRecall.titles : jvm ? jvmTitles : titles)[task]}
        </h2>
        <nav aria-label="Revision activities">
          {activities
            .filter((k) => k !== "delayed" || due)
            .map((k) => (
              <button
                key={k}
                disabled={busy}
                aria-current={task === k ? "page" : undefined}
                onClick={() => choose(k)}
              >
                {
                  {
                    diagram: "Diagram",
                    interview: "Interview",
                    transfer: "Transfer",
                    delayed: "Follow-up",
                  }[k]
                }
              </button>
            ))}
        </nav>
      </header>
      <div className="recall-sheet">
        {waiting ? (
          <p>
            {due
              ? "Your follow-up opens " + new Date(due).toLocaleString() + "."
              : "Complete or review the diagram, then choose a follow-up date."}
          </p>
        ) : (
          <>
            <p className="recall-kicker">
              {practice
                ? "Practice replay · first attempt preserved"
                : attempt?.exposedAt
                  ? attempt.submittedAt
                    ? "First response recorded"
                    : "Reference reviewed before submission"
                  : attempt?.choicesAt
                    ? "Recognition · labels supplied"
                    : attempt?.hintAt
                      ? "Assisted attempt"
                      : task === "transfer"
                        ? "First recorded response to this case"
                        : "From memory · no in-task help yet"}
            </p>
            {isDiagram(task) ? (
              <>
                <h3>
                  {indexing
                    ? "Put the route back together"
                    : jvm
                      ? "Follow the last external reference"
                      : task === "delayed"
                        ? "From memory, reconnect the four stages."
                        : "Which protocols connect the address to the page?"}
                </h3>
                <p>
                  {indexing ? (
                    "Fill the blank stages for a rising B+ tree search. Use one term per stage, then say what an exact lookup returns for a missing key."
                  ) : jvm ? (
                    "Two locals alias one job. Its buffer points back to it. A live registry stores the job in its latest field. The method returns. Use only these strong paths."
                  ) : (
                    <>
                      A browser opens a secure URL. Its name cache is empty, it
                      opens a fresh connection, and it needs the page from the
                      server. Use the classic four-stage route from the episode.
                      Enter one protocol abbreviation at each stop in order.
                    </>
                  )}
                </p>
                <div className="recall-track">
                  <span>
                    {indexing
                      ? "Search key arrives"
                      : jvm
                        ? "Object lifetime"
                        : "Browser reads URL"}
                  </span>
                  <ol>
                    {answers.map((v, i) => (
                      <li key={i}>
                        <label>
                          <small>{questions?.[i] ?? "Stage " + (i + 1)}</small>
                          {feedback?.choices ? (
                            <select
                              aria-label={questions?.[i] ?? "Stage " + (i + 1)}
                              value={v}
                              disabled={locked || blocked}
                              onChange={(e) => edit(i, e.target.value)}
                            >
                              <option value="">Select label</option>
                              {Array.from(
                                new Set([
                                  ...feedback.choices,
                                  ...(v ? [v] : []),
                                ]),
                              ).map((s) => (
                                <option key={s}>{s}</option>
                              ))}
                            </select>
                          ) : (
                            <input
                              aria-label={questions?.[i] ?? "Stage " + (i + 1)}
                              autoComplete="off"
                              maxLength={40}
                              value={v}
                              readOnly={locked || blocked}
                              onChange={(e) => edit(i, e.target.value)}
                            />
                          )}
                        </label>
                        {result?.sequence && (
                          <small className="recall-correction">
                            {result.matches?.[i] === true ? "✓ " : "Use "}
                            {result.sequence[i]}
                          </small>
                        )}
                      </li>
                    ))}
                  </ol>
                  {networking && <span>Browser renders HTML</span>}
                </div>
                {locked && networking && (
                  <p className="recall-note">
                    A DNS cache hit can shorten lookup. An open connection can
                    skip setup. HTTP/3 uses QUIC over UDP.
                  </p>
                )}
              </>
            ) : task === "interview" ? (
              <>
                <h3>
                  {indexing
                    ? "How does an index find one order, and why might a broad query scan the table?"
                    : jvm
                      ? "Why can a job outlive its request, and when can its cycle be reclaimed?"
                      : "What happens after you enter an HTTPS URL?"}
                </h3>
                <p>
                  Write the explanation you would give an interviewer in 60–90
                  seconds. State one assumption and one exception.
                </p>
                <label>
                  Your explanation in English
                  <textarea
                    maxLength={2200}
                    value={answers[0]}
                    readOnly={locked || blocked}
                    onChange={(e) => edit(0, e.target.value)}
                  />
                </label>
              </>
            ) : (
              <>
                <h3>
                  {indexing
                    ? "Why does Dispatch export so many pages?"
                    : jvm
                      ? "The batch was cancelled. Its pages are still reachable."
                      : "The small upload works. The large one doesn’t."}
                </h3>
                <div className="recall-trace">
                  {indexing ? (
                    <>
                      <span>Dispatch export · nearly all rows qualify</span>
                      <code>
                        SELECT payload FROM orders WHERE created_at &gt;=
                        :cutoff;
                      </code>
                      <code>
                        Index on created_at. Payloads are stored in the table
                        and scattered across its pages.
                      </code>
                      <code>
                        The same team also imports many new orders every hour.
                      </code>
                    </>
                  ) : jvm ? (
                    <>
                      <span>After cancellation · complete modeled paths</span>
                      <code>scheduler.pending → callback → batch</code>
                      <code>
                        scheduler.metrics → counters · worker local cleared
                      </code>
                      <code>batch → pages → batch</code>
                    </>
                  ) : (
                    <>
                      <span>Same hostname and gateway</span>
                      <code>8 KiB upload → 201 Created</code>
                      <code>8 MiB upload → 413 Content Too Large</code>
                    </>
                  )}
                </div>
                <label>
                  {indexing
                    ? "Where must an index-driven plan fetch these payloads? Enter one word."
                    : jvm
                      ? "Which scheduler field should be unlinked? Enter its name."
                      : "Which protocol produced the observed error? Enter its abbreviation."}
                  <input
                    maxLength={50}
                    value={answers[0]}
                    readOnly={locked || blocked}
                    onChange={(e) => edit(0, e.target.value)}
                  />
                </label>
                <label>
                  {indexing
                    ? "Do inserts also maintain this index? Enter yes or no."
                    : jvm
                      ? "Once unlinked, can the cycle alone keep the pages reachable? Enter yes or no."
                      : "Does the trace alone identify which service enforced the limit? Enter yes or no."}
                  <input
                    maxLength={8}
                    value={answers[1]}
                    readOnly={locked || blocked}
                    onChange={(e) => edit(1, e.target.value)}
                  />
                </label>
                <label>
                  {indexing
                    ? "Explain why the planner may prefer a scan for this export."
                    : jvm
                      ? "Explain why cancelling work and releasing ownership can differ."
                      : "Which two records would you compare before changing a limit?"}{" "}
                  (Optional, ungraded)
                  <textarea
                    maxLength={1200}
                    value={answers[2]}
                    readOnly={locked || blocked}
                    onChange={(e) => edit(2, e.target.value)}
                  />
                </label>
              </>
            )}
            {feedback?.hint && !practice && (
              <p className="recall-callout">Hint · {feedback.hint}</p>
            )}
            {!locked && (
              <div className="recall-actions">
                <button
                  className="primary-btn"
                  disabled={blocked || !complete}
                  onClick={() =>
                    practice
                      ? void checkReplay()
                      : action({ action: "submit", answers })
                  }
                >
                  {practice
                    ? "Check practice response"
                    : "Submit first response"}
                </button>
                {!practice && (
                  <>
                    <button
                      className="secondary-btn"
                      disabled={blocked}
                      onClick={() => action({ action: "draft", answers })}
                    >
                      Save for later
                    </button>
                    {!attempt?.hintAt && (
                      <button
                        disabled={blocked}
                        onClick={() => action({ action: "hint" })}
                      >
                        Use a hint
                      </button>
                    )}
                    {isDiagram(task) && !attempt?.choicesAt && (
                      <button
                        disabled={blocked}
                        onClick={() => action({ action: "choices" })}
                      >
                        Show label choices
                      </button>
                    )}
                    <button
                      disabled={blocked}
                      onClick={() => action({ action: "reveal" })}
                    >
                      Reveal and switch to practice
                    </button>
                  </>
                )}
              </div>
            )}
            {locked && task !== "transfer" && record?.recallExposedAt && (
              <p className="recall-note">
                The episode reference has also been opened in this workspace.
              </p>
            )}
            {result?.reference && (
              <section
                className="recall-feedback"
                aria-label="Reference and feedback"
              >
                <h3>
                  {isDiagram(task)
                    ? "Trace the connections"
                    : "Compare the evidence"}
                </h3>
                {locked && attempt?.submittedAt && (
                  <p>
                    {attempt.choicesAt
                      ? "Recognition with supplied choices."
                      : attempt.hintAt
                        ? "Response used an in-task hint."
                        : "Response submitted without in-task help."}{" "}
                    {task === "interview"
                      ? "Written explanation is ungraded."
                      : !networking
                        ? "Only the short fixed responses are checked. Written reasoning is ungraded."
                        : task === "transfer"
                          ? "The protocol label and yes/no inference are checked. Your diagnostic reasoning is ungraded."
                          : "Only the four protocol positions are checked."}
                  </p>
                )}
                {result.matches?.some((m) => !m) && (
                  <p>
                    Retrace the marked step, then try it again with the
                    reference closed.
                  </p>
                )}
                <ol>
                  {result.reference.map((s, i) => (
                    <li key={s}>
                      {result.matches?.[i] !== undefined && (
                        <strong>
                          {result.matches[i]
                            ? "Matched"
                            : "Revisit " +
                              (isDiagram(task)
                                ? "stage " + (i + 1)
                                : "answer " + (i + 1)) +
                              " (“" +
                              answers[i] +
                              "”)"}{" "}
                          ·{" "}
                        </strong>
                      )}
                      {s}
                    </li>
                  ))}
                </ol>
                {task === "interview" && attempt?.submittedAt && !practice && (
                  <fieldset disabled={blocked}>
                    <legend>Optional self-review</legend>
                    {interviewRubric.map((s, i) => (
                      <label key={s}>
                        <input
                          type="checkbox"
                          checked={checks.includes(i)}
                          onChange={() =>
                            action({
                              action: "rubric",
                              checks: checks.includes(i)
                                ? checks.filter((n) => n !== i)
                                : [...checks, i],
                            })
                          }
                        />
                        {s}
                      </label>
                    ))}
                  </fieldset>
                )}
                {locked && (
                  <button
                    className="secondary-btn"
                    disabled={blocked}
                    onClick={() => {
                      setPractice(empty(task));
                      setNotice("");
                    }}
                  >
                    Practice again
                  </button>
                )}
              </section>
            )}
          </>
        )}
        {readError && (
          <p role="alert">
            {readError}{" "}
            <button onClick={() => setReload((n) => n + 1)}>
              Retry feedback
            </button>
          </p>
        )}
        {draft && !busy && !draft.pending && (
          <div className="recall-note">
            Device draft.{" "}
            {notice.startsWith("Server version") && (
              <>
                <p>
                  Current server response ·{" "}
                  {attempt?.answers.join(" / ") || "Blank"}
                </p>
                <p>
                  Your device response · {draft.answers.join(" / ") || "Blank"}
                </p>
                <button
                  onClick={() => {
                    store();
                    setNotice("");
                  }}
                >
                  Use server response
                </button>
              </>
            )}
          </div>
        )}
        <p role="status">{busy ? "Saving or loading…" : notice}</p>
        {storageIssue && (
          <p role="alert">
            Device storage is unavailable. Keep this page open until a server
            save succeeds.
          </p>
        )}
        {draft?.pending && !conflict && !busy && (
          <button onClick={() => void send(draft.pending!)}>
            Retry saved operation
          </button>
        )}
        {conflict && (
          <button disabled={busy} onClick={() => void compare()}>
            Compare latest save
          </button>
        )}
      </div>
      {scheduling && (task === "diagram" || task === "delayed") && (
        <aside className="recall-follow">
          <h3>See what comes back later</h3>
          <p>
            {due
              ? "Optional recall · " + new Date(due).toLocaleString()
              : "Try the route again from memory in three days."}
          </p>
          <div className="recall-actions">
            {due ? (
              <>
                <button
                  disabled={blocked}
                  onClick={() => action({ action: "postpone" }, "delayed")}
                >
                  Postpone one day
                </button>
                <button
                  disabled={blocked}
                  onClick={() => action({ action: "skip" }, "delayed")}
                >
                  Skip follow-up
                </button>
              </>
            ) : (
              <button
                className="secondary-btn"
                disabled={blocked}
                onClick={() => action({ action: "schedule" }, "delayed")}
              >
                Remind me in three days
              </button>
            )}
          </div>
        </aside>
      )}
    </section>
  );
}
