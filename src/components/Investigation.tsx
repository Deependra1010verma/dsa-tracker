import { useRef, useState } from "react";
import type { Dossier } from "../api/engineering/dossier";
import { eventId } from "../api/engineering/dossier";
import { timeLabel, useRemaining } from "./assessmentTime";
import "./investigation.css";

import { workWalks } from "./workWalks";
import { walks as previous } from "./investigationWalks";

export function GuidedWalk({
  work,
  choose,
}: {
  work: boolean;
  choose: (v: boolean) => void;
}) {
  const walks = work ? workWalks : previous;
  const [index, pick] = useState(0),
    [step, go] = useState(0);
  const lesson = walks[index];
  return (
    <section className="inv-guide" aria-label="Guided investigation">
      <header className="el-lead">
        <small>Company assessment · Guided practice</small>
        <h2>Engineering investigations</h2>
        <p>
          Learn to narrow a failure, then apply the method under a 15-minute
          target. These are original synthetic exercises. No employer supplied
          the questions. Guided practice carries no assessment credit.
        </p>
        <div className="el-track">
          <button aria-pressed={!work} onClick={() => choose(false)}>
            Systems and services
          </button>
          <button aria-pressed={work} onClick={() => choose(true)}>
            Code and tickets
          </button>
        </div>
        <div className="el-track">
          {walks.map((w, i) => (
            <button
              key={w.title}
              aria-pressed={index === i}
              onClick={() => {
                pick(i);
                go(0);
              }}
            >
              {w.title}
            </button>
          ))}
        </div>
        <p>{lesson.symptom}</p>
        <div className="inv-coach" aria-live="polite">
          <small>
            Step {step + 1} of {lesson.steps.length}
          </small>
          <h3>{lesson.steps[step][0]}</h3>
          <p>{lesson.steps[step][1]}</p>
        </div>
        <div className="el-row">
          <button disabled={!step} onClick={() => go(step - 1)}>
            Previous step
          </button>
          {step < lesson.steps.length - 1 ? (
            <button className="el-primary" onClick={() => go(step + 1)}>
              Next step
            </button>
          ) : (
            <button onClick={() => go(0)}>Replay walkthrough</button>
          )}
          <button onClick={() => document.getElementById("inv-list")?.focus()}>
            Browse timed cases ↓
          </button>
        </div>
      </header>
      <EvidenceBoard key={index} board={lesson.board} />
    </section>
  );
}

export function InvestigationClock({
  clock,
  opened,
  submitted,
  navigable,
}: {
  clock: { server: number; deadline: number };
  opened: string;
  submitted?: string;
  navigable: boolean;
}) {
  const remaining = useRemaining(clock.server, clock.deadline, !!submitted);
  const end = submitted ? Date.parse(submitted) : 0;
  return (
    <div className={submitted ? "inv-clock" : "inv-clock inv-live"}>
      <strong role="timer">
        {submitted
          ? timeLabel(end - Date.parse(opened)) + " elapsed"
          : remaining
            ? timeLabel(remaining) + " remaining"
            : "Time target passed"}
      </strong>
      {!submitted && navigable && (
        <>
          <button onClick={() => document.getElementById("inv-board")?.focus()}>
            Evidence
          </button>
          <button onClick={() => document.getElementById("inv-notes")?.focus()}>
            Notes
          </button>
        </>
      )}
      <span>
        {submitted
          ? end <= clock.deadline
            ? "Within target"
            : "Over time · practice"
          : remaining
            ? "Clock runs through interruptions."
            : "Keep your notes and submit for feedback as practice."}
      </span>
    </div>
  );
}

