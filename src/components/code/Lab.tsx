import { useEffect, useRef, useState } from "react";
import {
  labels,
  validPath,
  validSource,
  type View,
  type Code,
  type Mode,
  type Source,
} from "../../api/execution/contract";
import { api, ApiError } from "../../utils/storageUtils";
import { draftSlot, readLocal, writeLocal } from "../../utils/drafts";
import { ApiClient } from "./ApiClient";
import { advancedTask, operationsChains, isBoot } from "../../api/boot/catalog";
import Editor from "./Editor";
import "./lab.css";
type Local = { expected: string | null; source: Source; pending?: string; undo?: Source };
const same = (a: Source, b: Source) => JSON.stringify(a) === JSON.stringify(b);
const tips = {
  compile:
    "Compiler ki pehli error dekho. File aur line par type, spelling aur brackets check karo.",
  runtime: "Exception ki pehli Main.java line par input aur state check karo.",
  wrong: "Sample ko haath se trace karo. Empty input, boundaries aur output order bhi check karo.",
  memory: "Keep only the data needed for the next operation.",
  timeout: "Check the loop exit condition and any blocked threads.",
  output: "Reduce logs and check for a repeating print statement.",
  infrastructure: "Worker unavailable. Your code has no new assessment result.",
};
export default function Lab({
  id,
  close,
  switchTo,
}: {
  id: Code;
  close: () => void;
  switchTo: (code: Code) => void;
}) {
  const [jump, jumpTo] = useState<{ file: string; line: number }>();
  const [filter, filterBy] = useState("active");
  const dialog = useRef<HTMLDialogElement>(null),
    slot = draftSlot("java-code-" + id),
    url = "/api/code/" + id;
  const [view, set] = useState<View>(),
    [local, update] = useState(() => readLocal<Local>(slot)),
    [file, choose] = useState(
      isBoot(id) ? "api/Api.java" : id.includes("desk-") ? "project/Solution.java" : "Main.java",
    ),
    [generation, reset] = useState(0);
  const [message, notify] = useState(""),
    [busy, lock] = useState(false),
    [help, assist] = useState(false),
    [offline, off] = useState(!navigator.onLine);
  const live = useRef(local),
    saving = useRef(false),
    reading = useRef(0);
  function keep(data: Local) {
    live.current = data;
    update(data);
    if (!writeLocal(slot, data)) notify("Storage unavailable. Copy your work before closing.");
  }
  const pending = view?.pending ?? local?.pending;
  const conflict =
    view && local && local.expected !== view.version && !same(view.source, local.source);
  const dirty = view && local && !same(view.source, local.source);
  async function refresh() {
    const turn = ++reading.current;
    try {
      const v = await api<View>(url);
      if (turn !== reading.current) return;
      const draft = live.current;
      if (draft?.pending && v.history.some((a) => a.op === draft.pending)) {
        keep({
          ...draft,
          expected: same(v.history.find((a) => a.op === draft.pending)!.source, v.source)
            ? v.version
            : draft.expected,
          pending: undefined,
        });
      } else if (!draft || same(v.source, draft.source)) {
        if (draft?.pending && !v.pending && !v.history.some((x) => x.op === draft.pending))
          notify("Run interrupted. No verified result received. Run again.");
        keep({ expected: v.version, source: v.source, undo: draft?.undo, pending: v.pending });
      } else if (draft.pending && !v.pending) keep({ ...draft, pending: undefined });
      set(v);
    } catch (error) {
      notify(
        error instanceof ApiError
          ? error.message
          : "Cannot reach the workspace. Reconnect to sync and execute.",
      );
    }
  }
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    void refresh();
    const online = () => {
        off(false);
        void refresh();
      },
      lost = () => off(true);
    window.addEventListener("online", online);
    window.addEventListener("offline", lost);
    return () => {
      el.close();
      window.removeEventListener("online", online);
      window.removeEventListener("offline", lost);
    };
  }, []);
  useEffect(() => {
    if (pending && !offline) {
      const t = setInterval(() => void refresh(), 1100);
      return () => clearInterval(t);
    }
  }, [pending, offline]);
  const post = (body: object) =>
    api<{ version: string }>(url, { method: "POST", body: JSON.stringify(body) });
  async function perform(action: string, mode?: Mode, target?: string) {
    const data = live.current;
    if (!data || !view || saving.current || conflict || offline || pending) return;
    if (!validSource(data.source)) {
      notify("Use at most 8 Java files, 24 KiB total and 2,048 input characters.");
      return;
    }
    saving.current = true;
    lock(true);
    notify("");
    reading.current++;
    try {
      let expected = view.version;
      if (expected === null || !same(view.source, data.source)) {
        const response = await post({
          action: "save",
          op: crypto.randomUUID(),
          source: data.source,
          expected,
        });
        expected = response.version;
        keep({ ...live.current!, expected });
        set({ ...view, version: expected, source: data.source });
      }
      if (action === "save") return;
      const op = crypto.randomUUID();
      if (action === "start") keep({ ...live.current!, pending: op });
      await post({ action, expected, op, target, source: data.source, mode, assisted: help });
      await refresh();
    } catch (e) {
      notify(
        e instanceof ApiError ? e.message : "Unable to confirm. Check history before retrying.",
      );
      await refresh();
    } finally {
      saving.current = false;
      lock(false);
    }
  }
  useEffect(() => {
    if (!dirty || conflict || pending || busy || offline || message) return;
    const timer = setTimeout(() => void perform("save"), 1100);
    return () => clearTimeout(timer);
  }, [local, view, offline, busy, message]);
  const source = local?.source;
  function edit(next: Source, checkpoint = false) {
    if (!local) return;
    keep({
      ...live.current!,
      source: next,
      undo: checkpoint ? live.current!.source : live.current!.undo,
    });
    if (checkpoint) {
      choose(isBoot(id) ? "api/Api.java" : "Main.java");
      reset((x) => x + 1);
    }
    notify("");
  }
  function files(action: string) {
    if (!source) return;
    const next = { ...source.files };
    if (action === "Delete") {
      if (!confirm("Remove " + file + "? Undo is available.")) return;
      delete next[file];
    } else {
      const path = prompt(
        "Java path, for example shop/Order.java",
        action === "Rename" ? file : "",
      );
      if (!path) return;
      if (!validPath(path) || Object.hasOwn(next, path)) {
        notify("Use a new, relative .java path with simple package names.");
        return;
      }
      next[path] = action === "Rename" ? next[file] : "";
      if (action === "Rename") delete next[file];
      if (!validSource({ ...source, files: next })) {
        notify("Check file count, names and size.");
        return;
      }
      edit({ ...source, files: next }, true);
      choose(path);
      return;
    }
    edit({ ...source, files: next }, true);
  }
  const last = view?.history[0],
    result = last?.result;
  const errorLine = result?.stderr?.match(/(?:^|\n)(?:\.\/)?([a-zA-Z0-9_/]+\.java):(\d+):/);
  const active = file && source && Object.hasOwn(source.files, file) ? file : "Main.java";
  const blocked = !!(busy || offline || conflict || pending || !view?.ready);
  return (
    <dialog
      ref={dialog}
      aria-labelledby="code-title"
      className="java-work"
      onCancel={(e) => {
        e.preventDefault();
        if (dialog.current?.querySelector(".cm-focused"))
          dialog.current.querySelector("button")?.focus();
        else close();
      }}
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
          e.preventDefault();
          if (!blocked) void perform("start", e.shiftKey ? "submit" : "run");
        }
      }}
    >
      <header>
        <div>
          <small>
            {view?.requests ? "SPRING BOOT · " : view?.persistence ? "HIBERNATE · " : ""}JAVA 21 ·{" "}
            {view?.ready && !offline ? "READY" : "EDITOR"}
          </small>
          <h2 id="code-title">{view?.title ?? "Coding workspace"}</h2>
        </div>
        <button onClick={close}>Return to lesson</button>
      </header>
      {message && (
        <p role="alert">
          {message}{" "}
          <button
            onClick={() => {
              notify("");
              void refresh();
            }}
          >
            Refresh
          </button>
        </p>
      )}
      {view && !view.ready && (
        <p role="status">
          {advancedTask(id) && "Check the extended Spring image. "}Execution unavailable. Start
          Docker Desktop and check the local Java setup in
          {view?.requests
            ? "docs/spring-execution.md"
            : view?.persistence
              ? "docs/hibernate-execution.md"
              : "docs/java-execution.md"}
          . You can keep editing.{" "}
          <button disabled={offline} onClick={() => void refresh()}>
            Retry connection
          </button>
        </p>
      )}
      {view && local && source ? (
        <div className="code-grid">
          <aside>
            <details open>
              <summary>Requirements</summary>
              {view.brief.split(" Change request · ").map((text, index) => (
                <p key={index}>
                  {index > 0 && <strong>Change request · </strong>}
                  {text}
                </p>
              ))}
              <p>{view.format}</p>
              <strong>{view.requests ? "Example request" : "Sample input"}</strong>
              <pre tabIndex={0}>{view.sample[0]}</pre>
              <strong>Expected output</strong>
              <pre tabIndex={0}>{view.sample[1]}</pre>
              <small>
                {view.requests
                  ? "JSON object keys can be in any order. Test owner is a synthetic identity."
                  : "Exact line order and spaces. One trailing newline is ignored."}{" "}
                Submission includes protected tests. Runtime behavior is checked, design quality
                requires review.
              </small>
            </details>
            {advancedTask(id) && (
              <details>
                <summary>Investigate a failure</summary>
                <p>
                  Describe the symptom. Compare the first unexpected response with the committed
                  rows and any peer observations. Record a hypothesis before changing code.
                </p>
                <p>
                  Change one condition, replay the same input and identify the root cause. Run the
                  repair against protected cases. Add a regression test in Checks.java and explain
                  how the team would detect recurrence.
                </p>
                <small>
                  Response data and application logs come from your code. The gateway measures
                  elapsed time and reads database and peer state separately.
                </small>
              </details>
            )}
            {view.persistence && (
              <details>
                <summary>Relationships and seed data</summary>
                <p>{view.persistence.diagram}</p>
                <pre tabIndex={0}>{view.persistence.schema}</pre>
                <p>
                  {view.requests
                    ? "Predict the HTTP status and committed changes before sending. In api/Checks.java, inject MockMvc, Entries or JdbcTemplate to verify the response and database independently."
                    : "Predict which changes flush, what commits and how many reads you expect. Use Checks.java to test a second session. Judge.factory and Judge.pool are available during JUnit tests."}
                </p>
              </details>
            )}
            {view.example && (
              <details>
                <summary>Build from scratch</summary>
                <p>
                  Write your own nested types in Main. Keep the calls in this example working. Reset
                  under Files restores the faulty version. Both paths count as guided practice.
                </p>
                <pre>{view.example}</pre>
                <button
                  disabled={blocked}
                  onClick={() => {
                    if (
                      confirm("Replace Main.java with an empty class? You can undo under Files.")
                    ) {
                      edit(
                        {
                          ...source,
                          files: {
                            ...source.files,
                            "Main.java":
                              "import java.util.*;\nimport java.util.function.*;\nclass Main {\n  \n}\n",
                          },
                        },
                        true,
                      );
                      choose(isBoot(id) ? "api/Api.java" : "Main.java");
                    }
                  }}
                >
                  Start with empty Main
                </button>
              </details>
            )}
            {view.until && (
              <p>
                Interview deadline · {new Date(view.until).toLocaleTimeString()}. Submit before time
                expires. Return to Interview Lab to lock the report.
              </p>
            )}
            {view.rubric && (
              <details>
                <summary>Design and defense</summary>
                <ol>
                  <li>
                    Clarify valid inputs and who owns each transition. Draw entity, service and
                    collaborator relationships.
                  </li>
                  <li>
                    Trace one success and a rejected retry. Add a regression assertion before
                    writing the fix.
                  </li>
                  <li>
                    Keep the public contract small. Explain the simplest alternative and when an
                    abstraction pays off.
                  </li>
                </ol>
                <p>
                  Review responsibility separation, cohesion, coupling, readable names, test seams,
                  extensibility and synchronization. For each, cite a method or mark a gap. What
                  fails across two replicas? Explain the customer impact in plain English.
                </p>
                <p>
                  Self-review only. Pehle invariant batao, phir failure ka example aur fix samjhao.
                </p>
              </details>
            )}
            {view.base && (
              <details>
                <summary>Before the change</summary>
                {Object.entries(view.base.files).map(([name, body]) => (
                  <pre key={name}>
                    {name}
                    {"\n"}
                    {body}
                  </pre>
                ))}
              </details>
            )}
            {!view.restricted && (
              <details>
                <summary>Help and reference</summary>
                <p>Opening help marks future submissions for this exercise as assisted.</p>
                {view.hints.map((h) => (
                  <p key={h}>{h}</p>
                ))}
                {view.hints.length < 2 && (
                  <button disabled={blocked} onClick={() => void perform("hint")}>
                    Reveal hint
                  </button>
                )}
                {view.reference ? (
                  Object.entries(view.reference).map(([name, text]) => (
                    <pre key={name}>
                      {name}
                      {"\n"}
                      {text}
                    </pre>
                  ))
                ) : view.canReview ? (
                  <button disabled={blocked} onClick={() => void perform("reference")}>
                    Review solution
                  </button>
                ) : (
                  <p>
                    {view.until
                      ? "Finish the interview to review."
                      : (view.follow ?? "Submit a compiling attempt to unlock review.")}
                  </p>
                )}
              </details>
            )}
          </aside>
          <section>
            {conflict && (
              <div role="alert">
                <p>Another saved version exists. Compare before choosing.</p>
                <pre>{JSON.stringify(view.source, null, 2)}</pre>
                <button
                  onClick={() => keep({ ...local, expected: view.version, undo: view.source })}
                >
                  Keep my code for saving
                </button>
                <button
                  onClick={() => {
                    keep({ expected: view.version, source: view.source, undo: source });
                    choose(isBoot(id) ? "api/Api.java" : "Main.java");
                    reset((n) => n + 1);
                  }}
                >
                  Use saved copy
                </button>
              </div>
            )}

            <div className="code-actions">
              <select
                aria-label="Active Java file"
                value={active}
                onChange={(e) => choose(e.target.value)}
              >
                {Object.keys(source.files).map((f) => (
                  <option key={f} value={f}>
                    {f}
                    {view.rubric
                      ? f.endsWith("/Checks.java")
                        ? " · tests"
                        : view.starter.files[f] === source.files[f]
                          ? " · starter"
                          : " · yours"
                      : ""}
                  </option>
                ))}
              </select>
              <details>
                <summary>Files</summary>
                {["New", "Rename", "Delete"].map((a) => (
                  <button
                    key={a}
                    disabled={a !== "New" && file === "Main.java"}
                    onClick={() => files(a)}
                  >
                    {a}
                  </button>
                ))}
                <button
                  onClick={() => {
                    if (confirm("Replace all files and input with the starter?"))
                      edit(view.starter, true);
                  }}
                >
                  Reset
                </button>
                {local.undo && (
                  <button onClick={() => edit(local.undo!, true)}>Undo replacement</button>
                )}
              </details>
              <small role="status">
                {offline
                  ? "Offline · local draft"
                  : dirty
                    ? "Local changes"
                    : view.version
                      ? "Saved"
                      : view.base
                        ? "Copied from accepted submission"
                        : "Starter"}
              </small>
            </div>
            <Editor
              key={generation + active}
              jump={jump?.file === active ? jump : undefined}
              file={active}
              value={source.files[active]}
              change={(text) => {
                const current = live.current!.source;
                edit({ ...current, files: { ...current.files, [active]: text } });
              }}
            />
            <small id="java-keys">
              Esc then Tab leaves editor · Ctrl/⌘ + Enter runs sample or request · add Shift to
              submit · Ctrl/⌘ + Alt + I indents selection
            </small>
            <details>
              <summary>{view.persistence ? "Integration tests" : "Custom input"}</summary>
              {view.persistence ? (
                <p>
                  Edit Checks.java to test your solution on a fresh sample database. Your tests are
                  for practice.
                  {view.requests &&
                    " Edited MVC, quote, validation, error and transaction tests also run against the public repair starter. A difference may indicate a test setup issue."}
                </p>
              ) : (
                <textarea
                  aria-label="Standard input"
                  maxLength={2048}
                  value={source.input}
                  onChange={(e) => edit({ ...source, input: e.target.value })}
                />
              )}
              <button disabled={blocked} onClick={() => void perform("start", "custom")}>
                {view.persistence ? "Run JUnit" : "Run custom input"}
              </button>
            </details>
            {view.requests && (
              <ApiClient
                view={view}
                input={source.input}
                change={(input) => edit({ ...source, input })}
              />
            )}
            <div className="code-actions">
              <button disabled={blocked} onClick={() => void perform("start", "compile")}>
                Compile
              </button>
              <button disabled={blocked} onClick={() => void perform("start", "run")}>
                {view.requests ? "Send request" : "Run sample"}
              </button>
              {pending ? (
                <button
                  disabled={offline}
                  onClick={() =>
                    void post({ action: "stop", op: pending })
                      .then(refresh)
                      .catch(() => notify("Check run status."))
                  }
                >
                  Stop
                </button>
              ) : (
                <button
                  className="submit-code"
                  disabled={blocked}
                  onClick={() => void perform("start", "submit")}
                >
                  Submit
                </button>
              )}
              <label>
                <input
                  type="checkbox"
                  checked={help || !!view.hints.length || view.history.some((a) => a.assisted)}
                  disabled={!!view.hints.length || view.history.some((a) => a.assisted) || blocked}
                  onChange={(e) => assist(e.target.checked)}
                />{" "}
                Used help
              </label>
            </div>
            <div aria-live="polite">
              {pending
                ? view.phase === "running"
                  ? "Running…"
                  : "Queued…"
                : result &&
                  last && (
                    <details open>
                      <summary>
                        {labels[result.status]} · {result.ms ?? 0} ms
                      </summary>
                      <p>
                        {same(source, last.source) ? "Current source" : "Earlier source"} ·{" "}
                        {last.mode} · {last.assisted ? "Assisted" : "No help reported"}
                      </p>
                      {result.stdout !== undefined && (
                        <pre tabIndex={0}>{result.stdout || "(empty output)"}</pre>
                      )}
                      {last.withinTime !== undefined && (
                        <p>{last.withinTime ? "Within interview time" : "After deadline"}</p>
                      )}
                      {result.trace && (
                        <details>
                          <summary>Inspect SQL · {result.trace.split(" · ")[0]}</summary>
                          <p>
                            {view.requests
                              ? "Measured per request. SQL is grouped by statement. The first call includes application startup transactions."
                              : "PostgreSQL statement totals for this sample, grouped by query shape. Counts include session setup transactions. Check row multiplication and consistency too."}
                          </p>
                          <pre tabIndex={0}>{result.trace}</pre>
                          {view.history.slice(1).find((a) => a.result.trace) && (
                            <details>
                              <summary>Compare previous sample</summary>
                              <pre tabIndex={0}>
                                {view.history.slice(1).find((a) => a.result.trace)?.result.trace}
                              </pre>
                            </details>
                          )}
                        </details>
                      )}
                      {result.group && <p>Behavior · {result.group}</p>}
                      {errorLine &&
                        same(source, last.source) &&
                        Object.hasOwn(source.files, errorLine[1]) && (
                          <button
                            onClick={() => {
                              choose(errorLine[1]);
                              jumpTo({ file: errorLine[1], line: Number(errorLine[2]) });
                            }}
                          >
                            Go to {errorLine[1]} line {errorLine[2]}
                          </button>
                        )}
                      {result.stderr &&
                        (view.requests && result.trace ? (
                          <details>
                            <summary>Application logs · unverified</summary>
                            <pre tabIndex={0}>{result.stderr}</pre>
                          </details>
                        ) : (
                          <pre tabIndex={0}>{result.stderr}</pre>
                        ))}
                      {result.group === "Read budget" ? (
                        <p>
                          Har parent ke liye alag SELECT toh nahi? Compare rows and round trips
                          before choosing a join or projection.
                        </p>
                      ) : (
                        Object.hasOwn(tips, result.status) && (
                          <p>{tips[result.status as keyof typeof tips]}</p>
                        )
                      )}
                    </details>
                  )}
            </div>
            {view.review && (
              <details>
                <summary>Interview and revision</summary>
                <p>{view.review.why}</p>
                <p>{view.review.change}</p>
                <p>
                  Interview mein pehle rule samjhao, phir ek failing input trace karo. Explain the
                  invariant, the cost and how you would test the change.
                </p>
              </details>
            )}
            {view.follow && !view.next && <small>{view.follow}</small>}
            {view.due && (
              <p>Independent transfer passed · revisit {new Date(view.due).toLocaleDateString()}</p>
            )}
            {view.next && (
              <button
                disabled={!!(dirty || pending || busy || offline)}
                onClick={() => switchTo(view.next!)}
              >
                {view.next === "transfer"
                  ? "Try independent reconciliation"
                  : view.next === "recall"
                    ? "Start delayed revision"
                    : view.next === "testkit"
                      ? "Test a defective budget"
                      : view.next.startsWith("review-") ||
                          operationsChains.some((c) => c[2] === view.next) ||
                          ["orm-audit", "orm-missing", "web-library", "web-subscription"].includes(
                            view.next,
                          )
                        ? "Start delayed revision"
                        : "Apply changed constraints"}
              </button>
            )}
            {view.advice && <p>{view.advice}</p>}
            <details>
              <summary>Submission history · {view.history.length}</summary>
              <label>
                Show{" "}
                <select value={filter} onChange={(e) => filterBy(e.target.value)}>
                  <option value="active">Active history</option>
                  <option value="submit">Submissions</option>
                  <option value="accepted">Protected passes</option>
                  <option value="archive">Archived</option>
                  <option value="all">All runs</option>
                </select>
              </label>
              {view.history
                .filter(
                  (a) =>
                    filter === "all" ||
                    (filter === "archive"
                      ? view.archive?.includes(a.op)
                      : !view.archive?.includes(a.op) &&
                        (filter === "active" || a.mode === filter || a.result.status === filter)),
                )
                .map((a) => (
                  <details key={a.op}>
                    <summary>
                      {labels[a.result.status]} · {new Date(a.at).toLocaleString()} ·{" "}
                      {a.hash.slice(0, 8)}
                    </summary>
                    {Object.entries(a.source.files).map(([name, text]) => (
                      <div key={name}>
                        <strong>{name}</strong>
                        <div className="code-compare">
                          <pre>
                            Earlier{"\n"}
                            {text}
                          </pre>
                          <pre>
                            Current{"\n"}
                            {source.files[name] ?? "Removed"}
                          </pre>
                        </div>
                      </div>
                    ))}
                    <button
                      disabled={!!(pending || busy || offline || dirty)}
                      onClick={() => void perform("archive", undefined, a.op)}
                    >
                      {view.archive?.includes(a.op) ? "Unarchive" : "Archive"}
                    </button>
                    <button onClick={() => edit(a.source, true)}>Restore this version</button>
                  </details>
                ))}
            </details>
          </section>
        </div>
      ) : (
        !message && <p role="status">Opening files…</p>
      )}
    </dialog>
  );
}