export function EvidenceBoard({
  board,
  context,
  cite,
}: {
  board: Dossier;
  context?: string;
  cite?: (s: string) => void;
}) {
  const [query, find] = useState(""),
    [severity, level] = useState(""),
    [request, filter] = useState("");
  const [pins, pin] = useState<number[]>([]);
  const [at, select] = useState<[string, number]>([
    board.files[0].file,
    board.files[0].first,
  ]);
  const target = useRef<HTMLDivElement>(null);
  const [file, line] = at;
  const work = board.domain === "Code review" || board.domain === "Workplace";
  const [other, compare] = useState("");
  const reference = board.files.find((f) => f.file === other);
  const source = board.files.find((s) => s.file === file)!;
  const { events, origin, chain } = board;
  const ids = Array.from(new Set(events.map((e) => e[2])));
  const stamp = (ms: number) =>
    new Date(Date.parse(origin) + ms).toISOString().slice(11, 23);
  const total = Math.max(1, events.at(-1)![0]);
  const rows = events
    .map((event, i) => ({ event, i }))
    .filter(
      ({ event: [ms, s, id, service, body], i }) =>
        (!severity || s === severity) &&
        (!request || request === id) &&
        [eventId(i), stamp(ms), s, id, service, body]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    );
  function reset(id = "") {
    find("");
    level("");
    filter(id);
  }
  function jump(name: string, n: number) {
    if (name === other) compare(file);
    select([name, n]);
    requestAnimationFrame(() => target.current?.focus());
  }
  return (
    <article
      id="inv-board"
      tabIndex={-1}
      className="inv-board"
      aria-label="Evidence desk"
    >
      <small>
        {board.domain} · {origin.slice(0, 10)} UTC · synthetic
      </small>
      <h3>Evidence desk</h3>
      {context && <p className="inv-context">{context}</p>}
      <p>{board.coverage}</p>
      {board.provenance && <p className="el-note">{board.provenance}</p>}
      <div className="inv-tools">
        <label>
          Search logs
          <input
            type="search"
            value={query}
            onChange={(e) => find(e.target.value)}
            placeholder="Message, time, service or ID"
          />
        </label>
        <label>
          Severity
          <select value={severity} onChange={(e) => level(e.target.value)}>
            <option value="">All levels</option>
            {["INFO", "WARN", "ERROR"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Request ID
          <select value={request} onChange={(e) => filter(e.target.value)}>
            <option value="">All requests</option>
            {ids.map((id) => (
              <option key={id}>{id}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="el-row">
        <button onClick={() => reset(board.focus)}>
          Isolate {board.focus}
        </button>
        <button onClick={() => reset()}>Clear filters</button>
        <span role="status">
          {rows.length} of {events.length} events
        </span>
      </div>
      <h4>Request timeline</h4>
      <p>
        One clock across all rows. Select a lane to see its full trace. Markers
        show observations, not continuous work.
      </p>
      <div className="inv-lanes">
        {ids.map((id) => {
          const lane = events.filter((e) => e[2] === id);
          return (
            <button
              className="inv-lane"
              key={id}
              aria-pressed={request === id}
              onClick={() => reset(request === id ? "" : id)}
            >
              <b>{id}</b>
              <span className="inv-rule" aria-hidden="true">
                {lane.map(([ms, s], i) => (
                  <i
                    className={s}
                    key={i}
                    style={{ left: (ms / total) * 100 + "%" }}
                  />
                ))}
              </span>
              <span>
                {lane.length} events · {lane.at(-1)![0] - lane[0][0]} ms span
              </span>
            </button>
          );
        })}
      </div>
      <h4>Event log</h4>
      <p>
        Pick two event numbers to measure their separation. A gap across
        requests shows timing only.
      </p>
      <div className="inv-delta" aria-live="polite">
        {pins.length ? pins.map(eventId).join(" → ") : "No events selected"}
        {pins.length === 2 &&
          " · " +
            (events[pins[1]][0] - events[pins[0]][0]) +
            " ms · " +
            (events[pins[1]][2] === events[pins[0]][2]
              ? "same request"
              : "different requests")}
      </div>
      <ol className="inv-log">
        {rows.map(({ event: [ms, s, id, service, body], i }) => (
          <li key={i}>
            <button
              aria-pressed={pins.includes(i)}
              onClick={() =>
                pin(
                  pins.includes(i)
                    ? pins.filter((n) => n !== i)
                    : [...pins.slice(-1), i].sort((a, b) => a - b),
                )
              }
            >
              {eventId(i)}
            </button>
            <div>
              <div className="inv-meta">
                <time>{stamp(ms)}</time>
                <b className={s}>{s}</b>
                <strong>{id}</strong>
                <span>{service}</span>
              </div>
              <div>{body}</div>
            </div>
            {cite && (
              <button
                aria-label={"Cite " + eventId(i)}
                onClick={() => cite(eventId(i) + " " + id + " · " + body)}
              >
                Cite
              </button>
            )}
          </li>
        ))}
      </ol>
      {!rows.length && (
        <p>No matching events. Broaden the filters to see other requests.</p>
      )}
      <div className="el-grid">
        <section>
          {work ? (
            <>
              <h4>Compare evidence</h4>
              <p>
                Follow one example across files. Pin a second excerpt here while
                reading or citing the active file. In a diff, − removes a line
                and + adds one.
              </p>
              <label>
                Compare with file
                <select
                  value={other}
                  onChange={(ev) => compare(ev.target.value)}
                >
                  <option value="">Choose a reference…</option>
                  {board.files
                    .filter((f) => f.file !== file)
                    .map((f) => (
                      <option key={f.file}>{f.file}</option>
                    ))}
                </select>
              </label>
              {reference && (
                <div className="inv-comparison">
                  <h5>{reference.file}</h5>
                  <div className="inv-source">
                    {reference.lines.map((s, i) => (
                      <code key={i}>
                        <span>{reference.first + i}</span>
                        {s}
                      </code>
                    ))}
                  </div>
                  <button onClick={() => jump(reference.file, reference.first)}>
                    Swap files
                  </button>
                </div>
              )}
            </>
          ) : (
            <>
              <h4>Exception chain</h4>
              {chain ? (
                <>
                  <p>
                    {chain.request} · Application frames only. Follow the cause
                    inward, then check the inputs. Select a frame to open its
                    source line.
                  </p>
                  {chain.causes.map(({ exception, frames }, i) => (
                    <div className="inv-cause" key={exception}>
                      <strong>
                        {i ? "Caused by" : "Reported"} · {exception}
                      </strong>
                      {frames.map(([name, n, method]) => (
                        <button key={name + n} onClick={() => jump(name, n)}>
                          {method} · {name}:{n}
                        </button>
                      ))}
                    </div>
                  ))}
                </>
              ) : (
                <p>
                  No stack was captured. Compare boundary events and look for
                  missing measurements. Absence of a trace cannot rule out an
                  exception.
                </p>
              )}
            </>
          )}
        </section>
        <section>
          <h4>
            {work
              ? "Files and test output"
              : board.provenance
                ? "Diagnostic excerpt"
                : "Source excerpts"}
          </h4>
          <div className="el-track inv-files">
            {board.files.map((f) => (
              <button
                key={f.file}
                aria-pressed={f.file === file}
                onClick={() => jump(f.file, f.first)}
              >
                {f.file}
              </button>
            ))}
          </div>
          <div
            tabIndex={-1}
            ref={target}
            className="inv-source"
            role="group"
            aria-label={file + " line " + line}
          >
            {source.lines.map((text, i) => (
              <code
                key={i}
                aria-current={
                  line === source.first + i ? "location" : undefined
                }
              >
                <span>{source.first + i}</span>
                {text}
              </code>
            ))}
          </div>
          {cite && (
            <div className="el-row">
              <label>
                Source line
                <select
                  value={line}
                  onChange={(ev) => select([file, Number(ev.target.value)])}
                >
                  {source.lines.map((_, i) => (
                    <option key={i} value={source.first + i}>
                      {source.first + i}
                    </option>
                  ))}
                </select>
              </label>
              <button
                onClick={() =>
                  cite(
                    file +
                      ":" +
                      line +
                      " · " +
                      source.lines[line - source.first].trim(),
                  )
                }
              >
                Cite selected line
              </button>
            </div>
          )}
        </section>
      </div>
    </article>
  );
}
